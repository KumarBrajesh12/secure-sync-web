"use client";

import * as React from "react";
import { toast } from "sonner";
import { useDemo } from "./demo-store";

/**
 * Drives the simulated transfer engine while the app is open.
 * Runs only when something is queued or active; nothing touches the network.
 */
export function useTransferEngine() {
  const running = useDemo((s) => s.transfers.some((t) => t.status === "active" || t.status === "queued"));

  React.useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const t = performance.now();
      const { completed, failed } = useDemo.getState().tick(t - last);
      last = t;
      if (completed.length === 1) toast.success(`${completed[0].fileName} imported`, { description: completed[0].encrypted ? "Stored encrypted — key stays on its original device." : "Now stored on this device." });
      else if (completed.length > 1) toast.success(`${completed.length} files imported`);
      for (const f of failed) toast.error(`${f.fileName} interrupted`, { description: f.error });
    }, 250);
    return () => window.clearInterval(id);
  }, [running]);
}
