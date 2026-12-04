import React from "react";
import { FileSpreadsheet } from "@/components/icons";
import { cn } from "@/lib/utils";
import { openDocPreview, useDocPreview } from "@/hooks/pages/neo/use-doc-preview";
import { useNeo } from "@/hooks/pages/neo/use-neo";

const sizeOf = (n: number) =>
  n >= 1_048_576
    ? `${(n / 1_048_576).toFixed(1)} MB`
    : `${Math.max(1, Math.round(n / 1024))} KB`;

/** A file Neo made, in the chat: opens the real file read-only beside it. */
const FileTile = ({ name, size }: { name: string; size: number }) => {
  const neo = useNeo();
  const selected = useDocPreview() === `file:${name}`;
  return (
    <button
      type="button"
      title="Open the file"
      onClick={() => {
        neo.setCanvas(null);
        openDocPreview(`file:${name}`);
      }}
      aria-pressed={selected}
      className={cn(
        "flex w-full max-w-[320px] items-center gap-3 rounded-xl border p-3 text-left shadow-contact transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border",
        selected
          ? "border-pi-brand-border bg-pi-brand-tint"
          : "border-pi-line bg-background hover:bg-pi-fill"
      )}
    >
      <span className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-pi-fill text-pi-body">
        <FileSpreadsheet className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-body-3 font-medium text-pi-ink">{name}</span>
        <span className="block text-[12px] leading-4 text-pi-body">Spreadsheet · {sizeOf(size)}</span>
      </span>
    </button>
  );
};

export default FileTile;
