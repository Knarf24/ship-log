import { collectFacts } from "./src/facts.js";
import { summarize } from "./src/summary.js";
import { pickAngle } from "./src/angle.js";
import { buildBrief } from "./src/brief.js";
import { checkDraft, describeProblem } from "./src/check.js";
import { storyModel, buildCards } from "./src/cards.js";
import { FONTS, fontFaceCss } from "./src/fonts.js";
import { localDate } from "./src/time.js";
import { cardToPng, embeddedFontCss } from "./png.js";

const MAX_COMMITS = 30;
const EXAMPLE_URL = "examples/ship-log.json"; // a saved read of this repo, so the page is never empty and costs no GitHub requests
const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let current = null; // { facts, summary, cards, repoName, picked }

// Starts as the visitor's own zone, so the days on the cards match their clock.
try {
  $("tz").value = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
} catch {
  /* leave it empty: dates then follow UTC */
}

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

// ---------- progress ----------

// Marks steps 1..n as done and step n+1 as the one to do next.
function setStep(done) {
  document.querySelectorAll("[data-step]").forEach((s) => {
    const n = Number(s.dataset.step);
    s.classList.toggle("done", n <= done);
    s.classList.toggle("now", n === done + 1);
  });
}

// ---------- numbers ----------

function countUp(dd, value) {
  if (calm || !Number.isFinite(value) || value < 2) {
    dd.textContent = value.toLocaleString("en-US");
    return;
  }
  const start = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - start) / 700);
    dd.textContent = Math.round(value * (1 - (1 - k) ** 3)).toLocaleString("en-US");
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderNumbers(summary) {
  const items = [
    ["Commits", summary.commitCount, "commits"],
    ["Active days", summary.activeDays, "days"],
    ["Lines added", summary.additions, "add"],
    ["Lines removed", summary.deletions, "del"],
    ["Files touched", summary.filesTouched, "files"],
    ["Merged PRs", summary.pullRequestsMerged, "prs"],
  ];
  $("numbers").replaceChildren(
    ...items.map(([label, value, key]) => {
      const box = el("div", `stat stat-${key}`);
      const dd = el("dd");
      box.append(el("dt", "", label), dd);
      countUp(dd, value);
      return box;
    })
  );
}

// ---------- timeline + commit log ----------

function dayLabel(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

// One bar per calendar day from the first commit to the last (gaps included, up to 45 days).
function daysOf(facts) {
  const byDay = new Map();
  for (const c of facts.commits) {
    const day = localDate(c.date, facts.tz);
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(c);
  }
  const active = [...byDay.keys()].sort();
  if (!active.length) return [];
  const all = [];
  const end = new Date(`${active.at(-1)}T00:00:00Z`);
  for (let t = new Date(`${active[0]}T00:00:00Z`); t <= end && all.length < 45; t.setUTCDate(t.getUTCDate() + 1)) {
    all.push(t.toISOString().slice(0, 10));
  }
  const days = all.length < 45 ? all : active;
  return days.map((day) => ({ day, commits: byDay.get(day) ?? [] }));
}

function renderTimeline(facts) {
  const box = $("timeline");
  if (!box) return;
  const days = daysOf(facts);
  const most = Math.max(1, ...days.map((d) => d.commits.length));
  const bars = days.map(({ day, commits }) => {
    const b = el("button", commits.length ? "bar" : "bar empty");
    b.type = "button";
    b.dataset.day = day;
    b.style.setProperty("--h", `${Math.max(6, (commits.length / most) * 100)}%`);
    b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-label", `${dayLabel(day)}: ${commits.length} ${commits.length === 1 ? "commit" : "commits"}`);
    b.title = `${dayLabel(day)}: ${commits.length} ${commits.length === 1 ? "commit" : "commits"}`;
    const n = el("span", "n", commits.length ? String(commits.length) : "");
    const d = el("span", "d", dayLabel(day));
    b.append(n, d);
    b.disabled = !commits.length;
    b.addEventListener("click", () => filterLog(b.getAttribute("aria-pressed") === "true" ? null : day));
    return b;
  });
  box.replaceChildren(...bars);
}

function renderLog(facts) {
  const list = $("log");
  if (!list) return;
  const rows = [...facts.commits].reverse().map((c) => {
    const li = el("li");
    li.dataset.day = localDate(c.date, facts.tz);
    const when = el("time", "when", dayLabel(li.dataset.day));
    when.dateTime = c.date;
    const msg = el("a", "msg", c.message);
    msg.href = `${facts.repo.url}/commit/${c.sha}`;
    msg.target = "_blank";
    msg.rel = "noopener";
    const diff = el("span", "diff");
    diff.append(el("span", "add", `+${c.additions.toLocaleString("en-US")}`), el("span", "del", `-${c.deletions.toLocaleString("en-US")}`));
    li.append(when, msg, diff);
    return li;
  });
  list.replaceChildren(...rows);
  filterLog(null);
}

function filterLog(day) {
  document.querySelectorAll("#timeline .bar").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.day === day)));
  document.querySelectorAll("#log li").forEach((li) => (li.hidden = Boolean(day) && li.dataset.day !== day));
  const note = $("log-filter");
  if (!note) return;
  note.replaceChildren();
  if (day) {
    note.append(`Showing ${dayLabel(day)} only. `);
    const all = el("button", "link", "Show every day");
    all.type = "button";
    all.addEventListener("click", () => filterLog(null));
    note.append(all);
  }
}

