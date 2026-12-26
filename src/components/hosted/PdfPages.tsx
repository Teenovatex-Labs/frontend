"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";

// Draws a PDF page by page, with room for things on top of each page (signature fields). The PDF library is large,
// so it only loads when a document is actually opened.
export default function PdfPages({ data, overlay, onPageClick }: { data: ArrayBuffer; overlay?: (page: number) => ReactNode; onPageClick?: (page: number, x: number, y: number) => void }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    let loaded: PDFDocumentProxy | null = null;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        // The library takes ownership of the bytes, so it gets its own copy.
        loaded = (await pdfjs.getDocument({ data: data.slice(0) }).promise) as unknown as PDFDocumentProxy;
        if (live) setDoc(loaded);
      } catch {
        if (live) setFailed(true);
      }
    })();
    return () => { live = false; void loaded?.loadingTask.destroy(); };
  }, [data]);

  if (failed) return <p className="py-12 text-center text-sm text-rose">This document didn&rsquo;t open. Reload the page to try again.</p>;
  if (!doc) return <p className="py-12 text-center text-sm text-muted">Opening the document…</p>;
  return (
    <div className="space-y-5">
      {Array.from({ length: doc.numPages }, (_, i) => (
        <div
          key={i}
          className={`relative border border-line bg-white ${onPageClick ? "cursor-crosshair" : ""}`}
          onClick={onPageClick && ((e) => { const r = e.currentTarget.getBoundingClientRect(); onPageClick(i, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); })}
        >
          <Page doc={doc} index={i} />
          {overlay?.(i)}
        </div>
      ))}
    </div>
  );
}

function Page({ doc, index }: { doc: PDFDocumentProxy; index: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let task: { cancel: () => void } | null = null;
    let live = true;
    void doc.getPage(index + 1).then((page) => {
      const el = canvas.current;
      if (!live || !el) return;
      const width = el.parentElement!.clientWidth;
      const viewport = page.getViewport({ scale: (width / page.getViewport({ scale: 1 }).width) * Math.min(2, window.devicePixelRatio || 1) });
      el.width = viewport.width;
      el.height = viewport.height;
      const render = page.render({ canvas: el, viewport });
      task = render;
      render.promise.catch(() => {}); // cancelled when the page goes away
    });
    return () => { live = false; task?.cancel(); };
  }, [doc, index]);
  return <canvas ref={canvas} role="img" aria-label={`Page ${index + 1}`} className="block aspect-[1/1.414] h-auto w-full [&[height]]:aspect-auto" />;
}
