import { test } from "node:test";
import assert from "node:assert/strict";
import { localParts, localDate, validTz } from "../src/time.js";
import { summarize } from "../src/summary.js";
import { checkDraft } from "../src/check.js";
import { collectFacts } from "../src/facts.js";

test("with no time zone, dates and hours are UTC", () => {
  assert.deepEqual(localParts("2026-12-17T02:27:23Z"), { date: "2026-12-17", hour: 2 });
});

test("a time zone can move a commit to the previous day", () => {
  assert.deepEqual(localParts("2026-12-17T02:27:23Z", "America/New_York"), { date: "2026-12-16", hour: 21 });
  assert.equal(localDate("2026-12-17T02:27:23Z", "America/New_York"), "2026-12-16");
});

test("validTz tells real zones from nonsense", () => {
  assert.equal(validTz("America/New_York"), true);
  assert.equal(validTz("Mars/Olympus"), false);
});

const base = (tz) => ({
  repo: { fullName: "o/r" },
  tz,
  commits: [
    { sha: "a", message: "Add page", date: "2026-12-17T02:00:00Z", additions: 5, deletions: 0, files: ["a"] },
    { sha: "b", message: "Add more", date: "2026-12-17T15:00:00Z", additions: 5, deletions: 0, files: ["a"] },
  ],
  pullRequests: [],
  releases: [],
});

test("active days follow the chosen time zone", () => {
  assert.equal(summarize(base(null)).activeDays, 1);
  assert.equal(summarize(base("America/New_York")).activeDays, 2);
});

test("the checker accepts the local date, not the UTC one, when a zone is set", () => {
  const f = base("America/New_York");
  assert.equal(checkDraft("Started on 2026-12-16.", f, summarize(f)).ok, true);
  assert.equal(checkDraft("Started on 2026-12-18.", f, summarize(f)).ok, false);
});

test("an unknown time zone is refused before any request is made", async () => {
  await assert.rejects(collectFacts({ repo: "o/r", tz: "Mars/Olympus", client: {} }), /Unknown time zone/);
});
