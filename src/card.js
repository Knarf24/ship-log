// Builds the 1200x630 share card. The numbers on it come from the same summary
// the post checker uses, so the picture cannot show a number the post could not.

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const day = (iso) => (iso ? iso.slice(0, 10) : null);
const grouped = (n) => n.toLocaleString("en-US");

// What the card shows, as plain data. Tests run this through the checker.
export function cardModel(facts, summary, angle) {
  const [owner, name] = facts.repo.fullName.split("/");
  const first = day(summary.firstCommitAt);
  const last = day(summary.lastCommitAt);
  return {
    owner,
    name,
    angle: angle.angle,
    tag: angle.tag,
    range: first ? (first === last ? first : `${first} to ${last}`) : "no commits",
    stats: [
      { label: "Commits", value: grouped(summary.commitCount) },
      { label: "Active days", value: grouped(summary.activeDays) },
      { label: "Lines added", value: grouped(summary.additions) },
      { label: "Lines removed", value: grouped(summary.deletions) },
    ],
  };
}

const COLORS = { fix: "#ff8a65", cleanup: "#7aa7ff", feature: "#5fd08a" };

export function cardHtml(model, { footer = "knarf24.github.io/ship-log" } = {}) {
  const long = model.name.length > 22 ? "xlong" : model.name.length > 14 ? "long" : "";
  const stats = model.stats
    .map((s) => `<div class="stat"><div class="num">${esc(s.value)}</div><div class="label">${esc(s.label)}</div></div>`)
    .join("");
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>Ship Log card</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1200px; height: 630px; }
  body { background: radial-gradient(1000px 500px at 85% -10%, #1f2a44 0%, #111317 60%); color: #ececea;
         font-family: system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif; padding: 56px 72px;
         display: flex; flex-direction: column; justify-content: space-between; }
  .top { display: flex; justify-content: space-between; font-size: 26px; color: #a5a5a0; letter-spacing: .08em; text-transform: uppercase; }
  .repo { margin-top: 24px; font-size: 34px; color: #a5a5a0; overflow-wrap: anywhere; }
  .name { font-size: 92px; font-weight: 700; line-height: 1.05; overflow-wrap: anywhere; color: #fff; }
  .name.long { font-size: 72px; } .name.xlong { font-size: 54px; }
  .angle { display: inline-block; margin-top: 22px; padding: 10px 28px; border: 3px solid ${COLORS[model.tag] ?? COLORS.feature};
           color: ${COLORS[model.tag] ?? COLORS.feature}; border-radius: 999px; font-size: 40px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; }
  .stats { display: flex; gap: 20px; }
  .stat { flex: 1; border: 2px solid #2d2f33; background: #191b1e; border-radius: 16px; padding: 18px 24px; }
  .num { font-size: 56px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .label { font-size: 24px; color: #a5a5a0; }
  .foot { display: flex; justify-content: space-between; font-size: 24px; color: #a5a5a0; margin-top: 18px; }
</style></head>
<body>
  <div class="top"><span>Ship Log</span><span>${esc(model.range)}</span></div>
  <div>
    <div class="repo">${esc(model.owner)} /</div>
    <div class="name ${long}">${esc(model.name)}</div>
    <div class="angle">${esc(model.angle)}</div>
  </div>
  <div>
    <div class="stats">${stats}</div>
    <div class="foot"><span>Numbers read from the commits</span><span>${esc(footer)}</span></div>
  </div>
</body></html>`;
}
