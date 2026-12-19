// The story cards: seven different layouts built from the same checked facts.
// Text that is copied from the repo (commit messages, file names, the repo name)
// sits in <span data-v> so tests can tell it apart from numbers the cards compute.

import { dailyBuckets, biggestCommits, developerType, commitLines } from "./story.js";
import { localDate } from "./time.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const v = (s) => `<span data-v>${esc(s)}</span>`; // verbatim text from outside
const num = (x) => x.toLocaleString("en-US");
const clip = (s, max) => {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).trimEnd()}…`;
};

const ACCENT = { fix: "#c8401c", feature: "#1d6f47", cleanup: "#2652c9" };
const FOOTER = "knarf24.github.io/ship-log";

const CSS = `
*{box-sizing:border-box;margin:0}
html,body{width:var(--w);height:var(--h)}
body{background:#f1eee4;color:#15140f;font-family:Inter,"Helvetica Neue",Arial,system-ui,sans-serif;position:relative;overflow:hidden}
.mono,.mono *{font-family:"JetBrains Mono","SF Mono",ui-monospace,Menlo,Consolas,monospace}
.page{position:absolute;inset:36px;border:3px solid #15140f;display:flex;flex-direction:column;padding:40px 48px}
.top,.bottom{display:flex;justify-content:space-between;font-size:24px;letter-spacing:.14em;text-transform:uppercase;color:#6b675b}
.top{padding-bottom:18px;border-bottom:3px solid #15140f}
.bottom{padding-top:18px;border-top:1px solid #b9b3a0;letter-spacing:.06em;text-transform:none}
.body{flex:1;display:flex;flex-direction:column;justify-content:center;padding:28px 0}
h2{font-size:84px;font-weight:800;letter-spacing:-.03em;line-height:1}
.sub{font-size:30px;color:#6b675b;margin-top:14px}
.stamp{display:inline-block;border:7px solid var(--accent);color:var(--accent);padding:10px 30px;font-weight:900;font-size:60px;letter-spacing:.08em;text-transform:uppercase;transform:rotate(-3deg);transform-origin:left center}
.rule{border-top:1px solid #b9b3a0}
.big{font-weight:800;letter-spacing:-.04em;line-height:1;font-variant-numeric:tabular-nums}
.name{font-weight:800;letter-spacing:-.015em;line-height:1}
.label{font-size:26px;color:#6b675b;letter-spacing:.06em;text-transform:uppercase}
svg text{font-family:"JetBrains Mono","SF Mono",ui-monospace,Menlo,Consolas,monospace}
`;

function frame(model, index, inner, { w = 1080, h = 1350 } = {}) {
  const accent = ACCENT[model.tag] ?? ACCENT.feature;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Ship Log</title>
<style>:root{--w:${w}px;--h:${h}px;--accent:${accent}}${CSS}</style></head>
<body><div class="page">
<div class="top mono"><span>Ship Log</span>${v(index)}</div>
<div class="body">${inner}</div>
<div class="bottom mono">${v(model.fullName)}<span>${v(FOOTER)}</span></div>
</div></body></html>`;
}

export function storyModel(facts, summary, angle) {
  const [owner, name] = facts.repo.fullName.split("/");
  const first = localDate(summary.firstCommitAt, facts.tz);
  const last = localDate(summary.lastCommitAt, facts.tz);
  const { buckets, filled } = dailyBuckets(facts);
  return {
    owner,
    name,
    fullName: facts.repo.fullName,
    angle: angle.angle,
    tag: angle.tag,
    range: first ? (first === last ? first : `${first} to ${last}`) : "no commits",
    facts,
    summary,
    buckets,
    filled,
    big: biggestCommits(facts, 5),
    type: developerType(facts, summary, angle),
  };
}

function cover(m) {
  const size = Math.max(64, Math.min(210, Math.floor(920 / (m.name.length * 0.58))));
  const s = m.summary;
  const cell = (value, label) => `<div style="flex:1;padding:22px 0"><div class="big" style="font-size:124px">${esc(value)}</div><div class="label" style="margin-top:22px">${esc(label)}</div></div>`;
  return frame(m, "1 / 6", `
    <div class="mono" style="font-size:30px;color:#6b675b">${v(m.owner)} /</div>
    <div class="name" style="font-size:${size}px;margin:10px 0 44px;overflow-wrap:anywhere">${v(m.name)}</div>
    <div><span class="stamp">${esc(m.angle)}</span></div>
    <div class="mono" style="font-size:30px;margin:44px 0 28px;color:#6b675b">${esc(m.range)}</div>
    <div class="rule" style="display:flex;gap:40px">${cell(num(s.commitCount), "Commits")}${cell(num(s.activeDays), "Active days")}</div>
    <div class="rule" style="display:flex;gap:40px">${cell(num(s.additions), "Lines added")}${cell(num(s.deletions), "Lines removed")}</div>`);
}

function rhythm(m) {
  const b = m.buckets;
  const W = 900, H = 600, base = 520, top = 70;
  const max = Math.max(1, ...b.map((x) => x.commits));
  const busiest = b.reduce((best, x) => (x.commits > (best?.commits ?? 0) ? x : best), null);
  const gap = b.length > 20 ? 4 : 14;
  const bw = Math.min(150, (W - gap * (b.length - 1)) / b.length);
  const total = b.length * bw + (b.length - 1) * gap;
  const x0 = b.length < 6 ? (W - total) / 2 : 0;
  const bars = b.map((d, i) => {
    const h = d.commits ? Math.max(8, ((base - top) * d.commits) / max) : 0;
    const x = x0 + i * (bw + gap);
    const hot = d.commits === max;
    const label = d.commits ? `<text x="${x + bw / 2}" y="${base - h - 12}" font-size="${bw >= 40 ? 30 : 22}" font-weight="700" text-anchor="middle" fill="#15140f">${d.commits}</text>` : "";
    const rect = d.commits ? `<rect x="${x}" y="${base - h}" width="${bw}" height="${h}" fill="${hot ? "var(--accent)" : "#15140f"}"/>` : `<rect x="${x}" y="${base - 3}" width="${bw}" height="3" fill="#b9b3a0"/>`;
    return rect + label;
  }).join("");
  const dateLabel = (d, x, anchor) => `<text x="${x}" y="${base + 44}" font-size="24" text-anchor="${anchor}" fill="#6b675b">${esc(d)}</text>`;
  const labels = b.length === 0 ? "" : b.length === 1 ? dateLabel(b[0].date, W / 2, "middle") : dateLabel(b[0].date, x0, "start") + dateLabel(b.at(-1).date, x0 + total, "end");
  const note = m.filled ? "" : " Days with no commits are not shown.";
  return frame(m, "2 / 6", `
    <h2>Rhythm</h2><div class="sub">Commits per day.${note}</div>
    <svg viewBox="0 0 ${W} ${H}" width="${W}" style="margin-top:36px"><line x1="0" y1="${base}" x2="${W}" y2="${base}" stroke="#15140f" stroke-width="3"/>${bars}${labels}</svg>
    <div class="sub" style="margin-top:8px;color:#15140f">${busiest ? (b.filter((d) => d.commits === max).length > 1 ? (b.filter((d) => d.commits === max).length === b.filter((d) => d.commits > 0).length ? `Every active day had ${num(max)} ${max === 1 ? "commit" : "commits"}.` : `Busiest days had ${num(max)} ${max === 1 ? "commit" : "commits"}.`) : `Busiest day: ${esc(busiest.date)}, ${num(busiest.commits)} ${busiest.commits === 1 ? "commit" : "commits"}.`) : "No commits in this window."}</div>`);
}

function bars(rows) {
  return rows.map((r) => `
    <div style="margin:0 0 30px">
      <div style="display:flex;justify-content:space-between;gap:24px;font-size:30px;line-height:1.25"><span style="font-weight:600">${r.name}</span><span class="mono" style="white-space:nowrap;color:#6b675b">${r.value}</span></div>
      <div style="height:22px;background:#e2ddcc;margin-top:10px"><div style="height:22px;width:${r.pct}%;background:${r.hot ? "var(--accent)" : "#15140f"}"></div></div>
    </div>`).join("");
}

function biggest(m) {
  const max = Math.max(1, ...m.big.map(commitLines));
  const rows = m.big.map((c, i) => ({
    name: v(clip(c.message, 52)),
    value: `+${num(c.additions)} −${num(c.deletions)}`,
    pct: Math.max(1.5, (100 * c.lines) / max),
    hot: i === 0,
  }));
  return frame(m, "3 / 6", `<h2>Biggest changes</h2><div class="sub" style="margin-bottom:44px">Commits with the most lines changed.</div>${bars(rows)}`);
}

function files(m) {
  const top = m.summary.topFiles;
  const max = Math.max(1, ...top.map((f) => f.commitCount));
  const rows = top.map((f, i) => ({
    name: `<span class="mono">${v(clip(f.file, 34))}</span>`,
    value: `${num(f.commitCount)} ${f.commitCount === 1 ? "commit" : "commits"}`,
    pct: (100 * f.commitCount) / max,
    hot: i === 0,
  }));
  return frame(m, "4 / 6", `<h2>Where the work went</h2><div class="sub" style="margin-bottom:44px">Files touched by the most commits.</div>${bars(rows)}`);
}

function story(m) {
  const list = m.facts.commits.slice(-8);
  const rows = list.map((c, i) => `
    <div style="display:flex;gap:26px;min-height:104px">
      <div class="mono" style="width:190px;font-size:26px;color:#6b675b;padding-top:2px">${esc(localDate(c.date, m.facts.tz))}</div>
      <div style="position:relative;width:26px"><div style="position:absolute;left:11px;top:0;bottom:${i === list.length - 1 ? "70%" : "0"};width:3px;background:#15140f"></div><div style="position:absolute;left:0;top:6px;width:26px;height:26px;border-radius:50%;background:${i === list.length - 1 ? "var(--accent)" : "#15140f"}"></div></div>
      <div style="flex:1"><div style="font-size:30px;font-weight:600;line-height:1.25">${v(clip(c.message, 84))}</div><div class="mono" style="font-size:24px;color:#6b675b;margin-top:6px">+${num(c.additions)} −${num(c.deletions)}</div></div>
    </div>`).join("");
  return frame(m, "5 / 6", `<h2>The story</h2><div class="sub" style="margin-bottom:36px">What happened, oldest first.</div>${rows}`);
}

function type(m) {
  const t = m.type;
  return frame(m, "6 / 6", `
    <div class="label">Developer type</div>
    <div class="big" style="font-size:150px;margin:18px 0 28px;line-height:.95">${esc(t.name)}</div>
    <div style="font-size:40px;line-height:1.3;margin-bottom:52px">${esc(t.blurb)}</div>
    <div class="rule" style="padding-top:28px">${t.evidence.map((e) => `<div class="mono" style="font-size:28px;margin-bottom:16px;line-height:1.35">${esc(e)}</div>`).join("")}</div>
    <div style="margin-top:44px"><span class="stamp" style="font-size:40px">${esc(m.angle)}</span></div>`);
}

function summary(m) {
  const s = m.summary;
  const b = m.buckets;
  const max = Math.max(1, ...b.map((x) => x.commits));
  const bw = Math.min(46, 520 / Math.max(1, b.length));
  const sparkY = b.map((d) => d.commits ? Math.max(6, (84 * d.commits) / max) : 0);
  const sparkSvg = b.map((d, i) => `<rect x="${i * (bw + 6)}" y="${90 - (sparkY[i] || 3)}" width="${bw}" height="${sparkY[i] || 3}" fill="${d.commits ? "#15140f" : "#b9b3a0"}"/>`).join("");
  const cell = (value, label) => `<div style="flex:1 1 42%;padding:6px 0 14px"><div class="big" style="font-size:62px">${esc(value)}</div><div class="label" style="font-size:22px;margin-top:8px">${esc(label)}</div></div>`;
  return frame(m, "summary", `
    <div style="display:flex;gap:56px;align-items:center">
      <div style="flex:1.1">
        <div class="mono" style="font-size:24px;color:#6b675b">${v(m.owner)} /</div>
        <div class="name" style="font-size:${Math.max(48, Math.min(96, Math.floor(480 / (m.name.length * 0.58))))}px;margin:6px 0 22px;overflow-wrap:anywhere">${v(m.name)}</div>
        <span class="stamp" style="font-size:36px;border-width:5px;padding:6px 20px">${esc(m.angle)}</span>
        <div class="mono" style="font-size:22px;color:#6b675b;margin-top:22px">${esc(m.range)}</div>
        <svg viewBox="0 0 ${Math.max(1, b.length) * (bw + 6)} 92" width="${Math.min(420, Math.max(1, b.length) * (bw + 6))}" style="margin-top:18px">${sparkSvg}</svg>
      </div>
      <div style="flex:1;display:flex;flex-wrap:wrap;gap:0 36px">${cell(num(s.commitCount), "Commits")}${cell(num(s.activeDays), "Active days")}${cell(num(s.additions), "Lines added")}${cell(num(s.deletions), "Lines removed")}</div>
    </div>`, { w: 1200, h: 630 }).replace("padding:40px 48px", "padding:22px 40px").replace("inset:36px", "inset:20px");
}

export const CARDS = [
  { id: "cover", file: "1-cover.png", w: 1080, h: 1350, build: cover },
  { id: "rhythm", file: "2-rhythm.png", w: 1080, h: 1350, build: rhythm },
  { id: "biggest", file: "3-biggest-changes.png", w: 1080, h: 1350, build: biggest },
  { id: "files", file: "4-where-the-work-went.png", w: 1080, h: 1350, build: files },
  { id: "story", file: "5-the-story.png", w: 1080, h: 1350, build: story },
  { id: "type", file: "6-developer-type.png", w: 1080, h: 1350, build: type },
  { id: "summary", file: "7-summary.png", w: 1200, h: 630, build: summary },
];

export const buildCards = (model) => CARDS.map((c) => ({ ...c, html: c.build(model) }));

// The text a reader sees, minus copied-in text and styling. Tests run this through the checker.
export function visibleText(html) {
  return html
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<title>[\s\S]*?<\/title>/g, " ")
    .replace(/<span data-v>[\s\S]*?<\/span>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, " ");
}
