import { describe, expect, it } from "vitest";
import { MAX_QUOTES, samples, validateFiles } from "./quotecheck-samples";
describe("Quote limits and sample arithmetic", () => {
  it("accepts four quotes for comparison", () => {
    expect(MAX_QUOTES).toBe(4);
    expect(validateFiles(Array.from({ length: 4 }, () => ({ name: "quote.pdf" })))).toBeNull();
  });
  it("rejects more than four quotes", () => {
    expect(validateFiles(Array.from({ length: 5 }, () => ({ name: "quote.pdf" })))).toBe(
      "Add up to four quotes at a time.",
    );
  });
  it("accepts PDFs and rejects photos", () => {
    expect(validateFiles([{ name: "quote.PDF" }])).toBeNull();
    expect(validateFiles([{ name: "quote.jpg" }])).toBe("Please choose PDF files only.");
  });
  it("ties the Apex double count to the sample amounts", () => {
    expect(samples.find((sample) => sample.id === "apex")?.total).toBe(1840 + 7320 + 1840 + 1840);
    expect(12840 - (1840 + 7320 + 1840)).toBe(1840);
  });
});
