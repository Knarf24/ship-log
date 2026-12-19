// Assembles _site/ for GitHub Pages: the page from site/, plus the same source
// modules the command line uses, so the demo can never drift from the real code.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fontFaceCss } from "../src/fonts.js";

export const BROWSER_MODULES = ["github", "facts", "summary", "angle", "brief", "check", "time", "story", "html", "formats", "cards", "fonts"];

rmSync("_site", { recursive: true, force: true });
mkdirSync("_site/src", { recursive: true });
cpSync("site", "_site", { recursive: true });
for (const m of BROWSER_MODULES) cpSync(`src/${m}.js`, `_site/src/${m}.js`);
writeFileSync("_site/fonts/fonts.css", fontFaceCss((f) => f)); // relative paths, for the previews
console.log(`Built _site/ with ${BROWSER_MODULES.length} shared modules.`);
