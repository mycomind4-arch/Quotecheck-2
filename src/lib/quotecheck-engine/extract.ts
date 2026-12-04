"use client";
/**
 * Browser-only PDF text extraction. The PDF and OCR run in the visitor's browser. Optional AI review is a separate, explicit action.
 *
 * Key problem: PDF.js returns positioned text fragments, not lines. A table row like
 *   "Dumpster ........ $875.00"
 * arrives as separate items. We group fragments by Y coordinate into visual rows, then
 * order them by X, inserting wide gaps so the amount stays on the same line as its label.
 */
import type { PageText } from "./types";

export type Progress = (p: { stage: string; pct: number }) => void;

interface Frag {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

function groupIntoLines(frags: Frag[]): string[] {
  if (!frags.length) return [];
  const sorted = [...frags].sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: Frag[][] = [];
  for (const f of sorted) {
    const row = rows.find((r) => Math.abs(r[0].y - f.y) <= Math.max(2.5, f.h * 0.45));
    if (row) row.push(f);
    else rows.push([f]);
  }
  rows.sort((a, b) => b[0].y - a[0].y);
  return rows.map((row) => {
    row.sort((a, b) => a.x - b.x);
    let line = "";
    let prevEnd: number | null = null;
    for (const f of row) {
      if (!f.str.trim() && prevEnd === null) continue;
      if (prevEnd !== null) {
        const gap = f.x - prevEnd;
        // Wide gap = a column break (label | amount). Use a double space so the parser can split.
        line += gap > f.h * 1.6 ? "  " : gap > f.h * 0.15 ? " " : "";
      }
      line += f.str;
      prevEnd = f.x + f.w;
    }
    return line.replace(/\s+$/g, "");
  });
}

export async function extractPdf(file: File, onProgress?: Progress): Promise<PageText[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const pages: PageText[] = [];
  const scannedPages: number[] = [];

  for (let n = 1; n <= doc.numPages; n++) {
    onProgress?.({ stage: `Reading page ${n} of ${doc.numPages}`, pct: (n - 1) / doc.numPages });
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    const frags: Frag[] = [];
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const t = item.transform;
      frags.push({ str: item.str, x: t[4], y: t[5], w: item.width, h: Math.abs(item.height) || Math.abs(t[3]) || 10 });
    }
    const lines = groupIntoLines(frags).filter((l) => l.trim());
    const chars = lines.join("").replace(/\s/g, "").length;
    if (chars < 25) scannedPages.push(n);
    pages.push({ page: n, lines, ocr: false });
  }

  if (scannedPages.length) {
    const { createWorker } = await import("tesseract.js");
    const worker = await createWorker("eng", 1, {
      workerPath: "/tesseract/worker.min.js",
      corePath: "/tesseract",
      langPath: "/tessdata",
      logger: (m: { status: string; progress: number }) => {
        if (m.status === "recognizing text") {
          onProgress?.({ stage: "Running OCR on scanned page", pct: m.progress });
        }
      },
    });
    for (const n of scannedPages) {
      onProgress?.({ stage: `OCR: page ${n}`, pct: 0 });
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale: 2.5 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext("2d")!, viewport }).promise;
      const { data: res } = await worker.recognize(canvas);
      const lines = res.text.split("\n").map((l) => l.replace(/\s{3,}/g, "  ").trimEnd()).filter((l) => l.trim());
      const idx = pages.findIndex((p) => p.page === n);
      pages[idx] = { page: n, lines, ocr: true };
    }
    await worker.terminate();
  }
  return pages;
}

export function textToPages(text: string): PageText[] {
  // Allow pasted text to carry page breaks via form-feed or "--- page break ---".
  const chunks = text.split(/\f|\n-{3,}\s*page\s*break\s*-{3,}\n/i);
  return chunks.map((c, i) => ({
    page: i + 1,
    ocr: false,
    lines: c.split("\n").map((l) => l.replace(/\t+/g, "  ").trimEnd()).filter((l) => l.trim()),
  }));
}
