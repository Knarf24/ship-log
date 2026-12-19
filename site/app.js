import { collectFacts } from "./src/facts.js";
import { summarize } from "./src/summary.js";
import { pickAngle } from "./src/angle.js";
import { buildBrief } from "./src/brief.js";
import { checkDraft, describeProblem } from "./src/check.js";

const MAX_COMMITS = 30;
const $ = (id) => document.getElementById(id);
let current = null; // { facts, summary }

function cleanRepo(text) {
  return text.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/, "").replace(/\/$/, "");
}

function show(el, on) {
  el.hidden = !on;
}

function renderNumbers(summary) {
  const items = [
    ["Commits", summary.commitCount],
    ["Active days", summary.activeDays],
    ["Lines added", summary.additions.toLocaleString("en-US")],
    ["Lines removed", summary.deletions.toLocaleString("en-US")],
    ["Files touched", summary.filesTouched],
    ["Merged PRs", summary.pullRequestsMerged],
  ];
  const dl = $("numbers");
  dl.replaceChildren(
    ...items.map(([label, value]) => {
      const box = document.createElement("div");
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = label;
      dd.textContent = String(value);
      box.append(dt, dd);
      return box;
    })
  );
}

async function analyze(repo, since) {
  const button = $("go");
  show($("error"), false);
  show($("results"), false);
  show($("checker"), false);
  $("verdict").replaceChildren();
  button.disabled = true;
  $("status").textContent = "Reading the repo from GitHub...";
  try {
    const facts = await collectFacts({ repo, since: since || undefined, maxCommits: MAX_COMMITS });
    const summary = summarize(facts);
    const angle = pickAngle(facts);
    current = { facts, summary };

    $("angle").textContent = angle.angle;
    $("angle-why").textContent = `(${angle.reason})`;
    renderNumbers(summary);
    $("brief").textContent = buildBrief(facts, summary, angle);
    const warn = $("warning");
    if (facts.truncated) {
      warn.textContent = `Only the newest ${facts.commits.length} commits were read (${facts.omittedCommits} older ones skipped), so these counts are partial. Pick a later start date for a full count.`;
    }
    show(warn, facts.truncated);
    show($("results"), true);
    show($("checker"), true);
    $("status").textContent = facts.commits.length ? "" : "No commits in that window.";
  } catch (err) {
    current = null;
    $("status").textContent = "";
    const box = $("error");
    box.textContent = err.message.includes("404") ? `Could not find ${repo}. Check the name, and that the repo is public.` : err.message;
    show(box, true);
  } finally {
    button.disabled = false;
  }
}

$("repo-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const repo = cleanRepo($("repo").value);
  $("repo").value = repo;
  analyze(repo, $("since").value);
});

document.querySelectorAll("button.link").forEach((b) =>
  b.addEventListener("click", () => {
    $("repo").value = b.dataset.repo;
    $("since").value = b.dataset.since;
    analyze(b.dataset.repo, b.dataset.since);
  })
);

$("check").addEventListener("click", () => {
  const out = $("verdict");
  if (!current) return;
  const draft = $("draft").value;
  if (!draft.trim()) {
    out.textContent = "Paste a draft first.";
    return;
  }
  const result = checkDraft(draft, current.facts, current.summary);
  const head = document.createElement("p");
  if (result.ok) {
    head.className = "pass";
    head.textContent = "PASS: every number and date in the draft appears in the facts.";
    out.replaceChildren(head);
    return;
  }
  head.className = "fail";
  head.textContent = "FAIL:";
  const list = document.createElement("ul");
  for (const p of result.problems) {
    const li = document.createElement("li");
    li.textContent = describeProblem(p);
    list.append(li);
  }
  out.replaceChildren(head, list);
});

// A shared link can prefill the form: ?repo=Knarf24/trafficflow&since=2026-12-01
const params = new URLSearchParams(location.search);
if (params.get("repo")) $("repo").value = cleanRepo(params.get("repo"));
if (params.get("since")) $("since").value = params.get("since");
