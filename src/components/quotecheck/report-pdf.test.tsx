import { afterEach, describe, expect, it, vi } from "vitest";
import { analyzePages } from "@/lib/quotecheck-engine/analyze";
import { apexPages } from "@/lib/quotecheck-engine/tests/fixtures/apex";
import { downloadAnalysisPdf } from "./report-pdf";

const originalCreateObjectURL = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");

afterEach(() => {
  vi.restoreAllMocks();
  if (originalCreateObjectURL) {
    Object.defineProperty(URL, "createObjectURL", originalCreateObjectURL);
  } else {
    Reflect.deleteProperty(URL, "createObjectURL");
  }
  if (originalRevokeObjectURL) {
    Object.defineProperty(URL, "revokeObjectURL", originalRevokeObjectURL);
  } else {
    Reflect.deleteProperty(URL, "revokeObjectURL");
  }
});

describe("downloadAnalysisPdf", () => {
  it("creates and downloads a non-empty PDF report from a local analysis", async () => {
    const createObjectURL = vi.fn((_blob: Blob) => "blob:quotecheck-report");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: revokeObjectURL,
    });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const analysis = analyzePages("Apex Roofing.pdf", apexPages);
    await downloadAnalysisPdf(analysis);

    expect(createObjectURL).toHaveBeenCalledOnce();
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("application/pdf");
    expect(blob.size).toBeGreaterThan(1_000);
    expect(click).toHaveBeenCalledOnce();
    expect(document.querySelector('a[download="QuoteCheck-Apex-Roofing-report.pdf"]')).toBeNull();
  });
});
