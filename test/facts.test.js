import { test } from "node:test";
import assert from "node:assert/strict";
import { collectFacts } from "../src/facts.js";
import { summarize } from "../src/summary.js";

// A fake client that answers from a small hand-written repo history.
const detail = {
  a1: { sha: "a1", commit: { message: "Add camera\n\nbody", author: { date: "2026-12-10T09:00:00Z" } },
        stats: { additions: 100, deletions: 0 }, files: [{ filename: "kiosk.py" }, { filename: "README.md" }] },
  b2: { sha: "b2", commit: { message: "Fix hand labels", author: { date: "2026-12-10T15:00:00Z" } },
        stats: { additions: 8, deletions: 9 }, files: [{ filename: "kiosk.py" }] },
  c3: { sha: "c3", commit: { message: "Update docs", author: { date: "2026-12-12T01:00:00Z" } },
        stats: { additions: 5, deletions: 1 }, files: [{ filename: "README.md" }] },
};
const client = {
  async get(path) {
    if (path === "/repos/o/r") return { full_name: "o/r", description: "demo", language: "Python", html_url: "https://github.com/o/r" };
    const m = path.match(/\/commits\/(\w+)$/);
    if (m) return detail[m[1]];
    throw new Error("unexpected " + path);
  },
  async getAll(path) {
    if (path.includes("/commits")) {
      return [
        { sha: "c3", parents: [{}] },
        { sha: "m0", parents: [{}, {}] }, // merge commit, must be ignored
        { sha: "b2", parents: [{}] },
        { sha: "a1", parents: [{}] },
      ];
    }
    if (path.includes("/pulls")) {
      return [
        { number: 7, title: "Fix labels", merged_at: "2026-12-10T16:00:00Z" },
        { number: 3, title: "Old", merged_at: "2026-01-01T00:00:00Z" },
        { number: 9, title: "Closed unmerged", merged_at: null },
      ];
    }
    if (path.includes("/releases")) return [{ tag_name: "v1", name: "", published_at: "2026-12-11T00:00:00Z" }];
    return [];
  },
};

test("collects commits oldest first, skips merges, keeps first line only", async () => {
  const f = await collectFacts({ repo: "o/r", since: "2026-12-01", client });
  assert.deepEqual(f.commits.map((c) => c.sha), ["a1", "b2", "c3"]);
  assert.equal(f.commits[0].message, "Add camera");
});

test("keeps only pull requests merged inside the window", async () => {
  const f = await collectFacts({ repo: "o/r", since: "2026-12-01", client });
  assert.deepEqual(f.pullRequests.map((p) => p.number), [7]);
});

test("release falls back to the tag when it has no name", async () => {
  const f = await collectFacts({ repo: "o/r", since: "2026-12-01", client });
  assert.equal(f.releases[0].name, "v1");
});

test("summary arithmetic matches the hand-written history", async () => {
  const s = summarize(await collectFacts({ repo: "o/r", since: "2026-12-01", client }));
  assert.equal(s.commitCount, 3);
  assert.equal(s.activeDays, 2);
  assert.equal(s.additions, 113);
  assert.equal(s.deletions, 10);
  assert.equal(s.filesTouched, 2);
  // Both files are touched by 2 commits, so the alphabetical tie-break decides the order.
  assert.deepEqual(s.topFiles, [
    { file: "kiosk.py", commitCount: 2 },
    { file: "README.md", commitCount: 2 },
  ]);
  assert.equal(s.pullRequestsMerged, 1);
  assert.equal(s.firstCommitAt, "2026-12-10T09:00:00Z");
});

test("empty window gives zeros, not errors", () => {
  const s = summarize({ commits: [], pullRequests: [], releases: [] });
  assert.equal(s.commitCount, 0);
  assert.equal(s.firstCommitAt, null);
});

test("rejects a bad repo name", async () => {
  await assert.rejects(collectFacts({ repo: "nope", client }), /owner\/name/);
});
