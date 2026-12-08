import { createFileRoute } from "@tanstack/react-router";
import { InfoPageLayout, InfoSection } from "@/components/quotecheck/info-page-layout";
import { TRADE_LABELS, scopeFor } from "@/lib/quotecheck-engine/trades";
import type { TradeKey } from "@/lib/quotecheck-engine/types";

export const Route = createFileRoute("/what-we-check")({
  head: () => ({
    meta: [
      { title: "What QuoteCheck Checks" },
      {
        name: "description",
        content:
          "Explore QuoteCheck's arithmetic reconciliation, contractor quote risk checks and trade-specific coverage.",
      },
    ],
  }),
  component: WhatWeCheckPage,
});

const coreChecks = [
  [
    "Arithmetic and totals",
    "Line-item amounts, quantity multiplied by unit price, section subtotals, contractor subtotal, tax rate, printed total and scheduled payments.",
  ],
  [
    "Classifying amounts",
    "Charges, discounts, credits, fees, tax, subtotals, totals, deposits and other payments are treated according to their role—not simply added together.",
  ],
  [
    "Scope and exclusions",
    "Topics that may be missing from the written quote, explicit carve-outs, allowances, assumptions and conditional charges.",
  ],
  [
    "Contract and payment risks",
    "Large upfront payments, deposit terms, pressure to sign immediately, unclear change orders and other terms that deserve clarification.",
  ],
  [
    "Evidence and confidence",
    "Source passages and page references where text is available, plus a transparent score derived from findings and reconciliation results.",
  ],
] as const;

function WhatWeCheckPage() {
  const tradeKeys = Object.keys(TRADE_LABELS) as TradeKey[];
  return (
    <InfoPageLayout
      eyebrow="WHAT WE CHECK"
      title="The fine print, the calculations, and the scope between the lines."
      intro="The engine includes shared checks and trade-specific expectations. Coverage is a useful second read, not a guarantee that every local code, contract term, or construction detail has been verified."
    >
      <InfoSection title="Core checks">
        <div className="grid gap-4 sm:grid-cols-2">
          {coreChecks.map(([title, description]) => (
            <article className="rounded-xl border border-line bg-card p-4" key={title}>
              <h3 className="font-semibold text-ink">{title}</h3>
              <p className="mt-2">{description}</p>
            </article>
          ))}
        </div>
      </InfoSection>
      <InfoSection title="Trade-specific expectations">
        <div className="grid gap-4 sm:grid-cols-2">
          {tradeKeys.map((key) => {
            const expectations = scopeFor(key);
            const tradeSpecific = expectations.length - 8;
            return (
              <article className="rounded-xl border border-line bg-card p-4" key={key}>
                <h3 className="font-semibold text-ink">{TRADE_LABELS[key]}</h3>
                <p className="mt-1 text-xs text-ink-mute">
                  {expectations.length} shared and trade-specific checks
                </p>
                <p className="mt-2 text-sm">
                  {tradeSpecific > 0
                    ? expectations
                        .slice(0, tradeSpecific)
                        .map((item) => item.label)
                        .join(" · ")
                    : "Shared checks for permits, warranties, insurance, cleanup, schedule, change orders, payments and quote validity."}
                </p>
              </article>
            );
          })}
        </div>
        <p className="text-xs text-ink-mute">
          A topic marked “not mentioned” may still be covered in another document or agreement.
          Confirm the complete scope with the contractor.
        </p>
      </InfoSection>
    </InfoPageLayout>
  );
}
