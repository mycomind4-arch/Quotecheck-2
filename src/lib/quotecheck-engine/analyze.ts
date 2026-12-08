import { buildRows } from "./classify";
import { analyzeText, detectMeta } from "./findings";
import { buildLedger } from "./ledger";
import { computeScore } from "./score";
import type { Analysis, PageText } from "./types";

/** Pure, synchronous analysis pipeline: pages of text in, full Analysis out. */
export function analyzePages(fileName: string, pages: PageText[]): Analysis {
  const warnings: string[] = [];
  const usedOcr = pages.some((p) => p.ocr);
  const meta = detectMeta(pages);
  const rows = buildRows(pages);
  const ledger = buildLedger(rows);
  const findings = analyzeText(pages, meta.trade, ledger);
  const score = computeScore(findings, ledger);

  const totalText = pages.reduce((n, p) => n + p.lines.join("").length, 0);
  if (totalText < 80) warnings.push("Very little text was found. The result may be incomplete.");
  if (usedOcr)
    warnings.push(
      "This document was scanned, so text came from OCR. Double-check amounts against the original.",
    );
  if (!ledger.included.length) warnings.push("No itemized dollar amounts were detected.");
  warnings.push(
    "Contractor license, insurance, and manufacturer certifications shown in the quote are not independently verified by this offline document review.",
  );

  const questions = Array.from(new Set(findings.map((f) => f.ask).filter((q): q is string => !!q)));
  return { fileName, pages, usedOcr, meta, rows, ledger, findings, questions, score, warnings };
}
