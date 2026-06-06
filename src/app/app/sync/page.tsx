"use client";

import * as React from "react";
import { AlertTriangle, ArrowDownToLine, CheckCircle2, Download, GitCompare, Lock, RefreshCw, WifiOff } from "lucide-react";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { compareManifests, filesOn, type FileDiff, type DiffKind } from "@/lib/sync";
import { formatBytes, formatDate } from "@/lib/format";
import { PageHeader, EmptyState, DemoNote } from "@/components/common/page";
import { FileIcon } from "@/components/common/file-icon";
import { DeviceIcon, RouteBadge } from "@/components/common/device-icon";
import { DeviceSwitcher } from "@/components/layout/app-sidebar";
import { EncryptionBadge } from "@/components/files/file-bits";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { comingSoon } from "@/lib/demo";
import { cn } from "@/lib/utils";

const KIND: Record<DiffKind, { label: string; tone: "primary" | "info" | "danger" | "success" }> = {
  missing: { label: "Missing here", tone: "primary" },
  updated: { label: "Newer version", tone: "info" },
  conflict: { label: "Conflict", tone: "danger" },
  synced: { label: "In sync", tone: "success" },
};

function DiffRow({ d }: { d: FileDiff }) {
  const devices = useDemo((s) => s.devices);
  const src = devices.find((x) => x.id === d.source?.deviceId);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 lg:grid-cols-[minmax(0,1fr)_72px_150px_auto] lg:gap-4 2xl:grid-cols-[minmax(0,1fr)_80px_170px_110px_auto]">
      <div className="flex min-w-0 items-center gap-3">
        <FileIcon name={d.file.name} size="sm" className={cn(d.kind === "missing" && "opacity-70")} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-[13px] font-medium">{d.file.name}</span>
            {d.file.encrypted && <Lock className="size-3.5 shrink-0 text-primary 2xl:hidden" aria-label="Encrypted" />}
            <Badge tone={KIND[d.kind].tone} className="hidden sm:inline-flex">{KIND[d.kind].label}</Badge>
          </div>
          <div className="truncate text-[12px] text-muted">
            {d.kind === "missing" && <>Available on {src?.name.replace("Alex's ", "")} · not stored locally</>}
            {d.kind === "updated" && <>v{d.local?.version} here → v{d.source?.replica.version} on {src?.name.replace("Alex's ", "")}</>}
            {d.kind === "conflict" && <>Both edited v{d.local?.version} — here and on {src?.name.replace("Alex's ", "")}</>}
            <span className="lg:hidden"> · {formatBytes(d.file.size)}</span>
          </div>
        </div>
      </div>
      <span className="hidden text-[13px] text-muted lg:block">{formatBytes(d.file.size)}</span>
      <span className="hidden min-w-0 items-center gap-2 lg:flex">
        {src && <DeviceIcon kind={src.kind} online={src.status === "online"} className="size-7 rounded-lg [&_svg]:!size-3.5" />}
        <span className="truncate text-[13px]">{src?.name.replace("Alex's ", "")}</span>
      </span>
      <span className="hidden 2xl:block"><EncryptionBadge encrypted={d.file.encrypted} /></span>
      <div className="flex items-center justify-end gap-3">
        <span className="hidden whitespace-nowrap text-[12px] text-muted xl:inline">{formatDate(d.source?.replica.modifiedAt ?? d.file.modifiedAt)}</span>
        {d.importable ? (
          <Button size="sm" variant={d.kind === "conflict" ? "outline" : "secondary"} onClick={() => comingSoon(d.kind === "conflict" ? "Resolve conflict" : `Import ${d.file.name}`)}>
            {d.kind === "conflict" ? "Resolve" : <><ArrowDownToLine /> Import</>}
          </Button>
        ) : (
          <Badge tone="neutral"><WifiOff /> Source offline</Badge>
        )}
      </div>
    </div>
  );
}

