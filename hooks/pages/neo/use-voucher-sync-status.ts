import { useSyncExternalStore } from "react";

/**
 * Where Tally stands on each voucher, as the top bar's Sync last left it. The
 * run itself lives in the workspace (the Sync button, its dialog and its
 * progress); Neo's Sales Entries only reads the result, so a voucher synced
 * from the top bar shows Synced here.
 */
export type VoucherSyncStatus = {
  synced: ReadonlySet<string>;
  inFlight: ReadonlySet<string>;
  failed: ReadonlySet<string>;
};

const EMPTY: VoucherSyncStatus = {
  synced: new Set(),
  inFlight: new Set(),
  failed: new Set(),
};
let state = EMPTY;
const listeners = new Set<() => void>();

export const publishVoucherSync = (next: VoucherSyncStatus) => {
  state = next;
  listeners.forEach((f) => f());
};

export const useVoucherSyncStatus = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => state,
    () => EMPTY
  );
