/**
 * AI trust layer.
 *
 * Principles:
 *  1. The model NEVER produces or alters a dollar figure that feeds the ledger. The
 *     deterministic engine owns all arithmetic. AI only adds *qualitative* findings,
 *     a plain-English summary, and negotiation questions.
 *  2. Every AI finding must quote the document. We verify the quote actually appears in
 *     the text (whitespace/case/punctuation-insensitive). Unverifiable findings are dropped.
 *  3. AI findings are labeled as AI-assisted in the UI and carry the verified page.
 *  4. Anything malformed is discarded rather than repaired into something plausible.
 */
import type { Finding, FindingKind, PageText, Severity } from "./types";

export interface RawAiFinding {
  title?: unknown;
  kind?: unknown;
  severity?: unknown;
  quote?: unknown;
  why?: unknown;
  ask?: unknown;
}

export interface RawAiResult {
  summary?: unknown;
  findings?: unknown;
  questions?: unknown;
}

export interface AiResult {
  summary: string | null;
  findings: Finding[];
  questions: string[];
  /** How many model findings were dropped because the quote could not be verified. */
  rejected: number;
  model: string;
}

const KINDS: FindingKind[] = [
  "exclusion",
  "scope_gap",
  "red_flag",
  "allowance",
  "assumption",
  "payment_term",
];
const SEVS: Severity[] = ["critical", "high", "medium", "low"];

/** Normalize for fuzzy-but-honest matching: lowercase, collapse whitespace, strip punctuation. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[^a-z0-9$%.#]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Find a quote in the document. Returns the 1-based page where it appears, or null.
 * The quote must be at least 12 normalized characters (so "and" can't "verify" anything)
 * and must appear contiguously within a single page's text OR across adjacent lines.
 */
export function locateQuote(quote: string, pages: PageText[]): number | null {
  const q = norm(quote);
  if (q.length < 12) return null;
  for (const p of pages) {
    const hay = norm(p.lines.join(" "));
    if (hay.includes(q)) return p.page;
  }
  return null;
}

function str(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : null;
}

export function verifyAi(
  raw: RawAiResult,
  pages: PageText[],
  model: string,
  existing: Finding[],
): AiResult {
  const out: Finding[] = [];
  let rejected = 0;
  const seenQuotes = new Set(existing.map((f) => (f.quote ? norm(f.quote) : "")).filter(Boolean));
  const list = Array.isArray(raw.findings) ? raw.findings.slice(0, 25) : [];

  list.forEach((item, i) => {
    const f = (item ?? {}) as RawAiFinding;
    const title = str(f.title, 140);
    const quote = str(f.quote, 400);
    const why = str(f.why, 600);
    if (!title || !quote || !why) {
      rejected++;
      return;
    }
    const page = locateQuote(quote, pages);
    if (page === null) {
      rejected++;
      return;
    } // the model invented or paraphrased: reject
    const nq = norm(quote);
    // Skip findings that duplicate something the rule engine already caught.
    if ([...seenQuotes].some((s) => s && (s.includes(nq) || nq.includes(s)))) {
      rejected++;
      return;
    }
    seenQuotes.add(nq);
    const kind = KINDS.includes(f.kind as FindingKind) ? (f.kind as FindingKind) : "red_flag";
    const severity = SEVS.includes(f.severity as Severity) ? (f.severity as Severity) : "medium";
    out.push({
      id: `ai-${i + 1}`,
      ai: true,
      kind,
      severity,
      title: title,
      why,
      quote,
      page,
      ask: str(f.ask, 400) ?? undefined,
    });
  });

  const questions = (Array.isArray(raw.questions) ? raw.questions : [])
    .map((q) => str(q, 300))
    .filter((q): q is string => !!q)
    .slice(0, 8);

  return { summary: str(raw.summary, 900), findings: out, questions, rejected, model };
}

/**
 * Strip any dollar figures from a model summary that don't exist in the document or
 * ledger. If the summary mentions an amount we can't account for, we drop the whole
 * summary rather than show a number we can't stand behind.
 */
export function summaryIsGrounded(
  summary: string,
  allowedCents: Set<number>,
  pages: PageText[],
): boolean {
  const doc = pages.flatMap((p) => p.lines).join(" ");
  const amounts = summary.match(/\$\s?\d[\d,]*(?:\.\d{1,2})?/g) ?? [];
  for (const a of amounts) {
    const digits = a.replace(/[^0-9.]/g, "");
    const cents = Math.round(parseFloat(digits) * 100);
    if (allowedCents.has(cents)) continue;
    // Allow amounts that literally appear in the document text, any formatting.
    const plain = digits.replace(/\.00$/, "");
    const withCommas = Number(plain).toLocaleString("en-US");
    if (doc.includes(a.trim()) || doc.includes("$" + withCommas) || doc.includes(withCommas))
      continue;
    return false;
  }
  return true;
}

/** Robustly pull a JSON object out of a model reply (it may add prose or code fences). */
export function extractJson(text: string): unknown | null {
  if (!text) return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates = [fenced?.[1], text];
  for (const c of candidates) {
    if (!c) continue;
    const start = c.indexOf("{");
    const end = c.lastIndexOf("}");
    if (start === -1 || end <= start) continue;
    try {
      return JSON.parse(c.slice(start, end + 1));
    } catch {
      /* try next */
    }
  }
  return null;
}
