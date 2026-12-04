import { useSyncExternalStore } from "react";
import { RECON_ENTRIES } from "@/config/pages/neo/recon-entries";

/**
 * Which of the reconciliation's entries are created. The ones that tied out
 * start created; a line that needs review is created by its own button.
 *
 * DEV: POST /api/recon/runs/:id/entries/:item/create.
 */
let created = new Set(
  RECON_ENTRIES.filter((e) => e.status === "Created").map((e) => e.item)
);
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

export const createEntries = (items: string[]) => {
  created = new Set([...created, ...items]);
  emit();
};
export const useCreatedEntries = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => created,
    () => created
  );
