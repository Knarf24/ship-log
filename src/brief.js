// Turns the facts into a fact sheet plus writing rules.
// Whoever drafts the post (a person, Claude in chat, or an API call later) works from this and nothing else.

import { localDate } from "./time.js";

const ymd = (iso, tz) => localDate(iso, tz) ?? "n/a";

export function buildBrief(facts, summary, angle) {
  const s = summary;
  const lines = [];
  lines.push(`Project: ${facts.repo.fullName}${facts.repo.description ? ` (${facts.repo.description})` : ""}`);
  lines.push(`Window: ${facts.window.since ?? "start"} to ${facts.window.until ?? "now"}`);
  lines.push(`Time zone: ${facts.tz ?? "UTC"}`);
  lines.push(`Angle: ${angle.angle} (${angle.reason})`);
  if (facts.truncated) lines.push(`Note: only the newest ${facts.commits.length} commits were read (${facts.omittedCommits} older ones skipped), so the counts below are partial.`);
  lines.push("");
  lines.push("Numbers you may use:");
  lines.push(`- commits: ${s.commitCount}`);
  lines.push(`- active days: ${s.activeDays}`);
  lines.push(`- lines added: ${s.additions}`);
  lines.push(`- lines removed: ${s.deletions}`);
  lines.push(`- files touched: ${s.filesTouched}`);
  lines.push(`- pull requests merged: ${s.pullRequestsMerged}`);
  lines.push(`- releases: ${s.releaseCount}`);
  lines.push(`- first commit: ${ymd(s.firstCommitAt, facts.tz)}, last commit: ${ymd(s.lastCommitAt, facts.tz)}`);
  if (s.topFiles.length) {
    lines.push("- most-touched files: " + s.topFiles.map((f) => `${f.file} (${f.commitCount} ${f.commitCount === 1 ? "commit" : "commits"})`).join(", "));
  }
  lines.push("");
  lines.push("What happened, oldest first:");
  for (const c of facts.commits) {
    lines.push(`- ${ymd(c.date, facts.tz)}: ${c.message} (+${c.additions}/-${c.deletions}, ${c.files.length} files)`);
  }
  for (const p of facts.pullRequests) lines.push(`- PR #${p.number} merged ${ymd(p.mergedAt, facts.tz)}: ${p.title}`);
  for (const r of facts.releases) lines.push(`- Release ${r.tag} published ${ymd(r.publishedAt, facts.tz)}`);
  lines.push("");
  lines.push("Rules for the draft:");
  lines.push("- Use only the facts above. Do not invent reasons, feelings, users or results.");
  lines.push("- Write every number as digits, never as words. Use only numbers listed above.");
  lines.push("- Write dates as YYYY-MM-DD or as Month Day, and only dates listed above.");
  lines.push("- First person, plain and conversational. No em dashes. Short enough for a LinkedIn post.");
  lines.push("- Open with the angle: what shipped, what was fixed, or what was cleaned up.");
  return lines.join("\n");
}
