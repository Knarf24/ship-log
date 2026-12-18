import { test } from "node:test";
import assert from "node:assert/strict";
import { pickAngle, tagCommit } from "../src/angle.js";

const facts = (...messages) => ({
  commits: messages.map((message) => ({ message })),
  pullRequests: [],
  releases: [],
});

test("tags commit messages", () => {
  assert.equal(tagCommit("Fix left and right hands being swapped"), "fix");
  assert.equal(tagCommit("Add 'Tools used' and simplify project descriptions"), "cleanup");
  assert.equal(tagCommit("Add camera view"), "feature");
});

test("does not match keywords inside other words", () => {
  assert.equal(tagCommit("Add prefix handling"), "feature"); // "fix" inside "prefix"
  assert.equal(tagCommit("Add documents page"), "feature"); // "doc" inside "documents"
});

test("majority of fixes gives Bug Hunt", () => {
  assert.equal(pickAngle(facts("Fix crash", "Fix wrong label", "Add page")).angle, "Bug Hunt");
});

test("majority of cleanup gives Cleanup", () => {
  assert.equal(pickAngle(facts("Remove old code", "Refactor menu", "Add page")).angle, "Cleanup");
});

test("majority of features gives Shipped", () => {
  assert.equal(pickAngle(facts("Add camera", "Add menu", "Fix typo")).angle, "Shipped");
});

test("exactly half is not a majority, newest commit decides", () => {
  const r = pickAngle(facts("Add camera", "Fix crash"));
  assert.equal(r.angle, "Bug Hunt");
  assert.match(r.reason, /newest commit/);
});

test("the real gesture-kiosk fix week is a tie settled by the newest commit", () => {
  const r = pickAngle(facts("Add 'Tools used' and simplify project descriptions", "Fix left and right hands being swapped"));
  assert.equal(r.angle, "Bug Hunt");
});

test("a release breaks a no-majority case toward Shipped", () => {
  const f = facts("Fix crash", "Remove old code", "Add page", "Add other page");
  f.releases = [{ tag: "v1" }];
  assert.equal(pickAngle(f).angle, "Shipped");
});

test("no commits defaults to Shipped", () => {
  assert.equal(pickAngle(facts()).angle, "Shipped");
});
