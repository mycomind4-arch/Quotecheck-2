import { describe, it, expect } from "vitest";
import { buildRows } from "../classify";
import { buildLedger } from "../ledger";
import { apexPages } from "./fixtures/apex";

describe("Apex Roofing fixture (regression: doubled line-item total)", () => {
  const rows = buildRows(apexPages);
  const ledger = buildLedger(rows);

  it("counts each charge exactly once: pre-tax charges = $16,212.65, NOT $32,425.30", () => {
    expect(ledger.pretaxCents).toBe(1621265);
    expect(ledger.pretaxCents).not.toBe(3242530);
  });

  it("treats subtotals and totals as checkpoints, never charges", () => {
    const chargeDescs = ledger.included.map((r) => r.description.toLowerCase());
    expect(chargeDescs.some((d) => d.includes("subtotal"))).toBe(false);
    expect(chargeDescs.some((d) => d.includes("project total"))).toBe(false);
  });

  it("matches the printed project total", () => {
    expect(ledger.printedTotalCents).toBe(1755019);
    expect(ledger.calculatedTotalCents).toBe(1755019);
  });

  it("verifies sales tax at 8.25%", () => {
    const t = ledger.reconciliations.find((r) => r.id.startsWith("tax:"));
    expect(t?.status).toBe("match");
  });

  it("flags the payment schedule one cent off the project total as rounding, not an extra charge", () => {
    const p = ledger.reconciliations.find((r) => r.id === "payment-schedule");
    expect(p).toBeTruthy();
    expect(Math.abs(p!.deltaCents)).toBeLessThanOrEqual(2);
    expect(ledger.paymentScheduleCents).not.toBeGreaterThan(ledger.calculatedTotalCents + 2);
  });
});

const page = (lines: string[], n = 1) => [{ page: n, ocr: false, lines }];
const run = (lines: string[]) => buildLedger(buildRows(page(lines)));

describe("classifier robustness", () => {
  it("handles a plain quote with no subtotals", () => {
    const l = run([
      "Water heater 50 gal  $1,200.00",
      "Installation  $450.00",
      "Permit  $85.00",
      "Total  $1,735.00",
    ]);
    expect(l.pretaxCents).toBe(173500);
    expect(l.printedTotalCents).toBe(173500);
  });

  it("applies discounts and credits as reductions", () => {
    const l = run([
      "Kitchen cabinets  $8,000.00",
      "Countertops  $4,000.00",
      "Senior discount  -$600.00",
      "Project total  $11,400.00",
    ]);
    expect(l.pretaxCents).toBe(1140000);
  });

  it("does not add a deposit as a new cost", () => {
    const l = run([
      "Roof replacement  $10,000.00",
      "Deposit at signing  $3,000.00",
      "Total  $10,000.00",
    ]);
    expect(l.pretaxCents).toBe(1000000);
  });

  it("detects a contractor arithmetic error in a section subtotal", () => {
    const l = run([
      "MATERIALS",
      "Lumber  $1,000.00",
      "Hardware  $500.00",
      "Materials subtotal  $1,700.00",
    ]);
    const r = l.reconciliations.find((x) => x.id.startsWith("cat:"));
    expect(r?.status).toBe("mismatch");
    expect(r?.deltaCents).toBe(-20000);
  });

  it("catches a wrong printed total", () => {
    const l = run([
      "Siding  $9,000.00",
      "Labor  $3,000.00",
      "Subtotal before tax  $12,000.00",
      "Sales tax (7%)  $840.00",
      "Project total  $13,500.00",
    ]);
    const r = l.reconciliations.find((x) => x.id === "project-total");
    expect(r?.status).toBe("mismatch");
    expect(r?.deltaCents).toBe(-66000); // computed $12,840.00 vs printed $13,500.00 = $660.00 overstated
  });

  it("flags quantity x unit price that does not multiply out", () => {
    const l = run(["Drywall sheets 40 x $15.00  $900.00"]);
    expect(l.reconciliations.some((r) => r.id.startsWith("qty:"))).toBe(true);
  });

  it("promotes an unlabeled number equal to the rows above it to a subtotal", () => {
    const l = run([
      "Demo  $1,000.00",
      "Framing  $2,000.00",
      "Rough work  $3,000.00",
      "Finish  $4,000.00",
    ]);
    // "Rough work" ($3,000) equals Demo + Framing, so it is a subtotal. Charges = 1,000+2,000+4,000.
    expect(l.pretaxCents).toBe(700000);
  });
});

