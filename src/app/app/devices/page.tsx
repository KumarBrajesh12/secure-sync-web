"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Loader2, MoreHorizontal, Pencil, Power, QrCode, Radar, RefreshCw, ShieldCheck, ShieldOff, Trash2, Wifi, X } from "lucide-react";
import type { Device } from "@/types";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { useUI } from "@/store/ui-store";
import { compareManifests, filesOn, bytesOn, PRIVATE_QUOTA } from "@/lib/sync";
import { formatBytes, timeAgo } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/common/page";
import { DeviceIcon, DeviceStatusBadge, RouteBadge } from "@/components/common/device-icon";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PromptDialog } from "@/components/common/prompt-dialog";
import { DeviceDetailsSheet } from "@/components/devices/device-details";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/controls";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { cn } from "@/lib/utils";

function DevicesInner() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const devices = useDemo((s) => s.devices);
  const nearby = useDemo((s) => s.nearby);
  const files = useDemo((s) => s.files);
  const store = useDemo.getState;
  const current = useCurrentDevice();
  const openDialog = useUI((s) => s.open);
  const [renaming, setRenaming] = React.useState<Device>();
  const [revoking, setRevoking] = React.useState<Device>();
  const [scanning, setScanning] = React.useState(false);

  const detailsId = params.get("device");
  const show = (id: string | null) => router.replace(id ? `${pathname}?device=${id}` : pathname, { scroll: false });
  const trusted = devices.filter((d) => d.trusted);
  const revoked = devices.filter((d) => !d.trusted);

  const syncWith = (d: Device) => {
    store().log({ type: "sync", title: "Manifests compared", detail: `${current.name} ↔ ${d.name}`, status: "success" });
    router.push("/app/sync/");
  };

  return (
    <>
      <PageHeader
        title="Devices"
        description="Devices you've paired and trust. Only trusted devices can compare file lists or open a tunnel."
        actions={<Button onClick={() => openDialog({ kind: "pair" })}><QrCode /> Pair new device</Button>}
      />

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {trusted.map((d) => {
          const here = filesOn(d.id, files).length;
          const missing = compareManifests(d.id, files, devices).missing.length;
          const used = bytesOn(d.id, files);
          const isMe = d.id === current.id;
          return (
            <Card key={d.id} className={cn("flex flex-col", isMe && "border-peach ring-2 ring-primary-light")}>
              <div className="flex items-start gap-3 p-5 pb-4">
                <DeviceIcon kind={d.kind} online={d.status === "online"} className="size-12 rounded-2xl" />
                <div className="min-w-0 flex-1">
                  <button onClick={() => show(d.id)} className="block max-w-full truncate text-left font-semibold hover:text-primary-strong">{d.name}</button>
                  <div className="truncate text-[12px] text-muted">{d.model} · {d.platform}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <DeviceStatusBadge device={d} />
                    {isMe ? <Badge tone="primary">This device</Badge> : d.status === "online" && <RouteBadge route={d.route} />}
                  </div>
                </div>
                <Menu>
                  <MenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${d.name}`}><MoreHorizontal /></Button>
                  </MenuTrigger>
                  <MenuContent>
                    <MenuItem onSelect={() => show(d.id)}><ShieldCheck /> View details</MenuItem>
                    <MenuItem onSelect={() => setRenaming(d)}><Pencil /> Rename</MenuItem>
                    {!isMe && (
                      <MenuItem onSelect={() => store().setDeviceOnline(d.id, d.status !== "online")}>
                        <Power /> {d.status === "online" ? "Simulate offline" : "Simulate online"}
                      </MenuItem>
                    )}
                    {!isMe && (
                      <>
                        <MenuSeparator />
                        <MenuItem danger onSelect={() => setRevoking(d)}><ShieldOff /> Revoke device</MenuItem>
                      </>
                    )}
                  </MenuContent>
                </Menu>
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
                  <div className="mb-1.5 flex justify-between text-muted"><span>Private storage</span><span>{formatBytes(used)} of {formatBytes(PRIVATE_QUOTA, 0)}</span></div>
                  <Progress value={(used / PRIVATE_QUOTA) * 100} />
                </div>
                <div className="flex justify-between text-muted"><span>Local IP</span><span className="font-mono text-foreground">{d.ip}</span></div>
                <div className="flex justify-between text-muted"><span>Last seen</span><span className="text-foreground">{isMe ? "Now" : timeAgo(d.lastSeen)}</span></div>
                <div className="flex justify-between text-muted"><span>Fingerprint</span><span className="font-mono text-foreground">{d.fingerprint}</span></div>
              </div>
              <div className="flex gap-2 border-t border-border p-3">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => show(d.id)}>Details</Button>
                <Button variant="secondary" size="sm" className="flex-1" disabled={d.status !== "online" || isMe} onClick={() => syncWith(d)}>
                  {isMe ? "This device" : d.status === "online" ? "Compare files" : "Offline"}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="mt-6">
        <CardHeader
          title={<span className="flex items-center gap-2"><Radar className="size-4 text-primary" /> Nearby on this network</span>}
          description="Discovered on your Wi-Fi but not paired. They can't see or request any files until you approve them."
          action={
            <Button variant="ghost" size="sm" onClick={() => { setScanning(true); setTimeout(() => { store().rescanNearby(); setScanning(false); }, 900); }}>
              {scanning ? <Loader2 className="animate-spin" /> : <RefreshCw />} Scan
            </Button>
          }
        />
        {nearby.length === 0 ? (
          <EmptyState icon={Radar} title="No unpaired devices nearby" description="Open SecureSync on another device on the same Wi-Fi, or pair with a QR code." className="py-8" />
        ) : (
          <CardBody className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {nearby.map((n) => (
              <div key={n.id} className="flex items-center gap-3 rounded-xl border border-dashed border-border-strong p-3">
                <DeviceIcon kind={n.kind} online className="bg-warning-light text-warning" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{n.name}</div>
                  <div className="flex items-center gap-1.5 text-[12px] text-muted"><Wifi className="size-3" /> {n.ip} · {n.signal}%</div>
                  <Badge tone="warning" className="mt-1">Untrusted</Badge>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Button size="sm" onClick={() => openDialog({ kind: "pair", nearbyId: n.id })}>Approve</Button>
                  <Button size="sm" variant="ghost" onClick={() => { store().rejectNearby(n.id); toast("Request rejected", { description: n.name }); }}><X /> Reject</Button>
                </div>
              </div>
            ))}
          </CardBody>
        )}
        <div className="flex items-center gap-2 border-t border-border px-5 py-3 text-[12px] text-muted">
          <ShieldCheck className="size-4 shrink-0 text-success" /> Pairing requires approval on both devices and a matching security code.
        </div>
      </Card>

      {revoked.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="Revoked devices" description="These devices can no longer start sessions. Remove them, then pair again if needed." />
          <div className="mt-3 divide-y divide-border border-t border-border">
            {revoked.map((d) => (
              <div key={d.id} className="flex items-center gap-3 px-5 py-3">
                <DeviceIcon kind={d.kind} online={false} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{d.name}</div>
                  <div className="text-[12px] text-muted">{d.platform} · revoked</div>
                </div>
                <Badge tone="danger">Revoked</Badge>
                <Button variant="ghost" size="sm" onClick={() => { store().forgetDevice(d.id); toast.success(`${d.name} removed`); }}><Trash2 /> Remove</Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <DeviceDetailsSheet
        device={devices.find((d) => d.id === detailsId)}
        isCurrent={detailsId === current.id}
        onOpenChange={(o) => !o && show(null)}
        onRename={() => setRenaming(devices.find((d) => d.id === detailsId))}
        onRevoke={() => setRevoking(devices.find((d) => d.id === detailsId))}
      />

      <PromptDialog
        open={!!renaming}
        onOpenChange={(o) => !o && setRenaming(undefined)}
        title="Rename device"
        description="Shown on all your paired devices."
        label="Device name"
        initial={renaming?.name}
        validate={(v) => (v.length > 40 ? "Keep it under 40 characters" : null)}
        onSubmit={(v) => {
          if (!renaming) return;
          store().renameDevice(renaming.id, v);
          toast.success("Device renamed");
        }}
      />

      <ConfirmDialog
        open={!!revoking}
        onOpenChange={(o) => !o && setRevoking(undefined)}
        title={`Revoke ${revoking?.name}?`}
        description="The device loses authorization to start new sessions, compare file lists or open a tunnel."
        confirmLabel="Revoke device"
        onConfirm={() => {
          if (!revoking) return;
          store().revokeDevice(revoking.id);
          show(null);
          toast.success(`${revoking.name} revoked`);
        }}
      >
        <ul className="space-y-1.5 text-[13px] text-muted">
          <li>• Files already on that device stay there — SecureSync can&apos;t reach in and erase them.</li>
          <li>• Encryption keys created on it never left it, so its encrypted files stay unreadable elsewhere.</li>
          <li>• You can pair it again later with a new verification.</li>
        </ul>
      </ConfirmDialog>
    </>
  );
}

export default function DevicesPage() {
  return (
    <React.Suspense fallback={null}>
      <DevicesInner />
    </React.Suspense>
  );
}
