import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy, Download, FileText, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Analysis, Finding, LedgerRow } from "@/lib/quotecheck-engine/types";
import { LectorPdfViewer } from "@/components/quotecheck/lector-pdf-viewer";

const money = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

const severityStyles: Record<string, string> = {
  critical: "border-red-300 bg-red-50 text-red-800",
  high: "border-orange-300 bg-orange-50 text-orange-800",
  medium: "border-amber-300 bg-amber-50 text-amber-900",
  low: "border-slate-200 bg-slate-50 text-slate-700",
  info: "border-sky-200 bg-sky-50 text-sky-800",
};

const kindLabels: Record<string, string> = {
  math: "Math check",
  exclusion: "Excluded work",
  scope_gap: "Scope not mentioned",
  red_flag: "Red flag",
  assumption: "Assumption",
  allowance: "Allowance",
  payment_term: "Payment term",
};

function ScoreMark({ value, grade }: { value: number; grade: string }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - value / 100);
  return (
    <div className="relative grid h-28 w-28 shrink-0 place-items-center">
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 h-full w-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="50"
          cy="50"
          r={radius}
          stroke="currentColor"
          strokeOpacity=".12"
          strokeWidth="7"
          fill="none"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          stroke="currentColor"
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={
            value >= 78 ? "text-emerald-600" : value >= 62 ? "text-amber-600" : "text-red-600"
          }
        />
      </svg>
      <div className="text-center">
        <div className="font-mono text-3xl font-semibold leading-none">{value}</div>
        <div className="mt-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Grade {grade}
        </div>
      </div>
    </div>
  );
}

