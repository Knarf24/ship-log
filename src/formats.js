// Eight card formats, each a different way to show the same checked facts.
// All are 1080x1350. Copied-in text goes through v() so tests can skip it.

import { esc, v, num, clip, plural } from "./html.js";
import { allDays, commitLines } from "./story.js";

const FOOT = "knarf24.github.io/ship-log";
const MONO = `"Geist Mono","JetBrains Mono","SF Mono",ui-monospace,Menlo,"DejaVu Sans Mono",monospace`;
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const ACCENT = { fix: "#e8624e", feature: "#3fcf7a", cleanup: "#5b8cff" };

const page = (title, css, body) => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>:root{--w:1080px;--h:1350px}*{box-sizing:border-box;margin:0}html,body{width:1080px;height:1350px}body{overflow:hidden;position:relative;font-family:Inter,"Helvetica Neue",Arial,sans-serif}.mono{font-family:${MONO}}.anton{font-family:Anton,Impact,"Arial Narrow",sans-serif;font-weight:400;text-transform:uppercase}${css}</style></head><body>${body}</body></html>`;

const dates = (m) => {
  const first = m.range.slice(0, 10);
  const last = m.range.slice(-10);
  return { first, last, fm: MONTHS[+first.slice(5, 7) - 1] ?? "", lm: MONTHS[+last.slice(5, 7) - 1] ?? "" };
};
const busiest = (m) => m.buckets.reduce((b, x) => (x.commits > (b?.commits ?? 0) ? x : b), null);

// Bars whose width follows the commits of each day, like a barcode.
function barcode(m, w, h, color) {
  const b = m.buckets.length ? m.buckets : [];
  const units = b.map((d) => (d.commits ? 3 + Math.min(4, d.commits) * 2 : 1));
  const gap = 2;
  const total = units.reduce((s, u) => s + u + gap, 0) || 1;
  let x = 0;
  const rects = b.map((d, i) => {
    const r = `<rect x="${x}" y="0" width="${units[i]}" height="${h}" fill="${color}" opacity="${d.commits ? 1 : 0.35}"/>`;
    x += units[i] + gap;
    return r;
  }).join("");
  return `<svg viewBox="0 0 ${total} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" style="display:block">${rects}</svg>`;
}

// 1. Terminal: the FRANK.OS look.
function terminal(m) {
  const s = m.summary;
  const d = dates(m);
  const prompt = (cmd) => `<div style="margin:24px 0 12px;font-weight:600"><span style="color:#65e783">${v(m.owner.toLowerCase())}@ship-log</span> <span style="color:#8c99a8">~ %</span> ${cmd}</div>`;
  const row = (k, val, color = "#f0f4f8") => `<div style="display:grid;grid-template-columns:330px 1fr;padding:3px 0"><span style="color:#9ba8b6">${k}</span><span style="color:${color};font-weight:700">${val}</span></div>`;
  const b = m.buckets, max = Math.max(1, ...b.map((x) => x.commits));
  const bw = Math.min(46, Math.floor(860 / Math.max(1, b.length)) - 6);
  const bars = b.map((x, i) => {
    const h = x.commits ? Math.max(10, (84 * x.commits) / max) : 3;
    return `<rect x="${i * (bw + 6)}" y="${92 - h}" width="${bw}" height="${h}" fill="${x.commits === max ? "#9dffb0" : x.commits ? "#3fb860" : "#2a343d"}"/>`;
  }).join("");
  const size = Math.max(56, Math.min(100, Math.floor(880 / (m.name.length * 0.62))));
  const t = m.type;
  return page("Ship Log terminal", `body{background:#090c10;color:#d7dde5;font-family:${MONO}}
.win{position:absolute;inset:44px;border:1px solid #35404a;border-radius:16px;background:#080b0e;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,.5)}
.bar{height:62px;display:flex;align-items:center;justify-content:space-between;padding:0 24px;border-bottom:1px solid #27313a;background:linear-gradient(#171d24,#10151b);font-size:24px;color:#e7edf4}
.dots{display:flex;gap:10px}.dots i{width:17px;height:17px;border-radius:50%;background:#ef6262}.dots i:nth-child(2){background:#f3c34d}.dots i:nth-child(3){background:#45d66a}
.in{padding:0 44px;font-size:28px;line-height:1.42}
@keyframes b{50%{opacity:0}}`, `<div class="win"><div class="bar"><div class="dots"><i></i><i></i><i></i></div><span style="font-weight:700">ship-log: ${v(clip(m.name, 22))}</span><span style="color:#71e58b">${m.name.length > 22 ? "" : v(FOOT)}</span></div>
<div class="in">
${prompt(`shiplog open ${v(m.name)}`)}
<div style="font-size:${size}px;font-weight:800;letter-spacing:-.03em;color:#f0f4f8;line-height:1.05;overflow-wrap:anywhere">${v(m.name)}<span style="color:#65e783">_</span></div>
<div style="color:#8c99a8;margin-top:10px">${esc(d.first)} to ${esc(d.last)}</div>
${prompt("shiplog stats")}
<div style="border:1px solid #46515c;border-radius:6px;padding:14px 22px">
${row("commits", num(s.commitCount))}${row("active days", num(s.activeDays))}${row("lines added", `+${num(s.additions)}`, "#65e783")}${row("lines removed", `-${num(s.deletions)}`, "#ff8888")}${row("files touched", num(s.filesTouched))}</div>
${prompt("shiplog rhythm")}
<svg viewBox="0 0 ${Math.max(1, b.length) * (bw + 6)} 96" width="${Math.min(940, Math.max(1, b.length) * (bw + 6))}" height="96">${bars}</svg>
${prompt("whoami")}
<div style="color:#65e783;font-weight:800;font-size:42px">${esc(t.name)}</div>
<div style="color:#c5ced8;margin-top:4px">${esc(t.blurb)}</div>
${t.evidence.map((e) => `<div style="color:#8c99a8;font-size:23px;margin-top:4px">${esc(e)}</div>`).join("")}
<div style="margin-top:24px;font-weight:600"><span style="color:#65e783">${v(m.owner.toLowerCase())}@ship-log</span> <span style="color:#8c99a8">~ %</span> <span style="display:inline-block;width:15px;height:28px;background:#70e68a;vertical-align:-5px;animation:b 1s steps(1) infinite"></span></div>
</div></div>`);
}

