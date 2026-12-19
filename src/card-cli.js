#!/usr/bin/env node
// Renders the share card to a PNG. Needs Playwright with a Chromium browser:
//   npm install playwright && npx playwright install chromium
// Set CHROME_PATH to use a browser you already have.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { collectFacts } from "./facts.js";
import { summarize } from "./summary.js";
import { pickAngle } from "./angle.js";
import { cardModel, cardHtml } from "./card.js";

const [repo, ...rest] = process.argv.slice(2);
const opt = (name) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : undefined;
};
if (!repo) {
  console.error("Usage: npm run card -- owner/name [--since 2026-12-14] [--until 2026-12-18] [--out out/card.png]");
  process.exit(1);
}

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)("playwright"));
} catch {
  console.error("Playwright is not installed. Run: npm install playwright && npx playwright install chromium");
  process.exit(1);
}

try {
  const facts = await collectFacts({ repo, since: opt("since"), until: opt("until") });
  const model = cardModel(facts, summarize(facts), pickAngle(facts));
  const out = opt("out") ?? `out/${model.name}.png`;
  mkdirSync(dirname(out), { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(cardHtml(model));
  await page.screenshot({ path: out });
  await browser.close();
  console.log(`Wrote ${out} (1200x630)`);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
