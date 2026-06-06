"use client";

import { Archive, EyeOff, KeyRound, LifeBuoy, ShieldCheck, Trash2 } from "lucide-react";
import type { KeyStatus } from "@/types";
import { useDemo } from "@/store/demo-store";
import { formatDate } from "@/lib/format";
import { PageHeader, StatCard } from "@/components/common/page";
import { FileIcon } from "@/components/common/file-icon";
import { DeviceIcon } from "@/components/common/device-icon";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { comingSoon } from "@/lib/demo";

const STATUS: Record<KeyStatus, { label: string; tone: "success" | "warning" | "neutral" | "danger" }> = {
  active: { label: "Active", tone: "success" },
  retained: { label: "Retained", tone: "warning" },
  rotated: { label: "Rotated", tone: "neutral" },
  destroyed: { label: "Destroyed", tone: "danger" },
};

export default function KeysPage() {
  const keys = useDemo((s) => s.keys);
  const files = useDemo((s) => s.files);
  const devices = useDemo((s) => s.devices);
  const retained = keys.filter((k) => k.status === "retained");

  return (
    <>
      <PageHeader
        title="Key Manager"
        description="Every encryption key SecureSync created on your devices. Raw key material is never displayed."
        actions={<Button variant="outline" onClick={() => comingSoon("Export encrypted recovery backup")}><LifeBuoy /> Recovery backup</Button>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Key records" value={keys.length} icon={KeyRound} />
        <StatCard label="Active" value={keys.filter((k) => k.status === "active").length} icon={ShieldCheck} tone="success" />
        <StatCard label="Retained after deletion" value={retained.length} icon={Archive} tone="warning" />
        <StatCard label="Recovery enabled" value={keys.filter((k) => k.recovery).length} icon={LifeBuoy} tone="info" />
      </div>

      {retained.map((k) => (
        <Card key={k.id} className="mb-6 flex flex-col gap-4 border-warning/30 bg-warning-light/50 p-4 sm:flex-row sm:items-center">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface text-warning"><Archive className="size-5" /></div>
          <div className="flex-1 text-[13px]">
            <div className="font-semibold">{k.fileName} was deleted — its key is kept</div>
            <p className="text-muted">The key stays on the device that generated it, so a recovered or shared copy of the file can still be opened. Destroy it only if you want that file to be unrecoverable forever.</p>
          </div>
          <Button variant="danger-outline" size="sm" onClick={() => comingSoon("Destroy key")}><Trash2 /> Destroy key</Button>
        </Card>
      ))}

      <Card className="overflow-hidden">
        <div className="hidden grid-cols-[minmax(0,1.4fr)_110px_minmax(0,1fr)_110px_100px_120px] gap-4 border-b border-border bg-surface-muted px-4 py-2.5 text-[12px] font-medium text-muted lg:grid">
          <span>Associated file</span>
          <span>Key ID</span>
          <span>Stored on</span>
          <span>Created</span>
          <span>Status</span>
          <span>Material</span>
        </div>
        <div className="divide-y divide-border">
          {keys.map((k) => {
            const dev = devices.find((d) => d.id === k.deviceId);
            const file = files.find((f) => f.id === k.fileId);
            return (
              <div key={k.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 lg:grid-cols-[minmax(0,1.4fr)_110px_minmax(0,1fr)_110px_100px_120px] lg:gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <FileIcon name={k.fileName} size="sm" className={!file || file.deletedAt ? "opacity-50" : ""} />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium">{k.fileName}</div>
                    <div className="text-[12px] text-muted">
                      {k.algorithm} · v{k.version}
                      {(!file || file.deletedAt) && <span className="text-warning"> · file deleted</span>}
                    </div>
                  </div>
                </div>
                <span className="hidden font-mono text-[12px] text-muted lg:block">{k.id.toUpperCase()}</span>
                <span className="hidden min-w-0 items-center gap-2 lg:flex">
                  {dev && <DeviceIcon kind={dev.kind} online={dev.status === "online"} className="size-7 rounded-lg [&_svg]:!size-3.5" />}
                  <span className="truncate text-[13px]">{dev?.name.replace("Alex's ", "")}</span>
                </span>
                <span className="hidden text-[13px] text-muted lg:block">{formatDate(k.createdAt)}</span>
                <span><Badge tone={STATUS[k.status].tone} dot>{STATUS[k.status].label}</Badge></span>
                <span className="hidden items-center gap-1.5 text-[12px] text-subtle lg:flex"><EyeOff className="size-3.5" /> ••••••••</span>
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}
