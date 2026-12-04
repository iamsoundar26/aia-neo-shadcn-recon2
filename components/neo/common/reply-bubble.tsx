import React from "react";
import { FileSpreadsheet, FileText } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { NeoUploadFile } from "@/types/pages/neo";
import { openDocPreview, useDocPreview } from "@/hooks/pages/neo/use-doc-preview";
import { useNeo } from "@/hooks/pages/neo/use-neo";

type Pair = { question?: string; answer: string };

type Props = {
  children: React.ReactNode;
  /** The questions behind the answer, on hover. */
  title?: string;
  /**
   * The questions Neo asked and what was picked for each. Given, the
   * exchange reads as a record; without them, `children` is the pick.
   */
  pairs?: Pair[];
  /** Files the person added: shown as cards, with what Neo read from each. */
  files?: NeoUploadFile[];
  heading?: string;
};

/**
 * An answered question (24 Oct 2026): the person's reply, so it sits on
 * their side in the same bubble as anything they type. The question Neo
 * asked is small and muted on top; what they picked or said is under it.
 * Several answers from one sheet stack in one bubble.
 */
const sizeOf = (n: number) =>
  n >= 1_048_576
    ? `${(n / 1_048_576).toFixed(1)} MB`
    : `${Math.max(1, Math.round(n / 1024))} KB`;

const ReplyBubble = ({ children, title, pairs, files, heading }: Props) => {
  const neo = useNeo();
  const openId = useDocPreview();
  if (files && files.length)
    return (
      <section
        aria-label="Your files"
        data-testid="reply-files"
        className="neo-reply-in ml-auto flex w-full max-w-[560px] flex-col gap-3 self-end rounded-2xl bg-pi-bubble p-4"
      >
        {heading && (
          <p className="text-[14px] leading-[22px] text-pi-ink">{heading}</p>
        )}
        <ul className="flex flex-wrap justify-end gap-2">
          {files.map((f) => {
            const pdf = /\.pdf$/i.test(f.name);
            const Icon = pdf ? FileText : FileSpreadsheet;
            return (
              <li key={f.name}>
              <button
                type="button"
                title={[f.name, f.label, sizeOf(f.size)].filter(Boolean).join(" · ")}
                onClick={() => {
                  neo.setCanvas(null);
                  openDocPreview(`file:${f.name}`);
                }}
                aria-pressed={openId === `file:${f.name}`}
                className={cn(
                  "flex h-[52px] w-[104px] flex-col items-center justify-center gap-0.5 rounded-lg border px-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border",
                  openId === `file:${f.name}`
                    ? "border-pi-brand-border bg-pi-brand-tint"
                    : "border-pi-line-2 bg-pi-fill hover:border-pi-line hover:bg-pi-head-bg"
                )}
              >
                <Icon
                  className={`h-3.5 w-3.5 flex-none ${pdf ? "text-status-error" : "text-status-success"}`}
                />
                <span className="w-full truncate text-center text-[12px] leading-4 text-pi-ink">
                  {f.name.replace(/\.[^.]+$/, "")}
                </span>
              </button>
              </li>
            );
          })}
        </ul>
      </section>
    );
  const rows: Pair[] =
    pairs && pairs.length
      ? pairs
      : [
          {
            answer: typeof children === "string" ? children : String(children),
          },
        ];
  return (
    <section
      aria-label="Your answer"
      title={title}
      data-testid="reply-bubble"
      className="neo-reply-in ml-auto flex w-fit max-w-[88%] flex-col gap-3 self-end rounded-2xl bg-pi-bubble px-4 py-2.5"
    >
      {rows.map((r, i) => (
        <div key={`${r.question}-${i}`} className="min-w-0">
          {r.question && (
            <p className="break-words text-[14px] leading-5 text-pi-faint">
              {r.question}
            </p>
          )}
          <p className="break-words text-[14px] leading-5 text-pi-ink">
            {r.answer}
          </p>
        </div>
      ))}
    </section>
  );
};

export default ReplyBubble;
