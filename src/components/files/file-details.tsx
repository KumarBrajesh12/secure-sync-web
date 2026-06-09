"use client";

import Link from "next/link";
import { ArrowDownToLine, CheckCircle2, Copy, Download, KeyRound, Lock, LockOpen, MoreHorizontal, Share2, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { FileItem } from "@/types";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { formatBytes, formatDate, formatDateTime } from "@/lib/format";
import { Sheet } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileIcon, fileStyle } from "@/components/common/file-icon";
import { DeviceIcon } from "@/components/common/device-icon";
import { FileActionsMenu, type FileAction } from "./file-actions";
import { cn } from "@/lib/utils";

const PREVIEWABLE = new Set(["jpg", "jpeg", "png", "svg", "heic", "pdf", "txt", "md", "csv", "json", "mp3", "wav", "mp4", "mov"]);

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-[13px]">
      <span className="shrink-0 text-muted">{k}</span>
      <span className="min-w-0 text-right font-medium">{v}</span>
    </div>
  );
}

export function FileDetailsSheet({ file, onOpenChange, onAction }: { file?: FileItem; onOpenChange: (o: boolean) => void; onAction: (a: FileAction, ids: string[]) => void }) {
  const devices = useDemo((s) => s.devices);
  const keys = useDemo((s) => s.keys);
  const current = useCurrentDevice();
  if (!file) return <Sheet open={false} onOpenChange={onOpenChange} title="">{null}</Sheet>;

  const local = file.replicas[current.id];
  const style = fileStyle(file.name);
  const key = keys.find((k) => k.id === file.keyId);
  const keyDevice = devices.find((d) => d.id === key?.deviceId);
  const latest = Math.max(...Object.values(file.replicas).map((r) => r.version));
  const versions = Object.entries(file.replicas)
    .map(([d, r]) => ({ device: devices.find((x) => x.id === d), ...r }))
    .sort((a, b) => b.version - a.version || b.modifiedAt.localeCompare(a.modifiedAt));
  const ext = style.label.toLowerCase();
  const act = (a: FileAction) => onAction(a, [file.id]);

  return (
    <Sheet
      open
      onOpenChange={onOpenChange}
      title={file.name}
      description={`${style.label} · ${formatBytes(file.size)} · ${file.folder}`}
      footer={
        local ? (
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => act("export")}><Download /> Export</Button>
            <Button variant="secondary" className="flex-1" onClick={() => act("share")}><Share2 /> Share</Button>
            <FileActionsMenu file={file} onAction={act}>
              <Button variant="outline" size="icon" aria-label="More actions"><MoreHorizontal /></Button>
            </FileActionsMenu>
          </div>
        ) : (
          <Button className="w-full" asChild>
            <Link href="/app/sync/"><ArrowDownToLine /> Import to this device</Link>
          </Button>
        )
      }
    >
      {/* Preview */}
      <div className="p-5">
        <div
          className={cn("relative flex h-44 items-center justify-center overflow-hidden rounded-2xl border border-border", !local && "border-dashed")}
          style={{ background: `linear-gradient(135deg, ${style.bg}, #fff)` }}
        >
          <FileIcon name={file.name} size="xl" className={cn("shadow-sm", !local && "opacity-60")} />
          {file.encrypted && (
            <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-surface/90 px-2 py-1 text-[11px] font-medium text-primary-strong shadow-sm"><Lock className="size-3" /> Encrypted</span>
          )}
          <button onClick={() => act("favorite")} aria-label="Toggle favorite" className="absolute right-3 top-3 rounded-full bg-surface/90 p-1.5 shadow-sm">
            <Star className={cn("size-4", file.favorite ? "fill-warning text-warning" : "text-subtle")} />
          </button>
          <span className="absolute bottom-3 left-3 rounded-full bg-surface/90 px-2 py-1 text-[11px] text-muted shadow-sm">
            {!local ? "Preview only · not stored here" : file.encrypted ? "Unlock to preview" : PREVIEWABLE.has(ext) ? "Preview available" : "No preview for this format"}
          </span>
        </div>
        {!local && (
          <div className="mt-3 rounded-xl bg-warning-light px-3 py-2.5 text-[12px] text-[#8a5a0f]">
            This file is on another device. You&apos;re seeing its metadata only — import it to store a copy here.
          </div>
        )}
      </div>

      {/* Properties */}
      <section className="border-t border-border px-5 py-3">
        <h4 className="py-2 text-[12px] font-medium uppercase tracking-wider text-subtle">Properties</h4>
        <div className="divide-y divide-border">
          <Row k="File ID" v={<span className="font-mono text-[12px]">{file.id.toUpperCase()}</span>} />
          <Row k="Current version" v={`v${latest}`} />
          <Row k="Created" v={formatDateTime(file.createdAt)} />
          <Row k="Last modified" v={formatDateTime(file.modifiedAt)} />
          <Row k="Location" v={`Private storage › ${file.folder}`} />
          <Row k="Integrity" v={<span className="inline-flex items-center gap-1 text-success"><CheckCircle2 className="size-3.5" /> Verified · {versions[0]?.hash}</span>} />
        </div>
      </section>

      {/* Encryption */}
      <section className="border-t border-border px-5 py-3">
        <h4 className="py-2 text-[12px] font-medium uppercase tracking-wider text-subtle">Protection</h4>
        {file.encrypted && key ? (
          <div className="rounded-xl border border-border p-3">
            <div className="flex items-center gap-2 text-[13px] font-medium"><KeyRound className="size-4 text-primary" /> {key.algorithm}</div>
            <div className="mt-1 text-[12px] text-muted">
              Key <span className="font-mono">{key.id.toUpperCase()}</span> · held on {keyDevice?.name.replace("Alex's ", "")}
              {keyDevice?.id === current.id && " (this device)"} · never synced
            </div>
            <Link href="/app/keys/" className="mt-2 inline-block text-[12px] font-medium text-primary-strong hover:underline">Open in Key Manager</Link>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
            <div className="flex items-center gap-2 text-[13px]"><LockOpen className="size-4 text-muted" /> Standard file</div>
            {local && <Button size="sm" variant="secondary" onClick={() => act("encrypt")}><Lock /> Encrypt</Button>}
          </div>
        )}
      </section>

      {/* Availability */}
      <section className="border-t border-border px-5 py-3">
        <h4 className="py-2 text-[12px] font-medium uppercase tracking-wider text-subtle">Available on</h4>
        <div className="space-y-2">
          {devices.filter((d) => d.trusted).map((d) => {
            const r = file.replicas[d.id];
            return (
              <div key={d.id} className="flex items-center gap-3">
                <DeviceIcon kind={d.kind} online={d.status === "online"} className="size-8 rounded-lg [&_svg]:!size-4" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{d.name.replace("Alex's ", "")}{d.id === current.id && <span className="text-muted"> · this device</span>}</div>
                  <div className="text-[12px] text-muted">{r ? `v${r.version} · ${formatDate(r.modifiedAt)}` : "Not stored"}</div>
                </div>
                {r ? (
                  r.version < latest ? <Badge tone="info">Older</Badge> : <Badge tone="success">Latest</Badge>
                ) : (
                  <Badge tone="neutral">Missing</Badge>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* History */}
      <section className="border-t border-border px-5 py-3 pb-6">
        <h4 className="py-2 text-[12px] font-medium uppercase tracking-wider text-subtle">Version history</h4>
        <ol className="relative ml-1.5 space-y-3 border-l border-border pl-4">
          {versions.map((v, i) => (
            <li key={`${v.device?.id}-${v.version}`} className="relative">
              <span className={cn("absolute -left-[21px] top-1.5 size-2.5 rounded-full ring-4 ring-surface", i === 0 ? "bg-primary" : "bg-border-strong")} />
              <div className="text-[13px] font-medium">Version {v.version} <span className="font-normal text-muted">· {v.device?.name.replace("Alex's ", "")}</span></div>
              <div className="text-[12px] text-muted">{formatDateTime(v.modifiedAt)} · hash {v.hash}</div>
            </li>
          ))}
        </ol>
        {local && (
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={() => { void navigator.clipboard?.writeText(file.id); toast.success("File ID copied"); }}><Copy /> Copy ID</Button>
            <Button variant="ghost" size="sm" className="text-danger hover:bg-danger-light hover:text-danger" onClick={() => act("delete")}><Trash2 /> Delete</Button>
          </div>
        )}
      </section>
    </Sheet>
  );
}