// ---------- cards ----------

function cardName(card) {
  return card.id === "summary" ? "Link preview" : card.id[0].toUpperCase() + card.id.slice(1);
}

function cardFrame(card, width) {
  const scale = width / card.w;
  const frame = el("div", "frame");
  frame.style.width = `${width}px`;
  frame.style.height = `${Math.round(card.h * scale)}px`;
  const iframe = document.createElement("iframe");
  iframe.title = `${cardName(card)} card preview`;
  iframe.setAttribute("sandbox", "allow-same-origin"); // no scripts can run in a card
  iframe.setAttribute("tabindex", "-1");
  iframe.width = card.w;
  iframe.height = card.h;
  iframe.style.transform = `scale(${scale})`;
  const base = new URL(".", location.href).href;
  iframe.srcdoc = card.html.replace("</head>", `<base href="${base}"><link rel="stylesheet" href="fonts/fonts.css"></head>`);
  frame.append(iframe);
  return frame;
}

function stageWidth(card) {
  const stage = $("card-stage");
  const room = Math.max(200, stage.clientWidth - 2);
  const tall = Math.min(room, Math.round((Math.min(innerHeight * 0.7, 640) * card.w) / card.h));
  return Math.floor(tall);
}

function showCard(i) {
  if (!current) return;
  current.picked = i;
  const card = current.cards[i];
  $("card-stage").replaceChildren(cardFrame(card, stageWidth(card)));
  $("card-name").textContent = cardName(card);
  $("card-size").textContent = `${card.w} × ${card.h} PNG`;
  document.querySelectorAll("#card-tabs button").forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
  $("download-note").textContent = "";
}

function renderCards(facts, summary, angle) {
  current.cards = buildCards(storyModel(facts, summary, angle));
  const tabs = current.cards.map((card, i) => {
    const b = el("button", "thumb");
    b.type = "button";
    b.setAttribute("aria-pressed", "false");
    const w = card.w > card.h ? 112 : 72;
    b.append(cardFrame(card, w), el("span", "thumb-name", cardName(card)));
    b.addEventListener("click", () => showCard(i));
    return b;
  });
  $("card-tabs").replaceChildren(...tabs);
  showCard(0);
}

async function downloadCard() {
  if (!current) return;
  const btn = $("download");
  const note = $("download-note");
  const card = current.cards[current.picked];
  btn.disabled = true;
  note.textContent = "Making the PNG...";
  try {
    const css = await embeddedFontCss(fontFaceCss, FONTS.map((f) => f.file));
    const blob = await cardToPng(card, css);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${current.repoName}-${card.file}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    note.textContent = `Saved ${a.download}.`;
    setStep(Math.max(3, stepDone()));
  } catch (err) {
    note.textContent = `Could not make the PNG: ${err.message}`;
  } finally {
    btn.disabled = false;
  }
}

let resizeTimer;
addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => current?.cards && showCard(current.picked), 150);
});

// ---------- draft checker ----------

// Same patterns check.js uses, so the marks match the verdict.
const MARKS =
  /https?:\/\/\S+|\b\d{4}-\d{2}-\d{2}\b|\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?\b|\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|dozen)\b|\d[\d,]*(?:\.\d+)?/gi;

function markDraft(draft, problems) {
  const bad = new Map();
  for (const p of problems) bad.set(p.text.toLowerCase(), (bad.get(p.text.toLowerCase()) ?? 0) + 1);
  const out = [];
  let last = 0;
  for (const m of draft.matchAll(MARKS)) {
    if (/^https?:/i.test(m[0])) continue;
    out.push(draft.slice(last, m.index));
    const key = m[0].toLowerCase();
    const wrong = (bad.get(key) ?? 0) > 0;
    if (wrong) bad.set(key, bad.get(key) - 1);
    const mark = el("mark", wrong ? "bad" : "good", m[0]);
    mark.title = wrong ? "Not in the facts" : "Found in the facts";
    out.push(mark);
    last = m.index + m[0].length;
  }
  out.push(draft.slice(last));
  $("marked").replaceChildren(...out);
}

function runCheck() {
  const out = $("verdict");
  if (!current) return;
  const draft = $("draft").value;
  if (!draft.trim()) {
    out.replaceChildren(el("p", "idle", "Paste or write a draft, and each number lights up green (in the facts) or red (not in the facts)."));
    $("marked").replaceChildren();
    return;
  }
  const result = checkDraft(draft, current.facts, current.summary);
  markDraft(draft, result.problems);
  if (result.ok) {
    out.replaceChildren(el("p", "pass", "PASS: every number and date in the draft appears in the facts."));
    setStep(Math.max(4, stepDone()));
    return;
  }
  const list = el("ul");
  for (const p of result.problems) list.append(el("li", "", describeProblem(p)));
  out.replaceChildren(el("p", "fail", `FAIL: ${result.problems.length} ${result.problems.length === 1 ? "problem" : "problems"}`), list);
}

