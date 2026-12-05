/**
 * Findings engine. Deterministic, offline, and every text-derived finding carries the
 * verbatim quote + page so the user can verify it themselves (no hallucination possible).
 *
 * Four detectors:
 *  - exclusions: "not included", "by others", "excludes" ... (BidReader's core idea, rule-based)
 *  - red flags: pressure tactics, cash-only, large deposits, vague language
 *  - allowances / contingent pricing
 *  - scope gaps: trade-standard topics the document never mentions
 */
import { fmt } from "./money";
import { scopeFor, TRADE_DETECT, TRADE_LABELS } from "./trades";
import type { Finding, LedgerResult, PageText, QuoteMeta, Severity, TradeKey } from "./types";

interface Hit {
  page: number;
  line: string;
}

function allLines(pages: PageText[]): Hit[] {
  const out: Hit[] = [];
  for (const p of pages)
    for (const l of p.lines) if (l.trim()) out.push({ page: p.page, line: l.trim() });
  return out;
}

function clip(s: string, n = 220): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
}

let uid = 0;
const id = (p: string) => `${p}-${++uid}`;

// ── Trade + metadata detection ───────────────────────────────────────────────
export function detectTrade(text: string): TradeKey {
  let best: TradeKey = "general";
  let bestScore = 0;
  for (const t of TRADE_DETECT) {
    const n = (text.match(t.re) ?? []).length * t.weight;
    if (n > bestScore) {
      bestScore = n;
      best = t.key;
    }
  }
  return bestScore >= 3 ? best : "general";
}

