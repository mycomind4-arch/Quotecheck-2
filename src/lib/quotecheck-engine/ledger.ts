/**
 * Typed financial ledger (TypeScript port of src/quotecheck_ledger.py, extended).
 *
 * Only charge rows add to cost. Subtotals/totals/tax/payments are checkpoints that
 * are each reconciled independently against what the charges actually add up to.
 */
import { percentOf } from "./money";
import type { LedgerResult, LedgerRow, Reconciliation } from "./types";

const CHARGE = new Set(["line_item", "fee", "adjustment"]);
const REDUCE = new Set(["discount", "credit"]);

function sum(rows: LedgerRow[]): number {
  return rows.reduce((a, r) => a + r.cents, 0);
}

function status(delta: number): Reconciliation["status"] {
  const d = Math.abs(delta);
  if (d === 0) return "match";
  if (d <= 2) return "rounding"; // up to 2 cents is a rounding artifact
  return "mismatch";
}

function rec(
  id: string,
  label: string,
  detail: string,
  expected: number,
  actual: number,
  evidence: LedgerRow[] = [],
): Reconciliation {
  const delta = actual - expected;
  return {
    id,
    label,
    detail,
    expectedCents: expected,
    actualCents: actual,
    deltaCents: delta,
    status: status(delta),
    evidence: evidence.map((r) => r.evidence),
  };
}

/** Parse a stated tax rate like "8.25%" or "(8.25%)" out of a tax row's text. Returns basis points. */
export function taxRateBp(text: string): number | null {
  const m = text.match(/(\d{1,2}(?:\.\d{1,4})?)\s*%/);
  if (!m) return null;
  return Math.round(parseFloat(m[1]) * 100);
}

export function buildLedger(rows: LedgerRow[]): LedgerResult {
  // Repeated identical rows on different pages are NOT merged (legitimate repeats exist),
  // but the same evidence id can never be counted twice.
  const seen = new Set<string>();
  const unique = rows.filter((r) => {
    if (seen.has(r.evidence.id)) return false;
    seen.add(r.evidence.id);
    return true;
  });

  const charges = unique.filter((r) => CHARGE.has(r.type));
  const reductions = unique.filter((r) => REDUCE.has(r.type));
  const taxRows = unique.filter((r) => r.type === "tax");
  const totals = unique.filter((r) => r.type === "project_total");
  const docSubs = unique.filter((r) => r.type === "document_subtotal");
  const catSubs = unique.filter((r) => r.type === "category_subtotal");
  const payments = unique.filter((r) => r.type === "deposit" || r.type === "payment");

  const chargesCents = sum(charges);
  const reductionsCents = sum(reductions);
  const pretaxCents = chargesCents - reductionsCents;
  const taxCents = sum(taxRows);
  const calculatedTotalCents = pretaxCents + taxCents;
  const printedTotalCents = totals.length ? totals[totals.length - 1].cents : null;

  const recs: Reconciliation[] = [];

  // 1. Each section subtotal vs the rows in that section.
  for (const sub of catSubs) {
    const idx = unique.indexOf(sub);
    // Walk back over contiguous charge/reduce rows until the previous checkpoint.
    const members: LedgerRow[] = [];
    for (let i = idx - 1; i >= 0; i--) {
      const r = unique[i];
      if (CHARGE.has(r.type) || REDUCE.has(r.type)) members.unshift(r);
      else if (r.type === "informational") continue;
      else break;
    }
    // Many contractor PDFs print every section subtotal together after all sections.
    // Prefer matching category rows across the document, then fall back to the local block.
    const categoryKey = sub.description
      .toLowerCase()
      .match(
        /materials?|labor|labour|equipment|parts|services?|fees?|charges?|disposal|permits?|demolition|installation|supplies?/,
      )?.[0];
    const tagged = categoryKey
      ? unique.filter(
          (row) =>
            (CHARGE.has(row.type) || REDUCE.has(row.type)) &&
            row.category?.toLowerCase().includes(categoryKey),
        )
      : [];
    const use = tagged.length > 0 ? tagged : members;
    if (use.length >= 1) {
      const actual =
        sum(use.filter((m) => CHARGE.has(m.type))) - sum(use.filter((m) => REDUCE.has(m.type)));
      recs.push(
        rec(
          `cat:${sub.evidence.id}`,
          /subtotal|total/i.test(sub.description)
            ? sub.description
            : `${sub.description || "Section"} subtotal`,
          tagged.length
            ? `Printed subtotal vs. ${use.length} matching category row(s)`
            : `Printed subtotal vs. the ${use.length} rows above it`,
          sub.cents,
          actual,
          [sub, ...use],
        ),
      );
    }
  }

  // 2. Document/contractor subtotal vs all pre-tax charges (the last one wins; earlier = page carry).
  if (docSubs.length) {
    const last = docSubs[docSubs.length - 1];
    recs.push(
      rec(
        "doc-subtotal",
        "Contractor subtotal vs. sum of charges",
        `Printed pre-tax subtotal vs. ${charges.length} charge rows (subtotals excluded)`,
        last.cents,
        pretaxCents,
        [last],
      ),
    );
  }

  // 3. Tax vs the stated rate applied to the pre-tax base.
  for (const t of taxRows) {
    const bp = taxRateBp(t.evidence.text);
    if (bp !== null) {
      const base = docSubs.length ? docSubs[docSubs.length - 1].cents : pretaxCents;
      recs.push(
        rec(
          `tax:${t.evidence.id}`,
          `Sales tax at ${(bp / 100).toFixed(2)}%`,
          `Stated rate applied to the ${docSubs.length ? "printed" : "computed"} pre-tax amount`,
          t.cents,
          percentOf(base, bp),
          [t],
        ),
      );
    }
  }

  // 4. Printed project total vs pretax + tax.
  if (printedTotalCents !== null) {
    const basis = docSubs.length ? docSubs[docSubs.length - 1].cents : pretaxCents;
    recs.push(
      rec(
        "project-total",
        "Project total vs. subtotal + tax",
        "Printed total vs. pre-tax amount plus printed tax",
        printedTotalCents,
        basis + taxCents,
        totals,
      ),
    );
  }

  // 5. Payment schedule vs project total. Deposits/payments are never added to cost.
  const paymentScheduleCents = sum(payments);
  const target = printedTotalCents ?? calculatedTotalCents;
  if (payments.length >= 2) {
    recs.push(
      rec(
        "payment-schedule",
        "Payment schedule vs. project total",
        `${payments.length} scheduled payments vs. the ${printedTotalCents !== null ? "printed" : "calculated"} total`,
        target,
        paymentScheduleCents,
        payments,
      ),
    );
  }

  // 6. Per-line qty x unit price.
  for (const r of charges) {
    if (r.qty && r.unitCents) {
      const expected = Math.round(r.qty * r.unitCents);
      const delta = r.cents - expected;
      if (Math.abs(delta) > Math.max(100, Math.round(r.cents * 0.02))) {
        recs.push(
          rec(
            `qty:${r.evidence.id}`,
            `${r.description}: quantity × unit price`,
            `${r.qty} × unit price does not equal the stated amount`,
            expected,
            r.cents,
            [r],
          ),
        );
      }
    }
  }

  return {
    chargesCents,
    reductionsCents,
    pretaxCents,
    taxCents,
    calculatedTotalCents,
    printedTotalCents,
    paymentScheduleCents,
    reconciliations: recs,
    included: [...charges, ...reductions],
    checkpoints: [...catSubs, ...docSubs, ...taxRows, ...totals],
    payments,
  };
}
