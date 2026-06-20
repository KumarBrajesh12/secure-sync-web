"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Download, Eye, Fingerprint, FolderLock, KeyRound, Lock, LockOpen, MoreHorizontal, Search, Share2, ShieldCheck, Timer, Trash2, Upload } from "lucide-react";
import type { FileItem } from "@/types";
import { useDemo, useCurrentDevice, VAULT_TIMEOUT } from "@/store/demo-store";
import { useUI } from "@/store/ui-store";
import { formatBytes, formatDate, timeAgo } from "@/lib/format";
import { PageHeader, StatCard, EmptyState, DemoNote } from "@/components/common/page";
import { FileIcon, fileStyle } from "@/components/common/file-icon";
import { useFileActions } from "@/components/files/file-actions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { Dialog, DialogContent, Sheet } from "@/components/ui/dialog";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { cn } from "@/lib/utils";

/** Re-render every few seconds so the auto-lock countdown stays honest. */
function useNow(ms = 5000) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function UnlockDialog({ open, onOpenChange, onUnlocked }: { open: boolean; onOpenChange: (o: boolean) => void; onUnlocked: () => void }) {
  const unlock = useDemo((s) => s.unlockVault);
  const [state, setState] = React.useState<"idle" | "scanning">("idle");
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) setState("idle"); onOpenChange(o); }}>
      <DialogContent title="Unlock Secure Vault" description="Verify it's you to view or decrypt encrypted files on this device." icon={<div className="rounded-xl bg-primary-light p-2 text-primary"><Lock className="size-5" /></div>}>
        <div className="flex flex-col items-center py-4">
          <button
            disabled={state !== "idle"}
            onClick={() => {
              setState("scanning");
              setTimeout(() => {
                unlock();
                setState("idle");
                onOpenChange(false);
                onUnlocked();
              }, 900);
            }}
            className="relative flex size-24 cursor-pointer items-center justify-center rounded-full border-2 border-peach bg-surface text-primary transition-colors hover:border-primary"
            aria-label="Verify fingerprint"
          >
            {state === "scanning" && <span className="absolute inset-0 animate-ping rounded-full border-2 border-primary/40" />}
            <Fingerprint className="size-12" strokeWidth={1.3} />
          </button>
          <p className="mt-3 text-[13px] text-muted">{state === "scanning" ? "Verifying…" : "Touch the sensor"}</p>
          <p className="mt-4 text-[11px] text-subtle">Demo · biometric check is simulated</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** In-memory decrypted preview. Nothing is written back to storage. */
function PreviewSheet({ file, onOpenChange }: { file?: FileItem; onOpenChange: (o: boolean) => void }) {
  if (!file) return <Sheet open={false} onOpenChange={onOpenChange} title="">{null}</Sheet>;
  const st = fileStyle(file.name);
  return (
    <Sheet open onOpenChange={onOpenChange} title={file.name} description="Decrypted in memory for viewing" className="sm:max-w-[560px]">
      <div className="p-5">
        <div className="relative overflow-hidden rounded-2xl border border-border" style={{ background: `linear-gradient(160deg, ${st.bg}, #fff 70%)` }}>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[42px] font-bold tracking-widest text-foreground/[0.04] [transform:rotate(-24deg)]">SECURESYNC · PRIVATE</div>
          <div className="relative flex flex-col items-center gap-3 px-6 py-10">
            <FileIcon name={file.name} size="xl" />
            <div className="w-full max-w-sm space-y-2">
              {[92, 78, 85, 60, 88, 70].map((w, i) => <div key={i} className="h-2.5 rounded bg-foreground/10" style={{ width: `${w}%` }} />)}
            </div>
            <span className="mt-2 rounded-full bg-surface/90 px-3 py-1 text-[11px] text-muted shadow-sm">Preview placeholder — the prototype stores no file contents</span>
          </div>
        </div>
        <div className="mt-4 space-y-2 text-[13px]">
          {[
            ["Decrypted with", "Local key on this device"],
            ["Written to disk", "No — memory only"],
            ["Screenshots", "Blocked while open"],
            ["Clears when", "You close this or the vault locks"],
          ].map(([k, v]) => <div key={k} className="flex justify-between"><span className="text-muted">{k}</span><span className="font-medium">{v}</span></div>)}
        </div>
      </div>
    </Sheet>
  );
}

