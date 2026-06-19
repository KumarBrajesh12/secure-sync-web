"use client";

import * as React from "react";
import { toast } from "sonner";
import { AlertTriangle, ArrowDownToLine, CheckCircle2, Download, Filter, GitCompare, Loader2, Lock, RefreshCw, X } from "lucide-react";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { compareManifests, filesOn, type DiffKind } from "@/lib/sync";
import { formatBytes, timeAgo } from "@/lib/format";
import { PageHeader, EmptyState, DemoNote } from "@/components/common/page";
import { DeviceIcon, RouteBadge } from "@/components/common/device-icon";
import { DeviceSwitcher } from "@/components/layout/app-sidebar";
import { DiffRow, KIND, ROW_GRID } from "@/components/sync/diff-row";
import { EncryptedImportDialog } from "@/components/sync/encrypted-import-dialog";
import { ImportProgressDialog } from "@/components/sync/import-progress-dialog";
import { ConflictDialog } from "@/components/sync/conflict-dialog";
import { DevicePerspectives } from "@/components/sync/device-perspectives";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { cn } from "@/lib/utils";

type View = "all" | DiffKind | "encrypted";

export default function SyncPage() {
  const files = useDemo((s) => s.files);
  const devices = useDemo((s) => s.devices);
  const transfers = useDemo((s) => s.transfers);
  const lastComparedAt = useDemo((s) => s.lastComparedAt);
  const store = useDemo.getState;
  const current = useCurrentDevice();

  const [view, setView] = React.useState<View>("all");
  const [source, setSource] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<string[]>([]);
  const [comparing, setComparing] = React.useState(false);
  const [pendingEnc, setPendingEnc] = React.useState<string[] | null>(null);
  const [batch, setBatch] = React.useState<string | null>(null);
  const [conflictId, setConflictId] = React.useState<string | null>(null);

  const sum = React.useMemo(() => compareManifests(current.id, files, devices), [current.id, files, devices]);
  const peers = devices.filter((d) => d.trusted && d.id !== current.id);
  const onlinePeers = peers.filter((d) => d.status === "online");

  const inFlight = React.useMemo(() => {
    const m = new Map<string, (typeof transfers)[number]>();
    for (const t of transfers) if (t.to === current.id && t.fileId && ["active", "queued", "paused"].includes(t.status) && !m.has(t.fileId)) m.set(t.fileId, t);
    return m;
  }, [transfers, current.id]);

  const pending = sum.diffs.filter((d) => d.kind !== "synced");
  const bySource = (list: typeof sum.diffs) => (source ? list.filter((d) => d.sources.some((s) => s.deviceId === source)) : list);
  const rows = bySource(
    view === "all" ? pending : view === "encrypted" ? pending.filter((d) => d.file.encrypted) : sum.diffs.filter((d) => d.kind === view),
  );
  const selectableIds = rows.filter((d) => d.importable && (d.kind === "missing" || d.kind === "updated") && !inFlight.has(d.file.id)).map((d) => d.file.id);
  const sel = selected.filter((id) => selectableIds.includes(id));
  const selBytes = sum.diffs.filter((d) => sel.includes(d.file.id)).reduce((n, d) => n + d.file.size, 0);
  const allMissing = sum.missing.filter((d) => d.importable && !inFlight.has(d.file.id)).map((d) => d.file.id);

  const doImport = (ids: string[]) => {
    const r = store().requestImport(ids);
    setSelected((s) => s.filter((x) => !ids.includes(x)));
    if (r.queued) setBatch(r.batch);
    if (r.skipped) toast.warning(`${r.skipped} skipped`, { description: "Source offline or already importing." });
  };
  const startImport = (ids: string[]) => {
    if (!ids.length) return;
    if (sum.diffs.some((d) => ids.includes(d.file.id) && d.file.encrypted)) setPendingEnc(ids);
    else doImport(ids);
  };
  const compare = () => {
    setComparing(true);
    setTimeout(() => {
      store().compareNow();
      setComparing(false);
      toast.success("Comparison updated", { description: `${onlinePeers.length} online ${onlinePeers.length === 1 ? "device" : "devices"} checked` });
    }, 900);
  };

  const empty = (() => {
    if (peers.length === 0) return <EmptyState icon={GitCompare} title="No connected devices" description="Pair another device to compare file lists." />;
    if (rows.length > 0) return null;
    if (view !== "all" || source) return <EmptyState icon={Filter} title="Nothing in this view" description="Try another filter." action={<Button variant="outline" onClick={() => { setView("all"); setSource(null); }}>Show all differences</Button>} />;
    if (onlinePeers.length === 0) return <EmptyState icon={AlertTriangle} title="Other devices are offline" description="Showing the last known lists. Bring a device online to import." />;
    return <EmptyState icon={CheckCircle2} title="Everything is synchronized" description={`${current.name.replace("Alex's ", "")} already has every file your online devices hold.`} />;
  })();

  return (
    <>
      <PageHeader
        title="Synchronization Center"
        description="Devices compare file lists, not files. Only what this device is missing is shown — you choose what to import."
        actions={
          <>
            <Button variant="outline" onClick={compare} disabled={comparing}>
              {comparing ? <Loader2 className="animate-spin" /> : <RefreshCw />} Compare again
            </Button>
            <Button disabled={!allMissing.length} onClick={() => startImport(allMissing)}>
              <Download /> Import all missing{allMissing.length ? ` (${allMissing.length})` : ""}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="order-2 space-y-4 lg:order-1">
          <Card className="h-fit p-4">
            <div className="mb-2 text-[12px] font-medium text-muted">Comparing as</div>
            <DeviceSwitcher />
            <div className="mt-2 text-[11px] text-subtle">Last compared {timeAgo(lastComparedAt)}</div>
            <div className="mb-2 mt-5 flex items-center justify-between text-[12px] font-medium text-muted">
              <span>Against</span>
              {source && <button className="text-primary-strong hover:underline" onClick={() => setSource(null)}>All devices</button>}
            </div>
            <div className="space-y-2">
              {peers.length === 0 && <p className="text-[12px] text-muted">No other trusted devices.</p>}
              {peers.map((d) => {
                const offers = sum.diffs.filter((x) => x.kind !== "synced" && x.sources.some((s) => s.deviceId === d.id)).length;
                return (
                  <button
                    key={d.id}
                    onClick={() => setSource(source === d.id ? null : d.id)}
                    aria-pressed={source === d.id}
                    className={cn("flex w-full items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors", source === d.id ? "border-primary bg-primary-light/50" : "border-border hover:border-border-strong")}
                  >
                    <DeviceIcon kind={d.kind} online={d.status === "online"} className="size-8 rounded-lg [&_svg]:!size-4" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium">{d.name.replace("Alex's ", "")}</div>
                      <div className="text-[11px] text-muted">
                        {filesOn(d.id, files).length} files · {d.status === "online" ? "list current" : `list from ${timeAgo(d.lastSeen)}`}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {d.status === "online" ? <RouteBadge route={d.route} /> : <Badge tone="neutral">Offline</Badge>}
                      {offers > 0 && <span className="text-[11px] font-medium text-primary-strong">{offers} for you</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
          <DevicePerspectives />
        </div>

        <div className="order-1 min-w-0 space-y-4 lg:order-2">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { k: "missing", n: sum.missing.length, icon: ArrowDownToLine, c: "text-primary bg-primary-light" },
              { k: "updated", n: sum.updated.length, icon: RefreshCw, c: "text-info bg-info-light" },
              { k: "conflict", n: sum.conflicts.length, icon: AlertTriangle, c: "text-danger bg-danger-light" },
              { k: "synced", n: sum.synced.length, icon: CheckCircle2, c: "text-success bg-success-light" },
            ].map((s) => (
              <button key={s.k} onClick={() => setView(view === s.k ? "all" : (s.k as DiffKind))} aria-pressed={view === s.k} className={cn("flex items-center gap-3 rounded-[var(--radius-card)] border bg-surface p-3 text-left shadow-[var(--shadow-card)] transition-colors sm:p-4", view === s.k ? "border-primary" : "border-border hover:border-border-strong")}>
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", s.c)}><s.icon className="size-5" /></span>
                <span className="min-w-0">
                  <span className="block text-xl font-semibold">{s.n}</span>
                  <span className="block truncate text-[12px] text-muted">{KIND[s.k as DiffKind].label}</span>
                </span>
              </button>
            ))}
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-border p-3 sm:p-4 xl:flex-row xl:items-center xl:justify-between">
              <Tabs value={view} onValueChange={(v) => setView(v as View)}>
                <TabsList>
                  <TabsTrigger value="all">All differences</TabsTrigger>
                  <TabsTrigger value="missing">Missing</TabsTrigger>
                  <TabsTrigger value="updated">Updated</TabsTrigger>
                  <TabsTrigger value="conflict">Conflicts</TabsTrigger>
                  <TabsTrigger value="encrypted"><Lock className="size-3.5" /> Encrypted</TabsTrigger>
                  <TabsTrigger value="synced">In sync</TabsTrigger>
                </TabsList>
              </Tabs>
              <span className="text-[12px] text-muted">Newest first · {formatBytes(sum.pendingBytes)} available to import</span>
            </div>

            {empty ?? (
              <>
                <div className={cn("grid items-center gap-3 border-b border-border bg-surface-muted px-4 py-2.5 text-[12px] font-medium text-muted lg:gap-4", ROW_GRID)}>
                  <Checkbox
                    disabled={!selectableIds.length}
                    checked={selectableIds.length > 0 && sel.length === selectableIds.length ? true : sel.length ? "indeterminate" : false}
                    onCheckedChange={() => setSelected(sel.length === selectableIds.length ? [] : selectableIds)}
                    aria-label="Select all importable"
                  />
                  <span>File</span>
                  <span className="hidden lg:block">Size</span>
                  <span className="hidden lg:block">Source</span>
                  <span className="hidden 2xl:block">Security</span>
                  <span className="text-right">{sel.length ? `${sel.length} selected` : ""}</span>
                </div>
                <div className="divide-y divide-border">
                  {rows.map((d) => (
                    <DiffRow
                      key={d.file.id}
                      d={d}
                      selected={sel.includes(d.file.id)}
                      onSelect={() => setSelected((s) => (s.includes(d.file.id) ? s.filter((x) => x !== d.file.id) : [...s, d.file.id]))}
                      transfer={inFlight.get(d.file.id)}
                      onImport={() => startImport([d.file.id])}
                      onResolve={() => setConflictId(d.file.id)}
                    />
                  ))}
                </div>
              </>
            )}
          </Card>
          <DemoNote>
            <GitCompare className="mr-1 inline size-3.5" />
            Comparison and transfers run on demo metadata in this browser. Real devices exchange signed file lists over Wi-Fi or the secure tunnel.
          </DemoNote>
        </div>
      </div>

      {sel.length > 0 && (
        <div className="fixed inset-x-3 bottom-20 z-30 mx-auto flex max-w-xl items-center gap-2 rounded-2xl border border-border bg-foreground p-2 pl-4 text-white shadow-[var(--shadow-pop)] animate-fade-in md:bottom-6 lg:left-[248px]">
          <span className="min-w-0 flex-1 truncate text-[13px]">
            <span className="font-semibold">{sel.length}</span> {sel.length === 1 ? "file" : "files"} · {formatBytes(selBytes)} to transfer
          </span>
          <Button size="icon-sm" variant="ghost" className="text-white hover:bg-white/10 hover:text-white" aria-label="Clear selection" onClick={() => setSelected([])}><X /></Button>
          <Button size="sm" onClick={() => startImport(sel)}><ArrowDownToLine /> Import selected</Button>
        </div>
      )}

      <ImportProgressDialog batch={batch} onOpenChange={(o) => !o && setBatch(null)} />
      <ConflictDialog
        key={conflictId ?? "none"}
        diff={sum.conflicts.find((d) => d.file.id === conflictId)}
        onOpenChange={(o) => !o && setConflictId(null)}
        onResolved={(choice, b) => {
          if (b) setBatch(b);
          else toast.success("Conflict resolved", { description: choice === "local" ? "This device's version is now the newest everywhere." : undefined });
        }}
      />
      <EncryptedImportDialog
        open={!!pendingEnc}
        onOpenChange={(o) => !o && setPendingEnc(null)}
        diffs={sum.diffs.filter((d) => pendingEnc?.includes(d.file.id))}
        onConfirm={() => pendingEnc && doImport(pendingEnc)}
      />
    </>
  );
}