function sampleDraft() {
  if (!current) return;
  const { summary, repoName } = current;
  const parts = [`Ship log for ${repoName}: ${summary.commitCount} ${summary.commitCount === 1 ? "commit" : "commits"} over ${summary.activeDays} active ${summary.activeDays === 1 ? "day" : "days"}.`];
  parts.push(`+${summary.additions.toLocaleString("en-US")} / -${summary.deletions.toLocaleString("en-US")} lines across ${summary.filesTouched} files.`);
  if (summary.pullRequestsMerged) parts.push(`${summary.pullRequestsMerged} merged ${summary.pullRequestsMerged === 1 ? "PR" : "PRs"}.`);
  $("draft").value = parts.join(" ");
  runCheck();
  $("draft").focus();
}

let checkTimer;
$("draft").addEventListener("input", () => {
  clearTimeout(checkTimer);
  checkTimer = setTimeout(runCheck, 200);
});
$("check").addEventListener("click", runCheck);
$("sample-draft").addEventListener("click", sampleDraft);

// ---------- copy ----------

async function copyText(btn, text) {
  const was = btn.textContent;
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = "Copied";
  } catch {
    btn.textContent = "Copy failed";
  }
  setTimeout(() => (btn.textContent = was), 1500);
}
$("copy-brief").addEventListener("click", (e) => copyText(e.currentTarget, $("brief").textContent));

// ---------- reading a repo ----------

function stepDone() {
  return [...document.querySelectorAll("[data-step].done")].length;
}

function show(node, on) {
  node.hidden = !on;
}

function render({ facts, summary, angle }, { example }) {
  current = { facts, summary, repoName: facts.repo.fullName.split("/")[1], picked: 0 };
  document.body.dataset.state = "ready";
  $("repo-title").textContent = facts.repo.fullName;
  $("repo-title").href = facts.repo.url;
  $("repo-desc").textContent = facts.repo.description || "";
  show($("example-note"), example);
  $("angle").textContent = angle.angle;
  $("angle-why").textContent = angle.reason;
  renderNumbers(summary);
  renderTimeline(facts);
  renderLog(facts);
  $("brief").textContent = buildBrief(facts, summary, angle);
  const warn = $("warning");
  if (facts.truncated) {
    warn.textContent = `Only the newest ${facts.commits.length} commits were read (${facts.omittedCommits} older ones skipped), so these counts are partial. Pick a later start date for a full count.`;
  }
  show(warn, facts.truncated);
  renderCards(facts, summary, angle);
  $("draft").value = "";
  runCheck();
  setStep(2);
}

async function analyze(repo, since) {
  const button = $("go");
  show($("error"), false);
  document.body.dataset.state = "loading";
  button.disabled = true;
  $("status").textContent = `Reading ${repo} from GitHub...`;
  try {
    const facts = await collectFacts({ repo, since: since || undefined, maxCommits: MAX_COMMITS, tz: $("tz").value.trim() || undefined });
    const summary = summarize(facts);
    render({ facts, summary, angle: pickAngle(facts) }, { example: false });
    $("status").textContent = facts.commits.length ? `Read ${facts.commits.length} ${facts.commits.length === 1 ? "commit" : "commits"} from ${repo}.` : "No commits in that window.";
    $("results").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  } catch (err) {
    document.body.dataset.state = current ? "ready" : "empty";
    $("status").textContent = "";
    const box = $("error");
    box.textContent = err.message.includes("404") ? `Could not find ${repo}. Check the name, and that the repo is public.` : err.message;
    show(box, true);
  } finally {
    button.disabled = false;
  }
}

async function loadExample() {
  try {
    const saved = await (await fetch(EXAMPLE_URL)).json();
    render(saved, { example: true });
    $("status").textContent = "";
  } catch {
    document.body.dataset.state = "empty";
  }
}

function cleanRepo(text) {
  return text.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/, "").replace(/\/$/, "");
}

$("repo-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const repo = cleanRepo($("repo").value);
  $("repo").value = repo;
  analyze(repo, $("since").value);
});

document.querySelectorAll("button[data-repo]").forEach((b) =>
  b.addEventListener("click", () => {
    $("repo").value = b.dataset.repo;
    $("since").value = b.dataset.since;
    analyze(b.dataset.repo, b.dataset.since);
  })
);
document.querySelectorAll("[data-example]").forEach((b) => b.addEventListener("click", loadExample));
$("download").addEventListener("click", downloadCard);

// A shared link can prefill the form: ?repo=Knarf24/trafficflow&since=2026-12-01
const params = new URLSearchParams(location.search);
if (params.get("repo")) $("repo").value = cleanRepo(params.get("repo"));
if (params.get("since")) $("since").value = params.get("since");
loadExample();
