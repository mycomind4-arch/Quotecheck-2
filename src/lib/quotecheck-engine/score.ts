import type { Finding, LedgerResult, TrustScore } from "./types";

/**
 * Trust score: 100 minus weighted penalties. Transparent by design: every point
 * deducted is listed in `breakdown` so the number is never a black box.
 */
const SEV_PENALTY = { critical: 18, high: 8, medium: 3, low: 1, info: 0 } as const;
const CAP: Record<string, number> = { critical: 54, high: 32, medium: 15, low: 5, info: 0 };

export function computeScore(findings: Finding[], ledger: LedgerResult): TrustScore {
  const buckets: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of findings) {
    if (f.severity === "info") continue;
    buckets[f.severity] += SEV_PENALTY[f.severity];
  }
  const breakdown: { label: string; delta: number }[] = [];
  let value = 100;
  for (const sev of ["critical", "high", "medium", "low"] as const) {
    const n = findings.filter((f) => f.severity === sev).length;
    if (!n) continue;
    const delta = Math.min(buckets[sev], CAP[sev]);
    value -= delta;
    breakdown.push({ label: `${n} ${sev}-severity finding${n > 1 ? "s" : ""}`, delta: -delta });
  }
  const mismatches = ledger.reconciliations.filter((r) => r.status === "mismatch").length;
  if (ledger.printedTotalCents === null) {
    value -= 6;
    breakdown.push({ label: "No clear project total found", delta: -6 });
  }
  if (ledger.included.length === 0) {
    value -= 20;
    breakdown.push({ label: "No itemized charges detected", delta: -20 });
  }
  if (mismatches === 0 && ledger.reconciliations.length >= 2) {
    breakdown.push({ label: "All printed totals reconcile", delta: 0 });
  }
  value = Math.max(0, Math.min(100, Math.round(value)));
  const grade = value >= 90 ? "A" : value >= 78 ? "B" : value >= 62 ? "C" : value >= 45 ? "D" : "F";
  const verdict =
    grade === "A"
      ? "Looks solid. Confirm the remaining details and you are in good shape."
      : grade === "B"
        ? "Generally sound, with a few things to nail down before signing."
        : grade === "C"
          ? "Real gaps. Get these resolved in writing before you sign."
          : grade === "D"
            ? "Significant concerns. Do not sign until the contractor answers these."
            : "Serious problems. Get another quote and do not pay anything yet.";
  return { value, grade, verdict, breakdown };
}