// 2. Tape sleeve: a white sleeve with stripes and ledger lines.
function tape(m) {
  const s = m.summary, a = ACCENT[m.tag] ?? ACCENT.feature, t = m.type;
  const row = (k, val) => `<div style="display:flex;align-items:baseline;gap:14px;font-size:30px;margin:20px 0"><span style="color:#444">${k}</span><span style="flex:1;border-bottom:3px dotted #bbb;transform:translateY(-6px)"></span><span style="font-weight:800">${val}</span></div>`;
  const size = Math.max(60, Math.min(130, Math.floor(880 / (t.name.length * 0.5))));
  return page("Ship Log tape sleeve", `body{background:#3f78b8}
.out{position:absolute;inset:56px;background:#4a86c9;border-radius:34px;padding:36px}
.sleeve{background:#fff;border:6px solid #15140f;border-radius:26px;height:100%;padding:0 0 30px;overflow:hidden;position:relative}
.str{height:12px}`, `<div class="out"><div style="display:flex;justify-content:space-between;color:#fff;font-weight:800;font-size:34px;margin-bottom:26px"><span>Ship Log <span style="opacity:.6">|</span> build log</span><span class="mono" style="font-size:22px;align-self:center">${v(clip(m.fullName, 30))}</span></div>
<div class="sleeve" style="height:1060px"><div class="str" style="background:#d9f56b"></div><div class="str" style="background:#f6a6c9"></div><div class="str" style="background:#74d3e8"></div>
<div style="padding:44px 48px 0"><div style="font-size:26px;letter-spacing:.14em;color:#777;text-transform:uppercase">Repository</div>
<div style="font-size:${Math.max(46, Math.min(76, Math.floor(880 / (m.name.length * 0.56))))}px;font-weight:800;letter-spacing:-.03em;line-height:1;margin:8px 0 30px;overflow-wrap:anywhere">${v(m.name)}</div>
<div class="anton" style="font-size:${size}px;color:#2f5da8;line-height:1.02">${esc(t.name)}</div>
<div style="font-size:30px;font-weight:600;margin:12px 0 36px">${esc(t.blurb)}</div>
${row("Commits", num(s.commitCount))}${row("Active days", num(s.activeDays))}${row("Lines added", num(s.additions))}${row("Lines removed", num(s.deletions))}${row("Files touched", num(s.filesTouched))}${busiest(m) ? row("Busiest day", esc(busiest(m).date)) : ""}${m.big[0] ? row("Biggest change", `${num(m.big[0].lines)} lines`) : ""}
<div style="margin-top:40px">${barcode(m, "100%", 120, "#15140f")}<div class="mono" style="display:flex;justify-content:space-between;font-size:20px;color:#666;margin-top:8px"><span>${esc(dates(m).first)}</span><span>Your repo, day by day</span><span>${esc(dates(m).last)}</span></div></div></div></div>
<div style="text-align:center;color:#fff;font-weight:700;font-size:28px;margin-top:30px">Ship yours at ${v(FOOT)}</div></div>`.replace("--a", a));
}

