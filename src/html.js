// Small helpers shared by the card layouts.
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// Text copied from outside (commit messages, file names, repo name). Tests keep it out of the number check.
export const v = (s) => `<span data-v>${esc(s)}</span>`;
export const num = (x) => x.toLocaleString("en-US");
export const clip = (s, max) => {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).trimEnd()}…`;
};
export const plural = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;
