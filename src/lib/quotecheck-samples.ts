export type Finding = { title: string; quote: string; page: number; question: string };
export type Sample = {
  id: string;
  trade: string;
  name: string;
  total: number;
  scope: string;
  findings: Finding[];
};
export const MAX_QUOTES = 4;
export function validateFiles(files: readonly { name: string }[]): string | null {
  if (files.length > MAX_QUOTES) return "Add up to four quotes at a time.";
  if (files.some((file) => !file.name.toLowerCase().endsWith(".pdf")))
    return "Please choose PDF files only.";
  return null;
}
export const samples: Sample[] = [
  {
    id: "apex",
    trade: "Roofing",
    name: "Apex Roofing",
    total: 12840,
    scope: "Architectural shingles · 24 squares",
    findings: [
      {
        title: "Subtotal counted twice: +$1,840",
        quote:
          "Materials $1,840 · Labor $7,320 · Flashing $1,840 · Subtotal $1,840 · Total $12,840",
        page: 1,
        question: "The line items total $11,000. Why is the $1,840 subtotal added again?",
      },
      {
        title: "Tear-off & disposal excluded",
        quote: "Tear-off and disposal billed separately.",
        page: 2,
        question: "What is the total cost of tear-off and disposal, including any dumpster fees?",
      },
      {
        title: "Decking replacement unspecified",
        quote: "Existing roof decking to remain. Additional work subject to change order.",
        page: 2,
        question: "Does this price include replacing damaged decking? What is the cost per sheet?",
      },
    ],
  },
  {
    id: "quickfix",
    trade: "Roofing",
    name: "QuickFix Roofing",
    total: 8950,
    scope: "Roof replacement · 24 squares",
    findings: [
      {
        title: "Permit fees excluded",
        quote: "Permit fees not included.",
        page: 1,
        question: "Will you obtain the permit, and what will it cost?",
      },
      {
        title: "Same-day price pressure",
        quote: "Price valid today only. 60% deposit required.",
        page: 2,
        question:
          "Can you hold this price while I review the scope, and offer a staged payment schedule?",
      },
      {
        title: "Flashing not specified",
        quote: "Install new shingles over prepared surface.",
        page: 1,
        question: "Does the price include new flashing at all roof penetrations?",
      },
    ],
  },
  {
    id: "summit",
    trade: "Roofing",
    name: "Summit Roofing Co.",
    total: 14600,
    scope: "Complete tear-off · new flashing · permit",
    findings: [
      {
        title: "Decking is an extra charge",
        quote: "Decking replacement: $95 per sheet, if required.",
        page: 2,
        question:
          "How many sheets might need replacement, and will you get approval before proceeding?",
      },
      {
        title: "Warranty terms need clarification",
        quote: "Workmanship warranty provided at completion.",
        page: 2,
        question: "What is the workmanship warranty duration, and what does it exclude?",
      },
    ],
  },
  {
    id: "air",
    trade: "HVAC",
    name: "ClearAir Heating & Cooling",
    total: 9200,
    scope: "3-ton heat pump · installation",
    findings: [
      {
        title: "Efficiency & model missing",
        quote: "Supply and install one 3-ton heat pump system.",
        page: 1,
        question: "What are the exact indoor and outdoor model numbers and the SEER2 rating?",
      },
      {
        title: "Permit not included",
        quote: "Electrical modifications and permits by owner.",
        page: 2,
        question: "What electrical work and permits will I need to pay for separately?",
      },
    ],
  },
  {
    id: "kitchen",
    trade: "Kitchen remodel",
    name: "Oak & Field Remodeling",
    total: 28400,
    scope: "Cabinets · countertops · tile installation",
    findings: [
      {
        title: "Tile allowance may be too low",
        quote: "Tile material allowance: $2 per sq. ft. Selection over allowance billed as extra.",
        page: 2,
        question: "Can you price the tile I select before I sign, including waste and delivery?",
      },
      {
        title: "Disposal excluded",
        quote: "Demolition included. Disposal by others.",
        page: 2,
        question: "Who will remove the demolition waste, and what will that cost?",
      },
    ],
  },
  {
    id: "plumbing",
    trade: "Plumbing",
    name: "Copperline Plumbing",
    total: 3650,
    scope: "Bathroom fixture replacement · installation",
    findings: [
      {
        title: "Fixture models not specified",
        quote: "Provide standard toilet and basin faucet.",
        page: 1,
        question: "Which fixture brands and model numbers are included?",
      },
      {
        title: "Wall repairs excluded",
        quote: "Opening of walls included; patching and painting excluded.",
        page: 2,
        question: "What wall repairs will be needed, and who will complete them?",
      },
    ],
  },
];
export const sampleFlagCount = samples.reduce((sum, sample) => sum + sample.findings.length, 0);
export const trades = ["Roofing", "HVAC", "Kitchen remodel", "Plumbing"];