// 3. Holo trading card.
function holo(m) {
  const s = m.summary, t = m.type, a = ACCENT[m.tag] ?? ACCENT.feature;
  const box = (val, label, c) => `<div style="flex:1;border:4px solid ${c};border-radius:16px;padding:22px 0 16px;text-align:center"><div class="anton" style="font-size:78px;color:${c};line-height:1">${num(val)}</div><div style="font-size:22px;color:#c9c6e8;margin-top:10px">${label}</div></div>`;
  const size = Math.max(60, Math.min(120, Math.floor(700 / (m.name.length * 0.56))));
  const dayBlocks = allDays({ commits: m.facts.commits, tz: m.facts.tz }, 84).days;
  const hcols = Math.min(14, Math.max(8, Math.ceil(Math.sqrt(dayBlocks.length * 2.2))));
  const cells = dayBlocks.map((d) => `<i style="background:${d.commits ? a : "rgba(255,255,255,.12)"}"></i>`).join("");
  return page("Ship Log trading card", `body{background:#4a3fe6}
.card{position:absolute;left:150px;top:90px;width:780px;height:1170px;border-radius:42px;padding:14px;background:linear-gradient(135deg,#ff7ac8,#7fd8ff 40%,#d7ff6a 75%,#ffd36a)}
.inner{height:100%;border-radius:30px;background:#16142a;padding:38px 38px 30px;color:#fff;display:flex;flex-direction:column}
.grid i{aspect-ratio:1;border-radius:8px;display:block}`, `<div class="card"><div class="inner">
<div style="display:flex;justify-content:space-between;align-items:baseline"><div style="font-size:${size}px;font-weight:800;letter-spacing:-.03em;line-height:1;overflow-wrap:anywhere">${v(m.name)}</div></div>
<div class="mono" style="color:#9d9bc2;font-size:24px;margin-top:8px">${v(m.owner)}</div>
<div style="flex:1;margin:28px 0 0;border-radius:22px;border:5px solid transparent;background:linear-gradient(#251f4d,#251f4d) padding-box,linear-gradient(135deg,#ff7ac8,#7fd8ff,#d7ff6a) border-box;padding:28px 30px 26px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between">
<div class="grid" style="display:grid;grid-template-columns:repeat(${hcols},1fr);gap:10px;align-content:start">${cells}</div>
<div style="display:flex;align-items:flex-end;justify-content:space-between"><div class="anton" style="font-size:170px;line-height:.9;color:#fff">${num(s.commitCount)}</div><div style="font-size:30px;font-weight:700;color:#d7ff6a;padding-bottom:8px">${s.commitCount === 1 ? "commit" : "commits"}</div></div></div>
<div style="align-self:center;margin:-22px 0 0;background:#16142a;border:4px solid #7fd8ff;border-radius:12px;padding:6px 26px;font-weight:800;letter-spacing:.14em;font-size:26px;z-index:1">${esc(m.angle.toUpperCase())}</div>
<div style="text-align:center;font-weight:800;font-size:44px;color:#d7ff6a;margin:18px 0 22px">${esc(t.name)}</div>
<div style="display:flex;gap:18px">${box(s.commitCount, "Commits", "#ff7ac8")}${box(s.additions, "Lines added", "#7fd8ff")}${box(s.activeDays, "Active days", "#ffd36a")}</div>
<div style="display:flex;justify-content:space-between;margin-top:26px;font-size:22px;color:#9d9bc2"><span>${esc(dates(m).first)} to ${esc(dates(m).last)}</span><span>${v(FOOT)}</span></div></div></div>`);
}