import { analyzePages } from "../analyze";
describe("end-to-end analysis", () => {
  it("analyzes Apex: reconciles, flags the cent, and notes gaps", () => {
    const a = analyzePages("apex.pdf", apexPages);
    expect(a.meta.trade).toBe("roofing");
    expect(a.ledger.pretaxCents).toBe(1621265);
    expect(a.findings.some((f) => f.kind === "scope_gap")).toBe(true);
    expect(a.score.value).toBeGreaterThan(0);
  });
  it("catches classic red flags with verbatim quotes", () => {
    const a = analyzePages("shady.pdf", [
      {
        page: 1,
        ocr: false,
        lines: [
          "Quick Fix Roofing",
          "Roof replacement  $9,000.00",
          "Total  $9,000.00",
          "Cash only. Sign today or price expires tomorrow.",
          "100% payment up front required.",
          "Gutters not included.",
        ],
      },
    ]);
    const titles = a.findings.map((f) => f.title);
    expect(titles).toContain("Cash-only or cash-discount payment");
    expect(titles).toContain("Pressure to sign immediately");
    expect(titles).toContain("Full payment demanded up front");
    expect(a.findings.find((f) => f.kind === "exclusion")?.quote).toMatch(/Gutters not included/);
    expect(a.score.grade).toMatch(/[DF]/);
  });
});

describe("full-payment-upfront phrasing variants", () => {
  const variants = [
    "100% payment up front required.",
    "100% up front",
    "100% deposit required",
    "Full payment due in advance",
    "Entire balance due at signing",
    "Payment in full before work begins",
    "100% of the total is due upfront",
  ];
  for (const v of variants) {
    it(`flags: "${v}"`, () => {
      const a = analyzePages("x.pdf", [
        { page: 1, ocr: false, lines: ["Job  $5,000.00", "Total  $5,000.00", v] },
      ]);
      expect(a.findings.map((f) => f.title)).toContain("Full payment demanded up front");
    });
  }
  it("does NOT flag a normal staged payment", () => {
    const a = analyzePages("x.pdf", [
      {
        page: 1,
        ocr: false,
        lines: [
          "Job  $5,000.00",
          "Total  $5,000.00",
          "Payment: 10% deposit, 40% at midpoint, 50% on completion.",
        ],
      },
    ]);
    expect(a.findings.map((f) => f.title)).not.toContain("Full payment demanded up front");
  });
});

import { compareQuotes } from "../compare";
describe("comparison", () => {
  const thorough = analyzePages("Thorough Roofing.pdf", [
    {
      page: 1,
      ocr: false,
      lines: [
        "Thorough Roofing",
        "Roof replacement, shingles, flashing, ridge vent, decking replacement allowance",
        "Tear-off  $4,000.00",
        "Shingles and flashing  $6,000.00",
        "Permits and inspection  $500.00",
        "Subtotal  $10,500.00",
        "Total  $10,500.00",
        "Licensed and insured. 10 year workmanship warranty. Ice and water shield, ventilation and gutters included. Cleanup and dumpster included. Start in 2 weeks. Change orders in writing. Payment terms: 10% deposit. Quote valid for 30 days. Manufacturer GAF warranty.",
      ],
    },
  ]);
  const cheap = analyzePages("Cheap Roofing.pdf", [
    {
      page: 1,
      ocr: false,
      lines: [
        "Cheap Roofing",
        "Roof replacement shingles",
        "Roof job  $6,500.00",
        "Total  $6,500.00",
      ],
    },
  ]);
  it("identifies the cheapest bid as a scope-carved trap", () => {
    const c = compareQuotes([cheap, thorough]);
    expect(c.lowestStickerIdx).toBe(0);
    expect(c.trapIdx).toBe(0);
    expect(c.bestValueIdx).toBe(1);
    expect(c.headline).toMatch(/not the best value/);
    expect(c.rows.length).toBeGreaterThan(2);
  });
});

describe("label hygiene (found by reading real rendered output)", () => {
  it("does not leak the qty expression into the description", () => {
    const r = buildRows(apexPages).find((x) => x.description.includes("Architectural"))!;
    expect(r.description).toBe("Architectural shingles (30 squares)");
    expect(r.qty).toBe(30);
    expect(r.unitCents).toBe(14500);
  });
  it("does not duplicate the word subtotal in reconciliation labels", () => {
    const l = buildLedger(buildRows(apexPages));
    for (const r of l.reconciliations) expect(r.label).not.toMatch(/subtotal subtotal/i);
  });
});

