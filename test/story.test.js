import { test } from "node:test";
import assert from "node:assert/strict";
import { dailyBuckets, biggestCommits, developerType, derivedNumbers } from "../src/story.js";
import { summarize } from "../src/summary.js";
import { pickAngle } from "../src/angle.js";

const commit = (date, message, additions, deletions) => ({ sha: date + message, message, date, additions, deletions, files: ["f"] });
const make = (commits, tz = null) => ({ repo: { fullName: "o/r" }, tz, commits, pullRequests: [], releases: [] });
const type = (f) => developerType(f, summarize(f), pickAngle(f));

test("quiet days between commits are filled with zeros", () => {
  const f = make([commit("2026-12-01T10:00:00Z", "Add a", 1, 0), commit("2026-12-04T10:00:00Z", "Add b", 1, 0)]);
  const { buckets, filled } = dailyBuckets(f);
  assert.deepEqual(buckets.map((b) => [b.date, b.commits]), [["2026-12-01", 1], ["2026-12-02", 0], ["2026-12-03", 0], ["2026-12-04", 1]]);
  assert.equal(filled, true);
});

test("a span longer than 31 days shows only the days with commits", () => {
  const f = make([commit("2026-10-01T10:00:00Z", "Add a", 1, 0), commit("2026-12-04T10:00:00Z", "Add b", 1, 0)]);
  const r = dailyBuckets(f);
  assert.equal(r.buckets.length, 2);
  assert.equal(r.filled, false);
});

test("biggest commits are ordered by lines changed", () => {
  const f = make([commit("2026-12-01T10:00:00Z", "small", 1, 1), commit("2026-12-02T10:00:00Z", "huge", 500, 20), commit("2026-12-03T10:00:00Z", "mid", 30, 5)]);
  assert.deepEqual(biggestCommits(f, 2).map((c) => c.message), ["huge", "mid"]);
});

test("most commits on one day makes a Burst Coder", () => {
  const f = make([commit("2026-12-01T10:00:00Z", "Add a", 1, 0), commit("2026-12-02T10:00:00Z", "Add b", 1, 0), commit("2026-12-02T11:00:00Z", "Add c", 1, 0), commit("2026-12-02T12:00:00Z", "Add d", 1, 0)]);
  const t = type(f);
  assert.equal(t.key, "burst");
  assert.match(t.evidence[0], /3 of 4 commits landed on 2026-12-02/);
});

test("commits spread over five or more days make a Steady Builder", () => {
  const f = make(["01", "02", "03", "04", "05"].map((d) => commit(`2026-12-${d}T10:00:00Z`, "Add " + d, 1, 0)));
  assert.equal(type(f).key, "steady");
});

test("a majority of night commits makes a Night Owl only when a zone is given", () => {
  const late = ["2026-12-01T03:00:00Z", "2026-12-02T04:00:00Z", "2026-12-03T03:30:00Z"].map((d, i) => commit(d, "Add " + i, 1, 0));
  const noZone = type(make(late));
  assert.notEqual(noZone.key, "night");
  const t = type(make(late, "UTC"));
  assert.equal(t.key, "night");
});

test("otherwise the type follows the angle", () => {
  assert.equal(type(make([commit("2026-12-01T10:00:00Z", "Fix crash", 1, 1)])).key, "fix");
  assert.equal(type(make([commit("2026-12-01T10:00:00Z", "Remove old code", 1, 9)])).key, "cleanup");
  assert.equal(type(make([commit("2026-12-01T10:00:00Z", "Add camera", 9, 0)])).key, "feature");
});

test("derived numbers include per-day counts and per-commit line totals", () => {
  const f = make([commit("2026-12-02T10:00:00Z", "Add a", 7, 3), commit("2026-12-02T11:00:00Z", "Add b", 1, 0)]);
  const d = derivedNumbers(f);
  assert.ok(d.has(2) && d.has(10) && d.has(11));
});