// 4. Arcade high score. The pixel digits are drawn, so no special font is needed.
const GLYPH = {
  0: ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  3: ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  6: ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  8: ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  9: ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ",": ["000", "000", "000", "000", "000", "010", "100"],
};
function pixels(text, cell, colors) {
  let x = 0;
  const rects = [];
  [...text].forEach((ch, i) => {
    const g = GLYPH[ch];
    if (!g) return;
    g.forEach((row, y) => [...row].forEach((bit, dx) => bit === "1" && rects.push(`<rect x="${(x + dx) * cell}" y="${y * cell}" width="${cell - 2}" height="${cell - 2}" fill="${colors[i % colors.length]}"/>`)));
    x += g[0].length + 1;
  });
  return `<svg width="${x * cell}" height="${7 * cell}" viewBox="0 0 ${x * cell} ${7 * cell}">${rects.join("")}</svg>`;
}
function arcade(m) {
  const s = m.summary, t = m.type, b = busiest(m);
  const rows = [
    ["I", "COMMITS", num(s.commitCount), "#ffd23f"],
    ["II", "ACTIVE DAYS", num(s.activeDays), "#ff7ac8"],
    ["III", "LINES ADDED", num(s.additions), "#7dff7a"],
    ["IV", "LINES REMOVED", num(s.deletions), "#ff6b5e"],
    ["V", "FILES TOUCHED", num(s.filesTouched), "#6ee7ff"],
    ["VI", "BEST DAY", b ? `${num(b.commits)} ${b.commits === 1 ? "COMMIT" : "COMMITS"}` : "NONE", "#ffd23f"],
  ].map(([r, k, val, c]) => `<div style="display:flex;justify-content:space-between;padding:15px 0;font-size:34px;color:${c}"><span style="color:#ffd23f;width:110px">${v(r)}</span><span style="flex:1;color:#fff">${k}</span><span>${esc(val)}</span></div>`).join("");
  const nameSize = Math.max(34, Math.min(80, Math.floor(820 / (m.name.length * 0.7))));
  return page("Ship Log arcade", `body{background:#07070d;color:#fff}
.scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 2px,transparent 2px 6px);pointer-events:none}
.box{position:absolute;inset:70px 70px;border:6px solid #2d2b55;border-radius:36px;padding:56px 64px;background:#0d0d1c}`, `<div class="box mono" style="font-weight:700">
<div style="text-align:center;color:#ff6b5e;font-size:54px;letter-spacing:.2em;font-weight:900">HIGH SCORE</div>
<div style="display:flex;justify-content:center;margin:26px 0 12px">${pixels(num(s.commitCount), Math.min(36, Math.floor(820 / (num(s.commitCount).length * 6))), ["#ffd23f", "#ff9f3f"])}</div>
<div style="text-align:center;color:#9d9bc2;font-size:26px;letter-spacing:.2em">${s.commitCount === 1 ? "COMMIT" : "COMMITS"}</div>
<div style="text-align:center;margin-top:60px;color:#6ee7ff;font-size:${nameSize}px;font-weight:900;letter-spacing:.04em;overflow-wrap:anywhere">${v(m.name.toUpperCase())}</div>
<div style="text-align:center;color:#7dff7a;font-size:32px;letter-spacing:.14em;margin-top:12px">${esc(t.name.toUpperCase())}</div>
<div style="margin-top:48px;border-top:3px dashed #2d2b55;border-bottom:3px dashed #2d2b55;padding:14px 0">${rows}</div>
<div style="text-align:center;margin-top:44px;color:#ff6b5e;font-size:28px;letter-spacing:.12em">INSERT COIN: ${v(FOOT.toUpperCase())}</div></div><div class="scan"></div>`);
}

