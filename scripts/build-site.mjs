// Assembles _site/ for GitHub Pages: the page from site/, plus the same source
// modules the command line uses, so the demo can never drift from the real code.
import { cpSync, mkdirSync, rmSync } from "node:fs";

export const BROWSER_MODULES = ["github", "facts", "summary", "angle", "brief", "check", "time", "story"];

rmSync("_site", { recursive: true, force: true });
mkdirSync("_site/src", { recursive: true });
cpSync("site", "_site", { recursive: true });
for (const m of BROWSER_MODULES) cpSync(`src/${m}.js`, `_site/src/${m}.js`);
console.log(`Built _site/ with ${BROWSER_MODULES.length} shared modules.`);
