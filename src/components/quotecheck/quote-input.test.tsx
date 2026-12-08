import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuoteInput } from "./quote-input";
import { apexPages } from "@/lib/quotecheck-engine/tests/fixtures/apex";

describe("QuoteInput", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("analyzes pasted quote text locally and renders the report", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(<QuoteInput />);

    fireEvent.click(screen.getByRole("tab", { name: /Paste text/i }));
    fireEvent.change(screen.getByRole("textbox", { name: "Quote text" }), {
      target: { value: apexPages.flatMap((page) => page.lines).join("\n") },
    });
    fireEvent.click(screen.getByRole("button", { name: /Check my quote/i }));

    expect(
      await screen.findByRole("region", { name: /QuoteCheck report for/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("$17,550.19").length).toBeGreaterThan(0);
    expect(screen.getByText(/AI review is not enabled in this free release/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
