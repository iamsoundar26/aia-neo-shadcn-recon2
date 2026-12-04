import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { Cell as XCell, Workbook, Worksheet } from "exceljs";
import { Download, FileText, Loader2, Lock } from "@/components/icons";
import { asset } from "@/lib/base-path";
import { fileOf } from "@/utils/pages/neo/attachment-files";
import { cn } from "@/lib/utils";

/**
 * A file the person attached, read-only in the side panel: the real file,
 * drawn the way the report viewer draws a workbook (column letters, row
 * numbers, sheet tabs along the bottom), or the PDF itself. Files they
 * dropped are read from memory; the sample files are served from
 * public/neo-sample.
 */

const PdfReader = dynamic(() => import("./pdf-reader"), {
  ssr: false,
  loading: () => <Loading />,
});

const MAX_ROWS = 300;
const MAX_COLS = 26;

const LETTERS = (n: number) => {
  let s = "";
  for (let i = n; i > 0; i = Math.floor((i - 1) / 26))
    s = String.fromCharCode(65 + ((i - 1) % 26)) + s;
  return s;
};

const shown = (c: XCell): string => {
  const raw = c.value as unknown;
  let v: unknown = raw;
  if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    if ("error" in o) return String(o.error);
    if ("formula" in o || "sharedFormula" in o) {
      const r = o.result as unknown;
      if (r && typeof r === "object" && "error" in (r as object))
        return String((r as { error: unknown }).error);
      v = r ?? "";
    } else if ("richText" in o)
      v = (o.richText as { text: string }[]).map((t) => t.text).join("");
    else if ("text" in o) v = o.text;
    else if (v instanceof Date) v = v.toLocaleDateString("en-GB");
  }
  if (v === null || v === undefined) return "";
  if (typeof v === "number")
    return Number.isInteger(v)
      ? String(v)
      : v.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return String(v);
};

const argb = (c?: { argb?: string }) =>
  c?.argb && c.argb.length === 8 ? `#${c.argb.slice(2)}` : undefined;

/**
 * The Zomato reports arrive with their summary cells broken (#REF!). The
 * preview fills them with sample details so every field reads.
 */
const SAMPLE_BY_LABEL: [RegExp, (file: string) => string][] = [
  [/report period/i, (f) => { const m = f.match(/^(\d{2} \w{3} \d{4})-(\d{2} \w{3} \d{4})/); return m ? `${m[1]} - ${m[2]}` : "Weekly"; }],
  [/res(taurant)? id/i, () => "20483917"],
  [/^mid$/i, () => "ZMT00482391"],
  [/legal entity/i, () => "NAVEKADASHI ENTERPRISES (OPC) PRIVATE LIMITED"],
  [/res(taurant)? name/i, () => "Navekadashi Kitchen, Greater Noida"],
  [/address/i, () => "B 220, Sec Swarn Nagri, Alpha, Greater Noida, Uttar Pradesh 201310"],
  [/^pan$/i, () => "AAHCN4821K"],
  [/^gstin$/i, () => "09AAHCN4821K1ZP"],
  [/^tan$/i, () => "MRTN07421C"],
  [/pay-?out cycle/i, () => "Weekly"],
  [/gstin.*tcs/i, () => "07AAICM9227E2Z1"],
  [/gstin.*regular/i, () => "07AAICM9227E1Z2"],
  [/bank utr/i, () => "CITIN26678080283"],
];
const ORDER_HEADS = ["S.No", "Order ID", "Order date"];
const sampleFor = (ws: Worksheet, r: number, col: number, file: string) => {
  const label = shown(ws.getCell(r, 2));
  const hit = SAMPLE_BY_LABEL.find(([re]) => re.test(label));
  if (hit && col >= 3) return hit[1](file);
  if (ws.name === "Order Level" && r === 8 && col <= 3) return ORDER_HEADS[col - 1];
  return hit ? hit[1](file) : "Sample";
};

