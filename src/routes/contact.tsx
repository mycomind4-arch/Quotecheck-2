import { createFileRoute } from "@tanstack/react-router";
import { InfoPageLayout, InfoSection } from "@/components/quotecheck/info-page-layout";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact QuoteCheck" },
      { name: "description", content: "Send feedback or report a problem with QuoteCheck." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <InfoPageLayout
      eyebrow="CONTACT"
      title="Found a problem? Tell us where."
      intro="QuoteCheck is being developed in the open. The public repository's issue tracker is the current feedback channel."
    >
      <InfoSection title="Bug reports and product feedback">
        <p>
          Share the page, action and browser where you noticed the problem. Please do not attach an
          unredacted contractor quote, personal information, addresses or other private documents to
          a public issue.
        </p>
        <p>
          <a
            className="btn-primary inline-flex"
            href="https://github.com/mycomind4-arch/Quotecheck-2/issues"
            target="_blank"
            rel="noreferrer"
          >
            Open QuoteCheck feedback on GitHub
          </a>
        </p>
      </InfoSection>
      <InfoSection title="Private documents">
        <p>
          Do not post private estimates or identifying details in public issue reports. Describe the
          problem with a redacted example instead.
        </p>
      </InfoSection>
    </InfoPageLayout>
  );
}
