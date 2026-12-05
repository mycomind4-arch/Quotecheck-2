import { createFileRoute } from "@tanstack/react-router";
import { FileSearch, ListChecks, ShieldCheck, MessageSquareText } from "lucide-react";
import { InfoPageLayout, InfoSection } from "@/components/quotecheck/info-page-layout";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({ meta: [{ title: "How QuoteCheck Works" }, { name: "description", content: "See how QuoteCheck reads contractor estimates, reconciles charges, checks scope and prepares questions." }] }),
  component: HowItWorksPage,
});

const steps = [
  { icon: FileSearch, title: "Read the original document", text: "QuoteCheck extracts text from your PDF in your browser. Scanned pages are processed with local OCR. Page references and source passages are retained for findings." },
  { icon: ListChecks, title: "Reconcile the numbers", text: "Each amount is classified before it is counted. Charges, discounts, fees, tax, subtotals, project totals and scheduled payments have different roles. Calculations use integer cents, and subtotals are checkpoints rather than extra charges." },
  { icon: ShieldCheck, title: "Look for gaps and risk", text: "Trade-specific checks look for exclusions, missing scope, allowances, payment concerns and other terms worth clarifying. A scope gap means the quote did not mention a topic; it is a prompt to ask, not proof the work is excluded." },
  { icon: MessageSquareText, title: "Prepare the next conversation", text: "Findings are paired with source text and page numbers when available, plain-language explanations and practical questions to put to the contractor." },
];

function HowItWorksPage() {
  return (
    <InfoPageLayout eyebrow="HOW IT WORKS" title="A second pair of eyes, with the math shown." intro="QuoteCheck combines browser-local document extraction with a deterministic analysis engine. It is designed to help you ask better questions before agreeing to a contractor's estimate.">
      {steps.map(({ icon: Icon, title, text }, index) => (
        <InfoSection title={`0${index + 1}. ${title}`} key={title}>
          <div className="flex items-start gap-3">
            <Icon className="mt-1 h-5 w-5 shrink-0 text-primary" />
            <p>{text}</p>
          </div>
        </InfoSection>
      ))}
      <InfoSection title="Optional AI second opinion">
        <p>The standard analysis does not need AI. A separate AI review is available only when you choose to request it. That action sends extracted document text—not the original PDF—to the same-origin review endpoint. AI findings must be tied back to source text, and AI cannot change the ledger or trust score.</p>
      </InfoSection>
      <p><a className="btn-primary inline-flex" href="/#check-quote">Check a quote</a></p>
    </InfoPageLayout>
  );
}
