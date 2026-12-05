import { createFileRoute } from "@tanstack/react-router";
import { InfoPageLayout, InfoSection } from "@/components/quotecheck/info-page-layout";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "QuoteCheck Privacy" }, { name: "description", content: "How QuoteCheck handles uploaded contractor quote PDFs, browser-local processing and optional AI review." }] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <InfoPageLayout eyebrow="PRIVACY" title="Your document stays yours." intro="QuoteCheck is built around local-first document review. This page describes the current browser workflow and the separate, optional AI review feature.">
      <InfoSection title="Standard quote analysis">
        <p>When you select a PDF, your browser reads the file and performs text extraction, OCR, deterministic analysis, PDF viewing and report generation locally. The original PDF is not sent to QuoteCheck's server for standard analysis. The selected file is held in browser memory for the current session and is not added to a server-side report library.</p>
      </InfoSection>
      <InfoSection title="Optional AI second opinion">
        <p>AI review is not required and does not run automatically. When you click the AI review action, QuoteCheck sends extracted page text to its same-origin review endpoint for a second opinion. The original PDF is not sent. The server recomputes the deterministic analysis and checks AI quotations against extracted source text. The model does not control the ledger or score.</p>
        <p>Do not use optional AI review for documents whose contents you do not want to disclose to the AI service provider.</p>
      </InfoSection>
      <InfoSection title="Local OCR, viewer and report">
        <p>Scanned PDF pages may be processed with Tesseract OCR in your browser. The PDF viewer uses a local object URL for the selected file. Downloadable reports are generated in the browser.</p>
      </InfoSection>
      <InfoSection title="No cloud report history">
        <p>The current product does not provide a user account, server-side report history, or a cloud document archive. Download reports you need to retain.</p>
      </InfoSection>
      <InfoSection title="Questions">
        <p>For privacy questions or corrections, use the <a className="underline" href="/contact">contact page</a>.</p>
      </InfoSection>
    </InfoPageLayout>
  );
}
