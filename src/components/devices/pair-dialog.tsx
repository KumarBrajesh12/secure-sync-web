"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Check, Loader2, QrCode, Radar, RefreshCw, ShieldCheck, Wifi, X } from "lucide-react";
import type { NearbyDevice } from "@/types";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FakeQR } from "@/components/common/qr";
import { DeviceIcon } from "@/components/common/device-icon";
import { cn } from "@/lib/utils";

type Step = "invite" | "verify" | "waiting" | "done";

const WORDS = ["amber", "harbor", "violet", "cactus", "falcon", "maple", "orbit", "pepper", "quartz", "river", "saffron", "tundra"];
const codeFor = (seed: string) => {
  let h = 7;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return [0, 1, 2].map((i) => WORDS[(h >> (i * 4)) % WORDS.length]);
};
const sixDigits = () => String(Math.floor(100000 + Math.random() * 900000));

/**
 * Device pairing with two-way verification:
 * 1. Invite (QR / 6-digit code) or pick a device discovered on this Wi-Fi.
 * 2. Both screens show the same 3-word security code; user confirms they match.
 * 3. The other device approves too — only then is it trusted.
 */
export function PairDialog({ open, onOpenChange, initialNearbyId }: { open: boolean; onOpenChange: (o: boolean) => void; initialNearbyId?: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <PairFlow key={initialNearbyId ?? "invite"} initialNearbyId={initialNearbyId} onClose={() => onOpenChange(false)} />}
    </Dialog>
  );
}

