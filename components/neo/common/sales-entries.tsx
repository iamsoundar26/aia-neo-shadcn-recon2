import React, { useMemo, useState } from "react";
import { CheckCircle2, Hourglass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  HEADER_CLASS,
  Pager,
  SearchBox,
  TABLE_CLASS,
  UnderlineTabs,
} from "@/components/inbox/v2/banking/table-parts";
import { T } from "@/components/inbox/v2/ui";
import { RECON_ENTRIES } from "@/config/pages/neo/recon-entries";
import {
  createEntries,
  useCreatedEntries,
} from "@/hooks/pages/neo/use-recon-entries";
import { useVoucherSyncStatus } from "@/hooks/pages/neo/use-voucher-sync-status";
import { cn } from "@/lib/utils";

const inr = (n: number) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * The entries the reconciliation made, beside the chat, read from the
 * workbook it saved: one per outlet and one per weekly Zomato payout. Those
 * that tied out are Created; the others say why they need review and have a
 * Create button.
 *
 * DEV: GET /api/recon/runs/:id/entries.
 */
const SalesEntries = () => {
  const created = useCreatedEntries();
  const synced = useVoucherSyncStatus().synced;
  const [tab, setTab] = useState<"all" | "review">("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(25);
  const [selected, setSelected] = useState<string[]>([]);
  const pending = RECON_ENTRIES.filter((e) => !created.has(e.item));
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RECON_ENTRIES.filter(
      (r) =>
        (tab === "all" || !created.has(r.item)) &&
        (!q || `${r.item} ${inr(r.amount)} ${r.note}`.toLowerCase().includes(q))
    );
  }, [tab, query, created]);
  const shown = rows.slice(page * size, (page + 1) * size);
  // Bulk select applies to the entries still to create.
  const picked = selected.filter((i) => !created.has(i));
  const open = shown.filter((r) => !created.has(r.item)).map((r) => r.item);
  const allOnPage = open.length > 0 && open.every((i) => selected.includes(i));
  const head = (h: string, c = "") => (
    <TableHead key={h} className={cn("h-10 whitespace-nowrap px-3", T.head, c)}>
      {h}
    </TableHead>
  );
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <UnderlineTabs
        value={tab}
        onChange={(t) => {
          setTab(t as "all" | "review");
          setPage(0);
        }}
        tabs={[
          { id: "all", label: "All Entries", count: RECON_ENTRIES.length },
          { id: "review", label: "Needs Review", count: pending.length },
        ]}
      />
      <div className="flex flex-none flex-wrap items-center gap-2 px-6 py-3">
        <SearchBox
          value={query}
          onChange={(v) => {
            setQuery(v);
            setPage(0);
          }}
          placeholder="Search"
          label="Search entries"
        />
        <span className="ml-auto" />
        {picked.length > 0 && (
          <>
            <span className={T.value}>{picked.length} selected</span>
            <Button
              size="sm"
              onClick={() => {
                createEntries(picked);
                setSelected([]);
              }}
            >
              Create selected
            </Button>
          </>
        )}
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-auto overscroll-none">
        <Table className={TABLE_CLASS.replace("table-fixed", "w-max min-w-full")}>
          <TableHeader className={HEADER_CLASS}>
            <TableRow>
              <TableHead className="sticky left-0 z-10 h-10 w-12 bg-accent px-3 py-0 align-middle">
                <Checkbox
                  aria-label="Select every entry on this page"
                  checked={allOnPage}
                  disabled={open.length === 0}
                  onCheckedChange={(c) =>
                    setSelected((cur) =>
                      c
                        ? [...new Set([...cur, ...open])]
                        : cur.filter((i) => !open.includes(i))
                    )
                  }
                />
              </TableHead>
              {head("Item")}
              {head("Amount (₹)", "text-right")}
              {head("Status")}
              {head("Notes")}
              <TableHead className="sticky right-0 z-10 h-10 w-[130px] border-l border-neutral-gray bg-accent px-3 py-0 text-center align-middle">
                <span className={T.head}>Action</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((r) => {
              const done = created.has(r.item);
              return (
                <TableRow key={r.item} className="hover:bg-transparent">
                  <TableCell className="sticky left-0 z-[1] h-[52px] bg-background px-3 py-0 align-middle">
                    <Checkbox
                      aria-label={`Select ${r.item}`}
                      checked={selected.includes(r.item) && !done}
                      disabled={done}
                      onCheckedChange={(c) =>
                        setSelected((cur) =>
                          c ? [...cur, r.item] : cur.filter((i) => i !== r.item)
                        )
                      }
                    />
                  </TableCell>
                  <TableCell className={cn("h-[52px] min-w-[150px] whitespace-nowrap px-3 py-0 font-medium", T.cell)}>
                    {r.item}
                  </TableCell>
                  <TableCell className={cn("h-[52px] whitespace-nowrap px-3 py-0 text-right tabular-nums", T.cell)}>
                    {inr(r.amount)}
                  </TableCell>
                  <TableCell className={cn("h-[52px] min-w-[130px] whitespace-nowrap px-3 py-0", T.cell)}>
                    <span className="inline-flex items-center gap-1.5">
                      {done ? (
                        <CheckCircle2 className="size-4 text-status-success" aria-hidden />
                      ) : (
                        <Hourglass className="size-4 text-status-warning" aria-hidden />
                      )}
                      {done ? "Created" : "Needs Review"}
                      {done && synced.has(`entry:${r.item}`) && (
                        <span className="text-pi-body">· Synced to Tally</span>
                      )}
                    </span>
                  </TableCell>
                  <TableCell className={cn("h-[52px] min-w-[340px] max-w-[420px] px-3 py-0", T.cell)}>
                    <span title={r.note} className="line-clamp-2 text-[12px] leading-4">
                      {r.note}
                    </span>
                  </TableCell>
                  <TableCell className="sticky right-0 z-[1] h-[52px] border-l border-neutral-gray bg-background px-3 py-0 text-center align-middle">
                    {done ? (
                      <Button size="sm" variant="outline" disabled>
                        Created
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => createEntries([r.item])}>
                        Create
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {!rows.length && (
          <p className="px-6 py-16 text-center text-body-3 text-pi-body">
            {tab === "review" ? "Nothing needs review." : "No matching entries"}
          </p>
        )}
      </div>
      <Pager
        page={page}
        pageSize={size}
        total={rows.length}
        onPageChange={setPage}
        onPageSizeChange={setSize}
      />
    </div>
  );
};

export default SalesEntries;
