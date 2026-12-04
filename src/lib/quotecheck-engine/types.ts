/** Shared domain types. All money is integer CENTS, never floats. */

export type RowType =
  | "line_item"
  | "category_subtotal"
  | "document_subtotal"
  | "tax"
  | "discount"
  | "credit"
  | "fee"
  | "adjustment"
  | "deposit"
  | "payment"
  | "project_total"
  | "informational";

export interface Evidence {
  page: number;
  /** Exact text of the line as extracted. */
  text: string;
  /** Stable id: `${page}:${lineIndex}` so repeated values are never silently merged. */
  id: string;
}

export interface LedgerRow {
  type: RowType;
  description: string;
  cents: number;
  category?: string;
  qty?: number;
  unitCents?: number;
  evidence: Evidence;
  /** Why the classifier chose this type (shown to the user). */
  reason: string;
  confidence: number; // 0..1
}

export interface Reconciliation {
  id: string;
  label: string;
  detail: string;
  expectedCents: number;
  actualCents: number;
  deltaCents: number;
  status: "match" | "rounding" | "mismatch";
  evidence?: Evidence[];
}

export interface LedgerResult {
  chargesCents: number;
  reductionsCents: number;
  pretaxCents: number;
  taxCents: number;
  calculatedTotalCents: number;
  printedTotalCents: number | null;
  paymentScheduleCents: number;
  reconciliations: Reconciliation[];
  included: LedgerRow[];
  checkpoints: LedgerRow[];
  payments: LedgerRow[];
}

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export type FindingKind =
  | "exclusion"
  | "scope_gap"
  | "red_flag"
  | "math"
  | "assumption"
  | "allowance"
  | "payment_term";

export interface Finding {
  id: string;
  /** True when produced by the AI reviewer (quote independently verified against the document). */
  ai?: boolean;
  kind: FindingKind;
  severity: Severity;
  title: string;
  /** Plain-English explanation of why this matters to the homeowner. */
  why: string;
  /** Verbatim quote from the document when this came from the text. */
  quote?: string;
  page?: number;
  /** Question to ask the contractor. */
  ask?: string;
  /** Rough exposure in cents when it can be bounded. */
  exposureCents?: number;
}

export interface QuoteMeta {
  vendor: string | null;
  project: string | null;
  trade: TradeKey;
  tradeLabel: string;
  quoteNumber: string | null;
  date: string | null;
}

export type TradeKey =
  | "roofing"
  | "hvac"
  | "plumbing"
  | "electrical"
  | "painting"
  | "flooring"
  | "remodel"
  | "windows"
  | "landscaping"
  | "general";

export interface PageText {
  page: number;
  lines: string[];
  ocr: boolean;
}

export interface Analysis {
  fileName: string;
  pages: PageText[];
  usedOcr: boolean;
  meta: QuoteMeta;
  rows: LedgerRow[];
  ledger: LedgerResult;
  findings: Finding[];
  questions: string[];
  score: TrustScore;
  warnings: string[];
  ai?: AiState;
}

export type AiState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "unavailable"; message: string }
  | { status: "done"; summary: string | null; rejected: number; model: string; fallback: boolean };

export interface TrustScore {
  /** 0-100, higher = safer to sign. */
  value: number;
  grade: "A" | "B" | "C" | "D" | "F";
  verdict: string;
  breakdown: { label: string; delta: number }[];
}
