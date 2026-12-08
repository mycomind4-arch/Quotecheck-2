import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InfoPageLayout } from "@/components/quotecheck/info-page-layout";
import { ReportDialog } from "@/components/quotecheck/report";
import { samples, type Sample } from "@/lib/quotecheck-samples";

export const Route = createFileRoute("/samples")({
  head: () => ({
    meta: [
      { title: "QuoteCheck Sample Reports" },
      {
        name: "description",
        content: "Explore fictional contractor quote reports and compare example bids.",
      },
    ],
  }),
  component: SamplesPage,
});

function SamplesPage() {
  const [selected, setSelected] = useState<Sample[]>([]);
  const roofing = samples.filter((sample) => sample.trade === "Roofing");
  return (
    <InfoPageLayout
      eyebrow="SAMPLE REPORTS"
      title="See the kinds of questions a quote can hide."
      intro="These sample estimates are fictional demonstrations of the report format. Their figures and findings are examples, not market-price benchmarks or proof of a real contractor's conduct."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {samples.map((sample) => (
          <article className="rounded-xl border border-line bg-card p-5" key={sample.id}>
            <span className="eyebrow">{sample.trade}</span>
            <h2 className="mt-2 font-display text-xl text-ink">{sample.name}</h2>
            <p className="mt-2 text-sm text-ink-soft">{sample.scope}</p>
            <div className="mt-5 flex items-baseline justify-between gap-3 border-t border-line pt-4">
              <strong className="font-mono text-xl text-ink">
                ${sample.total.toLocaleString("en-US")}
              </strong>
              <span className="text-xs text-ink-mute">
                {sample.findings.length} illustrative findings
              </span>
            </div>
            <Button className="mt-4" variant="outline" onClick={() => setSelected([sample])}>
              Open sample report <ArrowUpRight className="ml-2 h-4 w-4" />
            </Button>
          </article>
        ))}
      </div>
      <div className="rounded-xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl text-ink">Compare three roofing bids</h2>
        <p className="mt-2 text-sm text-ink-soft">
          See how a lower sticker price can come with more exclusions and unanswered scope
          questions.
        </p>
        <Button className="mt-4" onClick={() => setSelected(roofing)}>
          Compare sample roofing reports
        </Button>
      </div>
      <ReportDialog selected={selected} onClose={() => setSelected([])} />
    </InfoPageLayout>
  );
}
