"use client";

import { useSyncExternalStore } from "react";
import { useDemo } from "./demo-store";

/**
 * True once the persisted demo state has been read from localStorage.
 * Pages render a skeleton until then, so server-rendered HTML (built at
 * export time) never disagrees with what the browser has stored.
 */
export function useHydrated() {
  return useSyncExternalStore(
    (cb) => useDemo.persist.onFinishHydration(cb),
    () => useDemo.persist.hasHydrated(),
    () => false,
  );
}
