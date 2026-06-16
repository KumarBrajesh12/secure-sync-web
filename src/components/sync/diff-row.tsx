"use client";

import { ArrowDownToLine, Check, Lock, Loader2, WifiOff } from "lucide-react";
import type { DiffKind, FileDiff } from "@/lib/sync";
import type { Transfer } from "@/types";
import { useDemo } from "@/store/demo-store";
import { formatBytes, formatDate } from "@/lib/format";
import { FileIcon } from "@/components/common/file-icon";
import { DeviceIcon } from "@/components/common/device-icon";
import { EncryptionBadge } from "@/components/files/file-bits";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Progress } from "@/components/ui/controls";
import { cn } from "@/lib/utils";

export const KIND: Record<DiffKind, { label: string; tone: "primary" | "info" | "danger" | "success" }> = {
  missing: { label: "Missing here", tone: "primary" },
  updated: { label: "Newer version", tone: "info" },
  conflict: { label: "Conflict", tone: "danger" },
  synced: { label: "In sync", tone: "success" },
};

export const ROW_GRID = "grid-cols-[18px_minmax(0,1fr)_auto] lg:grid-cols-[18px_minmax(0,1fr)_72px_150px_auto] 2xl:grid-cols-[18px_minmax(0,1fr)_80px_170px_110px_auto]";

const short = (n?: string) => n?.replace("Alex's ", "");

/** One difference between this device and the others — a metadata preview, never the file itself. */
export function DiffRow({
  d,
  selected,
  onSelect,
  transfer,
  onImport,
  onResolve,
}: {
  d: FileDiff;
  selected: boolean;
  onSelect: () => void;
  transfer?: Transfer;
  onImport: () => void;
  onResolve: () => void;
}) {
  const devices = useDemo((s) => s.devices);
  const src = devices.find((x) => x.id === d.source?.deviceId);
  const selectable = d.importable && (d.kind === "missing" || d.kind === "updated") && !transfer;
  const busy = transfer && ["active", "queued", "paused"].includes(transfer.status);

  return (
    <div className={cn("grid items-center gap-3 px-4 py-3 lg:gap-4", ROW_GRID, selected && "bg-primary-light/50", d.kind === "synced" && "opacity-80")}>
      <span>
        {selectable ? (
          <Checkbox checked={selected} onCheckedChange={onSelect} aria-label={`Select ${d.file.name}`} />
        ) : (
          <span className="block size-[18px]" />
        )}
      </span>
      <div className="flex min-w-0 items-center gap-3">
        <FileIcon name={d.file.name} size="sm" className={cn(d.kind === "missing" && !busy && "opacity-60")} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-[13px] font-medium">{d.file.name}</span>
            {d.file.encrypted && <Lock className="size-3.5 shrink-0 text-primary 2xl:hidden" aria-label="Encrypted" />}
            <Badge tone={KIND[d.kind].tone} className="hidden sm:inline-flex">{KIND[d.kind].label}</Badge>
          </div>
          {busy ? (
            <div className="mt-1.5 flex items-center gap-2">
              <Progress value={transfer.progress} tone={transfer.status === "paused" ? "warning" : "primary"} className="max-w-[220px]" />
              <span className="shrink-0 text-[11px] text-muted">{transfer.status === "queued" ? "Queued" : transfer.status === "paused" ? "Paused" : `${Math.round(transfer.progress)}%`}</span>
            </div>
          ) : (
            <div className="truncate text-[12px] text-muted">
              {d.kind === "missing" && <>Available on {short(src?.name)} · not stored locally</>}
              {d.kind === "updated" && <>v{d.local?.version} here → v{d.source?.replica.version} on {short(src?.name)}</>}
              {d.kind === "conflict" && <>Both edited v{d.local?.version} — here and on {short(src?.name)}</>}
              {d.kind === "synced" && <>v{d.local?.version} · same on {d.sources.length} other {d.sources.length === 1 ? "device" : "devices"}</>}
              <span className="lg:hidden"> · {formatBytes(d.file.size)}</span>
            </div>
          )}
        </div>
      </div>
      <span className="hidden text-[13px] text-muted lg:block">{formatBytes(d.file.size)}</span>
      <span className="hidden min-w-0 items-center gap-2 lg:flex">
        {src && <DeviceIcon kind={src.kind} online={src.status === "online"} className="size-7 rounded-lg [&_svg]:!size-3.5" />}
        <span className="truncate text-[13px]">{short(src?.name) ?? "—"}</span>
      </span>
      <span className="hidden 2xl:block"><EncryptionBadge encrypted={d.file.encrypted} /></span>
      <div className="flex items-center justify-end gap-3">
        <span className="hidden whitespace-nowrap text-[12px] text-muted xl:inline">{formatDate(d.source?.replica.modifiedAt ?? d.file.modifiedAt)}</span>
        {d.kind === "synced" ? (
          <Badge tone="success"><Check /> Synced</Badge>
        ) : busy ? (
          <Button size="sm" variant="ghost" disabled><Loader2 className="animate-spin" /> Importing</Button>
        ) : !d.importable ? (
          <Badge tone="neutral"><WifiOff /> Source offline</Badge>
        ) : d.kind === "conflict" ? (
          <Button size="sm" variant="outline" onClick={onResolve}>Resolve</Button>
        ) : (
          <Button size="sm" variant="secondary" onClick={onImport}><ArrowDownToLine /> {d.kind === "updated" ? "Update" : "Import"}</Button>
        )}
      </div>
    </div>
  );
}
