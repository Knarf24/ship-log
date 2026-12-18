// Thin GitHub REST client. Uses only fetch, so it needs no dependencies.
// The `fetchImpl` argument exists so tests can run without the network.

const API = "https://api.github.com";

export function makeClient({ token = process.env.GITHUB_TOKEN, fetchImpl = fetch } = {}) {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "ship-log",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  async function get(path) {
    const res = await fetchImpl(`${API}${path}`, { headers });
    if (!res.ok) {
      const hint = res.status === 403 || res.status === 429 ? " (rate limited? set GITHUB_TOKEN)" : "";
      throw new Error(`GitHub ${res.status} for ${path}${hint}`);
    }
    return res.json();
  }

  // Follows pages of 100 until a short page comes back, up to maxPages.
  async function getAll(path, maxPages = 10) {
    const sep = path.includes("?") ? "&" : "?";
    const out = [];
    for (let page = 1; page <= maxPages; page++) {
      const items = await get(`${path}${sep}per_page=100&page=${page}`);
      out.push(...items);
      if (items.length < 100) break;
    }
    return out;
  }

  return { get, getAll };
}
