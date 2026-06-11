"use client";

import Link from "next/link";
import { ArrowRight, Check, Pencil, Power, ShieldOff, X } from "lucide-react";
import type { Device } from "@/types";
import { useDemo } from "@/store/demo-store";
import { compareManifests, filesOn, bytesOn, PRIVATE_QUOTA } from "@/lib/sync";
import { formatBytes, formatDateTime, timeAgo } from "@/lib/format";
import { Sheet } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch, Progress } from "@/components/ui/controls";
import { DeviceIcon, DeviceStatusBadge, RouteBadge } from "@/components/common/device-icon";
import { FileIcon } from "@/components/common/file-icon";

const CAPS: Record<string, [string, boolean][]> = {
  phone: [["Biometric unlock", true], ["Background sync on Wi-Fi", true], ["Hardware key storage", true], ["Act as tunnel host", false]],
  tablet: [["Biometric unlock", true], ["Background sync on Wi-Fi", true], ["Hardware key storage", true], ["Act as tunnel host", false]],
  laptop: [["Biometric unlock", true], ["Background sync on Wi-Fi", true], ["Hardware key storage", true], ["Act as tunnel host", true]],
  desktop: [["Biometric unlock", false], ["Background sync on Wi-Fi", true], ["Hardware key storage", true], ["Act as tunnel host", true]],
};

export function DeviceDetailsSheet({
  device,
  isCurrent,
  onOpenChange,
  onRename,
  onRevoke,
}: {
  device?: Device;
  isCurrent: boolean;
  onOpenChange: (o: boolean) => void;
  onRename: () => void;
  onRevoke: () => void;
}) {
  const files = useDemo((s) => s.files);
  const devices = useDemo((s) => s.devices);
  const transfers = useDemo((s) => s.transfers);
  const setOnline = useDemo((s) => s.setDeviceOnline);
  if (!device) return <Sheet open={false} onOpenChange={onOpenChange} title="">{null}</Sheet>;

  const stored = filesOn(device.id, files);
  const used = bytesOn(device.id, files);
  const sum = device.trusted ? compareManifests(device.id, files, devices) : undefined;
  const history = transfers.filter((t) => t.from === device.id || t.to === device.id).slice(0, 5);

  return (
    <Sheet
      open
      onOpenChange={onOpenChange}
      title={device.name}
      description={`${device.model} · ${device.platform}`}
      footer={
        isCurrent ? (
          <p className="text-center text-[12px] text-muted">This is the device you&apos;re using. Switch devices in the sidebar to manage it from elsewhere.</p>
        ) : device.trusted ? (
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={onRename}><Pencil /> Rename</Button>
            <Button variant="danger-outline" className="flex-1" onClick={onRevoke}><ShieldOff /> Revoke</Button>
          </div>
        ) : null
      }
    >
      <div className="flex items-center gap-4 p-5">
        <DeviceIcon kind={device.kind} online={device.status === "online"} className="size-14 rounded-2xl [&_svg]:!size-7" />
        <div className="flex flex-wrap gap-1.5">
          <DeviceStatusBadge device={device} />
          {device.status === "online" && !isCurrent && <RouteBadge route={device.route} />}
        </div>
      </div>

      {sum && (
        <div className="mx-5 grid grid-cols-3 overflow-hidden rounded-xl border border-border text-center">
          <div className="p-3"><div className="text-lg font-semibold">{stored.length}</div><div className="text-[11px] text-muted">Stored</div></div>
          <div className="border-x border-border p-3"><div className="text-lg font-semibold text-primary-strong">{sum.missing.length}</div><div className="text-[11px] text-muted">Missing</div></div>
          <div className="p-3"><div className="text-lg font-semibold text-danger">{sum.conflicts.length}</div><div className="text-[11px] text-muted">Conflicts</div></div>
        </div>
      )}

      <section className="mt-4 border-t border-border px-5 py-3">
        <h4 className="py-2 text-[12px] font-medium uppercase tracking-wider text-subtle">Device</h4>
        {[
          ["Local IP", <span key="ip" className="font-mono">{device.ip}</span>],
          ["Last seen", isCurrent ? "Now" : timeAgo(device.lastSeen)],
          ["Paired", formatDateTime(device.pairedAt)],
          ["Security fingerprint", <span key="fp" className="font-mono">{device.fingerprint}</span>],
          ["Trust", device.trusted ? "Trusted · verified both ways" : "Revoked"],
        ].map(([k, v]) => (
          <div key={k as string} className="flex justify-between gap-4 py-2 text-[13px]"><span className="text-muted">{k}</span><span className="text-right font-medium">{v}</span></div>
        ))}
        <div className="mt-2">
          <div className="mb-1.5 flex justify-between text-[12px] text-muted"><span>Private storage</span><span>{formatBytes(used)} / {formatBytes(PRIVATE_QUOTA, 0)}</span></div>
          <Progress value={(used / PRIVATE_QUOTA) * 100} />
        </div>
      </section>

      {!isCurrent && device.trusted && (
        <section className="border-t border-border px-5 py-3">
          <div className="flex items-center justify-between gap-3 py-2">
            <div>
              <div className="flex items-center gap-1.5 text-[13px] font-medium"><Power className="size-4 text-muted" /> Device reachable</div>
              <div className="text-[12px] text-muted">Demo: simulate the device going offline</div>
            </div>
            <Switch checked={device.status === "online"} onCheckedChange={(v) => setOnline(device.id, v)} aria-label="Device reachable" />
          </div>
        </section>
      )}

      <section className="border-t border-border px-5 py-3">
        <h4 className="py-2 text-[12px] font-medium uppercase tracking-wider text-subtle">Capabilities</h4>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {CAPS[device.kind].map(([c, ok]) => (
            <div key={c} className="flex items-center gap-2 text-[13px]">
              {ok ? <Check className="size-4 text-success" /> : <X className="size-4 text-subtle" />}
              <span className={ok ? "" : "text-muted"}>{c}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-border px-5 py-3 pb-6">
        <div className="flex items-center justify-between py-2">
          <h4 className="text-[12px] font-medium uppercase tracking-wider text-subtle">Recent transfers</h4>
          <Link href="/app/transfers/" className="flex items-center gap-1 text-[12px] font-medium text-primary-strong hover:underline">All <ArrowRight className="size-3" /></Link>
        </div>
        {history.length === 0 && <p className="text-[13px] text-muted">No transfers yet.</p>}
        <div className="space-y-2.5">
          {history.map((t) => (
            <div key={t.id} className="flex items-center gap-3">
              <FileIcon name={t.fileName} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium">{t.fileName}</div>
                <div className="text-[12px] text-muted">{t.from === device.id ? "Sent" : "Received"} · {formatBytes(t.size)} · {t.status}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </Sheet>
  );
}
