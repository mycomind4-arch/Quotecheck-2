/**
 * Row classifier.
 *
 * The bug this exists to prevent: summing every dollar amount on the page. A quote
 * prints detail rows AND the subtotals of those rows, so a naive sum counts the
 * money twice (the Apex Roofing quote produced exactly 2x its real subtotal).
 *
 * Strategy, in priority order:
 *  1. Keyword rules decide what a row is (total, subtotal, tax, deposit, ...).
 *  2. A structural test promotes a row to "subtotal" when its amount equals the
 *     sum of the charge rows immediately above it — even if its label is unusual.
 *  3. Everything left that has a description + amount is a charge.
 * Subtotals / totals / payments are checkpoints and are NEVER added to charges.
 */
import { findMoney, parseCents } from "./money";
import type { LedgerRow, PageText, RowType } from "./types";

interface Rule {
  type: RowType;
  re: RegExp;
  reason: string;
}

// Order matters: first match wins. More specific rules go first.
const RULES: Rule[] = [
  {
    type: "informational",
    re: /\b(general\s+liability\s+(?:insurance|coverage)|workers'?\s+compensation(?:\s+insurance)?|insurance\s+(?:coverage|policy)\s+limit|coverage\s+limit|policy\s+limit|insured\s+(?:for|up\s+to)|bond(?:ed|ing)\s+(?:for|limit|coverage)|tax\s+(credit|incentive|rebate|deduction|exempt(ion)?)|federal\s+(credit|incentive)|utility\s+(rebate|incentive)|may\s+(qualify|apply)|could\s+(qualify|save)|potential(ly)?\s+(savings|credit|rebate)|estimated\s+(savings|rebate|credit)|energy\s+star\s+(rebate|credit)|financing|monthly\s+payment|per\s+month|apr\b)/i,
    reason:
      "Speculative incentive, financing figure, or estimate: not a billed amount, so it does not change the total",
  },
  {
    type: "payment",
    re: /\b(payment\s*(schedule|#?\d|due|milestone|installment|\d+\s*of)|installment|progress\s*payment|milestone\s*\d|due\s+(at|upon|on|before|after)|balance\s+due\s+(at|upon|on)|final\s+payment|payment\s+\d)/i,
    reason: "Payment-schedule entry: how the price is paid, not an additional cost",
  },
  {
    type: "deposit",
    re: /\b(deposit|down\s*payment|retainer|advance\s+payment|due\s+at\s+signing|due\s+upon\s+(signing|acceptance))\b/i,
    reason: "Deposit: a portion of the price paid up front, not an additional cost",
  },
  {
    type: "project_total",
    re: /\b(grand\s+total|project\s+total|total\s+(project|contract|price|cost|investment|amount\s+due|due|bid|quote|estimate)|contract\s+(price|total|sum|amount)|total\s+investment|amount\s+due|quote\s+total|estimate\s+total|bid\s+total|final\s+total|total\s+with\s+tax|total\s+incl)/i,
    reason: "Stated final total: used as a checkpoint, never added to charges",
  },
  {
    type: "project_total",
    re: /^\s*(total|totals|balance|total\s+due|total\s+price|total\s+cost|total\s+amount|net\s+total)\s*[:.\-–—]*\s*$/i,
    reason: 'Bare "Total" line: the stated final total, a checkpoint, never a charge',
  },
  {
    type: "document_subtotal",
    re: /^\s*sub-?total\s*$|\b(page\s*\d+\s*sub-?total|sub-?total\s*(page|carried|forward)|carried\s+forward|brought\s+forward|(contractor|project|job|all|combined|net|pre-?tax|before\s+tax)\s+sub-?total|sub-?total\s*(before|pre|excl)|total\s+before\s+tax|pre-?tax\s+total)/i,
    reason: "Document-level subtotal: a checkpoint over multiple sections",
  },
  {
    type: "tax",
    re: /\b(sales\s*tax|tax\s*\(?\d|tax\s+@|\btax\b(?!\s*(credit|incentive|rebate|exempt|id)))/i,
    reason: "Sales tax: verified against the stated rate, kept separate from charges",
  },
  {
    type: "category_subtotal",
    re: /\b(sub-?total|section\s+total|total\s+(materials|material|labor|labour|equipment|parts|services|fees|charges|other|disposal|permits|demolition|installation|supplies)|(materials|material|labor|labour|equipment|parts)\s+total|total\s+for\b)/i,
    reason: "Section subtotal: a checkpoint over the rows above it, not a charge",
  },
  {
    type: "discount",
    re: /\b(discount|promo(tion(al)?)?|coupon|savings|senior|military|loyalty|referral\s+credit|price\s+match)\b/i,
    reason: "Discount: reduces the price",
  },
  {
    type: "credit",
    re: /\b(credit|rebate|refund|trade-?in\s+allowance|less:?)\b/i,
    reason: "Credit: reduces the price",
  },
  {
    type: "fee",
    re: /\b(permit|inspection|disposal|dump|haul(ing)?|dumpster|mobilization|fuel\s+surcharge|surcharge|admin(istrative)?\s+fee|service\s+fee|processing\s+fee|trip\s+charge|environmental|delivery|freight|shipping)\b/i,
    reason: "Fee or pass-through charge",
  },
];

const NON_AMOUNT_HINT =
  /\b(license|lic\.?|phone|tel|fax|zip|invoice\s*#|quote\s*#|estimate\s*#|ref|account|policy|claim|permit\s*#|po\s*#|page\s+\d+\s+of|year|warranty|yr|years|sq\.?\s*ft|square\s+feet)\b/i;

const PAYMENT_MILESTONE =
  /\b(?:materials?|equipment)\s+delivery\b|\bjob\s+start\b|\btear[-\s]?off\s+completion\b|\b(?:at|upon|on)\s+(?:delivery|job\s+start|completion|signing|acceptance|tear[-\s]?off)\b/i;
const PERCENTAGE = /\b\d{1,3}(?:\.\d+)?\s*%/;

export function classifyLine(text: string, amountCents: number): { type: RowType; reason: string } {
  const t = text.toLowerCase();
  // A percentage tied to a project milestone is a staged payment, even when
  // the milestone wording ("materials delivery / job start") also resembles a fee.
  if (PERCENTAGE.test(t) && PAYMENT_MILESTONE.test(t)) {
    return {
      type: "payment",
      reason:
        "Percentage-based milestone payment: a portion of the quoted price, not an additional charge",
    };
  }
  for (const rule of RULES) {
    if (rule.re.test(t)) return { type: rule.type, reason: rule.reason };
  }
  return { type: "line_item", reason: "Priced work item or material" };
}

/** Pull the description portion of a line (everything before the final amount). */
function describe(line: string, firstMoneyIndex: number): string {
  return line
    .slice(0, firstMoneyIndex)
    .replace(/\s*\d+(?:\.\d+)?\s*(?:x|×|@)\s*$/i, "")
    .replace(/[.·…_\-–—:|]{2,}/g, " ")
    .replace(/\s+/g, " ")
    .replace(/[:\-–—|]\s*$/, "")
    .trim();
}

/**
 * Prose and conditional amounts are NOT billed rows. Examples:
 *   "Decking replacement at $95 per sheet, up to 10 sheets"   (a unit rate, not a charge)
 *   "Cash discount: $500 off if paid in cash"                 (a conditional offer)
 *   "Late fee of $50 applies after 30 days"                   (contingent)
 * A billed row has its amount at the END of the line (right-aligned column). If the amount
 * is followed by more than a few words, or the line reads as a sentence with a condition,
 * we record it as informational so it can never move the totals.
 */
const RATE_AFTER =
  /^\s*(?:\/|per\b|each\b|ea\b|a\s+(?:sheet|sq|square|foot|ft|hour|hr|day|unit|linear)|an?\s+hour|\bper\b)/i;
const CONDITIONAL =
  /\b(if|when|unless|should|provided|in\s+the\s+event|may\s+(be|apply)|will\s+(be\s+)?(billed|charged|apply)|applies|applicable|after\s+\d+|up\s+to|not\s+to\s+exceed|optional|available|offer|only\s+if|whichever)\b/i;

function isProseAmount(line: string, last: { raw: string; index: number }): boolean {
  const after = line.slice(last.index + last.raw.length).trim();
  if (RATE_AFTER.test(after)) return true; // "$95 per sheet"
  const wordsAfter = after
    .replace(/[.,;:]+$/g, "")
    .split(/\s+/)
    .filter(Boolean).length;
  if (wordsAfter >= 3 && CONDITIONAL.test(line)) return true; // "$500 off if paid in cash"
  if (
    /\b(of|for|at|is|are|will|would|can|may)\s*\$/i.test(line.slice(0, last.index + 1)) &&
    wordsAfter >= 2
  )
    return true; // "Deposit of $6,000 due at signing"
  return false;
}

const QTY_RE = /(\d+(?:\.\d+)?)\s*(?:x|×|@)\s*\$?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/i;
const TABLE_QTY_RE = /(\d+(?:\.\d+)?)\s*(SQ|LF|PC|EA|LS|HR|HRS|FT|SF|SY|CY|GAL|LB|BOX|ROLL)\b/i;

/** Detect a category from the nearest preceding header-like line (no amount, short, title-ish). */
function isHeader(line: string): boolean {
  if (findMoney(line).length) return false;
  const t = line.trim();
  if (t.length < 3 || t.length > 60) return false;
  if (/[.!?]$/.test(t)) return false;
  const words = t.split(/\s+/);
  if (words.length > 7) return false;
  const letters = t.replace(/[^A-Za-z]/g, "");
  if (!letters) return false;
  const upper = letters.replace(/[^A-Z]/g, "").length / letters.length;
  const titleCase = words.every(
    (w) => /^[A-Z0-9&(/]/.test(w) || /^(and|of|the|for|&|to)$/i.test(w),
  );
  return upper > 0.7 || titleCase;
}

export function buildRows(pages: PageText[]): LedgerRow[] {
  const rows: LedgerRow[] = [];
  let category: string | undefined;

  for (const page of pages) {
    page.lines.forEach((rawLine, li) => {
      const line = rawLine.replace(/\s+/g, " ").trim();
      if (!line) return;

      if (isHeader(line)) {
        category = line.replace(/[:]$/, "");
        return;
      }

      const monies = findMoney(line);
      if (monies.length === 0) return;
      if (NON_AMOUNT_HINT.test(line) && !/\$/.test(line)) return;

      // The row amount is the LAST money on the line (right-aligned amount column).
      // If a qty x unit pattern exists, the unit price is the earlier figure.
      const last = monies[monies.length - 1];
      let desc = describe(line, monies[0].index);
      const tableQty = line.match(TABLE_QTY_RE);
      if (tableQty) {
        const suffixIndex = desc.lastIndexOf(tableQty[0]);
        if (suffixIndex >= 0) desc = desc.slice(0, suffixIndex).trim();
      }
      if (!desc) desc = line.replace(last.raw, "").trim() || "Unlabeled amount";

      let { type, reason } = classifyLine(desc || line, last.cents);

      // Prose/conditional amounts never touch the totals, EXCEPT payment-schedule rows,
      // which are classified separately and are already non-additive.
      if (
        isProseAmount(line, last) &&
        type !== "payment" &&
        type !== "deposit" &&
        type !== "project_total" &&
        type !== "tax"
      ) {
        type = "informational";
        reason =
          "Appears inside a sentence (a rate, condition, or contingent offer), not a billed row, so it is not added to the total";
      }

      // A negative amount on an ambiguous charge is a credit.
      let cents = last.cents;
      if (cents < 0 && (type === "line_item" || type === "fee")) {
        type = "credit";
        reason = "Negative amount: treated as a credit";
        cents = Math.abs(cents);
      } else if (cents < 0) {
        cents = Math.abs(cents);
      }

      let qty: number | undefined;
      let unitCents: number | undefined;
      const qm = line.match(QTY_RE);
      if ((type === "line_item" || type === "fee") && qm) {
        qty = parseFloat(qm[1]);
        const u = parseCents(qm[2].includes(".") ? qm[2] : qm[2] + ".00");
        if (u !== null) unitCents = u;
      } else if ((type === "line_item" || type === "fee") && tableQty && monies.length >= 2) {
        // Common contractor table: quantity/unit, unit price, then extended amount.
        qty = parseFloat(tableQty[1]);
        unitCents = Math.abs(monies[0].cents);
      }

      rows.push({
        type,
        description: desc || "Unlabeled amount",
        cents,
        category,
        qty,
        unitCents,
        evidence: { page: page.page, text: line, id: `${page.page}:${li}` },
        reason,
        confidence: 0.8,
      });
    });
  }

  promoteStructuralSubtotals(rows);
  return rows;
}

/**
 * Structural subtotal detection. If a row's amount exactly equals the sum of the
 * run of charge rows directly above it (since the previous checkpoint), it is a
 * subtotal regardless of what the label says. This catches "Materials  $7,975.45".
 */
function promoteStructuralSubtotals(rows: LedgerRow[]): void {
  let runStart = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const isCheckpoint =
      r.type === "category_subtotal" ||
      r.type === "document_subtotal" ||
      r.type === "project_total" ||
      r.type === "tax" ||
      r.type === "deposit" ||
      r.type === "payment";
    if (isCheckpoint) {
      runStart = i + 1;
      continue;
    }
    if (r.type !== "line_item" && r.type !== "fee") continue;
    if (i - runStart < 2) continue; // need at least two rows to sum

    // Try every suffix-window of the run: does r equal the sum of rows[j..i-1]?
    let running = 0;
    for (let j = i - 1; j >= runStart; j--) {
      const c = rows[j];
      if (c.type === "line_item" || c.type === "fee") running += c.cents;
      else if (c.type === "discount" || c.type === "credit") running -= c.cents;
      else continue;
      if (i - j >= 2 && running === r.cents && r.cents > 0) {
        rows[i] = {
          ...r,
          type: "category_subtotal",
          reason: `Equals the sum of the ${i - j} rows above it, so it is a subtotal, not a charge`,
          confidence: 0.95,
        };
        runStart = i + 1;
        break;
      }
    }
  }
}
