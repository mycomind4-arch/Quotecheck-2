/** Integer-cents money helpers. No floating point arithmetic on currency. */

export const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function fmt(cents: number): string {
  return usd.format(cents / 100);
}

export function fmtSigned(cents: number): string {
  if (cents === 0) return usd.format(0);
  return (cents > 0 ? "+" : "−") + usd.format(Math.abs(cents) / 100);
}

/** Parse "$1,234.56", "(1,234.56)", "1234.5", "-$20" into cents. Returns null if not money. */
export function parseCents(raw: string): number | null {
  let s = raw.trim();
  if (!s) return null;
  let negative = false;
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1);
  }
  if (s.startsWith("-") || s.startsWith("−") || s.startsWith("–")) {
    negative = true;
    s = s.slice(1);
  }
  s = s.replace(/^\$/, "").replace(/\$/g, "");
  if (s.startsWith("-") || s.startsWith("−")) {
    negative = !negative;
    s = s.slice(1);
  }
  s = s.replace(/,/g, "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  const cents = parseInt(whole, 10) * 100 + parseInt((frac + "00").slice(0, 2), 10);
  if (!Number.isSafeInteger(cents)) return null;
  return negative ? -cents : cents;
}

/** Percent of cents using half-up rounding, integer-safe. rateBp = basis points (825 = 8.25%). */
export function percentOf(cents: number, rateBp: number): number {
  return Math.round((cents * rateBp) / 10000);
}

/**
 * Money tokens inside a line. Accepted forms:
 *   $1,234.56  $1234.56  $6,000  $850  1,234.56  (1,234.56)  -$20.00  $ 1,200
 * A bare number WITHOUT a "$" must have cents (so "2,400 sq ft" or "30 squares" are never money).
 * A "$" amount may omit cents. Digit groups are consumed greedily so "$6,000" is never read as "$6".
 */
export const MONEY_RE = new RegExp(
  [
    // $-prefixed: whole dollars or with cents, comma-grouped or plain
    String.raw`\(?[-−–]?\s?\$\s?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?\)?`,
    // bare: must have exactly two decimals
    String.raw`\(?[-−–]?(?<![\d.,$])(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}(?![\d])(?!\s?%)\)?`,
  ].join("|"),
  "g",
);

export function findMoney(line: string): { raw: string; cents: number; index: number }[] {
  const out: { raw: string; cents: number; index: number }[] = [];
  for (const m of line.matchAll(MONEY_RE)) {
    const cleaned = m[0].replace(/\s/g, "");
    const cents = parseCents(cleaned);
    if (cents !== null) out.push({ raw: m[0], cents, index: m.index ?? 0 });
  }
  return out;
}