describe("prose and conditional amounts must never move the totals", () => {
  const total = (lines: string[]) => run(lines).pretaxCents;
  it("a unit rate in prose is not a charge", () => {
    expect(
      total([
        "Roof  $10,000.00",
        "Decking replacement at $95 per sheet, up to 10 sheets allowance.",
        "Total  $10,000.00",
      ]),
    ).toBe(1000000);
  });
  it("a conditional cash discount is not applied", () => {
    expect(
      total(["Roof  $9,400.00", "Total  $9,400.00", "Cash discount: $500 off if paid in cash."]),
    ).toBe(940000);
  });
  it("a contingent fee is not a charge", () => {
    expect(
      total(["Job  $5,000.00", "Total  $5,000.00", "Late fee of $50 applies after 30 days."]),
    ).toBe(500000);
  });
  it("a deposit stated in prose is a payment, not read as $6.00 and not a cost", () => {
    const l = run([
      "Job  $10,000.00",
      "Total  $10,000.00",
      "Deposit of $6,000 due at signing, non-refundable.",
    ]);
    expect(l.pretaxCents).toBe(1000000);
    expect(l.payments[0]?.cents).toBe(600000);
  });
  it("real billed rows are still counted (no over-correction)", () => {
    expect(
      total(["Plumbing rough-in  $1,200.00", "Fixtures at allowance  $800.00", "Total  $2,000.00"]),
    ).toBe(200000);
  });
  it("Summit and QuickFix samples now reconcile with no false math accusations", async () => {
    const { SAMPLES } = await import("../samples");
    for (const id of ["thorough", "lowball"]) {
      const a = analyzePages(id, SAMPLES.find((s) => s.id === id)!.pages);
      expect(
        a.findings.filter((f) => f.kind === "math" && f.severity !== "info"),
        id,
      ).toEqual([]);
    }
  });
});

describe("allowance de-duplication", () => {
  it("a project title mentioning 'allowance' does not create a second finding", async () => {
    const { SAMPLES } = await import("../samples");
    const a = analyzePages("s", SAMPLES.find((s) => s.id === "thorough")!.pages);
    expect(a.findings.filter((f) => f.kind === "allowance")).toHaveLength(1);
  });
  it("two genuinely different allowances are both reported", () => {
    const a = analyzePages("x", [
      {
        page: 1,
        ocr: false,
        lines: [
          "Job  $1,000.00",
          "Total  $1,000.00",
          "Tile allowance of $8 per sq ft.",
          "Fixture allowance up to $1,500 total.",
        ],
      },
    ]);
    expect(a.findings.filter((f) => f.kind === "allowance").length).toBe(2);
  });
});

describe("document-integrity regression checks", () => {
  const californiaRoofQuote = [
    "APEX ROOFING SOLUTIONS",
    "Phone: (916) 555-0192 | Fax: (916) 555-0193",
    "Prepared By: Marcus Delgado Direct: (916) 555-0147",
    "CUSTOMER & PROJECT INFORMATION",
    "Bill To: Project Address: Property Details:",
    "James & Elena Rodriguez 2847 Willow Creek Drive Roseville, CA 95661",
    "Roof replacement  $16,000.00",
    "Project total  $17,550.19",
    "Deposit upon signed contract 30% $5,265.06 Upon signing",
    "Materials delivery / job start 40% $7,020.08 Day of material delivery",
    "Final payment upon completion 30% $5,265.06 Within 5 days of final inspection",
  ];

  it("flags a California signing deposit above $1,000 even when it is below 33%", () => {
    const a = analyzePages("california-roof.pdf", [
      { page: 1, ocr: false, lines: californiaRoofQuote },
    ]);
    const finding = a.findings.find(
      (f) => f.title === "Signing deposit exceeds California's home-improvement limit",
    );
    expect(finding).toBeTruthy();
    expect(finding?.severity).toBe("critical");
    expect(finding?.exposureCents).toBe(426_506);
    expect(finding?.quote).toContain("Deposit upon signed contract");
    expect(a.score.value).toBeLessThan(90);
  });

  it("flags a phone number from the reserved fictional 555-01xx range", () => {
    const a = analyzePages("california-roof.pdf", [
      { page: 1, ocr: false, lines: californiaRoofQuote },
    ]);
    const finding = a.findings.find(
      (f) => f.title === "Contractor contact number uses a reserved fictional range",
    );
    expect(finding).toBeTruthy();
    expect(finding?.severity).toBe("high");
    expect(finding?.quote).toContain("555-0192");
  });

  it("does not apply California deposit rules to a project with no California project address", () => {
    const lines = [
      "Project Address: 100 Main Street Reno, NV 89501",
      "Roof replacement  $16,000.00",
      "Project total  $17,550.19",
      "Deposit upon signed contract 30% $5,265.06",
      "Payment 2 40% $7,020.08",
      "Final payment 30% $5,265.06",
    ];
    const a = analyzePages("nevada-roof.pdf", [{ page: 1, ocr: false, lines }]);
    expect(
      a.findings.some(
        (f) => f.title === "Signing deposit exceeds California's home-improvement limit",
      ),
    ).toBe(false);
  });

  it("warns that credentials printed in a quote are not independently verified offline", () => {
    const a = analyzePages("california-roof.pdf", [
      { page: 1, ocr: false, lines: californiaRoofQuote },
    ]);
    expect(a.warnings.some((w) => w.includes("not independently verified"))).toBe(true);
  });
});
