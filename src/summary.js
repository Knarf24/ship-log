// Pure arithmetic over the facts. No network, no AI.
// Every number the drafting step is allowed to use comes from here.

import { localParts } from "./time.js";

export function summarize(facts) {
  const { commits, pullRequests, releases } = facts;
  const days = new Set(commits.map((c) => localParts(c.date, facts.tz).date)); // UTC unless facts.tz is set
  const perFile = new Map();
  for (const c of commits) {
    for (const f of new Set(c.files)) perFile.set(f, (perFile.get(f) ?? 0) + 1);
  }
  const topFiles = [...perFile.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([file, commitCount]) => ({ file, commitCount }));

  return {
    commitCount: commits.length,
    activeDays: days.size,
    additions: commits.reduce((n, c) => n + c.additions, 0),
    deletions: commits.reduce((n, c) => n + c.deletions, 0),
    filesTouched: perFile.size,
    topFiles,
    firstCommitAt: commits[0]?.date ?? null,
    lastCommitAt: commits.at(-1)?.date ?? null,
    pullRequestsMerged: pullRequests.length,
    releaseCount: releases.length,
  };
}