export default function SyncPage() {
  const files = useDemo((s) => s.files);
  const devices = useDemo((s) => s.devices);
  const current = useCurrentDevice();
  const [filter, setFilter] = React.useState<"all" | DiffKind>("all");
  const sum = React.useMemo(() => compareManifests(current.id, files, devices), [current.id, files, devices]);
  const pending = sum.diffs.filter((d) => d.kind !== "synced");
  const rows = filter === "all" ? pending : sum.diffs.filter((d) => d.kind === filter);

  return (
    <>
      <PageHeader
        title="Synchronization Center"
        description="Devices compare file lists, not files. Only what this device is missing is shown — you choose what to import."
        actions={
          <>
            <Button variant="outline" onClick={() => comingSoon("Refresh comparison")}>
              <RefreshCw /> Compare again
            </Button>
            <Button disabled={sum.missing.filter((d) => d.importable).length === 0} onClick={() => comingSoon("Import all missing")}>
              <Download /> Import all missing
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Card className="p-4">
          <div className="mb-2 text-[12px] font-medium text-muted">Comparing as</div>
          <DeviceSwitcher />
          <div className="mb-2 mt-5 text-[12px] font-medium text-muted">Against</div>
          <div className="space-y-2">
            {devices.filter((d) => d.trusted && d.id !== current.id).map((d) => (
              <div key={d.id} className="flex items-center gap-2.5 rounded-xl border border-border p-2.5">
                <DeviceIcon kind={d.kind} online={d.status === "online"} className="size-8 rounded-lg [&_svg]:!size-4" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{d.name.replace("Alex's ", "")}</div>
                  <div className="text-[11px] text-muted">{filesOn(d.id, files).length} files · {d.status === "online" ? "list current" : "list from last visit"}</div>
                </div>
                {d.status === "online" ? <RouteBadge route={d.route} /> : <Badge tone="neutral">Offline</Badge>}
              </div>
            ))}
          </div>
        </Card>

        <div className="min-w-0 space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { k: "missing", n: sum.missing.length, icon: ArrowDownToLine, c: "text-primary bg-primary-light" },
              { k: "updated", n: sum.updated.length, icon: RefreshCw, c: "text-info bg-info-light" },
              { k: "conflict", n: sum.conflicts.length, icon: AlertTriangle, c: "text-danger bg-danger-light" },
              { k: "synced", n: sum.synced.length, icon: CheckCircle2, c: "text-success bg-success-light" },
            ].map((s) => (
              <button key={s.k} onClick={() => setFilter(filter === s.k ? "all" : (s.k as DiffKind))} className={cn("flex items-center gap-3 rounded-[var(--radius-card)] border bg-surface p-4 text-left shadow-[var(--shadow-card)] transition-colors", filter === s.k ? "border-primary" : "border-border hover:border-border-strong")}>
                <span className={cn("flex size-10 items-center justify-center rounded-xl", s.c)}><s.icon className="size-5" /></span>
                <span>
                  <span className="block text-xl font-semibold">{s.n}</span>
                  <span className="block text-[12px] text-muted">{KIND[s.k as DiffKind].label}</span>
                </span>
              </button>
            ))}
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-border p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
                <TabsList>
                  <TabsTrigger value="all">All differences</TabsTrigger>
                  <TabsTrigger value="missing">Missing</TabsTrigger>
                  <TabsTrigger value="updated">Updated</TabsTrigger>
                  <TabsTrigger value="conflict">Conflicts</TabsTrigger>
                </TabsList>
              </Tabs>
              <span className="text-[12px] text-muted">Newest first · {formatBytes(sum.pendingBytes)} to import</span>
            </div>
            {rows.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="Everything is synchronized" description={`${current.name.replace("Alex's ", "")} already has every file your online devices hold.`} />
            ) : (
              <div className="divide-y divide-border">{rows.map((d) => <DiffRow key={d.file.id} d={d} />)}</div>
            )}
          </Card>
          <DemoNote>
            <GitCompare className="mr-1 inline size-3.5" />
            Comparison runs on demo metadata in this browser. Real devices exchange signed manifests over the LAN or tunnel.
          </DemoNote>
        </div>
      </div>
    </>
  );
}
