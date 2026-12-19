// Dates and hours in a chosen time zone. With no zone, everything is UTC.
// Works in Node and in browsers.

export function validTz(tz) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function localParts(iso, tz) {
  if (!tz) return { date: iso.slice(0, 10), hour: Number(iso.slice(11, 13)) };
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(f.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

export const localDate = (iso, tz) => (iso ? localParts(iso, tz).date : null);
