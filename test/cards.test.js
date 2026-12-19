import { test } from "node:test";
import assert from "node:assert/strict";
import { storyModel, buildCards, visibleText, CARDS } from "../src/cards.js";
import { checkDraft } from "../src/check.js";
import { summarize } from "../src/summary.js";
import { pickAngle } from "../src/angle.js";

const commit = (sha, date, message, additions, deletions, files) => ({ sha, date, message, additions, deletions, files });
const facts = {
  repo: { fullName: "Knarf24/gesture-kiosk", description: "d", language: "Python", url: "u" },
  window: { since: null, until: null },
  tz: null,
  commits: [
    commit("a", "2026-11-25T23:19:51Z", "Touchless Gesture Kiosk: choose with fingers (step 1)", 1469, 0, ["README.md", "kiosk.py", "web/main.js"]),
    commit("b", "2026-11-28T10:00:00Z", "Show the page right away and start Python faster (#1)", 171, 10, ["web/main.js", "kiosk.py"]),
    commit("c", "2026-12-03T10:00:00Z", "New Sensor Field look", 314, 9, ["web/style.css", "web/index.html", "web/main.js"]),
    commit("d", "2026-12-06T10:00:00Z", "Add an architecture diagram to the README", 2442, 0, ["README.md", "docs/arch.svg"]),
    commit("e", "2026-12-06T14:00:00Z", "Add tests for finger counting", 246, 0, ["tests/test_kiosk.py"]),
    commit("f", "2026-12-17T01:00:00Z", "Add 'Tools used' and simplify project descriptions", 11, 14, ["README.md", "kiosk.py"]),
    commit("g", "2026-12-17T02:27:23Z", "Fix left and right hands being swapped", 16, 15, ["kiosk.py", "web/main.js"]),
  ],
  pullRequests: [],
  releases: [],
};
const summary = summarize(facts);
const model = storyModel(facts, summary, pickAngle(facts));
const cards = buildCards(model);

test("there are seven cards with their own sizes", () => {
  assert.equal(cards.length, 7);
  assert.deepEqual(cards.map((c) => c.id), ["cover", "rhythm", "biggest", "files", "story", "type", "summary"]);
  for (const c of cards) assert.match(c.html, new RegExp(`--w:${c.w}px;--h:${c.h}px`));
  assert.equal(cards.at(-1).w, 1200);
  assert.equal(cards[0].h, 1350);
});

test("every number and date a card computes passes the post checker", () => {
  for (const c of cards) {
    const r = checkDraft(visibleText(c.html), facts, summary);
    assert.deepEqual(r.problems, [], `${c.id} shows something not in the facts`);
  }
});

test("copied-in text is escaped, and kept out of the number check", () => {
  const evil = { ...facts, repo: { ...facts.repo, fullName: 'x/<img src=x onerror="alert(1)">' } };
  const m = storyModel(evil, summarize(evil), pickAngle(evil));
  for (const c of buildCards(m)) {
    assert.doesNotMatch(c.html, /<img src=x/);
  }
  assert.doesNotMatch(visibleText(cards[4].html), /step 1|#1/);
});

test("the biggest-changes card puts the largest commit first", () => {
  const html = cards[2].html;
  assert.ok(html.indexOf("architecture diagram") < html.indexOf("Touchless"));
});

test("a long project name gets a smaller type size on the cover", () => {
  const size = (name) => {
    const m = storyModel({ ...facts, repo: { ...facts.repo, fullName: `o/${name}` } }, summary, pickAngle(facts));
    return Number(buildCards(m)[0].html.match(/font-size:(\d+)px;margin:10px 0 44px/)[1]);
  };
  assert.ok(size("a-very-long-project-name-that-keeps-going") < size("short"));
});

test("a window with no commits still builds every card", () => {
  const empty = { ...facts, commits: [] };
  const m = storyModel(empty, summarize(empty), pickAngle(empty));
  assert.equal(buildCards(m).length, CARDS.length);
});