// 5. Boarding pass.
function boarding(m) {
  const s = m.summary, d = dates(m), b = busiest(m), t = m.type;
  const f = (k, val) => `<div><div style="font-size:19px;letter-spacing:.12em;color:#888;text-transform:uppercase">${k}</div><div style="font-size:36px;font-weight:800;margin-top:6px">${val}</div></div>`;
  return page("Ship Log boarding pass", `body{background:#e8624e}
.pass{position:absolute;left:90px;top:100px;width:900px;background:#fff;border-radius:30px;overflow:hidden;box-shadow:0 30px 60px rgba(0,0,0,.25)}
.hd{background:#16142a;color:#fff;display:flex;justify-content:space-between;padding:30px 44px;font-weight:800;font-size:30px;letter-spacing:.06em}`, `<div style="position:absolute;left:0;right:0;top:34px;text-align:center;color:#fff;font-weight:800;font-size:28px;letter-spacing:.14em">NOW BOARDING</div>
<div class="pass"><div class="hd"><span>SHIP LOG</span><span style="color:#ffd36a;font-size:24px">BUILD FLIGHT</span></div>
<div style="padding:44px 52px 0"><div style="display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:20px;letter-spacing:.12em;color:#888">PASSENGER</div><div style="font-size:48px;font-weight:800;letter-spacing:-.02em;overflow-wrap:anywhere;max-width:700px">${v(m.owner)}</div><div class="mono" style="font-size:26px;color:#666;margin-top:6px">${v(m.name)}</div></div></div>
<div style="display:flex;justify-content:space-between;align-items:center;margin:40px 0 8px"><div><div style="font-size:20px;letter-spacing:.12em;color:#888">FROM</div><div class="anton" style="font-size:150px;line-height:1">${d.fm}</div><div class="mono" style="font-size:24px;color:#666">${esc(d.first)}</div></div>
<svg width="190" height="40" viewBox="0 0 190 40"><line x1="4" y1="20" x2="170" y2="20" stroke="#e8624e" stroke-width="5"/><path d="M150 4 L176 20 L150 36" fill="none" stroke="#e8624e" stroke-width="5"/></svg>
<div style="text-align:right"><div style="font-size:20px;letter-spacing:.12em;color:#888">TO</div><div class="anton" style="font-size:150px;line-height:1">${d.lm}</div><div class="mono" style="font-size:24px;color:#666">${esc(d.last)}</div></div></div>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:20px;margin-top:38px">${f("Commits", num(s.commitCount))}${f("Active days", num(s.activeDays))}${f("Class", esc(m.angle))}${f("Miles", num(s.additions))}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:24px">${f("Gate", b ? esc(b.date) : "none")}${f("Files", num(s.filesTouched))}</div>
<div style="color:#e8624e;font-weight:800;font-size:40px;margin-top:34px">${esc(t.name)}</div><div style="font-size:26px;color:#555;margin-top:4px">${esc(t.blurb)}</div></div>
<div style="position:relative;margin-top:30px;border-top:4px dotted #bbb"><i style="position:absolute;left:-18px;top:-18px;width:34px;height:34px;border-radius:50%;background:#e8624e"></i><i style="position:absolute;right:-18px;top:-18px;width:34px;height:34px;border-radius:50%;background:#e8624e"></i></div>
<div style="padding:28px 52px 26px">${barcode(m, 796, 100, "#16142a")}<div class="mono" style="font-size:20px;color:#666;margin-top:10px;letter-spacing:.08em">BOARDING ALL PROJECT LONG, DAY BY DAY</div></div></div>
<div style="position:absolute;left:0;right:0;bottom:44px;text-align:center;color:#fff;font-weight:700;font-size:26px">Ship yours at ${v(FOOT)}</div>`);
}

