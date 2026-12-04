import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import Register, {
  type RegisterFilters,
  type RegisterSyncState,
} from "@/components/inbox/v2/register";
import { useStore, type Item } from "@/components/inbox/v2/store";
import { useVoucherSyncStatus } from "@/hooks/pages/neo/use-voucher-sync-status";

const NONE: RegisterFilters = { party: "", from: "", to: "", min: "", max: "" };

/**
 * The Sales module's register of invoices, beside the chat: the entries Neo
 * made from the reconciliation, with the same search, filters and columns as
 * the module itself. Syncing is the top bar's Sync, as everywhere else; the
 * Sync Status column shows what it did.
 *
 * DEV: the sales register for the company, from the sales API.
 */
const SalesEntries = () => {
  const { items, company } = useStore();
  const status = useVoucherSyncStatus();
  const sales = useMemo(
    () =>
      items
        .filter((x) => x.company === company && !x.priorVoucher && x.route === "AR")
        .slice()
        .sort((a, b) => b.received.localeCompare(a.received)),
    [items, company]
  );
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<RegisterFilters>(NONE);
  const [pageSize, setPageSize] = useState(25);

  const state = (item: Item): RegisterSyncState =>
    status.inFlight.has(item.id)
      ? "syncing"
      : status.failed.has(item.id)
        ? "failed"
        : status.synced.has(item.id)
          ? "synced"
          : "pending";

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <Register
        bare
        route="AR"
        items={sales}
        syncState={state}
        selected={selected}
        onSelectedChange={setSelected}
        onOpen={() => {}}
        onDelete={() => {}}
        onUnbuilt={(what) =>
          toast.info(`${what} is part of the app, but not this prototype.`)
        }
        onCreate={() => {}}
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        onFilterChange={(key, value) =>
          setFilters((f) => ({ ...f, [key]: value }))
        }
        onResetFilters={() => {
          setFilters(NONE);
          setSearch("");
        }}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        pageSizes={[10, 25, 50, 100]}
      />
    </div>
  );
};

export default SalesEntries;
