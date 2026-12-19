#!/usr/bin/env node
import { collectFacts } from "./facts.js";
import { summarize } from "./summary.js";
import { pickAngle } from "./angle.js";

const [repo, ...rest] = process.argv.slice(2);
const opt = (name) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : undefined;
};

if (!repo) {
  console.error("Usage: ship-log-facts owner/name [--since 2026-12-01] [--until 2026-12-18] [--tz America/New_York]");
  process.exit(1);
}

try {
  const facts = await collectFacts({ repo, since: opt("since"), until: opt("until"), tz: opt("tz") });
  console.log(JSON.stringify({ facts, summary: summarize(facts), angle: pickAngle(facts) }, null, 2));
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
