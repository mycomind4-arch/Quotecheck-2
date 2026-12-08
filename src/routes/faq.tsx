import { createFileRoute } from "@tanstack/react-router";
import { InfoPageLayout, InfoSection } from "@/components/quotecheck/info-page-layout";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "QuoteCheck FAQ" },
      {
        name: "description",
        content:
          "Answers about QuoteCheck privacy, PDF processing, scope coverage and limitations.",
      },
    ],
  }),
  component: FaqPage,
});

const questions = [
  [
    "Is my quote private?",
    "PDF extraction, OCR, deterministic checks, PDF viewing and report generation happen on your device. The original PDF and extracted quote text are not sent to a third-party AI service.",
  ],
  [
    "Does QuoteCheck use AI?",
    "No. This free release uses browser-local PDF extraction and OCR plus deterministic arithmetic and rule-based checks. No quote text is sent to an AI service.",
  ],
  [
    "Does it work with scanned PDFs?",
    "Yes. QuoteCheck uses Tesseract OCR in your browser for pages with little or no embedded text. OCR can misread numbers and punctuation, so always compare extracted amounts with the original page. The PDF viewer's search layer currently searches embedded PDF text, not separate OCR output.",
  ],
  [
    "Which trades are supported?",
    "The engine includes checks for roofing, HVAC, plumbing, electrical, painting, flooring, remodel/general contracting, windows and doors, and landscaping/hardscape. The depth of trade-specific expectations differs by trade.",
  ],
  [
    "Can I compare multiple bids?",
    "Yes. Add up to four quote PDFs in one review. QuoteCheck compares their prices, risk findings and scope coverage. A comparison is most useful when the bids describe substantially the same job.",
  ],
  [
    "Does QuoteCheck save my reports?",
    "The current review stays in the active browser session. It is not a cloud report library or account-based history system. Download the PDF report if you want to keep a copy.",
  ],
  [
    "Is it legal, financial or construction advice?",
    "No. QuoteCheck is a document-reading aid. It cannot inspect workmanship, verify a contractor's license or insurance in real time, determine code compliance, or replace advice from a qualified professional.",
  ],
  [
    "What does it cost?",
    "QuoteCheck is being offered free. There is no payment required to analyze a quote or download a report.",
  ],
];

function FaqPage() {
  return (
    <InfoPageLayout
      eyebrow="FAQ"
      title="Questions before you hand over a quote."
      intro="A clear explanation of what QuoteCheck does, what stays on your device, and what still needs a human to verify."
    >
      {questions.map(([question, answer]) => (
        <InfoSection title={question} key={question}>
          <p>{answer}</p>
        </InfoSection>
      ))}
    </InfoPageLayout>
  );
}