export default function VaultPage() {
  const files = useDemo((s) => s.files);
  const keys = useDemo((s) => s.keys);
  const devices = useDemo((s) => s.devices);
  const unlockedAt = useDemo((s) => s.session.vaultUnlockedAt);
  const lockVault = useDemo((s) => s.lockVault);
  const current = useCurrentDevice();
  const openDialog = useUI((s) => s.open);
  const now = useNow();

  const [q, setQ] = React.useState("");
  const [scope, setScope] = React.useState<"all" | "here" | "elsewhere">("all");
  const [unlocking, setUnlocking] = React.useState<(() => void) | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const { run, dialogs } = useFileActions();

  const remaining = unlockedAt ? VAULT_TIMEOUT - (now - new Date(unlockedAt).getTime()) : 0;
  const unlocked = remaining > 0;

  React.useEffect(() => {
    if (unlockedAt && remaining <= 0) lockVault();
  }, [unlockedAt, remaining, lockVault]);

  const enc = files.filter((f) => f.encrypted && !f.deletedAt);
  const keyOf = (f: FileItem) => keys.find((k) => k.id === f.keyId);
  const shown = enc
    .filter((f) => f.name.toLowerCase().includes(q.toLowerCase()))
    .filter((f) => scope === "all" || (scope === "here" ? keyOf(f)?.deviceId === current.id : keyOf(f)?.deviceId !== current.id))
    .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));
  const bytes = enc.reduce((n, f) => n + f.size, 0);
  const lastVault = useDemo((s) => s.activity.find((a) => a.type === "encryption" || a.title.startsWith("Vault")));

  const guarded = (fn: () => void) => (unlocked ? fn() : setUnlocking(() => fn));

  return (
    <>
      <PageHeader
        title="Secure Vault"
        description="Encrypted files. Content is unreadable without the key, and keys never leave the device that created them."
        actions={
          <>
            {unlocked ? (
              <Button variant="outline" onClick={() => { lockVault(); toast("Vault locked"); }}><Lock /> Lock vault</Button>
            ) : (
              <Button variant="outline" onClick={() => setUnlocking(() => () => toast.success("Vault unlocked"))}><LockOpen /> Unlock vault</Button>
            )}
            <Button onClick={() => openDialog({ kind: "import", folder: "Personal", encrypt: true })}><Upload /> Import & encrypt</Button>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Vault status"
          value={unlocked ? "Unlocked" : "Locked"}
          icon={unlocked ? LockOpen : Lock}
          tone={unlocked ? "warning" : "success"}
          hint={unlocked ? <span className="flex items-center gap-1"><Timer className="size-3" /> Auto-locks in {Math.ceil(remaining / 60000)} min</span> : "Fingerprint required"}
        />
        <StatCard label="Encrypted files" value={enc.length} icon={FolderLock} hint={`${enc.filter((f) => f.replicas[current.id]).length} stored here`} />
        <StatCard label="Encrypted size" value={formatBytes(bytes)} icon={ShieldCheck} tone="info" />
        <StatCard label="Last vault activity" value={lastVault ? timeAgo(lastVault.at) : "—"} icon={KeyRound} tone="neutral" hint={lastVault?.title} />
      </div>

      <Card className="mb-6 flex flex-col gap-3 border-peach bg-primary-light/40 p-4 sm:flex-row sm:items-center">
        <KeyRound className="size-5 shrink-0 text-primary" />
        <p className="flex-1 text-[13px] text-muted">
          <span className="font-medium text-foreground">Keys don&apos;t travel with files.</span> An encrypted file synced to another device arrives still encrypted. Decrypting there needs approval from the device holding its key.
        </p>
        <Button variant="ghost" size="sm" asChild><Link href="/app/keys/">Key Manager</Link></Button>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:p-4 md:flex-row md:items-center">
          <Tabs value={scope} onValueChange={(v) => setScope(v as typeof scope)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="here">Key on this device</TabsTrigger>
              <TabsTrigger value="elsewhere">Key elsewhere</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative flex-1 md:ml-auto md:max-w-[260px]">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search encrypted files" className="h-9 pl-9" />
          </div>
        </div>

        {shown.length === 0 ? (
          <EmptyState icon={FolderLock} title={enc.length ? "No matches" : "Your vault is empty"} description={enc.length ? "Try another search or filter." : "Encrypt a file from My Files, or import and encrypt new ones."} action={!enc.length && <Button onClick={() => openDialog({ kind: "import", encrypt: true })}><Upload /> Import & encrypt</Button>} />
        ) : (
          <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-3">
            {shown.map((f) => {
              const key = keyOf(f);
              const keyDev = devices.find((d) => d.id === key?.deviceId);
              const keyHere = key?.deviceId === current.id;
              const here = !!f.replicas[current.id];
              return (
                <div key={f.id} className={cn("rounded-xl border p-4 transition-colors", here ? "border-border hover:border-peach" : "border-dashed border-border-strong")}>
                  <div className="flex items-start gap-3">
                    <div className="relative">
                      <FileIcon name={f.name} className={cn(!here && "opacity-60")} />
                      <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-white ring-2 ring-surface">{unlocked && keyHere ? <LockOpen className="size-3" /> : <Lock className="size-3" />}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium">{f.name}</div>
                      <div className="text-[12px] text-muted">{formatBytes(f.size)} · encrypted {formatDate(f.createdAt)}</div>
                    </div>
                    <Menu>
                      <MenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${f.name}`}><MoreHorizontal /></Button>
                      </MenuTrigger>
                      <MenuContent>
                        <MenuItem disabled={!here || !keyHere} onSelect={() => guarded(() => setPreview(f.id))}><Eye /> View</MenuItem>
                        <MenuItem disabled={!here} onSelect={() => run("decrypt", [f.id])}><LockOpen /> Decrypt</MenuItem>
                        <MenuItem disabled={!here} onSelect={() => { useDemo.getState().log({ type: "file", title: "Encrypted export", detail: `${f.name} exported still encrypted`, status: "info", resource: f.name }); toast.success(`${f.name} exported encrypted`, { description: "The copy can only be opened with its key." }); }}><Download /> Export encrypted</MenuItem>
                        <MenuItem disabled={!here} onSelect={() => run("share", [f.id])}><Share2 /> Share securely</MenuItem>
                        <MenuSeparator />
                        <MenuItem danger disabled={!here} onSelect={() => run("delete", [f.id])}><Trash2 /> Delete</MenuItem>
                      </MenuContent>
                    </Menu>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    {keyHere ? <Badge tone="success"><KeyRound /> Key on this device</Badge> : <Badge tone="warning"><KeyRound /> Key on {keyDev?.name.replace("Alex's ", "") ?? "another device"}</Badge>}
                    {here ? <Badge tone="neutral">Stored here</Badge> : <Badge tone="outline">Not stored here</Badge>}
                  </div>
                  <div className="mt-3 text-[11px] text-subtle">{key?.algorithm} · key v{key?.version} · last used {key?.lastUsedAt ? timeAgo(key.lastUsedAt) : "never"}</div>
                  <div className="mt-4 flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" disabled={!here || !keyHere} onClick={() => guarded(() => setPreview(f.id))}>
                      <Eye /> View
                    </Button>
                    {here ? (
                      <Button variant="secondary" size="sm" className="flex-1" onClick={() => run("decrypt", [f.id])}><LockOpen /> Decrypt</Button>
                    ) : (
                      <Button variant="secondary" size="sm" className="flex-1" asChild><Link href="/app/sync/">Import</Link></Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
      <DemoNote className="mt-6">Encryption states and previews are simulated. A real device uses the platform keystore (Secure Enclave, Android Keystore, TPM).</DemoNote>

      <UnlockDialog open={!!unlocking} onOpenChange={(o) => !o && setUnlocking(null)} onUnlocked={() => unlocking?.()} />
      <PreviewSheet file={enc.find((f) => f.id === preview)} onOpenChange={(o) => !o && setPreview(null)} />
      {dialogs}
    </>
  );
}
