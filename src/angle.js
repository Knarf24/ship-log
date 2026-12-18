// Picks the angle for a post using keyword rules over commit messages.
// No AI here, so the same facts always give the same answer.

const FIX = /\b(fix(es|ed)?|bug|broken|wrong|swap(ped)?|crash(es|ed)?|error)\b/i;
const CLEANUP = /\b(refactor|remov(e|ed|es)|simplify|simplified|rename[ds]?|tidy|replace[ds]?|docs?)\b/i;

export const ANGLES = { fix: "Bug Hunt", cleanup: "Cleanup", feature: "Shipped" };

export function tagCommit(message) {
  if (FIX.test(message)) return "fix";
  if (CLEANUP.test(message)) return "cleanup";
  return "feature";
}

// Returns { angle, tag, counts, reason }. `commits` must be oldest first, as collectFacts returns them.
export function pickAngle(facts) {
  const { commits, pullRequests = [], releases = [] } = facts;
  const counts = { fix: 0, cleanup: 0, feature: 0 };
  for (const c of commits) counts[tagCommit(c.message)]++;
  const total = commits.length;

  if (total === 0) {
    return { angle: ANGLES.feature, tag: "feature", counts, reason: "No commits in this window, defaulting to Shipped." };
  }

  // A tag wins when it covers more than half the commits.
  for (const tag of ["fix", "cleanup", "feature"]) {
    if (counts[tag] * 2 > total) {
      return { angle: ANGLES[tag], tag, counts, reason: `${counts[tag]} of ${total} commits are ${tag}-type.` };
    }
  }

  // A release is the strongest sign something shipped.
  if (releases.length > 0) {
    return { angle: ANGLES.feature, tag: "feature", counts, reason: "A release was published, so Shipped." };
  }

  // No majority: the newest commit decides. This also settles two-commit ties.
  const tag = tagCommit(commits[commits.length - 1].message);
  return { angle: ANGLES[tag], tag, counts, reason: `No majority, so the newest commit (${tag}-type) decides.` };
}
