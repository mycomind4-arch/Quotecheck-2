"use client";

import "./pdf-setup";
import {
  CanvasLayer,
  HighlightLayer,
  Page,
  Pages,
  Root,
  Search,
  TextLayer,
  calculateHighlightRects,
  usePdf,
  usePdfJump,
  useSearch,
  type SearchResult,
} from "@anaralabs/lector";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";

function SearchPanel({
  focusText,
  focusPage,
  onClearFocus,
}: {
  focusText: string;
  focusPage: number | null;
  onClearFocus: () => void;
}) {
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const { search, searchResults } = useSearch();
  const getPage = usePdf((state) => state.getPdfPageProxy);
  const setHighlight = usePdf((state) => state.setHighlight);
  const { jumpToHighlightRects } = usePdfJump();
  const results = useMemo(
    () => [...searchResults.exactMatches, ...searchResults.fuzzyMatches],
    [searchResults],
  );

  useEffect(() => {
    if (!focusText.trim()) return;
    setQuery(focusText);
    setError("");
    setHighlight([]);
    search(focusText, { limit: 30, threshold: 0.68, ignoreHyphenation: true });
  }, [focusText, search, setHighlight]);

  useEffect(() => {
    if (!focusText.trim() || !results.length) return;
    const target =
      results.find((result) => result.pageNumber === focusPage && result.isExactMatch) ??
      results.find((result) => result.pageNumber === focusPage) ??
      results.find((result) => result.isExactMatch) ??
      results[0];
    if (!target) return;

    let cancelled = false;
    async function reveal() {
      try {
        const rects = await calculateHighlightRects(getPage(target.pageNumber), target);
        if (!cancelled) jumpToHighlightRects(rects, "pixels", "center");
      } catch {
        if (!cancelled)
          setError("The matching text was found, but its highlight could not be placed.");
      }
    }
    void reveal();
    return () => {
      cancelled = true;
    };
  }, [focusText, focusPage, results, getPage, jumpToHighlightRects]);

  async function openResult(result: SearchResult) {
    setError("");
    try {
      const rects = await calculateHighlightRects(getPage(result.pageNumber), result);
      jumpToHighlightRects(rects, "pixels", "center");
    } catch {
      setError("Couldn't locate that match in the original PDF.");
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setHighlight([]);
    search(query, { limit: 30, threshold: 0.68, ignoreHyphenation: true });
  }

  return (
    <div className="flex max-h-44 shrink-0 flex-col border-b border-border bg-card sm:max-h-52">
      <form onSubmit={submit} className="flex gap-2 p-3">
        <label className="sr-only" htmlFor="quote-pdf-search">
          Search inside this PDF
        </label>
        <input
          id="quote-pdf-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find text in original PDF…"
          className="min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button type="submit" size="sm" variant="outline">
          Find
        </Button>
        {focusText ? (
          <Button type="button" size="sm" variant="ghost" onClick={onClearFocus}>
            Clear evidence
          </Button>
        ) : null}
      </form>
      {error ? (
        <p className="px-3 pb-2 text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {results.length ? (
        <div className="flex gap-2 overflow-x-auto px-3 pb-3" aria-label="Search results">
          {results.slice(0, 12).map((result) => (
            <button
              type="button"
              key={`${result.pageNumber}-${result.matchIndex}-${result.isExactMatch}`}
              onClick={() => void openResult(result)}
              className="max-w-64 shrink-0 rounded-lg border border-border bg-muted/40 px-3 py-2 text-left text-xs hover:border-primary/50"
            >
              <span className="mb-1 block font-semibold text-primary">
                Page {result.pageNumber}
                {result.isExactMatch ? "" : " · similar match"}
              </span>
              <span className="line-clamp-2 text-muted-foreground">{result.text}</span>
            </button>
          ))}
        </div>
      ) : query.trim() ? (
        <p className="px-3 pb-3 text-xs text-muted-foreground">
          No matches found yet. Scanned pages may need OCR to make text searchable.
        </p>
      ) : null}
    </div>
  );
}

export default function LectorPdfViewer({
  sourceUrl,
  fileName,
  focusText,
  focusPage,
  onClearFocus,
}: {
  sourceUrl: string;
  fileName: string;
  focusText: string;
  focusPage: number | null;
  onClearFocus: () => void;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [sourceUrl]);

  if (failed) {
    return (
      <div
        className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm"
        role="alert"
      >
        <strong>We couldn't render this PDF.</strong>
        <p className="mt-1 text-muted-foreground">
          The standard text analysis is still available below. Try reopening the document or using
          the extracted evidence.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Original document
          </p>
          <p className="mt-0.5 truncate text-sm font-medium">{fileName}</p>
        </div>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-800">
          Private · on this device
        </span>
      </div>
      <Root
        key={sourceUrl}
        source={sourceUrl}
        className="flex h-[620px] min-h-[420px] flex-col"
        progressive
        documentOptions={{
          wasmUrl: "/pdfjs/wasm/",
          cMapUrl: "/pdfjs/cmaps/",
          cMapPacked: true,
          standardFontDataUrl: "/pdfjs/standard_fonts/",
          iccUrl: "/pdfjs/iccs/",
        }}
        loader={
          <div
            className="grid flex-1 place-items-center text-sm text-muted-foreground"
            role="status"
          >
            Rendering original PDF…
          </div>
        }
        onError={({ error, phase }) => {
          console.error("QuoteCheck PDF viewer error", phase, error);
          setFailed(true);
        }}
      >
        <Search
          loading={
            <div
              className="border-b border-border px-3 py-2 text-xs text-muted-foreground"
              role="status"
            >
              Indexing document text for evidence search…
            </div>
          }
          errorFallback={({ retry }) => (
            <div
              className="border-b border-border px-3 py-2 text-xs text-muted-foreground"
              role="alert"
            >
              Text search couldn't index this document.{" "}
              <button
                type="button"
                className="font-semibold text-primary underline"
                onClick={retry}
              >
                Retry
              </button>
            </div>
          )}
        >
          <SearchPanel focusText={focusText} focusPage={focusPage} onClearFocus={onClearFocus} />
        </Search>
        <div className="min-h-0 flex-1 overflow-auto bg-muted/50 p-3 sm:p-5">
          <Pages className="mx-auto flex min-w-0 flex-col items-center gap-4">
            <Page>
              <CanvasLayer />
              <TextLayer />
              <HighlightLayer
                style={{
                  background: "rgba(255, 213, 79, 0.42)",
                  border: "1px solid rgba(180, 130, 20, 0.65)",
                }}
              />
            </Page>
          </Pages>
        </div>
      </Root>
    </div>
  );
}
