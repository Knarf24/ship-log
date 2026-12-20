import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { collectFacts } from "../src/facts.js";
import { buildBrief } from "../src/brief.js";
import { summarize } from "../src/summary.js";
import { pickAngle } from "../src/angle.js";

const MODULES = ["github", "facts", "summary", "angle", "brief", "check", "time", "story", "html", "formats", "cards", "fonts"];

test("modules the browser page uses never touch Node-only features", () => {
  for (const m of MODULES) {
    const text = readFileSync(`src/${m}.js`, "utf8");
    assert.doesNotMatch(text, /from\s+["']node:/, `${m}.js imports a Node module`);
    assert.doesNotMatch(text, /require\(/, `${m}.js uses require`);
    // process may only be reached through globalThis, so a browser does not crash on it
    assert.doesNotMatch(text.replace(/globalThis\.process/g, ""), /\bprocess\./, `${m}.js reads process directly`);
  }
});

test("the page imports only modules the build copies", () => {
  const app = readFileSync("site/app.js", "utf8");
  for (const [, name] of app.matchAll(/from "\.\/src\/(\w+)\.js"/g)) assert.ok(MODULES.includes(name), `${name} is not copied by the build`);
});

test("the site build writes the page and every shared module", () => {
  execFileSync("node", ["scripts/build-site.mjs"], { stdio: "pipe" });
  for (const f of ["index.html", "app.js", "png.js", "style.css", "fonts/fonts.css", "fonts/anton-latin-400-normal.woff2", ...MODULES.map((m) => `src/${m}.js`)]) {
    assert.ok(existsSync(`_site/${f}`), `_site/${f} is missing`);
  }
});

test("the commit cap keeps the newest commits and says so", async () => {
  const list = ["c5", "c4", "c3", "c2", "c1"].map((sha) => ({ sha, parents: [{}] }));
  const client = {
    async get(path) {
      if (path === "/repos/o/r") return { full_name: "o/r", description: "d", language: "JS", html_url: "u" };
      const sha = path.split("/").pop();
      return { sha, commit: { message: sha, author: { date: `2026-12-0${sha[1]}T00:00:00Z` } }, stats: { additions: 1, deletions: 0 }, files: [{ filename: "a" }] };
    },
    async getAll(path) {
      return path.includes("/commits") ? list : [];
    },
  };
  const f = await collectFacts({ repo: "o/r", maxCommits: 2, client });
  assert.deepEqual(f.commits.map((c) => c.sha), ["c4", "c5"]);
  assert.equal(f.truncated, true);
  assert.equal(f.omittedCommits, 3);
  assert.match(buildBrief(f, summarize(f), pickAngle(f)), /only the newest 2 commits were read \(3 older ones skipped\)/);
  const all = await collectFacts({ repo: "o/r", client });
  assert.equal(all.truncated, false);
});

test("every font the cards name is bundled, and the CLI and page use the same list", async () => {
  const { FONTS, fontFaceCss } = await import("../src/fonts.js");
  for (const f of FONTS) assert.ok(existsSync(`site/fonts/${f.file}`), `${f.file} is missing`);
  const css = fontFaceCss((f) => `fonts/${f}`);
  for (const f of FONTS) assert.match(css, new RegExp(`font-family:"${f.family}"`));
  const page = readFileSync("src/formats.js", "utf8");
  for (const f of FONTS) assert.ok(page.includes(f.family), `${f.family} is not used by any card`);
});

test("every element the page script looks up exists in the page", () => {
  const app = readFileSync("site/app.js", "utf8");
  const html = readFileSync("site/index.html", "utf8");
  const ids = new Set([...app.matchAll(/\$\("([\w-]+)"\)/g)].map((m) => m[1]));
  for (const id of ids) assert.match(html, new RegExp(`id="${id}"`), `#${id} is missing from index.html`);
  for (let n = 1; n <= 4; n++) assert.match(html, new RegExp(`data-step="${n}"`), `step ${n} is missing`);
});

test("the saved example is a real read of this repo and the build ships it", () => {
  execFileSync("node", ["scripts/build-site.mjs"], { stdio: "pipe" });
  const saved = JSON.parse(readFileSync("_site/examples/ship-log.json", "utf8"));
  assert.equal(saved.facts.repo.fullName, "Knarf24/ship-log");
  assert.deepEqual(summarize(saved.facts), saved.summary);
  assert.deepEqual(pickAngle(saved.facts), saved.angle);
});
