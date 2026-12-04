import React, { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

/*
  The PDF drawn by pdf.js, not by the browser's own viewer: some browsers show
  a black frame for a PDF inside a page. Loaded with next/dynamic and no SSR
  (pdf.js touches browser globals); the worker is set as the bill splitter
  sets it. Pages draw as they scroll into view, so a 41-page statement opens
  at once.
*/
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const LazyPage = ({ n, width }: { n: number; width: number }) => {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(n <= 2);
  useEffect(() => {
    const el = box.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      (es) => es.some((e) => e.isIntersecting) && setSeen(true),
      { rootMargin: "600px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return (
    <div
      ref={box}
      className="mx-auto mb-3 overflow-hidden rounded-sm border border-pi-line bg-background shadow-contact"
      style={{ width, minHeight: seen ? undefined : width * 1.414 }}
    >
      {seen && (
        <Page
          pageNumber={n}
          width={width}
          renderTextLayer={false}
          renderAnnotationLayer={false}
          loading={<div style={{ height: width * 1.414 }} />}
        />
      )}
    </div>
  );
};

const PdfReader = ({
  file,
  fallback,
}: {
  file: Blob;
  fallback: React.ReactNode;
}) => {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [pages, setPages] = useState(0);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      setWidth(Math.max(280, Math.min(900, el.clientWidth - 32)))
    );
    ro.observe(el);
    setWidth(Math.max(280, Math.min(900, el.clientWidth - 32)));
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={wrap} className="min-h-0 flex-1 overflow-auto bg-pi-page px-4 py-4">
      <Document
        file={file}
        loading={null}
        error={fallback}
        noData={fallback}
        onLoadSuccess={(d) => setPages(d.numPages)}
      >
        {Array.from({ length: pages }, (_, i) => (
          <LazyPage key={i + 1} n={i + 1} width={width} />
        ))}
      </Document>
    </div>
  );
};

export default PdfReader;
