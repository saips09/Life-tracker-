/** Date helpers. Days are plain YYYY-MM-DD strings in the device's local calendar. */

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date of a Date (defaults to now). */
export const localISO = (d: Date = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Parse a YYYY-MM-DD at noon UTC so arithmetic never crosses a DST edge. */
const noon = (iso: string) => new Date(iso + 'T12:00:00Z');

export const addDays = (iso: string, n: number) => {
  const d = noon(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** 0 = Sunday … 6 = Saturday */
export const dayOfWeek = (iso: string) => noon(iso).getUTCDay();

export const isWeekday = (iso: string) => {
  const dow = dayOfWeek(iso);
  return dow >= 1 && dow <= 5;
};

/** Monday of the week containing `iso`. */
export const mondayOf = (iso: string) => addDays(iso, -((dayOfWeek(iso) + 6) % 7));

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** "Jan 4" */
export const shortDate = (iso: string) => {
  const d = noon(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

/** "Friday, Jan 1" */
export const longDate = (iso: string) => `${WEEKDAYS[dayOfWeek(iso)]}, ${shortDate(iso)}`;

/** "Jan 4 – 8", or "Dec 28 – Jan 1" across months */
export const rangeLabel = (a: string, b: string) => {
  const da = noon(a);
  const db = noon(b);
  return da.getUTCMonth() === db.getUTCMonth()
    ? `${shortDate(a)} – ${db.getUTCDate()}`
    : `${shortDate(a)} – ${shortDate(b)}`;
};

/** Days from a to b inclusive. */
export const daysBetween = (a: string, b: string) => {
  const out: string[] = [];
  for (let d = a; d <= b; d = addDays(d, 1)) out.push(d);
  return out;
};