function PairFlow({ initialNearbyId, onClose }: { initialNearbyId?: string; onClose: () => void }) {
  const router = useRouter();
  const nearby = useDemo((s) => s.nearby);
  const approve = useDemo((s) => s.approveNearby);
  const reject = useDemo((s) => s.rejectNearby);
  const rescan = useDemo((s) => s.rescanNearby);
  const me = useCurrentDevice();
  const [target, setTarget] = React.useState<NearbyDevice | undefined>(() => nearby.find((n) => n.id === initialNearbyId));
  const [step, setStep] = React.useState<Step>(target ? "verify" : "invite");
  const [code, setCode] = React.useState(sixDigits);
  const [secs, setSecs] = React.useState(300);
  const [scanning, setScanning] = React.useState(false);
  const [pairedId, setPairedId] = React.useState<string>();

  React.useEffect(() => {
    if (step !== "invite") return;
    const t = setInterval(() => setSecs((s) => (s <= 1 ? 300 : s - 1)), 1000);
    return () => clearInterval(t);
  }, [step]);

  const words = target ? codeFor(target.id + me.id) : [];

  const confirmMatch = () => {
    if (!target) return;
    setStep("waiting");
    setTimeout(() => {
      const id = approve(target.id);
      setPairedId(id);
      setStep("done");
      toast.success(`${target.name} is now trusted`);
    }, 1800);
  };

  const title = { invite: "Pair a new device", verify: "Verify security code", waiting: "Waiting for the other device", done: "Device paired" }[step];
  const description = {
    invite: "Open SecureSync on the other device and scan this code, or pick it from the list.",
    verify: "Check that both screens show exactly the same words.",
    waiting: `Approve the request on ${target?.name ?? "the other device"} to finish pairing.`,
    done: "Both devices verified each other's identity.",
  }[step];

  return (
    <DialogContent title={title} description={description} className="sm:max-w-2xl" icon={<div className="rounded-xl bg-primary-light p-2 text-primary">{step === "done" ? <ShieldCheck className="size-5" /> : <QrCode className="size-5" />}</div>}>
      {step === "invite" && (
        <div className="grid gap-6 md:grid-cols-[auto_minmax(0,1fr)]">
          <div className="mx-auto flex flex-col items-center rounded-2xl border border-border bg-surface p-4">
            <FakeQR seed={code} size={168} />
            <div className="mt-3 font-mono text-2xl font-semibold tracking-[0.25em]">{code.slice(0, 3)} {code.slice(3)}</div>
            <div className="mt-1 flex items-center gap-2 text-[12px] text-muted">
              Expires in {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
              <button className="text-primary-strong hover:underline" onClick={() => { setCode(sixDigits()); setSecs(300); }}>Refresh</button>
            </div>
          </div>
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[13px] font-medium"><Radar className="size-4 text-primary" /> Nearby on this Wi-Fi</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setScanning(true);
                  setTimeout(() => { rescan(); setScanning(false); }, 900);
                }}
              >
                {scanning ? <Loader2 className="animate-spin" /> : <RefreshCw />} Scan
              </Button>
            </div>
            <div className="space-y-2">
              {nearby.length === 0 && <div className="rounded-xl border border-dashed border-border-strong p-4 text-center text-[13px] text-muted">No unpaired devices found nearby.</div>}
              {nearby.map((n) => (
                <div key={n.id} className="flex items-center gap-3 rounded-xl border border-border p-2.5">
                  <DeviceIcon kind={n.kind} className="size-9 bg-warning-light text-warning [&_svg]:!size-4" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium">{n.name}</div>
                    <div className="flex items-center gap-1 text-[11px] text-muted"><Wifi className="size-3" /> {n.ip} · {n.platform}</div>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => { setTarget(n); setStep("verify"); }}>Pair</Button>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[12px] text-muted">Discovered devices stay <Badge tone="warning">Untrusted</Badge> and can&apos;t see any files until both sides approve.</p>
          </div>
        </div>
      )}

      {(step === "verify" || step === "waiting") && target && (
        <div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "This device", name: me.name, kind: me.kind },
              { label: "Requesting device", name: target.name, kind: target.kind },
            ].map((d) => (
              <div key={d.label} className="rounded-2xl border border-border p-4 text-center">
                <DeviceIcon kind={d.kind} className="mx-auto size-11 rounded-2xl" />
                <div className="mt-2 truncate text-[13px] font-medium">{d.name}</div>
                <div className="text-[11px] text-muted">{d.label}</div>
                <div className="mt-3 flex flex-wrap justify-center gap-1">
                  {words.map((w) => <span key={w} className="rounded-md bg-primary-light px-2 py-1 font-mono text-[12px] font-medium text-primary-strong">{w}</span>)}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2 text-[13px]">
            {[
              ["Identity keys exchanged over local network", true],
              ["You confirm the codes match on this device", step === "waiting"],
              [`${target.name} approves`, false],
            ].map(([t, ok], i) => (
              <div key={i} className="flex items-center gap-2.5">
                <span className={cn("flex size-5 items-center justify-center rounded-full", ok ? "bg-success-light text-success" : "bg-surface-muted text-subtle")}>
                  {ok ? <Check className="size-3" /> : step === "waiting" && i === 2 ? <Loader2 className="size-3 animate-spin text-primary" /> : <span className="size-1.5 rounded-full bg-current" />}
                </span>
                <span className={ok ? "" : "text-muted"}>{t as string}</span>
              </div>
            ))}
          </div>
          <DialogFooter className="mt-5">
            {step === "verify" ? (
              <>
                {!initialNearbyId && <Button variant="ghost" className="sm:mr-auto" onClick={() => setStep("invite")}><ArrowLeft /> Back</Button>}
                <Button variant="danger-outline" onClick={() => { reject(target.id); toast("Pairing rejected", { description: `${target.name} was not approved.` }); onClose(); }}>
                  <X /> Codes don&apos;t match
                </Button>
                <Button onClick={confirmMatch}><Check /> Codes match</Button>
              </>
            ) : (
              <Button variant="outline" disabled><Loader2 className="animate-spin" /> Waiting for approval…</Button>
            )}
          </DialogFooter>
        </div>
      )}

      {step === "done" && target && (
        <div className="flex flex-col items-center py-4 text-center">
          <div className="flex size-14 items-center justify-center rounded-full bg-success-light text-success"><ShieldCheck className="size-7" /></div>
          <div className="mt-3 font-semibold">{target.name} is trusted</div>
          <p className="mt-1 max-w-sm text-[13px] text-muted">It can now compare file lists with your other devices. No files move until you choose to import them.</p>
          <DialogFooter className="mt-6 w-[calc(100%+2.5rem)] sm:w-[calc(100%+3rem)]">
            <Button variant="outline" onClick={onClose}>Done</Button>
            <Button onClick={() => { onClose(); router.push(pairedId ? `/app/devices/?device=${pairedId}` : "/app/devices/"); }}>View device</Button>
          </DialogFooter>
        </div>
      )}
      {step === "invite" && (
        <DialogFooter className="mt-5">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      )}
    </DialogContent>
  );
}
