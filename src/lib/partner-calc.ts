/**
 * The partner page's earnings calculator: the arithmetic and the words it shows. Used both to server-render
 * the default result (so the page reads correctly with no script) and by the calculator's script, so the two
 * can never disagree. The rate, ranges and words come from partnerPage in src/content/site.ts.
 */

export type Per = 'week' | 'month';

/** Numbers as shown everywhere on the page: whole, with thousands separators. */
export const money = (n: number) => Math.round(n).toLocaleString('en-US');

export interface CalcWords {
  currency: string;
  one: string;
  many: string;
  every: string;
  units: Record<Per, string>;
  invoiceSay: string;
  brings: string;
}

export interface CalcResult {
  /** "4 clients a month": the clients slider's value and aria-valuetext */
  clients: string;
  /** "AED 6,000": the invoice slider's value and aria-valuetext */
  invoice: string;
  /** "3,600": the big number */
  sum: string;
  /** "every month" */
  per: string;
  /** "AED 43,200": a year at this pace */
  year: string;
  /** "AED 900": from each client */
  each: string;
  /** "AED 3,600 every month": what the live region announces */
  read: string;
  /** "4 clients a month with an average invoice of AED 6,000 brings you AED 3,600 every month." */
  say: string;
}

/** earn = clients × invoice × rate; a year is 52 weeks or 12 months at that pace. */
export function calc(w: CalcWords, ratePercent: number, clients: number, invoice: number, per: Per): CalcResult {
  const rate = ratePercent / 100;
  const earn = clients * invoice * rate;
  const year = earn * (per === 'week' ? 52 : 12);
  const cur = (n: number) => `${w.currency} ${money(n)}`;
  const count = `${clients} ${clients === 1 ? w.one : w.many} ${w.units[per]}`;
  const every = `${w.every} ${w.units[per]}`;
  return {
    clients: count,
    invoice: cur(invoice),
    sum: money(earn),
    per: every,
    year: cur(year),
    each: cur(invoice * rate),
    read: `${cur(earn)} ${every}`,
    say: `${count}${w.invoiceSay}${cur(invoice)}${w.brings}${cur(earn)} ${every}.`,
  };
}

/** Switching week and month converts the count: a week holds about a quarter of a month's clients. */
export function convert(clients: number, to: Per, max: Record<Per, number>): number {
  return to === 'week' ? Math.max(1, Math.round(clients / 4)) : Math.min(max.month, clients * 4);
}

/** Where a range input's value sits, as a percentage, for the filled part of its track. */
export const at = (value: number, min: number, max: number) => `${(((value - min) / (max - min)) * 100).toFixed(2)}%`;