// 6. Receipt.
function receipt(m) {
  const s = m.summary, d = dates(m), t = m.type;
  const line = (k, val) => `<div style="display:flex;justify-content:space-between;padding:13px 0"><span>${k}</span><span>${val}</span></div>`;
  const items = [
    line("COMMITS", num(s.commitCount)),
    line("ACTIVE DAYS", num(s.activeDays)),
    line("LINES ADDED", num(s.additions)),
    line("LINES REMOVED", num(s.deletions)),
    line("FILES TOUCHED", num(s.filesTouched)),
    s.pullRequestsMerged ? line("PULL REQUESTS MERGED", num(s.pullRequestsMerged)) : "",
    s.releaseCount ? line("RELEASES", num(s.releaseCount)) : "",
  ].join("");
  return page("Ship Log receipt", `body{background:#d6f550}
.r{position:absolute;left:130px;top:50px;width:820px;background:#fffef8;padding:70px 56px 80px;font-size:31px;color:#15140f;
clip-path:polygon(0 12px,2% 0,4% 12px,6% 0,8% 12px,10% 0,12% 12px,14% 0,16% 12px,18% 0,20% 12px,22% 0,24% 12px,26% 0,28% 12px,30% 0,32% 12px,34% 0,36% 12px,38% 0,40% 12px,42% 0,44% 12px,46% 0,48% 12px,50% 0,52% 12px,54% 0,56% 12px,58% 0,60% 12px,62% 0,64% 12px,66% 0,68% 12px,70% 0,72% 12px,74% 0,76% 12px,78% 0,80% 12px,82% 0,84% 12px,86% 0,88% 12px,90% 0,92% 12px,94% 0,96% 12px,98% 0,100% 12px,100% calc(100% - 12px),98% 100%,96% calc(100% - 12px),94% 100%,92% calc(100% - 12px),90% 100%,88% calc(100% - 12px),86% 100%,84% calc(100% - 12px),82% 100%,80% calc(100% - 12px),78% 100%,76% calc(100% - 12px),74% 100%,72% calc(100% - 12px),70% 100%,68% calc(100% - 12px),66% 100%,64% calc(100% - 12px),62% 100%,60% calc(100% - 12px),58% 100%,56% calc(100% - 12px),54% 100%,52% calc(100% - 12px),50% 100%,48% calc(100% - 12px),46% 100%,44% calc(100% - 12px),42% 100%,40% calc(100% - 12px),38% 100%,36% calc(100% - 12px),34% 100%,32% calc(100% - 12px),30% 100%,28% calc(100% - 12px),26% 100%,24% calc(100% - 12px),22% 100%,20% calc(100% - 12px),18% 100%,16% calc(100% - 12px),14% 100%,12% calc(100% - 12px),10% 100%,8% calc(100% - 12px),6% 100%,4% calc(100% - 12px),2% 100%,0 calc(100% - 12px))}
.dash{border-top:3px dashed #15140f;margin:22px 0}`, `<div class="r mono"><div style="text-align:center;font-size:56px;font-weight:900;letter-spacing:.08em">SHIP LOG</div>
<div style="text-align:center;font-size:23px;margin-top:8px;color:#555">STORE: ${v(m.fullName)}</div><div style="text-align:center;font-size:23px;color:#555">OPEN ${esc(d.first)} TO ${esc(d.last)}</div>
<div class="dash"></div>${items}<div class="dash"></div>
<div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font-size:34px;font-weight:900">TOTAL</span><span style="font-size:76px;font-weight:900;letter-spacing:-.03em">${num(s.additions + s.deletions)}</span></div><div style="text-align:right;font-size:22px;color:#555">LINES CHANGED</div>
<div style="text-align:center;font-size:30px;font-weight:900;margin-top:46px">YOU ARE: ${esc(t.name.toUpperCase())}</div><div style="text-align:center;font-size:22px;color:#555;margin-top:6px">${esc(t.blurb.toUpperCase())}</div>
<div style="margin-top:40px;display:flex;justify-content:center">${barcode(m, 680, 130, "#15140f")}</div>
<div style="text-align:center;font-size:24px;font-weight:900;margin-top:16px;letter-spacing:.08em">THANK YOU FOR SHIPPING</div><div style="text-align:center;font-size:19px;color:#555;margin-top:4px">NO REFUNDS ON MERGED CODE</div></div>
<div style="position:absolute;left:0;right:0;bottom:30px;text-align:center;font-weight:800;font-size:24px">Ship yours at ${v(FOOT)}</div>`);
}

