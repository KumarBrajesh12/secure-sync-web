"use client";

import * as React from "react";
import { toast } from "sonner";
import { Archive, ChevronRight, EyeOff, KeyRound, LifeBuoy, Search, ShieldCheck, Trash2 } from "lucide-react";
import type { KeyRecord, KeyStatus } from "@/types";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { formatDate } from "@/lib/format";
import { PageHeader, StatCard, EmptyState } from "@/components/common/page";
import { FileIcon } from "@/components/common/file-icon";
import { DeviceIcon } from "@/components/common/device-icon";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { KeyDetailsSheet } from "@/components/keys/key-details";
import { KEY_STATUS } from "@/components/keys/key-status";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, Progress } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const GRID = "grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1.4fr)_110px_minmax(0,1fr)_110px_100px_20px]";

function strength(p: string) {
  let s = 0;
  if (p.length >= 10) s++;
  if (p.length >= 14) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

function RecoveryDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const keys = useDemo((s) => s.keys);
  const current = useCurrentDevice();
  const [pass, setPass] = React.useState("");
  const included = keys.filter((k) => k.recovery && k.status !== "destroyed" && k.deviceId === current.id);
  const st = strength(pass);
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) setPass(""); onOpenChange(o); }}>
      <DialogContent title="Export recovery kit" description="An encrypted file that can restore your keys if this device is lost. Keep it somewhere you control." icon={<div className="rounded-xl bg-primary-light p-2 text-primary"><LifeBuoy className="size-5" /></div>}>
        <div className="rounded-xl border border-border p-3 text-[13px]">
          <div className="font-medium">{included.length} keys from {current.name.replace("Alex's ", "")}</div>
          <div className="text-[12px] text-muted">Only keys with recovery enabled are included. Change this per key in its details.</div>
        </div>
        <div className="mt-4 space-y-1.5">
          <Label htmlFor="kit-pass">Recovery passphrase</Label>
          <Input id="kit-pass" type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="At least 10 characters" autoComplete="new-password" />
          <Progress value={(st / 5) * 100} tone={st < 2 ? "danger" : st < 4 ? "warning" : "success"} />
          <p className="text-[12px] text-muted">{pass ? ["Very weak", "Weak", "Fair", "Good", "Strong", "Very strong"][st] : "We can't recover this passphrase for you — there's no server copy."}</p>
        </div>
        <DialogFooter className="mt-5">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={st < 2 || pass.length < 10 || !included.length}
            onClick={() => {
              useDemo.getState().log({ type: "encryption", title: "Recovery kit exported", detail: `${included.length} keys sealed with your passphrase`, status: "success" });
              toast.success("Recovery kit created", { description: "Demo: a real device saves securesync-recovery.kit to a location you choose." });
              setPass("");
              onOpenChange(false);
            }}
          >
            Create kit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function KeysPage() {
  const keys = useDemo((s) => s.keys);
  const files = useDemo((s) => s.files);
  const devices = useDemo((s) => s.devices);
  const store = useDemo.getState;
  const current = useCurrentDevice();
  const [tab, setTab] = React.useState<KeyStatus | "all">("all");
  const [q, setQ] = React.useState("");
  const [open, setOpen] = React.useState<string | null>(null);
  const [rotating, setRotating] = React.useState<KeyRecord>();
  const [destroying, setDestroying] = React.useState<KeyRecord>();
  const [kit, setKit] = React.useState(false);

  const retained = keys.filter((k) => k.status === "retained");
  const rows = keys
    .filter((k) => tab === "all" || k.status === tab)
    .filter((k) => k.fileName.toLowerCase().includes(q.toLowerCase()) || k.id.toLowerCase().includes(q.toLowerCase()));
  const deletedFile = (k: KeyRecord) => {
    const f = files.find((x) => x.id === k.fileId);
    return !f || !!f.deletedAt;
  };

  return (
    <>
      <PageHeader
        title="Key Manager"
        description="Every encryption key SecureSync created on your devices. Raw key material is never displayed."
        actions={<Button variant="outline" onClick={() => setKit(true)}><LifeBuoy /> Recovery kit</Button>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Key records" value={keys.length} icon={KeyRound} hint={`${keys.filter((k) => k.deviceId === current.id).length} on this device`} />
        <StatCard label="Active" value={keys.filter((k) => k.status === "active").length} icon={ShieldCheck} tone="success" />
        <StatCard label="Retained after deletion" value={retained.length} icon={Archive} tone="warning" />
        <StatCard label="Recovery enabled" value={keys.filter((k) => k.recovery).length} icon={LifeBuoy} tone="info" />
      </div>

      {retained.length > 0 && (
        <Card className="mb-6 overflow-hidden border-warning/30">
          <div className="flex items-start gap-3 bg-warning-light/60 p-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface text-warning"><Archive className="size-5" /></div>
            <div className="text-[13px]">
              <div className="font-semibold">{retained.length} {retained.length === 1 ? "key is" : "keys are"} kept after the file was deleted or decrypted</div>
              <p className="text-muted">Keys stay on the device that generated them, so a recovered or shared copy can still be opened. Destroy one only if you want that file to be unrecoverable forever.</p>
            </div>
          </div>
          <div className="divide-y divide-border">
            {retained.map((k) => (
              <div key={k.id} className="flex items-center gap-3 px-4 py-2.5">
                <FileIcon name={k.fileName} size="sm" className="opacity-60" />
                <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(k.id)}>
                  <div className="truncate text-[13px] font-medium">{k.fileName}</div>
                  <div className="text-[12px] text-muted">{deletedFile(k) ? "File deleted" : "File decrypted"} · key {k.id.toUpperCase()}</div>
                </button>
                <Button variant="ghost" size="sm" className="text-danger hover:bg-danger-light hover:text-danger" disabled={k.deviceId !== current.id} onClick={() => setDestroying(k)}>
                  <Trash2 /> <span className="hidden sm:inline">Destroy</span>
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:p-4 md:flex-row md:items-center">
          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              {(Object.keys(KEY_STATUS) as KeyStatus[]).map((s) => (
                <TabsTrigger key={s} value={s}>{KEY_STATUS[s].label}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="relative flex-1 md:ml-auto md:max-w-[240px]">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search keys or files" className="h-9 pl-9" />
          </div>
        </div>
        <div className={cn("hidden gap-4 border-b border-border bg-surface-muted px-4 py-2.5 text-[12px] font-medium text-muted lg:grid", GRID)}>
          <span>Associated file</span><span>Key ID</span><span>Stored on</span><span>Created</span><span>Status</span><span />
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={KeyRound} title="No keys here" description="Try another filter." />
        ) : (
          <div className="divide-y divide-border">
            {rows.map((k) => {
              const dev = devices.find((d) => d.id === k.deviceId);
              const gone = deletedFile(k);
              return (
                <button key={k.id} onClick={() => setOpen(k.id)} className={cn("grid w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted/70 lg:gap-4", GRID)}>
                  <div className="flex min-w-0 items-center gap-3">
                    <FileIcon name={k.fileName} size="sm" className={cn((gone || k.status === "destroyed") && "opacity-50")} />
                    <div className="min-w-0">
                      <div className={cn("truncate text-[13px] font-medium", k.status === "destroyed" && "text-muted line-through")}>{k.fileName}</div>
                      <div className="truncate text-[12px] text-muted">
                        {k.algorithm} · v{k.version}
                        {gone && <span className="text-warning"> · file deleted</span>}
                        <span className="lg:hidden"> · {dev?.name.replace("Alex's ", "")}</span>
                      </div>
                    </div>
                  </div>
                  <span className="hidden font-mono text-[12px] text-muted lg:block">{k.id.toUpperCase().slice(0, 10)}</span>
                  <span className="hidden min-w-0 items-center gap-2 lg:flex">
                    {dev && <DeviceIcon kind={dev.kind} online={dev.status === "online"} className="size-7 rounded-lg [&_svg]:!size-3.5" />}
                    <span className="truncate text-[13px]">{dev?.name.replace("Alex's ", "")}</span>
                  </span>
                  <span className="hidden text-[13px] text-muted lg:block">{formatDate(k.createdAt)}</span>
                  <span className="flex items-center gap-2">
                    <Badge tone={KEY_STATUS[k.status].tone} dot>{KEY_STATUS[k.status].label}</Badge>
                  </span>
                  <ChevronRight className="hidden size-4 text-subtle lg:block" />
                </button>
              );
            })}
          </div>
        )}
        <div className="flex items-center gap-2 border-t border-border px-4 py-2.5 text-[12px] text-muted">
          <EyeOff className="size-3.5" /> Key material is never shown. Only metadata and a non-secret fingerprint are displayed.
        </div>
      </Card>

      <KeyDetailsSheet
        k={keys.find((k) => k.id === open)}
        onOpenChange={(o) => !o && setOpen(null)}
        onRotate={() => setRotating(keys.find((k) => k.id === open))}
        onDestroy={() => setDestroying(keys.find((k) => k.id === open))}
      />

      <ConfirmDialog
        open={!!rotating}
        onOpenChange={(o) => !o && setRotating(undefined)}
        tone="primary"
        title={`Rotate key for ${rotating?.fileName}?`}
        description="A new key is generated on this device and the file is re-encrypted with it. The old key is retired."
        confirmLabel="Rotate key"
        onConfirm={() => {
          if (!rotating) return;
          store().rotateKey(rotating.id);
          setOpen(null);
          toast.success("Key rotated", { description: `${rotating.fileName} now uses key v${rotating.version + 1}.` });
        }}
      />

      <ConfirmDialog
        open={!!destroying}
        onOpenChange={(o) => !o && setDestroying(undefined)}
        title="Permanently destroy this key?"
        description={destroying?.fileName}
        confirmLabel="Destroy key forever"
        confirmText="DESTROY"
        onConfirm={() => {
          if (!destroying) return;
          store().destroyKey(destroying.id);
          toast.success("Key destroyed", { description: `${destroying.fileName} can never be decrypted again.` });
        }}
      >
        <ul className="space-y-1.5 rounded-xl bg-danger-light px-3 py-2.5 text-[13px] text-danger">
          <li>• Every encrypted copy of this file — on any device, backup or share — becomes permanently unreadable.</li>
          <li>• It&apos;s removed from your recovery kit.</li>
          <li>• There is no undo. SecureSync has no server copy to restore from.</li>
        </ul>
      </ConfirmDialog>

      <RecoveryDialog open={kit} onOpenChange={setKit} />
    </>
  );
}
