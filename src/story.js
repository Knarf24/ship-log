// Turns the facts into the shapes the story cards draw: days, biggest commits,
// and a developer type. Plain arithmetic and rules, no AI.

import { localParts } from "./time.js";
import { tagCommit } from "./angle.js";

export const commitLines = (c) => c.additions + c.deletions;

const DAY = 86400000;
const toMs = (date) => Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10));
const fromMs = (ms) => new Date(ms).toISOString().slice(0, 10);

// One bucket per local date. Gaps are filled with zeros when the span is 31 days or less.
export function dailyBuckets(facts) {
  const by = new Map();
  for (const c of facts.commits) {
    const date = localParts(c.date, facts.tz).date;
    const b = by.get(date) ?? { date, commits: 0, additions: 0, deletions: 0 };
    b.commits++;
    b.additions += c.additions;
    b.deletions += c.deletions;
    by.set(date, b);
  }
  const dates = [...by.keys()].sort();
  if (dates.length === 0) return { buckets: [], filled: false };
  const span = (toMs(dates.at(-1)) - toMs(dates[0])) / DAY + 1;
  if (span > 31) return { buckets: dates.map((d) => by.get(d)), filled: false };
  const out = [];
  for (let ms = toMs(dates[0]); ms <= toMs(dates.at(-1)); ms += DAY) {
    const d = fromMs(ms);
    out.push(by.get(d) ?? { date: d, commits: 0, additions: 0, deletions: 0 });
  }
  return { buckets: out, filled: true };
}

// Every calendar day from the first commit to the last, zeros included.
// Windows longer than a year keep only the most recent year.
export function allDays(facts, cap = 371) {
  const by = new Map();
  for (const c of facts.commits) {
    const date = localParts(c.date, facts.tz).date;
    by.set(date, (by.get(date) ?? 0) + 1);
  }
  const dates = [...by.keys()].sort();
  if (dates.length === 0) return { days: [], trimmed: false };
  const end = toMs(dates.at(-1));
  let start = toMs(dates[0]);
  const trimmed = (end - start) / DAY + 1 > cap;
  if (trimmed) start = end - (cap - 1) * DAY;
  const days = [];
  for (let ms = start; ms <= end; ms += DAY) {
    const date = fromMs(ms);
    days.push({ date, commits: by.get(date) ?? 0 });
  }
  return { days, trimmed };
}

export function biggestCommits(facts, n = 5) {
  return facts.commits
    .map((c) => ({ ...c, lines: commitLines(c), localDate: localParts(c.date, facts.tz).date }))
    .sort((a, b) => b.lines - a.lines || b.date.localeCompare(a.date))
    .slice(0, n);
}

const isNight = (hour) => hour >= 22 || hour < 5;

const TYPES = {
  night: { name: "The Night Owl", blurb: "Most of the work happens after dark." },
  burst: { name: "The Burst Coder", blurb: "Quiet stretches, then a lot lands at once." },
  steady: { name: "The Steady Builder", blurb: "Small pushes, day after day." },
  fix: { name: "The Bug Hunter", blurb: "Finds what is broken and fixes it." },
  cleanup: { name: "The Tidier", blurb: "Makes what already exists simpler and clearer." },
  feature: { name: "The Shipper", blurb: "Adds new things and puts them out." },
};

const n = (x) => x.toLocaleString("en-US");

// The first rule that fits wins. Every number in the evidence comes from the facts.
export function developerType(facts, summary, angle) {
  const total = facts.commits.length;
  const { buckets } = dailyBuckets(facts);
  const busiest = buckets.reduce((m, b) => (b.commits > (m?.commits ?? 0) ? b : m), null);
  const night = facts.commits.filter((c) => isNight(localParts(c.date, facts.tz).hour)).length;
  let key;
  let evidence;
  if (facts.tz && total >= 3 && night * 2 > total) {
    key = "night";
    evidence = [`${n(night)} of ${n(total)} commits were made at night, ${facts.tz} time.`];
  } else if (total >= 3 && busiest.commits * 10 >= total * 7) {
    key = "burst";
    evidence = [`${n(busiest.commits)} of ${n(total)} commits landed on ${busiest.date}.`];
  } else if (summary.activeDays >= 5 && busiest.commits * 10 <= total * 4) {
    key = "steady";
    evidence = [`${n(total)} commits across ${n(summary.activeDays)} active days.`, `The busiest day had ${n(busiest.commits)}.`];
  } else {
    key = angle.tag;
    const label = { fix: "fixes", cleanup: "cleanup", feature: "new work" }[key];
    evidence = total ? [`${n(angle.counts[key])} of ${n(total)} commits are ${label}.`] : [];
  }
  evidence.push(`${n(summary.additions)} lines added, ${n(summary.deletions)} removed.`);
  return { key, ...TYPES[key], evidence };
}

// Numbers the story cards may show beyond the summary. check.js allows these too.
export function derivedNumbers(facts) {
  const set = new Set();
  const { buckets } = dailyBuckets(facts);
  for (const b of buckets) for (const k of ["commits", "additions", "deletions"]) set.add(b[k]);
  for (const b of buckets) set.add(b.additions + b.deletions);
  for (const c of facts.commits) set.add(commitLines(c));
  const counts = { fix: 0, cleanup: 0, feature: 0 };
  for (const c of facts.commits) counts[tagCommit(c.message)]++;
  for (const v of Object.values(counts)) set.add(v);
  set.add(facts.commits.filter((c) => isNight(localParts(c.date, facts.tz).hour)).length);
  return set;
}
