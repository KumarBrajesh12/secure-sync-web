"use client";

import * as React from "react";
import { QrCode, Radar, ShieldCheck, Wifi } from "lucide-react";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { compareManifests, filesOn, bytesOn, PRIVATE_QUOTA } from "@/lib/sync";
import { formatBytes, timeAgo } from "@/lib/format";
import { PageHeader } from "@/components/common/page";
import { DeviceIcon, DeviceStatusBadge, RouteBadge } from "@/components/common/device-icon";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/controls";
import { comingSoon } from "@/lib/demo";
import { cn } from "@/lib/utils";

export default function DevicesPage() {
  const devices = useDemo((s) => s.devices);
  const nearby = useDemo((s) => s.nearby);
  const files = useDemo((s) => s.files);
  const current = useCurrentDevice();

  return (
    <>
      <PageHeader
        title="Devices"
        description="Devices you've paired and trust. Only trusted devices can compare file lists or open a tunnel."
        actions={
          <Button onClick={() => comingSoon("Pair a new device")}>
            <QrCode /> Pair new device
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {devices.map((d) => {
          const here = filesOn(d.id, files).length;
          const missing = compareManifests(d.id, files, devices).missing.length;
          const used = bytesOn(d.id, files);
          return (
            <Card key={d.id} className={cn("flex flex-col", d.id === current.id && "border-peach ring-2 ring-primary-light")}>
              <div className="flex items-start gap-3 p-5 pb-4">
                <DeviceIcon kind={d.kind} online={d.status === "online"} className="size-12 rounded-2xl" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{d.name}</div>
                  <div className="truncate text-[12px] text-muted">{d.model} · {d.platform}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <DeviceStatusBadge device={d} />
                    {d.id === current.id ? <Badge tone="primary">This device</Badge> : d.status === "online" && <RouteBadge route={d.route} />}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-px border-y border-border bg-border">
                <div className="bg-surface px-5 py-3">
                  <div className="text-lg font-semibold">{here}</div>
                  <div className="text-[12px] text-muted">files stored</div>
                </div>
                <div className="bg-surface px-5 py-3">
                  <div className={cn("text-lg font-semibold", missing ? "text-primary-strong" : "text-success")}>{missing}</div>
                  <div className="text-[12px] text-muted">missing files</div>
                </div>
              </div>
              <div className="flex-1 space-y-3 p-5 pt-4 text-[12px]">
                <div>
                  <div className="mb-1.5 flex justify-between text-muted">
                    <span>Private storage</span>
                    <span>{formatBytes(used)} of {formatBytes(PRIVATE_QUOTA, 0)}</span>
                  </div>
                  <Progress value={(used / PRIVATE_QUOTA) * 100} />
                </div>
                <div className="flex justify-between text-muted"><span>Local IP</span><span className="font-mono text-foreground">{d.ip}</span></div>
                <div className="flex justify-between text-muted"><span>Last seen</span><span className="text-foreground">{d.id === current.id ? "Now" : timeAgo(d.lastSeen)}</span></div>
                <div className="flex justify-between text-muted"><span>Fingerprint</span><span className="font-mono text-foreground">{d.fingerprint}</span></div>
              </div>
              <div className="flex gap-2 border-t border-border p-3">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => comingSoon(`Details for ${d.name}`)}>Details</Button>
                <Button variant="secondary" size="sm" className="flex-1" disabled={d.status !== "online" || d.id === current.id} onClick={() => comingSoon(`Sync with ${d.name}`)}>Sync now</Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="mt-6">
        <CardHeader
          title={<span className="flex items-center gap-2"><Radar className="size-4 text-primary" /> Nearby on this network</span>}
          description="Discovered on your Wi-Fi but not paired. They can't see or request any files until you approve them."
        />
        <CardBody className="grid gap-3 md:grid-cols-3">
          {nearby.map((n) => (
            <div key={n.id} className="flex items-center gap-3 rounded-xl border border-dashed border-border-strong p-3">
              <DeviceIcon kind={n.kind} online className="bg-warning-light text-warning" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium">{n.name}</div>
                <div className="flex items-center gap-1.5 text-[12px] text-muted"><Wifi className="size-3" /> {n.ip} · signal {n.signal}%</div>
              </div>
              <Badge tone="warning">Untrusted</Badge>
            </div>
          ))}
        </CardBody>
        <div className="flex items-center gap-2 border-t border-border px-5 py-3 text-[12px] text-muted">
          <ShieldCheck className="size-4 text-success" /> Pairing requires approval on both devices and a matching security fingerprint.
        </div>
      </Card>
    </>
  );
}
