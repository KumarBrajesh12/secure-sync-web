"use client";

import * as React from "react";
import { Check, Loader2, Minus, X } from "lucide-react";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Result = { state: "pending" | "running" | "ok" | "warn" | "fail"; value?: string };

const CHECKS = [
  { id: "lan", label: "Local network discovery (mDNS)", ok: "3 SecureSync devices visible" },
  { id: "nat", label: "NAT type", warn: "Symmetric — direct paths may fail" },
  { id: "coord", label: "Coordination server", ok: "Reachable · 31 ms" },
  { id: "p2p", label: "Direct UDP hole punch", warn: "Works on LAN, blocked to Windows Laptop" },
  { id: "fra", label: "Relay · Frankfurt", ok: "48 ms · healthy" },
  { id: "bom", label: "Relay · Mumbai", ok: "112 ms · degraded" },
  { id: "tls", label: "Certificate & clock check", ok: "Valid · clock skew 0.2 s" },
] as const;

/** Simulated connectivity checks — run locally, nothing is sent anywhere. */
export function DiagnosticsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <Diagnostics onClose={() => onOpenChange(false)} />}
    </Dialog>
  );
}

function Diagnostics({ onClose }: { onClose: () => void }) {
  const [res, setRes] = React.useState<Record<string, Result>>(() => Object.fromEntries(CHECKS.map((c) => [c.id, { state: "pending" }])));
  const [run, setRun] = React.useState(0);

  React.useEffect(() => {
    const ts: number[] = [];
    CHECKS.forEach((c, i) => {
      ts.push(window.setTimeout(() => setRes((r) => ({ ...r, [c.id]: { state: "running" } })), i * 450));
      ts.push(
        window.setTimeout(
          () => setRes((r) => ({ ...r, [c.id]: "warn" in c ? { state: "warn", value: c.warn } : { state: "ok", value: c.ok } })),
          i * 450 + 400,
        ),
      );
    });
    return () => ts.forEach(clearTimeout);
  }, [run]);

  const done = Object.values(res).every((r) => r.state !== "pending" && r.state !== "running");

  return (
    <DialogContent title="Connection diagnostics" description="Checks how this device can reach your others. Runs locally.">
      <div className="space-y-1">
        {CHECKS.map((c) => {
          const r = res[c.id];
          return (
            <div key={c.id} className="flex items-center gap-3 rounded-lg px-1 py-2">
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full",
                  r.state === "ok" && "bg-success-light text-success",
                  r.state === "warn" && "bg-warning-light text-warning",
                  r.state === "fail" && "bg-danger-light text-danger",
                  (r.state === "pending" || r.state === "running") && "bg-surface-muted text-subtle",
                )}
              >
                {r.state === "running" ? <Loader2 className="size-3.5 animate-spin text-primary" /> : r.state === "ok" ? <Check className="size-3.5" /> : r.state === "warn" ? <Minus className="size-3.5" /> : r.state === "fail" ? <X className="size-3.5" /> : <span className="size-1.5 rounded-full bg-current" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium">{c.label}</div>
                {r.value && <div className="text-[12px] text-muted">{r.value}</div>}
              </div>
            </div>
          );
        })}
      </div>
      {done && (
        <div className="mt-3 rounded-xl bg-primary-light/60 px-3 py-2.5 text-[12px] text-muted">
          <span className="font-medium text-foreground">Result:</span> devices on your Wi-Fi connect directly. Away from home, traffic uses the Frankfurt relay — still end-to-end encrypted.
        </div>
      )}
      <DialogFooter className="mt-4">
        <Button variant="outline" disabled={!done} onClick={() => { setRes(Object.fromEntries(CHECKS.map((c) => [c.id, { state: "pending" }]))); setRun((n) => n + 1); }}>Run again</Button>
        <Button onClick={onClose}>Done</Button>
      </DialogFooter>
    </DialogContent>
  );
}
