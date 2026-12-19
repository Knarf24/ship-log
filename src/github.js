// Thin GitHub REST client. Uses only fetch, so it needs no dependencies.
// The `fetchImpl` argument exists so tests can run without the network.

const API = "https://api.github.com";

export function makeClient({
  token = globalThis.process?.env?.GITHUB_TOKEN,
  fetchImpl = fetch,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
} = {}) {
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "ship-log",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  // Retries up to 5 times on 403, 429 and 5xx. Proxies and busy periods return these at random.
  async function get(path) {
    let res;
    for (let attempt = 1; attempt <= 5; attempt++) {
      res = await fetchImpl(`${API}${path}`, { headers });
      if (res.ok) return res.json();
      if (res.headers?.get?.("x-ratelimit-remaining") === "0") {
        const reset = Number(res.headers.get("x-ratelimit-reset"));
        const when = reset ? new Date(reset * 1000).toLocaleTimeString() : "later";
        throw new Error(`GitHub rate limit reached. It resets around ${when}. Anonymous visitors get 60 requests an hour.`);
      }
      const retryable = res.status === 403 || res.status === 429 || res.status >= 500;
      if (!retryable || attempt === 5) break;
      await sleep(2000 * attempt);
    }
    const hint = res.status === 403 || res.status === 429 ? " (rate limited? set GITHUB_TOKEN)" : "";
    throw new Error(`GitHub ${res.status} for ${path}${hint}`);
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
