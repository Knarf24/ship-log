// Collects the raw facts about a repo for a time window.
// Nothing here is interpreted. Interpretation lives in summary.js.

import { makeClient } from "./github.js";
import { validTz } from "./time.js";

const firstLine = (s = "") => s.split("\n")[0].trim();

export async function collectFacts({ repo, since, until, maxCommits, tz, client = makeClient() }) {
  if (tz && !validTz(tz)) throw new Error(`Unknown time zone "${tz}". Use a name like America/New_York.`);
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error(`Expected "owner/name", got "${repo}"`);
  const win = new URLSearchParams();
  if (since) win.set("since", new Date(since).toISOString());
  if (until) win.set("until", new Date(until).toISOString());
  const q = win.toString() ? `?${win}` : "";

  const info = await client.get(`/repos/${repo}`);
  const list = await client.getAll(`/repos/${repo}/commits${q}`);

  // Merge commits carry no changes of their own, so they are left out of the facts.
  const allSingles = list.filter((c) => (c.parents ?? []).length <= 1);
  // The list is newest first. A cap keeps the newest commits and says so in the result.
  const singles = maxCommits ? allSingles.slice(0, maxCommits) : allSingles;
  const truncated = singles.length < allSingles.length;
  const commits = [];
  for (const c of singles) {
    const d = await client.get(`/repos/${repo}/commits/${c.sha}`);
    commits.push({
      sha: d.sha,
      message: firstLine(d.commit.message),
      date: d.commit.author.date,
      additions: d.stats?.additions ?? 0,
      deletions: d.stats?.deletions ?? 0,
      files: (d.files ?? []).map((f) => f.filename),
    });
  }
  commits.sort((a, b) => a.date.localeCompare(b.date));

  const inWindow = (iso) =>
    iso &&
    (!since || new Date(iso) >= new Date(since)) &&
    (!until || new Date(iso) <= new Date(until));

  const pulls = await client.getAll(`/repos/${repo}/pulls?state=all&sort=updated&direction=desc`);
  const pullRequests = pulls
    .filter((p) => inWindow(p.merged_at))
    .map((p) => ({ number: p.number, title: p.title, mergedAt: p.merged_at }));

  const rel = await client.getAll(`/repos/${repo}/releases`);
  const releases = rel
    .filter((r) => inWindow(r.published_at))
    .map((r) => ({ tag: r.tag_name, name: r.name || r.tag_name, publishedAt: r.published_at }));

  return {
    repo: {
      fullName: info.full_name,
      description: info.description,
      language: info.language,
      url: info.html_url,
    },
    window: { since: since ?? null, until: until ?? null },
    tz: tz ?? null,
    truncated,
    omittedCommits: allSingles.length - singles.length,
    commits,
    pullRequests,
    releases,
  };
}
