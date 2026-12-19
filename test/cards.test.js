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

test("there are eight formats and a wide summary, each with its own size", () => {
  assert.deepEqual(cards.map((c) => c.id), ["terminal", "tape", "holo", "arcade", "boarding", "receipt", "magazine", "heatmap", "summary"]);
  for (const c of cards) assert.match(c.html, new RegExp(`--w:${c.w}px;--h:${c.h}px`));
  assert.equal(cards.at(-1).w, 1200);
  for (const c of cards.slice(0, 8)) assert.equal(c.h, 1350);
  assert.equal(new Set(cards.map((c) => c.file)).size, cards.length);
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
  for (const c of buildCards(m)) assert.doesNotMatch(c.html, /<img src=x/);
  const text = cards.map((c) => visibleText(c.html)).join(" ");
  assert.doesNotMatch(text, /step 1|#1/);
});

test("the magazine cover story is the biggest commit", () => {
  const html = cards.find((c) => c.id === "magazine").html;
  assert.match(html, /architecture diagram/);
  assert.match(html, /2,442 lines changed/);
});

test("the receipt total is lines added plus removed", () => {
  const text = visibleText(cards.find((c) => c.id === "receipt").html);
  assert.match(text, /TOTAL\s+4,717/);
});

test("a long project name gets a smaller type size on the terminal card", () => {
  const size = (name) => {
    const m = storyModel({ ...facts, repo: { ...facts.repo, fullName: `o/${name}` } }, summary, pickAngle(facts));
    return Number(buildCards(m)[0].html.match(/<div style="font-size:(\d+)px;font-weight:800;letter-spacing:-\.03em;color:#f0f4f8/)[1]);
  };
  assert.ok(size("a-very-long-project-name-that-keeps-going") < size("short"));
});

test("a single commit and a window with no commits still build every card", () => {
  for (const commits of [facts.commits.slice(0, 1), []]) {
    const f = { ...facts, commits };
    const m = storyModel(f, summarize(f), pickAngle(f));
    const built = buildCards(m);
    assert.equal(built.length, CARDS.length);
    for (const c of built) assert.deepEqual(checkDraft(visibleText(c.html), f, summarize(f)).problems, [], `${c.id} with ${commits.length} commits`);
  }
});

test("a window longer than a year keeps the heatmap to the latest year without printing a count", () => {
  const long = { ...facts, commits: [commit("z", "2024-01-05T10:00:00Z", "old", 1, 0, ["a"]), ...facts.commits] };
  const s2 = summarize(long);
  const m = storyModel(long, s2, pickAngle(long));
  const html = buildCards(m).find((c) => c.id === "heatmap").html;
  assert.match(html, /Most recent year shown/);
  assert.deepEqual(checkDraft(visibleText(html), long, s2).problems, []);
});
