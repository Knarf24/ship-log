#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { collectFacts } from "./facts.js";
import { summarize } from "./summary.js";
import { checkDraft, describeProblem } from "./check.js";

const [file, repo, ...rest] = process.argv.slice(2);
const opt = (name) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : undefined;
};
if (!file || !repo) {
  console.error("Usage: npm run check -- draft.txt owner/name [--since 2026-12-14] [--until 2026-12-18] [--tz America/New_York] [--allow 3,4]");
  process.exit(1);
}
try {
  const facts = await collectFacts({ repo, since: opt("since"), until: opt("until"), tz: opt("tz") });
  const allow = (opt("allow") ?? "").split(",").filter(Boolean);
  const result = checkDraft(readFileSync(file, "utf8"), facts, summarize(facts), { allow });
  if (result.ok) {
    console.log("PASS: every number and date in the draft appears in the facts.");
  } else {
    console.log("FAIL:");
    for (const p of result.problems) console.log(`- ${describeProblem(p)}`);
    process.exitCode = 1;
  }
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
