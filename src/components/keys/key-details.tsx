"use client";

import Link from "next/link";
import { Archive, EyeOff, KeyRound, RotateCw, ShieldAlert, Trash2 } from "lucide-react";
import type { KeyRecord } from "@/types";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { formatDateTime } from "@/lib/format";
import { Sheet } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/controls";
import { FileIcon } from "@/components/common/file-icon";
import { KEY_STATUS } from "./key-status";

/** Short, non-secret identifier derived from the key id — safe to display. */
export function keyFingerprint(id: string) {
  let h = 0x811c9dc5;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const hex = (h >>> 0).toString(16).padStart(8, "0").toUpperCase();
  return `SHA256:${hex.slice(0, 4)}…${hex.slice(4)}`;
}

export function KeyDetailsSheet({ k, onOpenChange, onRotate, onDestroy }: { k?: KeyRecord; onOpenChange: (o: boolean) => void; onRotate: () => void; onDestroy: () => void }) {
  const files = useDemo((s) => s.files);
  const keys = useDemo((s) => s.keys);
  const devices = useDemo((s) => s.devices);
  const activity = useDemo((s) => s.activity);
  const setRecovery = useDemo((s) => s.setKeyRecovery);
  const current = useCurrentDevice();
  if (!k) return <Sheet open={false} onOpenChange={onOpenChange} title="">{null}</Sheet>;

  const file = files.find((f) => f.id === k.fileId);
  const dev = devices.find((d) => d.id === k.deviceId);
  const local = k.deviceId === current.id;
  const destroyed = k.status === "destroyed";
  const versions = keys.filter((x) => x.fileId === k.fileId).sort((a, b) => b.version - a.version);
  const events = activity.filter((a) => a.resource === k.fileName && (a.type === "encryption" || a.type === "security")).slice(0, 5);

  return (
    <Sheet
      open
      onOpenChange={onOpenChange}
      title={k.fileName}
      description={`Key ${k.id.toUpperCase()} · v${k.version}`}
      footer={
        destroyed ? (
          <p className="text-center text-[12px] text-muted">This key no longer exists. It can&apos;t be restored.</p>
        ) : !local ? (
          <p className="text-center text-[12px] text-muted">Keys can only be managed on the device that holds them — {dev?.name}.</p>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" disabled={k.status === "rotated"} onClick={onRotate}><RotateCw /> Rotate</Button>
            <Button variant="danger-outline" className="flex-1" onClick={onDestroy}><Trash2 /> Destroy</Button>
          </div>
        )
      }
    >
      <div className="space-y-4 p-5">
        <div className="flex items-center gap-3 rounded-2xl border border-border p-4">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary-light text-primary"><KeyRound className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-medium">{k.algorithm}</div>
            <div className="font-mono text-[12px] text-muted">{keyFingerprint(k.id)}</div>
          </div>
          <Badge tone={KEY_STATUS[k.status].tone} dot>{KEY_STATUS[k.status].label}</Badge>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl bg-surface-muted px-3 py-2.5 text-[12px] text-muted">
          <EyeOff className="mt-0.5 size-4 shrink-0" />
          Key material is sealed in this device&apos;s secure keystore. SecureSync never displays, exports in plain form, or syncs it.
        </div>

        {k.status === "retained" && (
          <div className="flex items-start gap-2.5 rounded-xl bg-warning-light px-3 py-2.5 text-[12px] text-[#8a5a0f]">
            <Archive className="mt-0.5 size-4 shrink-0" />
            {file?.deletedAt || !file ? "The file was deleted but this key is kept, so any recovered or shared copy can still be opened." : "This file was decrypted. The key is kept for older encrypted copies."}
          </div>
        )}
        {destroyed && (
          <div className="flex items-start gap-2.5 rounded-xl bg-danger-light px-3 py-2.5 text-[12px] text-danger">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" /> Destroyed. Encrypted copies of this file anywhere are permanently unreadable.
          </div>
        )}
      </div>

      <section className="border-t border-border px-5 py-3">
        <h4 className="py-2 text-[12px] font-medium uppercase tracking-wider text-subtle">Details</h4>
        {[
          ["Stored on", `${dev?.name ?? "Unknown"}${local ? " (this device)" : ""}`],
          ["Created", formatDateTime(k.createdAt)],
          ["Last used", k.lastUsedAt ? formatDateTime(k.lastUsedAt) : "Never"],
          ["Key version", `v${k.version}`],
          ["Associated file", file ? (file.deletedAt ? "In recycle bin" : "Present") : "Deleted permanently"],
        ].map(([a, b]) => (
          <div key={a} className="flex justify-between gap-4 py-2 text-[13px]"><span className="text-muted">{a}</span><span className="text-right font-medium">{b}</span></div>
        ))}
        {file && !file.deletedAt && (
          <Link href={`/app/files/?file=${file.id}`} className="mt-1 flex items-center gap-2 rounded-xl border border-border p-2.5 text-[13px] hover:border-peach">
            <FileIcon name={file.name} size="sm" /> <span className="truncate font-medium">{file.name}</span>
          </Link>
        )}
      </section>

      {!destroyed && (
        <section className="border-t border-border px-5 py-3">
          <div className="flex items-center justify-between gap-3 py-2">
            <div>
              <div className="text-[13px] font-medium">Include in recovery kit</div>
              <div className="text-[12px] text-muted">Lets you restore this key if the device is lost.</div>
            </div>
            <Switch checked={k.recovery} disabled={!local} onCheckedChange={(v) => setRecovery(k.id, v)} aria-label="Include in recovery kit" />
          </div>
        </section>
      )}

      <section className="border-t border-border px-5 py-3 pb-6">
        <h4 className="py-2 text-[12px] font-medium uppercase tracking-wider text-subtle">Key history</h4>
        <ol className="relative ml-1.5 space-y-3 border-l border-border pl-4">
          {versions.map((v) => (
            <li key={v.id} className="relative">
              <span className="absolute -left-[21px] top-1.5 size-2.5 rounded-full bg-border-strong ring-4 ring-surface" />
              <div className="text-[13px] font-medium">Key v{v.version} <span className="font-normal text-muted">· {KEY_STATUS[v.status].label.toLowerCase()}</span></div>
              <div className="text-[12px] text-muted">Created {formatDateTime(v.createdAt)}</div>
            </li>
          ))}
          {events.map((e) => (
            <li key={e.id} className="relative">
              <span className="absolute -left-[21px] top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-surface" />
              <div className="text-[13px] font-medium">{e.title}</div>
              <div className="text-[12px] text-muted">{formatDateTime(e.at)}</div>
            </li>
          ))}
        </ol>
      </section>
    </Sheet>
  );
}