// 7. Magazine cover. The biggest change is the cover story.
function magazine(m) {
  const s = m.summary, d = dates(m), big = m.big[0], t = m.type;
  const days = allDays({ commits: m.facts.commits, tz: m.facts.tz }, 84).days;
  const cols = days.length > 40 ? 14 : 8;
  const cells = days.map((x) => `<i style="background:rgba(255,255,255,${x.commits ? 0.34 : 0.08})"></i>`).join("");
  const nameSize = Math.max(60, Math.min(110, Math.floor(900 / (m.name.length * 0.62))));
  return page("Ship Log magazine", `body{background:linear-gradient(160deg,#4b3a9e,#241a55);color:#fff}
.col{position:absolute;inset:40px 60px 56px;display:flex;flex-direction:column}
.g{display:grid;grid-template-columns:repeat(${cols},1fr);gap:10px;align-content:start;margin-top:26px}.g i{aspect-ratio:1;border-radius:7px;display:block}`, `<div class="col">
<div class="anton" style="font-size:210px;line-height:1;color:#ff6b4a;letter-spacing:-.02em;text-align:center">SHIP LOG</div>
<div style="display:flex;justify-content:space-between;font-weight:800;font-size:23px;letter-spacing:.14em;margin-top:4px"><span>THE BUILD ISSUE</span><span>REPO OF THE WEEK</span></div>
<div class="g">${cells}</div>
<div style="margin-top:34px"><div style="color:#ffd36a;font-weight:800;font-size:23px;letter-spacing:.14em">COVER STORY</div>
<div style="font-weight:800;font-size:52px;letter-spacing:-.02em;line-height:1.08;margin-top:8px">${big ? v(clip(big.message, 66)) : "A quiet window"}</div>
<div style="color:#ffd36a;font-weight:700;font-size:27px;margin-top:8px">${big ? `${num(big.lines)} lines changed in one commit.` : ""}</div></div>
<div style="flex:1"></div>
<div style="display:flex;align-items:flex-end;gap:26px"><div class="anton" style="font-size:140px;line-height:.9;color:#ffd36a">${num(s.commitCount)}</div><div style="font-weight:700;font-size:30px;padding-bottom:8px;line-height:1.2">${s.commitCount === 1 ? "commit" : "commits"}.<br>${esc(t.name)}.</div></div>
<div style="font-weight:800;font-size:${nameSize}px;letter-spacing:-.03em;line-height:1;margin-top:18px;overflow-wrap:anywhere">${v(m.name.toUpperCase())}</div>
<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:16px"><div style="color:#d9d4ff;font-size:24px;font-weight:600;line-height:1.4">${v(m.owner)} · ${plural(s.activeDays, "active day", "active days")} · ${esc(m.angle)}<br><span style="color:#ffd36a">Ship yours at ${v(FOOT)}</span></div><div style="background:#fff;padding:8px 10px">${barcode(m, 150, 56, "#15140f")}<div class="mono" style="font-size:12px;color:#15140f;text-align:center">${esc(d.lm)}</div></div></div></div>`);
}

