import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { FileText, Landmark, Minimize } from "lucide-react";
import Preview from "@/components/inbox/v2/preview";
import FilePreview from "./file-preview";
import { useStore } from "@/components/inbox/v2/store";
import { closeDocPreview, useDocPreview } from "@/hooks/pages/neo/use-doc-preview";
import { useBankWs } from "@/hooks/pages/neo/use-bank-ws";
import { useBankFlow } from "@/hooks/pages/neo/use-bank-review";
import { ChevronLeft, ChevronRight, Maximize, X } from "@/components/icons";
import { useNeo } from "@/hooks/pages/neo/use-neo";
import { useRecon } from "@/hooks/pages/neo/use-recon";
import {
  canvasKey,
  canvasTitle,
  docShape,
  opensInCanvas,
} from "@/utils/pages/neo/canvas";
import { cn } from "@/lib/utils";
import type { NeoMessage } from "@/types/pages/neo";
import { CardBody, docIcon, useSignoff } from "./message";
import { isRefCard } from "./voucher-desk";
import { useLiveMessage } from "./thread";
import BankVoucherPanel from "./bank-voucher-panel";
import {
  closeBankPanel,
  useBankPanel,
  useBankRun,
} from "@/hooks/pages/neo/use-bank-recon";
import { money, shortDate } from "@/config/pages/neo/mock-bank-recon";

type Props = {
  /**
   * "page" sits beside the chat in Neo's page; "panel" opens over the work,
   * to the left of the docked panel, so the chat stays in view.
   */
  variant: "page" | "panel";
};

/**
 * The document Neo is working on, at full size beside the chat (19 Oct 2026,
 * the chat apps' artifact pattern): a voucher, a batch register, a change
 * set. It is the same card the thread used to draw — edits made here are the
 * edits the sign-off in the chat counts — with room to read every column.
 *
 * ‹ › steps through the other documents in this chat. Esc or × closes it;
 * the tile in the thread opens it again.
 */
const CANVAS_WIDTH_KEY = "aia.neo.canvasWidth";
/** The chat keeps at least this much beside the canvas, and so does it. */
const SIDE_MIN = 360;

