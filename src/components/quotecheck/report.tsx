import { ArrowUpRight, Check, FileText, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { type Sample } from "@/lib/quotecheck-samples";

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-icon">
        <FileText size={27} strokeWidth={1.6} />
        <span>
          <Check size={12} strokeWidth={3} />
        </span>
      </span>
      QuoteCheck<span className="text-primary">.</span>
    </span>
  );
}
export function ReportPreview({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="preview-wrap">
      <div className="preview-caption">
        <span className="eyebrow">A SECOND PAIR OF EYES</span>
        <span className="handwritten">
          Here’s what you get <ArrowUpRight size={25} />
        </span>
      </div>
      <Button
        variant="ghost"
        className="report-preview"
        onClick={onOpen}
        aria-label="Open the full Apex Roofing sample report"
      >
        <div className="report-top">
          <span className="mini-brand">
            <FileText size={15} /> QuoteCheck
          </span>
          <span className="report-stamp">SAMPLE REPORT</span>
        </div>
        <div className="report-heading">
          <div>
            <span className="eyebrow">QUOTE REVIEW · ROOFING</span>
            <h3>Apex Roofing</h3>
            <p>Residential roof replacement</p>
          </div>
          <span className="quote-total">
            $12,840<span>QUOTED TOTAL</span>
          </span>
        </div>
        <div className="quote-table">
          <div className="table-label">
            <span>DESCRIPTION</span>
            <span>AMOUNT</span>
          </div>
          <div>
            <span>Shingles & materials</span>
            <span>$1,840.00</span>
          </div>
          <div>
            <span>Installation & labor</span>
            <span>$7,320.00</span>
          </div>
          <div>
            <span>Flashing & underlayment</span>
            <span>$1,840.00</span>
          </div>
          <div className="flagged-row">
            <span>Materials subtotal</span>
            <span>$1,840.00</span>
          </div>
        </div>
        <div className="pencil-note">
          <Pencil size={17} />
          <div>
            Subtotal counted twice <strong>+$1,840</strong>
            <small>Already included in the line items above.</small>
          </div>
        </div>
        <div className="excerpt">
          <span className="eyebrow">FROM THE FINE PRINT · PAGE 2</span>
          <p>
            “<span>Tear-off and disposal billed separately.</span>”
          </p>
        </div>
        <div className="pencil-note">
          <Pencil size={17} />
          <div>
            Not in your price.<small>Ask for tear-off & disposal costs before signing.</small>
          </div>
        </div>
        <div className="question-note">
          <span className="eyebrow">
            <Pencil size={13} /> A QUESTION WORTH ASKING
          </span>
          <p>“Does this price include replacing damaged decking?”</p>
        </div>
        <div className="report-bottom">
          <span>
            <span className="small-dot" /> 3 findings. Every one cited.
          </span>
          <span>
            Open full report <ArrowUpRight size={15} />
          </span>
        </div>
      </Button>
      <span className="preview-footnote">A fictional quote. Real things to look out for.</span>
    </div>
  );
}
export function ReportDialog({ selected, onClose }: { selected: Sample[]; onClose: () => void }) {
  return (
    <Dialog
      open={selected.length > 0}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="report-dialog max-w-5xl">
        <DialogTitle className="font-display text-3xl">
          {selected.length > 1
            ? "Compare the roofing bids"
            : `${selected[0]?.name ?? "Sample"} · quote review`}
        </DialogTitle>
        <DialogDescription>
          Illustrative sample reports · exact wording, page references, and questions to ask.
        </DialogDescription>
        <div className={`report-columns ${selected.length > 1 ? "comparison" : ""}`}>
          {selected.map((sample) => (
            <article key={sample.id}>
              <div className="border-b border-border pb-5">
                <span className="eyebrow">{sample.trade}</span>
                <h3 className="mt-2 font-display text-2xl">{sample.name}</h3>
                <p className="my-2 text-sm text-muted-foreground">{sample.scope}</p>
                <strong className="font-mono text-2xl">
                  ${sample.total.toLocaleString("en-US")}
                </strong>
                <span className="ml-3 text-xs text-primary">{sample.findings.length} findings</span>
              </div>
              {sample.findings.map((finding, index) => (
                <section className="finding" key={finding.title}>
                  <span className="finding-number">0{index + 1}</span>
                  <div>
                    <h4>{finding.title}</h4>
                    <blockquote>
                      “{finding.quote}” <span>p.{finding.page}</span>
                    </blockquote>
                    <p>
                      <strong>Ask your contractor</strong>
                      {finding.question}
                    </p>
                  </div>
                </section>
              ))}
            </article>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