export function detectMeta(pages: PageText[]): QuoteMeta {
  const text = pages.flatMap((p) => p.lines).join("\n");
  const first = pages[0]?.lines.filter((l) => l.trim()) ?? [];
  const vendorLine =
    first.find(
      (l) =>
        l.length < 80 &&
        !/^(quote|estimate|proposal|invoice|date|project|page|bid|prepared|customer|client|to:|from:)/i.test(
          l,
        ) &&
        !/\$\d/.test(l) &&
        /[A-Za-z]{3}/.test(l),
    ) ?? null;
  const vendor = vendorLine?.replace(/\s+[A-Z]{1,8}-\d{4}-\d{3,}\s*$/i, "").trim() || vendorLine;
  const quoteNumber =
    text.match(
      /\b(?:quote|estimate|proposal|bid|invoice)\s*(?:#|no\.?|number)\s*[:.]?\s*([A-Z0-9][A-Z0-9\-_/]{2,})/i,
    )?.[1] ??
    text.match(/\b([A-Z]{1,8}-\d{4}-\d{3,})\b/i)?.[1] ??
    null;
  const date =
    text.match(
      /\b(?:date|dated|issued)\s*[:.]?\s*([A-Z][a-z]+\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/i,
    )?.[1] ?? null;
  const project =
    text
      .match(/\b(?:project|job|scope|description)\s*(?!address\b)[:.]\s*(.{4,90})/i)?.[1]
      ?.trim() ?? null;
  const trade = detectTrade(text);
  return { vendor, project, trade, tradeLabel: TRADE_LABELS[trade], quoteNumber, date };
}

// ── Exclusions ───────────────────────────────────────────────────────────────
const EXCLUSION_PATTERNS: { re: RegExp; sev: Severity; why: string }[] = [
  {
    re: /\b(not\s+included|not\s+covered|excluded?|excludes?|exclusions?|does\s+not\s+include|do(es)?\s+not\s+cover|not\s+part\s+of\s+(this|the)\s+(quote|estimate|scope|price|contract))\b/i,
    sev: "high",
    why: "The contractor has explicitly carved this out of the price. If you need it, you will pay for it separately.",
  },
  {
    re: /\b(by\s+(others|owner|homeowner|client|customer)|owner[\s-]supplied|homeowner\s+(to|responsible|will)|customer\s+(to|responsible|will)\s+(provide|supply|arrange|pay))\b/i,
    sev: "high",
    why: "This is pushed onto you or another trade. It is real cost that is not in this total.",
  },
  {
    re: /\b(unless\s+otherwise|additional\s+(charges?|cost|fees?)\s+(may|will|apply)|extra\s+(charge|cost)|billed\s+(separately|extra|additionally)|at\s+additional\s+cost|will\s+be\s+(charged|billed)\s+(extra|additional))\b/i,
    sev: "high",
    why: "Pricing is contingent. The number on the page may not be the number you pay.",
  },
  {
    re: /\b(if\s+(additional|necessary|needed|required|discovered|found)|should\s+(additional|rot|damage)|any\s+(rot|damage|repairs?)\s+(discovered|found))\b/i,
    sev: "medium",
    why: "Conditional work with open-ended pricing. Ask for a unit price now so it is capped.",
  },
  {
    re: /\b(permit\s+fees?\s+(not|are\s+not)|taxes?\s+(not|are\s+not)\s+included|price\s+does\s+not\s+include\s+tax)\b/i,
    sev: "medium",
    why: "Costs you will still owe are not in this total.",
  },
];

function detectExclusions(hits: Hit[]): Finding[] {
  const out: Finding[] = [];
  const seen = new Set<string>();
  for (const h of hits) {
    for (const p of EXCLUSION_PATTERNS) {
      if (p.re.test(h.line)) {
        const key = h.line.toLowerCase().slice(0, 80);
        if (seen.has(key)) break;
        seen.add(key);
        out.push({
          id: id("exc"),
          kind: "exclusion",
          severity: p.sev,
          title: titleFromExclusion(h.line),
          why: p.why,
          quote: clip(h.line),
          page: h.page,
          ask: `Please confirm in writing what this costs if I need it: "${clip(h.line, 90)}"`,
        });
        break;
      }
    }
  }
  return out;
}

function titleFromExclusion(line: string): string {
  const l = line.replace(/^[\s•\-*–—\d.)]+/, "");
  const m = l.match(
    /\b(?:not\s+included|excluded?|excludes?|by\s+(?:others|owner|homeowner))\b[:\s-]*(.{3,60})/i,
  );
  if (m && m[1]) return "Excluded: " + m[1].replace(/[.;,]$/, "").trim();
  const words = l.split(/\s+/).slice(0, 9).join(" ");
  return "Carve-out: " + words + (l.split(/\s+/).length > 9 ? "…" : "");
}

// ── Allowances ───────────────────────────────────────────────────────────────
function detectAllowances(hits: Hit[]): Finding[] {
  const out: Finding[] = [];
  const seenTopics = new Set<string>();
  for (const h of hits) {
    if (!/\b(allowance|allow\.?\s*\$|up\s+to\s+\$|not\s+to\s+exceed|nte)\b/i.test(h.line)) continue;
    // A title/heading line ("Project: ... with decking allowance") names the concept but sets no terms.
    const isHeading =
      /^(project|scope|description|job|re|subject)\s*[-:]/i.test(h.line) && !/\$\s?\d/.test(h.line);
    if (isHeading) continue;
    // One finding per topic: key on the first meaningful noun before the word "allowance".
    const topic =
      h.line
        .toLowerCase()
        .match(/\b([a-z]{4,})\s+(?:replacement|allowance|work|materials?|fixtures?)/)?.[1] ??
      h.line
        .toLowerCase()
        .replace(/[^a-z ]/g, "")
        .split(/\s+/)
        .slice(0, 2)
        .join(" ");
    if (seenTopics.has(topic)) continue;
    seenTopics.add(topic);
    out.push({
      id: id("alw"),
      kind: "allowance",
      severity: "medium",
      title: "Allowance, not a fixed price",
      why: "An allowance is a placeholder budget. If your choices cost more, you pay the difference. Low allowances are how a quote looks cheap.",
      quote: clip(h.line),
      page: h.page,
      ask: "Is this allowance realistic for the quality I want? Can you show me current prices for comparable items?",
    });
  }
  return out;
}

// ── Red flags ────────────────────────────────────────────────────────────────
const RED_FLAGS: { re: RegExp; sev: Severity; title: string; why: string; ask: string }[] = [
  {
    re: /\b(cash\s+(only|discount|price|payment)|pay\s+in\s+cash|no\s+checks?|zelle\s+only|venmo\s+only)\b/i,
    sev: "critical",
    title: "Cash-only or cash-discount payment",
    why: "Cash-only terms leave no payment trail, remove chargeback protection, and are a hallmark of unlicensed or evasive operators.",
    ask: "Can I pay by check or card so there is a record? Why is cash required?",
  },
  {
    re: /\b(today\s+only|sign\s+(today|now|immediately)|(limited|special)[\s-]time|expires?\s+(today|tonight|tomorrow|in\s+\d+\s+(hours?|days?))|act\s+(now|fast)|(price|offer)\s+(good|valid)\s+(today|only\s+today)|must\s+(sign|decide)|lock\s+in\s+(today|now))\b/i,
    sev: "high",
    title: "Pressure to sign immediately",
    why: "Legitimate contractors let you compare bids. Artificial deadlines are a sales tactic that works by stopping you from getting a second quote.",
    ask: "Can you honor this price for 14 days while I compare bids?",
  },
  {
    re: /(\b100\s*%\s*(of\s+(the\s+)?(total|price|contract|balance)\s*)?(payment\s*)?(is\s+|are\s+)?(due\s+)?(up\s*-?front|in\s+advance|before\s+(work|we\s+start|starting)|at\s+signing|deposit)|\b(full|entire|total)\s+(payment|amount|balance|price)\s*(is\s+)?(due\s+)?(up\s*-?front|in\s+advance|before\s+(work|we\s+start|starting)|at\s+signing)|\bpay(ment)?\s+in\s+full\s+(before|at\s+signing|up\s*-?front)|\bpaid\s+in\s+full\s+(before|at\s+signing|up\s*-?front))/i,
    sev: "critical",
    title: "Full payment demanded up front",
    why: "Paying everything before work starts removes all your leverage. If the job is abandoned, the money is gone.",
    ask: "Can payments be tied to completed milestones instead?",
  },
  {
    re: /\b(storm\s+(damage|chaser)|insurance\s+(will\s+cover|claim\s+(help|assist))|we\s+(will\s+)?(waive|absorb|cover)\s+(your\s+)?deductible|deductible\s+(waiver|covered|paid))\b/i,
    sev: "critical",
    title: "Deductible waiver / insurance-claim language",
    why: "Waiving or absorbing your deductible is insurance fraud in most states, and it exposes you to claim denial or legal liability.",
    ask: "I do not want to be involved in anything that waives my deductible. Please remove this language.",
  },
  {
    re: /\b(no\s+(written\s+)?(contract|agreement)\s+(needed|required)|verbal\s+(agreement|contract)|handshake|we\s+don'?t\s+(do|use)\s+contracts?)\b/i,
    sev: "critical",
    title: "No written contract",
    why: "A written contract is your main legal protection. Many states legally require one over a dollar threshold.",
    ask: "I require a signed written contract that incorporates this quote.",
  },
  {
    re: /\b(non-?refundable|no\s+refunds?|all\s+sales\s+final|deposit\s+is\s+(non-?refundable|forfeited))\b/i,
    sev: "high",
    title: "Non-refundable deposit",
    why: "A non-refundable deposit means you lose it even if the contractor never starts or you cancel in your legal rescission window.",
    ask: "Is the deposit refundable if work has not begun? Many states give a 3-day right to cancel.",
  },
  {
    re: /\b(lien|mechanics?'?\s+lien|right\s+to\s+lien)\b/i,
    sev: "medium",
    title: "Lien language present",
    why: "Unpaid subcontractors or suppliers can place a lien on your home even if you paid the contractor in full.",
    ask: "Will you provide lien waivers with each payment?",
  },
  {
    re: /\b(price\s+(subject\s+to|may)\s+(change|increase|adjust)|subject\s+to\s+(change|adjustment|price\s+increase)|estimate\s+only|rough\s+estimate|ballpark|approximate(ly)?\s+(price|cost|total))\b/i,
    sev: "high",
    title: "Price is not firm",
    why: "A quote that can change at will is not a quote. You can end up owing materially more than the number you agreed to.",
    ask: "Is this a fixed price, and what specifically could change it?",
  },
  {
    re: /\b(t\s*&\s*m|time\s+and\s+materials?|cost[\s-]plus)\b/i,
    sev: "medium",
    title: "Open-ended pricing (time & materials / cost-plus)",
    why: "There is no cap, so the final bill is whatever the job ends up costing plus markup.",
    ask: "Can we set a not-to-exceed cap?",
  },
  {
    re: /\b(as\s+needed|misc(ellaneous)?|various|etc\.?|and\s+more|other\s+items?|sundry|incidentals|incidental\s+(?:costs?|charges?|expenses?|items?))\b/i,
    sev: "low",
    title: "Vague catch-all wording",
    why: 'Vague terms like "misc" or "as needed" are where undefined costs hide.',
    ask: "Please itemize exactly what is covered by this line.",
  },
];

function detectRedFlags(hits: Hit[]): Finding[] {
  const out: Finding[] = [];
  const seenTitle = new Map<string, number>();
  for (const h of hits) {
    for (const f of RED_FLAGS) {
      if (f.re.test(h.line)) {
        // A stated quote-validity period with price changes only after expiry is ordinary,
        // not an at-will price escalation during the offer window.
        if (
          f.title === "Price is not firm" &&
          /\bvalid\s+for\s+\d+\s+days?\b/i.test(h.line) &&
          /\bsubject\s+to\s+change\s+after\s+(?:the\s+)?(?:expiration|expiry|validity)/i.test(
            h.line,
          )
        )
          continue;
        const n = seenTitle.get(f.title) ?? 0;
        if (n >= 2) continue; // cap repeats of the vague-wording style flags
        seenTitle.set(f.title, n + 1);
        out.push({
          id: id("rf"),
          kind: "red_flag",
          severity: f.sev,
          title: f.title,
          why: f.why,
          quote: clip(h.line),
          page: h.page,
          ask: f.ask,
        });
      }
    }
  }
  return out;
}

// ── Document integrity signals ────────────────────────────────────────────────
/**
 * California home-improvement contracts generally cap the signing down payment
 * at the lesser of $1,000 or 10% of the contract price. A narrow exception exists
 * for qualifying contractors with a blanket performance-and-payment bond on file
 * with CSLB. We flag the document; we do not claim to determine bond eligibility.
 */
function isCaliforniaProject(fullText: string): boolean {
  const projectAddress =
    fullText.match(
      /\b(?:project|job|work|installation|site)\s+address\b\s*[:\s-]*([\s\S]{0,260})/i,
    )?.[1] ?? "";
  return /\b(?:CA|California)\b/i.test(projectAddress);
}

function detectCaliforniaDeposit(fullText: string, ledger: LedgerResult): Finding[] {
  if (!isCaliforniaProject(fullText)) return [];
  const total = ledger.printedTotalCents ?? ledger.calculatedTotalCents;
  if (!total) return [];

  const deposit = ledger.payments.find((payment) =>
    /\b(?:deposit|down\s+payment)\b/i.test(payment.evidence.text),
  );
  if (!deposit) return [];

  const capCents = Math.min(100_000, Math.round(total * 0.1));
  if (deposit.cents <= capCents) return [];

  return [
    {
      id: id("ca-deposit"),
      kind: "payment_term",
      severity: "critical",
      title: "Signing deposit exceeds California's home-improvement limit",
      why: `This quote asks for ${fmt(deposit.cents)} before work begins. California generally limits a home-improvement down payment to the lesser of $1,000 or 10% of the contract price. A narrow exception applies to qualifying contractors with a blanket performance-and-payment bond on file with CSLB; this quote does not identify one. Verify the exception with CSLB before paying.`,
      quote: clip(deposit.evidence.text),
      page: deposit.evidence.page,
      ask: "Please revise the signing deposit to the legal limit. If you claim an exception, provide proof of the qualifying blanket performance-and-payment bond on file with CSLB.",
      exposureCents: deposit.cents - capCents,
    },
  ];
}

/**
 * 555-0100 through 555-0199 are reserved for fictitious, non-working use.
 * Catch them as a document-integrity warning rather than trusting a polished
 * letterhead that contains unreachable contact details.
 */
function detectFictionalPhoneNumbers(hits: Hit[]): Finding[] {
  const match = hits.find((hit) =>
    /(?:\+?1[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?555[\s.-]?01\d{2}\b/.test(hit.line),
  );
  if (!match) return [];
  return [
    {
      id: id("fictional-phone"),
      kind: "red_flag",
      severity: "high",
      title: "Contractor contact number uses a reserved fictional range",
      why: "At least one phone, fax, or direct number in this quote uses 555-0100 through 555-0199, a range reserved for fictitious, non-working numbers. The contractor's contact details cannot be relied on for verification.",
      quote: clip(match.line),
      page: match.page,
      ask: "Ask for working business and estimator numbers, then independently verify the contractor's identity and license before signing or paying.",
    },
  ];
}

// ── Payment terms: deposit size relative to total ────────────────────────────
function detectPaymentTerms(ledger: LedgerResult): Finding[] {
  const out: Finding[] = [];
  const total = ledger.printedTotalCents ?? ledger.calculatedTotalCents;
  if (!total) return out;
  const first = ledger.payments[0];
  if (first) {
    const pct = (first.cents / total) * 100;
    if (pct > 50) {
      out.push({
        id: id("pay"),
        kind: "payment_term",
        severity: "critical",
        title: `Up-front payment is ${pct.toFixed(0)}% of the total`,
        why: "Most states cap home-improvement deposits (often 10% or $1,000, whichever is less). A large first payment leaves you exposed if work stalls.",
        quote: clip(first.evidence.text),
        page: first.evidence.page,
        ask: "Can the first payment be reduced and the rest tied to completed milestones?",
        exposureCents: first.cents,
      });
    } else if (pct > 33) {
      out.push({
        id: id("pay"),
        kind: "payment_term",
        severity: "high",
        title: `First payment is ${pct.toFixed(0)}% of the total`,
        why: "A first payment above roughly a third front-loads your risk. Many states limit deposits well below this.",
        quote: clip(first.evidence.text),
        page: first.evidence.page,
        ask: "What is the legal deposit limit in my state, and can this be reduced?",
        exposureCents: first.cents,
      });
    } else if (pct > 10 && ledger.payments.length === 1) {
      out.push({
        id: id("pay"),
        kind: "payment_term",
        severity: "low",
        title: `Deposit is ${pct.toFixed(0)}% of the total`,
        why: "Check your state's deposit cap; many cap home-improvement deposits at about 10%.",
        quote: clip(first.evidence.text),
        page: first.evidence.page,
      });
    }
  }
  return out;
}

// ── Math findings from the ledger ────────────────────────────────────────────
function mathFindings(ledger: LedgerResult): Finding[] {
  const out: Finding[] = [];
  for (const r of ledger.reconciliations) {
    if (r.status === "match") continue;
    const over = r.deltaCents;
    const abs = Math.abs(over);
    if (r.status === "rounding") {
      out.push({
        id: id("math"),
        kind: "math",
        severity: "info",
        title: `${r.label}: ${fmt(abs)} rounding difference`,
        why: `Off by ${fmt(abs)}. That is a rounding artifact, not an extra charge, but worth asking them to correct on the contract.`,
        page: r.evidence?.[0]?.page,
        quote: r.evidence?.[0] ? clip(r.evidence[0].text) : undefined,
      });
      continue;
    }
    const isPayment = r.id === "payment-schedule";
    const isQty = r.id.startsWith("qty:");
    const direction = isPayment
      ? over > 0
        ? "collect MORE than the project total"
        : "collect LESS than the project total"
      : isQty
        ? over > 0
          ? "charge more than quantity × unit price"
          : "charge less than quantity × unit price"
        : over < 0
          ? "state a higher figure than the rows actually add up to"
          : "state a lower figure than the rows actually add up to";
    out.push({
      id: id("math"),
      kind: "math",
      severity: abs >= 10000 ? "critical" : abs >= 1000 ? "high" : "medium",
      title: `${r.label} does not reconcile (${fmt(abs)} off)`,
      why: `Printed ${fmt(r.expectedCents)} but the underlying numbers give ${fmt(r.actualCents)}. The document would ${direction}. Either the quote contains an arithmetic error or there are charges not shown.`,
      page: r.evidence?.[0]?.page,
      quote: r.evidence?.[0] ? clip(r.evidence[0].text) : undefined,
      ask: `Your ${r.label.toLowerCase()} doesn't add up. Please walk me through the arithmetic and issue a corrected quote.`,
      exposureCents: abs,
    });
  }
  return out;
}

// ── Scope gaps ───────────────────────────────────────────────────────────────
function detectGaps(fullText: string, trade: TradeKey): Finding[] {
  const out: Finding[] = [];
  for (const exp of scopeFor(trade)) {
    if (!exp.addressed.test(fullText)) {
      out.push({
        id: id("gap"),
        kind: "scope_gap",
        severity: exp.severity,
        title: `Not mentioned: ${exp.label}`,
        why: exp.why,
        ask: exp.ask,
      });
    }
  }
  return out;
}

const ORDER: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

export function analyzeText(pages: PageText[], trade: TradeKey, ledger: LedgerResult): Finding[] {
  uid = 0;
  const hits = allLines(pages);
  const full = hits.map((h) => h.line).join("\n");
  const findings = [
    ...mathFindings(ledger),
    ...detectCaliforniaDeposit(full, ledger),
    ...detectFictionalPhoneNumbers(hits),
    ...detectPaymentTerms(ledger),
    ...detectRedFlags(hits),
    ...detectExclusions(hits),
    ...detectAllowances(hits),
    ...detectGaps(full, trade),
  ];
  return findings.sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);
}
