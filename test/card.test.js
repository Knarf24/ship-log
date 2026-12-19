import { test } from "node:test";
import assert from "node:assert/strict";
import { cardModel, cardHtml } from "../src/card.js";
import { checkDraft } from "../src/check.js";
import { summarize } from "../src/summary.js";
import { pickAngle } from "../src/angle.js";

const facts = {
  repo: { fullName: "Knarf24/gesture-kiosk", description: "d", language: "Python", url: "u" },
  window: { since: "2026-12-14", until: null },
  commits: [
    { sha: "a", message: "Add 'Tools used' and simplify project descriptions", date: "2026-12-17T01:00:00Z", additions: 11, deletions: 14, files: ["README.md", "kiosk.py", "web/index.html", "desktop.py"] },
    { sha: "b", message: "Fix left and right hands being swapped", date: "2026-12-17T02:27:23Z", additions: 16, deletions: 15, files: ["kiosk.py", "web/main.js", "web/demo.js", "tests/test_kiosk.py", "README.md"] },
  ],
  pullRequests: [],
  releases: [],
};
const summary = summarize(facts);
const model = cardModel(facts, summary, pickAngle(facts));

test("every number and date on the card passes the post checker", () => {
  const text = [model.range, ...model.stats.map((s) => s.value)].join(" ");
  const r = checkDraft(text, facts, summary);
  assert.deepEqual(r.problems, []);
});

test("the card shows the angle, repo and the four numbers", () => {
  assert.equal(model.angle, "Bug Hunt");
  assert.equal(model.name, "gesture-kiosk");
  assert.deepEqual(model.stats.map((s) => [s.label, s.value]), [["Commits", "2"], ["Active days", "1"], ["Lines added", "27"], ["Lines removed", "29"]]);
  assert.equal(model.range, "2026-12-17");
});

test("big numbers get thousands separators, which the checker still reads", () => {
  const big = { ...facts, commits: [{ ...facts.commits[0], additions: 13264 }] };
  const m = cardModel(big, summarize(big), pickAngle(big));
  assert.equal(m.stats[2].value, "13,264");
  assert.equal(checkDraft("13,264", big, summarize(big)).ok, true);
});

test("the card is exactly 1200 by 630 and escapes repo text", () => {
  const html = cardHtml({ ...model, name: '<img src=x onerror="alert(1)">' });
  assert.match(html, /width: 1200px; height: 630px/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;img src=x/);
});

test("long project names get a smaller type size so they stay inside the card", () => {
  assert.match(cardHtml({ ...model, name: "short" }), /class="name "/);
  assert.match(cardHtml({ ...model, name: "gesture-kiosk-2" }), /class="name long"/);
  assert.match(cardHtml({ ...model, name: "a-very-long-project-name-here" }), /class="name xlong"/);
});

test("a window with no commits says so instead of showing dates", () => {
  const empty = { ...facts, commits: [] };
  const m = cardModel(empty, summarize(empty), pickAngle(empty));
  assert.equal(m.range, "no commits");
});
