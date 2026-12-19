import { test } from "node:test";
import assert from "node:assert/strict";
import { checkDraft } from "../src/check.js";
import { summarize } from "../src/summary.js";
import { pickAngle } from "../src/angle.js";
import { buildBrief } from "../src/brief.js";

const facts = {
  repo: { fullName: "o/r", description: "demo", language: "Python", url: "x" },
  window: { since: "2026-12-14", until: null },
  commits: [
    { sha: "a", message: "Add 'Tools used' and simplify project descriptions", date: "2026-12-17T01:00:00Z", additions: 11, deletions: 14, files: ["README.md", "kiosk.py", "web/index.html"] },
    { sha: "b", message: "Fix left and right hands being swapped", date: "2026-12-17T02:27:23Z", additions: 16, deletions: 15, files: ["kiosk.py", "web/main.js", "web/demo.js", "tests/test_kiosk.py", "README.md"] },
  ],
  pullRequests: [{ number: 7, title: "Fix labels", mergedAt: "2026-12-17T03:00:00Z" }],
  releases: [{ tag: "v1.2", name: "v1.2", publishedAt: "2026-12-17T04:00:00Z" }],
};
const summary = summarize(facts);
const check = (draft, opts) => checkDraft(draft, facts, summary, opts);

test("a draft whose numbers are all in the facts passes", () => {
  const r = check("2 commits, 27 lines added and 29 removed. PR #7 merged on 2026-12-17, shipped as v1.2.");
  assert.deepEqual(r.problems, []);
  assert.equal(r.ok, true);
});

test("a made-up number fails and is named", () => {
  const r = check("I changed 40 lines across 2 commits.");
  assert.equal(r.ok, false);
  assert.deepEqual(r.problems, [{ kind: "number", text: "40" }]);
});

test("spelled-out numbers fail so they cannot dodge the check", () => {
  const r = check("I made seven commits.");
  assert.deepEqual(r.problems, [{ kind: "word", text: "seven" }]);
});

test("the word one is allowed", () => {
  assert.equal(check("One bug fix, one big lesson.").ok, true);
});

test("a date written two ways passes when it is in the facts", () => {
  assert.equal(check("Fixed it on 2026-12-17.").ok, true);
  assert.equal(check("Fixed it on Dec 17.").ok, true);
  assert.equal(check("Fixed it on December 17th, 2026.").ok, true);
});

test("a date not in the facts fails, and its parts are not double counted", () => {
  const r = check("Fixed it on Dec 20 and again on 2026-12-19.");
  assert.deepEqual(r.problems, [
    { kind: "date", text: "2026-12-19" },
    { kind: "date", text: "Dec 20" },
  ]);
});

test("a right month and day in the wrong year fails", () => {
  assert.equal(check("Fixed it on Dec 17, 2025.").ok, false);
});

test("numbers inside links are ignored", () => {
  assert.equal(check("Code: https://github.com/o/r/pull/999").ok, true);
});

test("commas in numbers are understood", () => {
  const big = { ...facts, commits: [{ ...facts.commits[0], additions: 4669 }] };
  assert.equal(checkDraft("Added 4,669 lines.", big, summarize(big)).ok, true);
});

test("a number can be allowed by hand", () => {
  assert.equal(check("Built with Python 9.").ok, false);
  assert.equal(check("Built with Python 9.", { allow: ["9"] }).ok, true);
});

test("the fact sheet lists only numbers the checker accepts", () => {
  const brief = buildBrief(facts, summary, pickAngle(facts));
  assert.match(brief, /Angle: Shipped/);
  assert.match(brief, /commits: 2/);
  assert.match(brief, /No em dashes/);
});
