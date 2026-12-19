// The cards: eight formats (see formats.js) plus a wide summary, all built from the same checked facts.
// Text that is copied from the repo (commit messages, file names, the repo name)
// sits in <span data-v> so tests can tell it apart from numbers the cards compute.

import { dailyBuckets, biggestCommits, developerType } from "./story.js";
import { localDate } from "./time.js";
import { esc, v, num } from "./html.js";
import { FORMATS } from "./formats.js";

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

// Eight formats to choose from, plus a wide summary for link previews.
export const CARDS = [
  ...FORMATS,
  { id: "summary", file: "summary.png", w: 1200, h: 630, build: summary },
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