// 8. Heatmap poster: one square per day.
function heatmap(m) {
  const s = m.summary, t = m.type;
  const { days, trimmed } = allDays({ commits: m.facts.commits, tz: m.facts.tz });
  const n = Math.max(1, days.length);
  const cols = Math.min(53, Math.max(5, Math.ceil(Math.sqrt(n * 0.95))));
  const rows = Math.ceil(n / cols);
  const gap = 8;
  const cell = Math.min(150, Math.floor((920 - gap * (cols - 1)) / cols), Math.floor((700 - gap * (rows - 1)) / rows));
  const max = Math.max(1, ...days.map((d) => d.commits));
  const shade = (c) => (c === 0 ? "#2a3b35" : ["#4f7d3a", "#7fb23a", "#b4e04a", "#e6ff6b"][Math.min(3, Math.ceil((4 * c) / max) - 1)]);
  const grid = days.map((d) => `<i style="background:${shade(d.commits)}"></i>`).join("");
  const size = Math.max(60, Math.min(110, Math.floor(900 / (m.name.length * 0.6))));
  return page("Ship Log heatmap", `body{background:#1b2a26}
.hm{position:absolute;left:80px;top:90px;width:920px;height:710px;align-content:center;display:grid;grid-template-columns:repeat(${cols},${cell}px);gap:${gap}px;justify-content:start}.hm i{width:${cell}px;height:${cell}px;border-radius:${Math.max(3, Math.floor(cell / 8))}px;display:block}`, `<div class="hm">${grid}</div>
<div style="position:absolute;left:80px;right:80px;top:850px"><div style="color:#d6f550;font-weight:800;font-size:${size}px;letter-spacing:-.03em;line-height:1;overflow-wrap:anywhere">${v(m.name)}</div>
<div style="color:#fff;font-size:30px;font-weight:600;margin-top:12px">${esc(t.name)}</div>
<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:48px"><div><div class="anton" style="font-size:150px;line-height:.95;color:#d6f550">${num(s.commitCount)}</div><div style="color:#c9d6d1;font-size:26px;margin-top:8px">${s.commitCount === 1 ? "commit" : "commits"} from ${esc(dates(m).first)} to ${esc(dates(m).last)}</div></div>
<div style="text-align:right"><div style="color:#fff;font-weight:800;font-size:46px">${v(m.owner)}</div><div style="color:#d6f550;font-weight:700;font-size:26px;margin-top:6px">${plural(s.activeDays, "active day", "active days")}</div></div></div>
<div style="color:#c9d6d1;font-size:23px;margin-top:44px">${trimmed ? "Most recent year shown. " : ""}Ship yours at ${v(FOOT)}</div></div>`);
}

export const FORMATS = [
  { id: "terminal", file: "terminal.png", build: terminal },
  { id: "tape", file: "tape-sleeve.png", build: tape },
  { id: "holo", file: "trading-card.png", build: holo },
  { id: "arcade", file: "arcade.png", build: arcade },
  { id: "boarding", file: "boarding-pass.png", build: boarding },
  { id: "receipt", file: "receipt.png", build: receipt },
  { id: "magazine", file: "magazine.png", build: magazine },
  { id: "heatmap", file: "heatmap-poster.png", build: heatmap },
].map((f) => ({ ...f, w: 1080, h: 1350 }));