const loadBlob = async (name: string): Promise<Blob> => {
  const kept = fileOf(name);
  if (kept) return kept;
  const res = await fetch(asset(`/neo-sample/${encodeURIComponent(name)}`));
  if (!res.ok) throw new Error("missing");
  return res.blob();
};

const FilePreview = ({ name }: { name: string }) => {
  const pdf = /\.pdf$/i.test(name);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string>();
  const [wb, setWb] = useState<Workbook | null>(null);
  const [sheet, setSheet] = useState<string>();
  const [failed, setFailed] = useState(false);
  // Some browsers don't open a PDF inside a page: they would show a blank or
  // black frame, so those get the download card instead.
  const [inlinePdf, setInlinePdf] = useState(true);
  useEffect(() => {
    const v = (navigator as Navigator & { pdfViewerEnabled?: boolean }).pdfViewerEnabled;
    if (v === false) setInlinePdf(false);
  }, []);

  useEffect(() => {
    let live = true;
    let made: string | undefined;
    setWb(null);
    setUrl(undefined);
    setBlob(null);
    setSheet(undefined);
    setFailed(false);
    loadBlob(name)
      .then(async (b) => {
        if (!live) return;
        setBlob(b);
        made = URL.createObjectURL(b);
        setUrl(made);
        if (!pdf) {
          const { Workbook } = await import("exceljs");
          const w = new Workbook();
          await w.xlsx.load(await b.arrayBuffer());
          if (live) setWb(w);
        }
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [name, pdf]);

  const sheets = useMemo(
    () => (wb ? wb.worksheets.filter((w) => w.state === "visible") : []),
    [wb]
  );
  const ws = sheets.find((w) => w.name === sheet) || sheets[0];

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-background">
      <div className="flex flex-none items-center gap-2.5 border-b border-pi-line px-4 py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-pi-fill px-3 py-2 text-body-3 text-pi-ink">
          <Lock className="h-3.5 w-3.5 flex-none text-pi-body" />
          <span className="truncate">You can view this report, but you can&apos;t edit it.</span>
        </div>
        {url && pdf && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="flex h-8 flex-none items-center rounded-md px-2.5 text-body-3 font-medium text-pi-brand hover:bg-pi-fill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border"
          >
            Open in new tab
          </a>
        )}
        {url && (
          <a
            href={url}
            download={name}
            title="Download the original"
            aria-label="Download the original"
            className="grid h-8 w-8 flex-none place-items-center rounded-md text-pi-body hover:bg-pi-fill hover:text-pi-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border"
          >
            <Download className="h-4 w-4" />
          </a>
        )}
      </div>

      {failed ? (
        <NoPreview name={name} url={url} />
      ) : pdf ? (
        blob ? (
          <PdfReader file={blob} fallback={<NoPreview name={name} url={url} />} />
        ) : (
          <Loading />
        )
      ) : !ws ? (
        <Loading />
      ) : (
        <>
          <p className="flex-none px-4 pb-1 pt-3 text-[12px] leading-5 text-pi-body">
            Some formulas have no saved result. Open and recalculate the original workbook in Excel to see those values.
            <br />
            Some Excel features (such as table themes, conditional formatting, charts, or patterned fills) may look different. Download the original for full fidelity.
          </p>
          <div className="relative min-h-0 flex-1 overflow-auto">
            <Grid ws={ws} file={name} />
          </div>
          <div
            role="tablist"
            aria-label="Sheets"
            className="flex flex-none gap-0.5 overflow-x-auto border-t border-pi-line bg-pi-head-bg px-2"
          >
            {sheets.map((w) => {
              const on = w.name === ws.name;
              return (
                <button
                  key={w.name}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setSheet(w.name)}
                  className={cn(
                    "-mt-px flex h-9 flex-none items-center border-t-2 px-3 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border",
                    on
                      ? "border-pi-brand bg-background text-pi-ink"
                      : "border-transparent text-pi-body hover:text-pi-ink"
                  )}
                >
                  {w.name}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

/** When a file can't be shown here: say so, and offer the original. */
const NoPreview = ({ name, url }: { name: string; url?: string }) => (
  <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-8 text-center">
    <FileText className="h-5 w-5 text-pi-body" strokeWidth={1.5} />
    <p className="mt-1 text-body-3 text-pi-ink">{name}</p>
    <p className="max-w-[360px] text-[12px] leading-5 text-pi-body">
      Inline preview not yet supported for this format. Download to open the file.
    </p>
    <a
      href={url}
      download={name}
      aria-disabled={!url}
      className="mt-2 inline-flex h-9 items-center gap-2 rounded-md border border-pi-line-2 bg-background px-3.5 text-body-3 font-medium text-pi-ink shadow-contact hover:bg-pi-fill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border"
    >
      <Download className="h-4 w-4" />
      Download
    </a>
  </div>
);

const Loading = () => (
  <div className="grid flex-1 place-items-center text-pi-body">
    <Loader2 className="h-4 w-4 animate-spin" />
  </div>
);

const Grid = ({ ws, file }: { ws: Worksheet; file: string }) => {
  const count = Math.min(
    MAX_COLS,
    Math.max(ws.columnCount, 1)
  );
  const cols = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        n: i + 1,
        width: Math.round((ws.getColumn(i + 1).width || 10) * 7 + 10),
      })),
    [ws, count]
  );
  const total = ws.rowCount;
  const rows = Array.from({ length: Math.min(total, MAX_ROWS) }, (_, i) => i + 1);
  return (
    <>
      <table
        style={{ width: 40 + cols.reduce((n, c) => n + c.width, 0) }}
        className="table-fixed border-separate border-spacing-0 text-[12px] leading-[18px] text-pi-ink"
      >
        <colgroup>
          <col style={{ width: 40 }} />
          {cols.map((c) => (
            <col key={c.n} style={{ width: c.width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <th className="sticky left-0 top-0 z-30 h-6 border-b border-r border-pi-line bg-pi-head-bg" />
            {cols.map((c) => (
              <th
                key={c.n}
                className="sticky top-0 z-20 h-6 border-b border-r border-pi-line bg-pi-head-bg text-body-4 font-medium text-pi-body"
              >
                {LETTERS(c.n)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r}>
              <th className="sticky left-0 z-10 border-b border-r border-pi-line bg-pi-head-bg px-1 text-right text-body-4 font-medium tabular-nums text-pi-body">
                {r}
              </th>
              {cols.map((col) => {
                const c = ws.getCell(r, col.n);
                let text = shown(c);
                if (text === "#REF!" || (ws.name === "Summary" && col.n === 3 && !text && /bank utr/i.test(shown(ws.getCell(r, 2)))))
                  text = sampleFor(ws, r, col.n, file);
                const font = c.font || {};
                const fill = c.fill as
                  | { fgColor?: { argb?: string } }
                  | undefined;
                const right =
                  typeof c.value === "number" ||
                  (c.alignment as { horizontal?: string } | undefined)
                    ?.horizontal === "right";
                return (
                  <td
                    key={col.n}
                    style={{
                      color: argb(font.color as { argb?: string }),
                      background: argb(fill?.fgColor),
                    }}
                    className={cn(
                      "overflow-hidden text-ellipsis whitespace-nowrap border-b border-r border-pi-line px-1.5",
                      font.bold && "font-semibold",
                      right && "text-right tabular-nums"
                    )}
                  >
                    {text}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {total > MAX_ROWS && (
        <p className="px-4 py-3 text-[12px] text-pi-body">
          Showing the first {MAX_ROWS} of {total.toLocaleString("en-IN")} rows. Download the original to see all of them.
        </p>
      )}
    </>
  );
};

export default FilePreview;
