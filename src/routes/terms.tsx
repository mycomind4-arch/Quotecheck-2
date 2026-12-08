import { createFileRoute } from "@tanstack/react-router";
import { InfoPageLayout, InfoSection } from "@/components/quotecheck/info-page-layout";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "QuoteCheck Terms and Limitations" },
      {
        name: "description",
        content: "Important limitations for QuoteCheck contractor quote analysis.",
      },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <InfoPageLayout
      eyebrow="TERMS & LIMITATIONS"
      title="Use the report as a starting point, not a final verdict."
      intro="QuoteCheck helps organize a contractor estimate. It does not replace reading the contract, asking the contractor, or getting qualified professional advice."
    >
      <InfoSection title="No professional advice">
        <p>
          QuoteCheck is not a law firm, accounting service, contractor, home inspector, engineer,
          insurance broker or financial advisor. Its reports are informational and do not establish
          legal rights, construction adequacy, fair market pricing, code compliance or contractor
          qualifications.
        </p>
      </InfoSection>
      <InfoSection title="Accuracy and document limitations">
        <p>
          PDF extraction and OCR can misread text, amounts, tables, symbols and page structure. A
          check may miss an issue or flag a topic that is addressed elsewhere. Verify every
          important amount, quotation, finding and conclusion against the original document and the
          full agreement.
        </p>
      </InfoSection>
      <InfoSection title="Scores and findings">
        <p>
          The score is a rule-based summary of the issues detected in the document, not a prediction
          of contractor performance or a guarantee that a quote is safe. Absence of a warning is not
          proof that the work, price or contract is complete or correct.
        </p>
      </InfoSection>
      <InfoSection title="Contractor decisions">
        <p>
          Ask the contractor to clarify scope, exclusions, allowances, payment schedules and changes
          in writing. For disputes, complex projects, safety matters or contract interpretation,
          seek an appropriately qualified professional.
        </p>
      </InfoSection>
    </InfoPageLayout>
  );
}
