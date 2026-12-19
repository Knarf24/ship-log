// Checks a draft post against the facts. Plain code, no AI.
import { localDate } from "./time.js";
import { derivedNumbers } from "./story.js";

// A draft passes only if every number and date in it can be found in the facts.

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const NUMBER_WORDS =
  /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|dozen)\b/gi;
const ISO_DATE = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
const MONTH_DAY =
  /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/gi;
const URL = /https?:\/\/\S+/g;
const NUMBER = /\d[\d,]*(?:\.\d+)?/g;

const num = (s) => Number(s.replace(/,/g, ""));
const pad = (n) => String(n).padStart(2, "0");

// Every number the draft is allowed to use, built only from the facts and summary.
export function allowedNumbers(facts, summary) {
  const set = new Set();
  const add = (n) => {
    if (Number.isFinite(n)) set.add(n);
  };
  for (const k of ["commitCount", "activeDays", "additions", "deletions", "filesTouched", "pullRequestsMerged", "releaseCount"]) add(summary[k]);
  add(summary.additions + summary.deletions); // lines changed in total
  for (const f of summary.topFiles ?? []) add(f.commitCount);
  for (const c of facts.commits) {
    add(c.additions);
    add(c.deletions);
    add(c.files.length);
  }
  for (const x of derivedNumbers(facts)) add(x);
  for (const p of facts.pullRequests) add(p.number);
  for (const r of facts.releases) for (const m of r.tag.match(NUMBER) ?? []) add(num(m));
  return set;
}

// Every calendar date in the facts, as "YYYY-MM-DD" (UTC).
export function allowedDates(facts) {
  const dates = new Set();
  const add = (iso) => iso && dates.add(localDate(iso, facts.tz));
  for (const c of facts.commits) add(c.date);
  for (const p of facts.pullRequests) add(p.mergedAt);
  for (const r of facts.releases) add(r.publishedAt);
  return dates;
}

export function checkDraft(draft, facts, summary, { allow = [] } = {}) {
  const problems = [];
  const numbers = allowedNumbers(facts, summary);
  for (const n of allow) numbers.add(Number(n));
  const dates = allowedDates(facts);
  let text = draft.replace(URL, " ");

  // Dates first, so their parts are not read as stray numbers.
  text = text.replace(ISO_DATE, (m) => {
    if (!dates.has(m)) problems.push({ kind: "date", text: m });
    return " ";
  });
  text = text.replace(MONTH_DAY, (m, mon, day, year) => {
    const month = MONTHS.indexOf(mon.slice(0, 3).toLowerCase()) + 1;
    const found = [...dates].some((d) => {
      const [y, mo, da] = d.split("-").map(Number);
      return mo === month && da === Number(day) && (!year || y === Number(year));
    });
    if (!found) problems.push({ kind: "date", text: m });
    return " ";
  });

  for (const m of text.match(NUMBER_WORDS) ?? []) {
    problems.push({ kind: "word", text: m });
  }
  for (const m of text.match(NUMBER) ?? []) {
    if (!numbers.has(num(m))) problems.push({ kind: "number", text: m });
  }
  return { ok: problems.length === 0, problems };
}

export function describeProblem(p) {
  if (p.kind === "word") return `"${p.text}" is a spelled-out number. Write it as a digit so it can be checked.`;
  if (p.kind === "date") return `"${p.text}" is not a date that appears in the facts.`;
  return `"${p.text}" does not appear in the facts.`;
}