const Canvas = ({ variant }: Props) => {
  const neo = useNeo();
  const [expanded, setExpanded] = useState(false);
  // Width set by dragging the divider; null keeps the default split.
  const [width, setWidth] = useState<number | null>(null);
  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(CANVAS_WIDTH_KEY));
      if (saved >= SIDE_MIN) setWidth(saved);
    } catch {
      /* private window: the default split will do */
    }
  }, []);
  const saveWidth = (w: number | null) => {
    setWidth(w);
    try {
      if (w === null) window.localStorage.removeItem(CANVAS_WIDTH_KEY);
      else window.localStorage.setItem(CANVAS_WIDTH_KEY, String(w));
    } catch {
      /* not kept; fine for this session */
    }
  };

  // Dragging the divider between chat and canvas sets the canvas's width;
  // double-click goes back to the default split.
  const startResize = (e: React.PointerEvent) => {
    const box = surface.current?.parentElement?.getBoundingClientRect();
    if (!box) return;
    e.preventDefault();
    const fit = (x: number) =>
      Math.round(
        Math.min(box.width - SIDE_MIN, Math.max(SIDE_MIN, box.right - x))
      );
    let last = fit(e.clientX);
    const move = (ev: PointerEvent) => {
      last = fit(ev.clientX);
      setWidth(last);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.style.removeProperty("cursor");
      document.body.style.removeProperty("user-select");
      saveWidth(last);
    };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const surface = useRef<HTMLElement>(null);
  const placeholder = useRef<HTMLDivElement>(null);
  const origin = useRef<DOMRect | null>(null);
  const motion = useRef<Animation | null>(null);
  const restoring = useRef(false);

  const frame = (rect: DOMRect) => ({
    top: `${rect.top}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  });
  const animate = (from: DOMRect, to: DOMRect, done?: () => void) => {
    motion.current?.cancel();
    const animation = surface.current?.animate([frame(from), frame(to)], {
      duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : 320,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      fill: "both",
    });
    if (!animation) return done?.();
    motion.current = animation;
    animation.onfinish = () => {
      done?.();
      animation.cancel();
      motion.current = null;
    };
  };
  const restore = () => {
    if (restoring.current || !surface.current || !placeholder.current) return;
    restoring.current = true;
    animate(
      surface.current.getBoundingClientRect(),
      placeholder.current.getBoundingClientRect(),
      () => {
        setExpanded(false);
        restoring.current = false;
      }
    );
  };
  useLayoutEffect(() => {
    if (expanded && origin.current && surface.current) {
      animate(origin.current, surface.current.getBoundingClientRect());
    }
  }, [expanded]);
  useEffect(() => () => motion.current?.cancel(), []);
  // The header's title and count read the recon store: follow it.
  useRecon();
  useBankWs();
  useBankFlow();
  const live = useLiveMessage(neo);
  // One entry per document: a recon view shown again in the same chat is
  // the same document, updated, so ‹ › steps documents, not showings.
  const docs = useMemo(() => {
    const out: { key: string; ids: string[]; latest: NeoMessage }[] = [];
    for (const msg of neo.messages) {
      if (!opensInCanvas(msg.card)) continue;
      const key = canvasKey(msg.card!) || msg.id;
      const at = out.find((d) => d.key === key);
      if (at) {
        at.ids.push(msg.id);
        at.latest = msg;
      } else out.push({ key, ids: [msg.id], latest: msg });
    }
    return out;
  }, [neo.messages]);
  // The bank reconciliation's voucher, opened from a line's card: it takes
  // the panel over.
  const bankLineId = useBankPanel();
  const bankRun = useBankRun();
  const bankLine = bankRun?.lines.find((x) => x.line.id === bankLineId);
  const bankMode = variant === "page" && !!bankLine;
  // The original file a person attached, opened from their own message.
  const previewId = useDocPreview();
  const { items: inboxItems } = useStore();
  const previewFile = previewId?.startsWith("file:") ? previewId.slice(5) : undefined;
  const previewItem = previewId && !previewFile ? inboxItems.find((x) => x.id === previewId && x.status !== "Deleted") : undefined;
  const previewMode = !!previewId && !bankMode;
  // Any document opened from the thread takes the panel back from the preview.
  useEffect(() => {
    if (neo.canvas) closeDocPreview();
  }, [neo.canvas]);
  const index = docs.findIndex((d) => d.ids.includes(neo.canvas || ""));
  const doc = docs[index];
  // The live one, when this document is waiting for a sign-off.
  const m = doc && (doc.ids.includes(live?.id || "") ? live! : doc.latest);

  useEffect(() => {
    if (!bankMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const t = e.target as HTMLElement;
      if (t?.closest?.("[role=dialog], [role=menu], [role=listbox]")) return;
      e.preventDefault();
      closeBankPanel();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [bankMode]);

  useEffect(() => {
    if (!m) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const t = e.target as HTMLElement;
      if (t?.closest?.("[role=dialog], [role=menu], [role=listbox]")) return;
      e.preventDefault();
      e.stopPropagation();
      if (expanded) restore();
      else neo.setCanvas(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [m, neo, expanded]);

  useEffect(() => {
    if (!m?.card || bankMode || previewMode) {
      motion.current?.cancel();
      restoring.current = false;
      setExpanded(false);
    }
  }, [!!m?.card, bankMode, previewMode]);

  if (!m?.card && !bankMode && !previewMode) return null;
  const card = m?.card;
  const { title, meta } = previewMode
    ? { title: previewFile ?? previewItem?.file.name ?? "File", meta: previewFile ? "Original file · Read only" : "Original file" }
    : bankMode
    ? {
        title: "Voucher",
        meta: `${shortDate(bankLine!.line.date)} · ${bankLine!.line.text} · ${money(bankLine!.line.amount)}`,
      }
    : canvasTitle(card!);
  const waiting = !bankMode && !previewMode && live?.id === m?.id;
  const panel = variant === "panel";
  const page = bankMode || previewMode ? true : docShape(card!) !== "record";
  const Icon = previewMode ? FileText : bankMode ? Landmark : docIcon(card!);
  const sheet =
    !bankMode &&
    (card?.kind === "recon-report" ||
      card?.kind === "bank-ws" ||
      card?.kind === "bank-review" ||
      card?.kind === "sales-entries" ||
      card?.kind === "voucher-desk");

  const paneStyle = panel
    ? {
        right: neo.panelWidth,
        width: `min(760px, calc(100vw - ${neo.panelWidth}px - 64px))`,
      }
    : undefined;
  const paneClass = cn(
    "flex min-h-0 flex-col bg-pi-page",
    panel
      ? // Below 1024px there's no room beside the panel: it covers all.
        "fixed top-0 z-40 h-dvh border-l border-pi-line shadow-popover-shadow duration-200 animate-in fade-in-0 slide-in-from-right-4 motion-reduce:animate-none max-lg:!right-0 max-lg:!w-full max-lg:z-50"
      : // Beside the chat from 1440px. Below that it's a sheet over the
        // chat that leaves a 360px strip of the thread and its prompt
        // box in view (20 Oct 2026, small laptops); below 1024px, the
        // whole screen.
        cn(
          "relative min-w-0 border-l border-pi-line duration-200 animate-in fade-in-0 slide-in-from-right-4 motion-reduce:animate-none max-[1439px]:absolute max-[1439px]:inset-y-0 max-[1439px]:right-0 max-[1439px]:z-30 max-[1439px]:shadow-popover-shadow max-lg:fixed max-lg:inset-0 max-lg:!left-0 max-lg:z-50 max-lg:!w-full max-lg:border-l-0",
          // A dragged width holds at every size above phone; otherwise
          // the default split (side by side) or the 360px strip (sheet).
          width === null
            ? "flex-[1.15] max-[1439px]:left-[360px]"
            : "w-[var(--canvas-w)] max-w-[calc(100%-360px)] flex-none"
        )
  );
  const pageStyle =
    !panel && width !== null
      ? ({ "--canvas-w": `${width}px` } as React.CSSProperties)
      : undefined;

  return (
    <>
      {expanded && (
        <div
          ref={placeholder}
          aria-hidden="true"
          className={paneClass}
          style={{ ...paneStyle, ...pageStyle, visibility: "hidden" }}
        />
      )}
      <section
        ref={surface}
        aria-label={title}
        data-expanded={expanded}
        style={
          expanded
            ? {
                position: "fixed",
                top: 0,
                left: 0,
                width: "100vw",
                height: "100dvh",
                zIndex: 60,
              }
            : {
                ...paneStyle,
                ...pageStyle,
                ...(origin.current ? { animation: "none" } : {}),
              }
        }
        className={
          expanded
            ? "flex min-h-0 flex-col overflow-hidden bg-pi-page"
            : paneClass
        }
      >
        {!panel && !expanded && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize chat and document"
            title="Drag to resize · double-click to reset"
            onPointerDown={startResize}
            onDoubleClick={() => saveWidth(null)}
            className="group absolute inset-y-0 -left-1.5 z-10 hidden w-3 cursor-col-resize lg:block"
          >
            <span className="absolute inset-y-0 left-1.5 w-px bg-transparent transition-colors group-hover:bg-pi-brand-border group-active:bg-pi-brand" />
            <span className="absolute left-0.5 top-1/2 h-8 w-2 -translate-y-1/2 rounded-full border border-pi-line-2 bg-background shadow-pi-1 transition-colors group-hover:border-pi-brand-border" />
          </div>
        )}
        <header className="flex h-14 flex-none items-center gap-3 border-b border-pi-line bg-background pl-4 pr-2">
          <span className="grid h-8 w-8 flex-none place-items-center rounded-md border border-pi-line bg-pi-fill text-pi-body">
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <h2 className="truncate text-[14px] font-semibold leading-5 text-pi-ink">
              {title}
            </h2>
            <p className="truncate text-body-4 text-pi-body">
              {waiting ? (
                <span className="font-medium text-pi-brand">
                  Waiting for you ·{" "}
                </span>
              ) : null}
              {meta}
              {!bankMode && !previewMode && doc && doc.ids.length > 1
                ? ` · updated ${doc.ids.length === 2 ? "once" : `${doc.ids.length - 1} times`} in this chat`
                : ""}
            </p>
          </div>
          {!bankMode && !previewMode && (
          <button
            type="button"
            aria-label={expanded ? "Exit full screen" : "Expand panel"}
            aria-pressed={expanded}
            title={expanded ? "Exit full screen (Esc)" : "Full screen"}
            onClick={() => {
              if (expanded) restore();
              else if (surface.current) {
                origin.current = surface.current.getBoundingClientRect();
                setExpanded(true);
              }
            }}
            className="grid h-8 w-8 flex-none place-items-center rounded-md text-pi-body transition-colors hover:bg-pi-fill hover:text-pi-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border"
          >
            {expanded ? (
              <Minimize className="h-4 w-4" />
            ) : (
              <Maximize className="h-4 w-4" />
            )}
          </button>
          )}
          {!bankMode && !previewMode && docs.length > 1 && !isRefCard(card) && (
            <div className="flex items-center text-[12px] tabular-nums text-pi-body">
              <button
                type="button"
                aria-label="Previous document"
                disabled={index <= 0}
                onClick={() => neo.setCanvas(docs[index - 1].latest.id)}
                className="grid h-8 w-8 place-items-center rounded-md hover:bg-pi-fill hover:text-pi-ink disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {index + 1} / {docs.length}
              <button
                type="button"
                aria-label="Next document"
                disabled={index >= docs.length - 1}
                onClick={() => neo.setCanvas(docs[index + 1].latest.id)}
                className="grid h-8 w-8 place-items-center rounded-md hover:bg-pi-fill hover:text-pi-ink disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
          {waiting && m && (
            <SignoffButtons m={m} onAnswer={(v) => neo.answer(m.id, v)} />
          )}
          <button
            type="button"
            aria-label={
              previewMode
                ? "Close file"
                : bankMode
                ? "Close voucher"
                : "Close document"
            }
            title="Close (Esc)"
            onClick={() =>
              previewMode
                ? closeDocPreview()
                : bankMode
                ? closeBankPanel()
                : neo.setCanvas(null)
            }
            className="grid h-8 w-8 flex-none place-items-center rounded-md text-pi-body hover:bg-pi-fill hover:text-pi-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        {previewMode ? (
          <div className="neo-canvas flex min-h-0 flex-1 flex-col bg-background" data-testid="source-panel">
            {previewFile ? (
              <FilePreview name={previewFile} />
            ) : previewItem ? (
              <Preview item={previewItem} />
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-body-3 text-pi-body">
                This file is no longer available.
              </div>
            )}
          </div>
        ) : bankMode ? (
          <div
            className="neo-canvas flex min-h-0 flex-1 flex-col bg-background"
            data-testid="bank-voucher-panel"
          >
            <BankVoucherPanel lineId={bankLineId!} onClose={closeBankPanel} />
          </div>
        ) : (
        <div
          className={cn(
            "neo-canvas min-h-0 flex-1 overscroll-contain",
            // A workbook scrolls inside its own grid, with its tabs pinned.
            sheet
              ? "flex flex-col overflow-hidden bg-background"
              : "overflow-y-auto [overflow-wrap:anywhere]",
            // A document is a page; a record keeps its own card on the grey.
            !sheet && (page ? "bg-background" : "p-6")
          )}
        >
          <div
            className={
              sheet
                ? "flex min-h-0 flex-1 flex-col"
                : page
                  ? undefined
                  : "mx-auto max-w-[880px]"
            }
          >
            <CardBody
              message={m!}
              live={waiting}
              running={!!m!.runId && m!.runId === neo.busy}
              paused={neo.paused}
              onEditCard={(card) => neo.editCard(m!.id, card)}
              onRef={neo.goTo}
              onPause={neo.pause}
              onResume={neo.resume}
              onStop={neo.stop}
              expanded
            />
          </div>
        </div>
        )}
      </section>
    </>
  );
};

/**
 * The sign-off, repeated where the document is read: the same buttons as
 * the chat's, naming the same action, so the person signs where they look.
 */
const SignoffButtons = ({
  m,
  onAnswer,
}: {
  m: NeoMessage;
  onAnswer: (value: string) => void;
}) => {
  const { labelOf, blocked } = useSignoff(m);
  const actions = m.actions || [];
  const main = actions.find((a) => a.primary);
  const cancel = actions.find(
    (a) => !a.primary && /cancel|discard|don't|not now/i.test(a.label)
  );
  if (!main) return null;
  return (
    <div className="flex flex-none items-center gap-1.5">
      {cancel && (
        <button
          type="button"
          onClick={() => onAnswer(cancel.id)}
          className="h-8 rounded-sm border border-pi-line-2 bg-background px-3 text-body-3 font-medium text-pi-ink shadow-contact hover:bg-pi-fill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border max-sm:hidden"
        >
          {cancel.label}
        </button>
      )}
      <button
        type="button"
        disabled={blocked(main)}
        onClick={() => onAnswer(main.id)}
        className="h-8 rounded-sm border border-pi-btn-primary-edge bg-pi-btn-fill px-3 text-body-3 font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border"
      >
        {labelOf(main)}
      </button>
    </div>
  );
};

export default Canvas;
