"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import type { Finding } from "@/lib/quotecheck-engine/types";

const LectorViewer = lazy(() => import("./lector-pdf-viewer-inner"));

export function LectorPdfViewer({
  file,
  focus,
  onClearFocus,
}: {
  file: File;
  focus?: Finding | null;
  onClearFocus: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    const url = URL.createObjectURL(file);
    setSourceUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!mounted || !sourceUrl) {
    return (
      <div
        className="grid h-[520px] place-items-center rounded-xl border border-border bg-muted/40 text-sm text-muted-foreground"
        role="status"
      >
        Preparing private PDF preview…
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div
          className="grid h-[520px] place-items-center rounded-xl border border-border bg-muted/40 text-sm text-muted-foreground"
          role="status"
        >
          Loading PDF viewer…
        </div>
      }
    >
      <LectorViewer
        sourceUrl={sourceUrl}
        fileName={file.name}
        focusText={focus?.quote ?? ""}
        focusPage={focus?.page ?? null}
        onClearFocus={onClearFocus}
      />
    </Suspense>
  );
}