function FindingCard({
  finding,
  onViewEvidence,
}: {
  finding: Finding;
  onViewEvidence?: () => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [copied, setCopied] = useState(false);
  const severity = severityStyles[finding.severity] ?? severityStyles.low;
  async function copyQuestion() {
    if (!finding.ask) return;
    try {
      await navigator.clipboard.writeText(finding.ask);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }
  return (
    <article className="rounded-xl border border-border bg-card">
      <div className="flex items-start justify-between gap-3 p-4">
        <button
          type="button"
          className="min-w-0 flex-1 text-left"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${severity}`}
            >
              {finding.severity}
            </span>
            <span className="text-xs text-muted-foreground">
              {kindLabels[finding.kind] ?? finding.kind}
            </span>
            {finding.page ? (
              <span className="font-mono text-xs text-muted-foreground">Page {finding.page}</span>
            ) : null}
            {finding.ai ? (
              <span className="rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-medium text-violet-800">
                AI-assisted · source verified
              </span>
            ) : null}
          </div>
          <h3 className="mt-2 text-sm font-semibold leading-snug">{finding.title}</h3>
        </button>
        {expanded ? (
          <ChevronUp className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
        )}
      </div>
      {expanded ? (
        <div className="space-y-3 border-t border-border px-4 py-4">
          {finding.quote ? (
            <blockquote className="border-l-2 border-primary bg-muted/50 px-3 py-2 text-sm leading-relaxed">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Quoted from your document
              </p>
              “{finding.quote}”
            </blockquote>
          ) : null}
          {onViewEvidence && finding.quote ? (
            <Button variant="outline" size="sm" onClick={onViewEvidence}>
              <FileText className="mr-1.5 h-3.5 w-3.5" /> View this passage in the original PDF
            </Button>
          ) : null}
          <p className="text-sm leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Why it matters: </strong>
            {finding.why}
          </p>
          {finding.ask ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-secondary px-3 py-3">
              <p className="min-w-0 flex-1 text-sm leading-relaxed">
                <strong className="mr-2 text-xs uppercase tracking-wide text-muted-foreground">
                  Ask the contractor
                </strong>
                {finding.ask}
              </p>
              <Button variant="outline" size="sm" onClick={copyQuestion}>
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

function LedgerTable({ rows }: { rows: LedgerRow[] }) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? rows : rows.slice(0, 12);
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-3 border-b border-border bg-muted/60 px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        <span>Description</span>
        <span>Type</span>
        <span className="text-right">Amount</span>
      </div>
      {shown.map((row) => (
        <div
          key={row.evidence.id}
          title={row.reason}
          className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 border-b border-border/70 px-4 py-2.5 text-xs last:border-0"
        >
          <span className="min-w-0">
            <span className="block truncate font-medium">{row.description}</span>
            <span className="font-mono text-[10px] text-muted-foreground">
              Page {row.evidence.page}
            </span>
          </span>
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {row.type.replaceAll("_", " ")}
          </span>
          <span className="whitespace-nowrap text-right font-mono tabular-nums">
            {money(row.cents)}
          </span>
        </div>
      ))}
      {rows.length > 12 ? (
        <Button
          variant="ghost"
          size="sm"
          className="w-full rounded-none"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? "Show fewer rows" : `Show all ${rows.length} rows`}
        </Button>
      ) : null}
    </div>
  );
}

export function LiveAnalysisReport({
  analysis,
  sourceFile,
}: {
  analysis: Analysis;
  sourceFile?: File;
}) {
  const [pdfOpen, setPdfOpen] = useState(false);
  const [focusFinding, setFocusFinding] = useState<Finding | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportError, setExportError] = useState("");
  const total = analysis.ledger.printedTotalCents ?? analysis.ledger.calculatedTotalCents;
  const attentionCount = analysis.findings.filter((finding) => finding.severity !== "info").length;
  const mismatches = analysis.ledger.reconciliations.filter(
    (item) => item.status === "mismatch",
  ).length;
  const vendor = analysis.meta.vendor ?? analysis.fileName;

  async function downloadReport() {
    setExportingPdf(true);
    setExportError("");
    try {
      const { downloadAnalysisPdf } = await import("@/components/quotecheck/report-pdf");
      await downloadAnalysisPdf(analysis);
    } catch (error) {
      console.error("QuoteCheck report export failed", error);
      setExportError(
        "The PDF report could not be generated. Try your browser's Print / Save as PDF option.",
      );
    } finally {
      setExportingPdf(false);
    }
  }

  function showEvidence(finding: Finding) {
    setFocusFinding(finding);
    setPdfOpen(true);
  }

  return (
    <section className="mt-8 space-y-5" aria-label={`QuoteCheck report for ${vendor}`}>
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
              <FileText className="h-4 w-4" /> Investigation report
            </div>
            <h2 className="mt-2 break-words font-serif text-2xl sm:text-3xl">
              {analysis.meta.project ?? `${analysis.meta.tradeLabel} estimate`}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {vendor}
              {analysis.meta.quoteNumber ? ` · Quote ${analysis.meta.quoteNumber}` : ""}
              {analysis.meta.date ? ` · ${analysis.meta.date}` : ""}
            </p>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {analysis.score.verdict}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ScoreMark value={analysis.score.value} grade={analysis.score.grade} />
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPdfOpen((open) => !open)}
                disabled={!sourceFile}
              >
                <FileText className="mr-1.5 h-4 w-4" />{" "}
                {pdfOpen ? "Hide original PDF" : "Open original PDF"}
              </Button>
              <Button size="sm" onClick={downloadReport} disabled={exportingPdf}>
                <Download className="mr-1.5 h-4 w-4" />{" "}
                {exportingPdf ? "Preparing report…" : "Download report PDF"}
              </Button>
            </div>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Quoted total
            </p>
            <p className="mt-1 font-mono text-xl font-semibold">{total ? money(total) : "—"}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Pre-tax charges
            </p>
            <p className="mt-1 font-mono text-xl font-semibold">
              {money(analysis.ledger.pretaxCents)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Findings
            </p>
            <p className="mt-1 font-mono text-xl font-semibold">{attentionCount}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Math mismatches
            </p>
            <p className="mt-1 font-mono text-xl font-semibold">{mismatches}</p>
          </div>
        </div>
      </div>

      {exportError ? (
        <p className="text-xs text-destructive" role="alert">
          {exportError}
        </p>
      ) : null}

      {pdfOpen && sourceFile ? (
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Source evidence
              </p>
              <h3 className="mt-1 font-serif text-2xl">Read the original quote</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Select a finding below to jump to its quoted passage and highlight it on the page.
              </p>
            </div>
            {focusFinding ? (
              <Button size="sm" variant="ghost" onClick={() => setFocusFinding(null)}>
                Clear selected finding
              </Button>
            ) : null}
          </div>
          <LectorPdfViewer
            file={sourceFile}
            focus={focusFinding}
            onClearFocus={() => setFocusFinding(null)}
          />
        </section>
      ) : null}

      {analysis.warnings.length > 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {analysis.warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </div>
      ) : null}

      <div className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              What needs attention
            </p>
            <h3 className="mt-1 font-serif text-2xl">Investigation findings</h3>
          </div>
          <span className="font-mono text-sm text-muted-foreground">
            {analysis.findings.length} total
          </span>
        </div>
        {analysis.findings.length ? (
          analysis.findings.map((finding) => (
            <FindingCard
              key={finding.id}
              finding={finding}
              onViewEvidence={sourceFile && finding.quote ? () => showEvidence(finding) : undefined}
            />
          ))
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
            <Check className="mb-2 h-5 w-5" />
            No findings were flagged by the current checks. This is not a guarantee that the quote
            is complete or correct.
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Show your work
          </p>
          <h3 className="mt-1 font-serif text-2xl">Line-item analysis</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Subtotals and payment checkpoints are checked separately; they are never added as new
            charges.
          </p>
        </div>
        <LedgerTable rows={analysis.rows} />
        <div className="grid gap-3 sm:grid-cols-2">
          {analysis.ledger.reconciliations.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-4 ${item.status === "mismatch" ? "border-red-200 bg-red-50" : item.status === "rounding" ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}
            >
              <div className="flex items-start justify-between gap-3">
                <h4 className="text-sm font-semibold">{item.label}</h4>
                <span className="text-[10px] font-bold uppercase tracking-wide">
                  {item.status === "match" ? "Matches" : item.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{item.detail}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-xs tabular-nums">
                <div>
                  <p className="font-sans text-[9px] uppercase tracking-wide text-muted-foreground">
                    Expected
                  </p>
                  {money(item.expectedCents)}
                </div>
                <div>
                  <p className="font-sans text-[9px] uppercase tracking-wide text-muted-foreground">
                    Observed
                  </p>
                  {money(item.actualCents)}
                </div>
                <div>
                  <p className="font-sans text-[9px] uppercase tracking-wide text-muted-foreground">
                    Difference
                  </p>
                  {money(item.deltaCents)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Your next move
            </p>
            <h3 className="mt-1 font-serif text-2xl">Questions to ask</h3>
          </div>
          <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            Free · browser-local
          </span>
        </div>
        {analysis.ai?.status === "done" && analysis.ai.summary ? (
          <p className="mt-4 rounded-lg bg-violet-50 px-3 py-3 text-sm leading-relaxed text-violet-950">
            {analysis.ai.summary}
          </p>
        ) : null}
        {analysis.ai?.status === "unavailable" ? (
          <p className="mt-3 text-xs text-muted-foreground">{analysis.ai.message}</p>
        ) : null}
        {analysis.questions.length ? (
          <ol className="mt-4 space-y-3">
            {analysis.questions.map((question, index) => (
              <li key={question} className="flex gap-3 text-sm leading-relaxed">
                <span className="font-mono text-xs text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{question}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            No follow-up questions were generated from the current findings.
          </p>
        )}
        <p className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
          <ShieldAlert className="mr-1 inline h-3.5 w-3.5" />
          AI review is not enabled in this free release. Quote text is not sent to a third-party AI
          service; standard analysis, OCR, and report generation stay on this device.
        </p>
      </div>
    </section>
  );
}
