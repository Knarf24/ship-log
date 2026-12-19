#!/usr/bin/env node
// Renders the story cards to PNG files. Needs Playwright with a Chromium browser:
//   npm install playwright && npx playwright install chromium
// Set CHROME_PATH to use a browser you already have.
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { collectFacts } from "./facts.js";
import { summarize } from "./summary.js";
import { pickAngle } from "./angle.js";
import { storyModel, buildCards } from "./cards.js";
import { fontFaceCss } from "./fonts.js";

const [repo, ...rest] = process.argv.slice(2);
const opt = (name) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : undefined;
};
if (!repo) {
  console.error("Usage: npm run card -- owner/name [--since 2026-12-14] [--until 2026-12-18] [--tz America/New_York] [--only cover,rhythm] [--out out]");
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
  const facts = await collectFacts({ repo, since: opt("since"), until: opt("until"), tz: opt("tz") });
  const model = storyModel(facts, summarize(facts), pickAngle(facts));
  const only = opt("only")?.split(",");
  const dir = `${opt("out") ?? "out"}/${model.name}`;
  mkdirSync(dir, { recursive: true });
  const fontCss = fontFaceCss((f) => `data:font/woff2;base64,${readFileSync(new URL(`../site/fonts/${f}`, import.meta.url)).toString("base64")}`);
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  for (const card of buildCards(model)) {
    if (only && !only.includes(card.id)) continue;
    const page = await browser.newPage({ viewport: { width: card.w, height: card.h } });
    await page.setContent(card.html);
    await page.addStyleTag({ content: fontCss });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${dir}/${card.file}` });
    await page.close();
    console.log(`Wrote ${dir}/${card.file} (${card.w}x${card.h})`);
  }
  await browser.close();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
