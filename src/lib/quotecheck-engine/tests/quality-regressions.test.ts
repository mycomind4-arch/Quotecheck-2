import { describe, expect, it } from "vitest";
import { buildRows } from "../classify";
import { buildLedger } from "../ledger";
import { analyzePages } from "../analyze";
import { MAX_PDF_PAGES } from "../extract";
import { detectMeta } from "../findings";
import type { PageText } from "../types";

const page = (lines: string[]): PageText[] => [{ page: 1, lines, ocr: false }];

describe("PDF processing limits", () => {
  it("caps a single PDF at a browser-safe 200 pages", () => {
    expect(MAX_PDF_PAGES).toBe(200);
  });
});

describe("real contractor PDF layout regressions", () => {
  it("reads quantity, unit price and extended amount from contractor table rows", () => {
    const rows = buildRows(
      page([
        "MATERIALS",
        "Architectural shingles 10 SQ $100.00 — $900.00",
        "Flashing 4 LF $25.00 — $100.00",
      ]),
    );
    expect(rows[0]).toMatchObject({
      description: "Architectural shingles",
      qty: 10,
      unitCents: 10_000,
      cents: 90_000,
    });
    expect(rows[1]).toMatchObject({
      description: "Flashing",
      qty: 4,
      unitCents: 2_500,
      cents: 10_000,
    });
    expect(buildLedger(rows).reconciliations.some((item) => item.id.startsWith("qty:"))).toBe(true);
  });

  it("reconciles section subtotals printed together after all line items", () => {
    const rows = buildRows(
      page([
        "MATERIALS",
        "Shingles  $1,000.00",
        "LABOR",
        "Installation  $500.00",
        "OTHER / DISPOSAL",
        "Permit  $200.00",
        "Materials Subtotal  $1,000.00",
        "Labor Subtotal  $500.00",
        "Other / Disposal Subtotal  $200.00",
        "Subtotal  $1,700.00",
        "Sales Tax (8.25%)  $140.25",
        "Project Total  $1,840.25",
      ]),
    );
    const ledger = buildLedger(rows);
    expect(ledger.reconciliations.filter((item) => item.id.startsWith("cat:"))).toHaveLength(3);
    expect(ledger.reconciliations.find((item) => item.id === "doc-subtotal")?.status).toBe("match");
    expect(ledger.reconciliations.find((item) => item.id.startsWith("tax:"))?.status).toBe("match");
    expect(ledger.reconciliations.find((item) => item.id === "project-total")?.status).toBe(
      "match",
    );
  });

  it("extracts vendor and quote reference from a contractor heading", () => {
    const pages = page([
      "APEX ROOFING SOLUTIONS RQ-2026-88421",
      "1847 Industrial Parkway  Date Issued: December 3, 2026",
    ]);
    expect(detectMeta(pages)).toMatchObject({
      vendor: "APEX ROOFING SOLUTIONS",
      quoteNumber: "RQ-2026-88421",
      date: "December 3, 2026",
    });
  });

  it("does not flag an ordinary quote expiry clause as an at-will price change", () => {
    const analysis = analyzePages(
      "quote.pdf",
      page([
        "Roof replacement  $10,000.00",
        "Project Total  $10,000.00",
        "This proposal is valid for 30 days from the date issued. Prices are subject to change after the expiration date due to material cost fluctuations.",
      ]),
    );
    expect(analysis.findings.some((item) => item.title === "Price is not firm")).toBe(false);
  });

  it("does not mistake regulatory as-required wording for a vague scope item", () => {
    const analysis = analyzePages(
      "quote.pdf",
      page([
        "Roof replacement  $10,000.00",
        "Project Total  $10,000.00",
        "Apex carries workers compensation coverage as required by California law.",
      ]),
    );
    expect(analysis.findings.some((item) => item.title === "Vague catch-all wording")).toBe(false);
  });

  it("does not mistake incidental property damage wording for vague incidental charges", () => {
    const analysis = analyzePages(
      "quote.pdf",
      page([
        "Roof replacement  $10,000.00",
        "Project Total  $10,000.00",
        "Apex will take reasonable precautions to protect landscaping and property but is not liable for minor damage incidental to roofing operations.",
      ]),
    );
    expect(analysis.findings.some((item) => item.title === "Vague catch-all wording")).toBe(false);
  });
});
