import type { PageText } from "./types";

/** Built-in sample quotes so people can see real output in one click. Synthetic. */
export const SAMPLES: { id: string; name: string; blurb: string; pages: PageText[] }[] = [
  {
    id: "apex", name: "Apex Roofing", blurb: "Clean math, one stray cent, and gaps in scope.",
    pages: [
      { page: 1, ocr: false, lines: ["APEX ROOFING & EXTERIORS", "Quote # RQ-2026-88421", "Date: March 4, 2026", "Project: Full roof replacement, 2,400 sq ft",
        "MATERIALS", "Architectural shingles (30 squares)  30 x $145.00  $4,350.00", "Synthetic underlayment  $1,240.45", "Ridge vent and flashing kit  $985.00", "Drip edge and starter strip  $1,400.00", "Materials subtotal  $7,975.45",
        "LABOR", "Tear-off of existing roof  $2,850.00", "Installation labor  $3,200.20", "Cleanup and magnet sweep  $825.00", "Labor subtotal  $6,875.20", "Page 1 subtotal  $14,850.65"] },
      { page: 2, ocr: false, lines: ["OTHER CHARGES", "Dumpster  $875.00", "Permits  $312.00", "Job-site protection  $175.00", "Other/disposal charges  $1,362.00", "Contractor subtotal  $16,212.65", "Sales tax (8.25%)  $1,337.54", "Project total  $17,550.19",
        "PAYMENT SCHEDULE", "Deposit at signing  $5,850.06", "Payment 2 at tear-off completion  $5,850.07", "Final payment at completion  $5,850.07",
        "Rotted decking, if discovered, will be billed additionally.", "Gutters and fascia repair not included."] },
    ],
  },
  {
    id: "lowball", name: "QuickFix Roofing", blurb: "Looks cheapest. Read what it leaves out.",
    pages: [{ page: 1, ocr: false, lines: ["QUICKFIX ROOFING", "Estimate # 5521", "Project: Roof replacement", "Roof replacement, all labor and materials  $9,400.00", "Total  $9,400.00",
      "Cash discount: $500 off if paid in cash.", "Price good today only. Sign now to lock in this rate.", "Deposit of $6,000 due at signing, non-refundable.", "Debris removal and permits by owner.", "Price subject to change."] }],
  },
  {
    id: "thorough", name: "Summit Roofing Co.", blurb: "Higher price, but spells everything out.",
    pages: [{ page: 1, ocr: false, lines: ["SUMMIT ROOFING CO.", "Proposal # SR-3310", "Date: March 6, 2026", "Project: Full roof replacement with decking allowance",
      "MATERIALS", "Architectural shingles, GAF Timberline HDZ  $6,200.00", "Ice and water shield at eaves and valleys  $780.00", "Ridge vent and all new flashing  $1,150.00", "Materials subtotal  $8,130.00",
      "LABOR", "Tear-off and disposal  $3,100.00", "Installation labor  $4,600.00", "Labor subtotal  $7,700.00",
      "FEES", "Permit and inspection  $450.00", "Dumpster  $700.00", "Fees subtotal  $1,150.00", "Contractor subtotal  $16,980.00", "Sales tax (8.25%)  $1,400.85", "Project total  $18,380.85",
      "Decking replacement at $95 per sheet, up to 10 sheets allowance.", "Licensed, bonded and insured. License #CSLB 998877. 10 year workmanship warranty and GAF manufacturer warranty.",
      "Start within 2 weeks. Estimated duration 3 days. Change orders require written approval.", "Payment schedule: 10% deposit, 40% at tear-off, 50% on completion. Quote valid for 30 days. Cleanup included."] }],
  },
];
