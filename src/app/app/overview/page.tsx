"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CloudOff,
  FolderLock,
  HardDrive,
  Laptop,
  Lock,
  QrCode,
  RefreshCw,
  Share2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { useDemo, useCurrentDevice, useProfile } from "@/store/demo-store";
import { compareManifests, filesOn, bytesOn } from "@/lib/sync";
import { formatBytes, formatDate, greeting, timeAgo } from "@/lib/format";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/controls";
import { StatCard } from "@/components/common/page";
import { FileIcon } from "@/components/common/file-icon";
import { DeviceIcon, DeviceStatusBadge, RouteBadge } from "@/components/common/device-icon";
import { AvailabilityStack, EncryptionBadge } from "@/components/files/file-bits";
import { ActivityIcon } from "@/components/common/activity-icon";
import { StorageBreakdown } from "@/components/overview/storage-breakdown";
import { useUI } from "@/store/ui-store";
import { cn } from "@/lib/utils";

export default function OverviewPage() {
  const files = useDemo((s) => s.files);
  const devices = useDemo((s) => s.devices);
  const activity = useDemo((s) => s.activity);
  const nearby = useDemo((s) => s.nearby);
  const current = useCurrentDevice();
  const profile = useProfile();
  const openDialog = useUI((s) => s.open);
  const lock = useDemo((s) => s.lock);

  const local = filesOn(current.id, files);
  const sum = React.useMemo(() => compareManifests(current.id, files, devices), [current.id, files, devices]);
  const trusted = devices.filter((d) => d.trusted);
  const online = trusted.filter((d) => d.status === "online");
  const encrypted = local.filter((f) => f.encrypted).length;
  const used = bytesOn(current.id, files);
  const pending = sum.missing.length + sum.updated.length + sum.conflicts.length;
  const recent = [...files].filter((f) => !f.deletedAt).sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt)).slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
            {greeting()}, {profile.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-muted">
            {pending === 0 ? "Your private workspace is in sync." : `${pending} ${pending === 1 ? "difference needs" : "differences need"} your attention.`}{" "}
            <span className="hidden sm:inline">
              On <span className="font-medium text-foreground">{current.name.replace("Alex's ", "")}</span> · last compared {timeAgo(activity.find((a) => a.type === "sync")?.at ?? new Date().toISOString())}
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/app/sync/">
              <RefreshCw /> Compare devices
            </Link>
          </Button>
          <Button onClick={() => openDialog({ kind: "import" })}>
            <Upload /> Import files
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Files on this device" value={local.length.toLocaleString()} icon={HardDrive} hint={`${files.filter((f) => !f.deletedAt).length} across all devices`} />
        <StatCard label="Private storage used" value={formatBytes(used)} icon={CloudOff} tone="info" hint="Local only · not in any cloud" />
        <StatCard label="Connected devices" value={`${online.length} / ${trusted.length}`} icon={Laptop} tone="success" hint={trusted.filter((d) => d.status === "offline").map((d) => d.name.replace("Alex's ", "")).join(", ") + (online.length < trusted.length ? " offline" : "All online")} />
        <StatCard label="Encrypted files" value={encrypted} icon={Lock} tone="warning" hint="Keys held on this device" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {/* Sync status */}
          <Card className={cn("overflow-hidden", pending > 0 && "border-peach")}>
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <div className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl", pending ? "bg-primary-light text-primary" : "bg-success-light text-success")}>
                {pending ? <RefreshCw className="size-6" /> : <CheckCircle2 className="size-6" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{pending ? "Some files aren't on this device yet" : "Everything is synchronized"}</div>
                <p className="text-[13px] text-muted">
                  {pending
                    ? "Only the differences are shown — previews, not the files. Import what you need."
                    : "This device has the latest version of every file your other devices hold."}
                </p>
              </div>
              <Button asChild variant={pending ? "primary" : "outline"} className="shrink-0">
                <Link href="/app/sync/">
                  Review differences <ArrowRight />
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-2 border-t border-border sm:grid-cols-4">
              {[
                ["Missing here", sum.missing.length, "text-primary-strong"],
                ["Newer elsewhere", sum.updated.length, "text-info"],
                ["Conflicts", sum.conflicts.length, "text-danger"],
                ["In sync", sum.synced.length, "text-success"],
              ].map(([l, v, c], i) => (
                <div key={l as string} className={cn("px-5 py-3.5", i > 0 && "sm:border-l", i % 2 === 1 && "border-l", i > 1 && "border-t sm:border-t-0", "border-border")}>
                  <div className={cn("text-xl font-semibold", c as string)}>{v as number}</div>
                  <div className="text-[12px] text-muted">{l as string}</div>
                </div>
              ))}
            </div>
          </Card>

          {/* Devices */}
          <Card>
            <CardHeader title="Your devices" description="Paired and trusted devices" action={<Button variant="ghost" size="sm" asChild><Link href="/app/devices/">Manage <ArrowRight /></Link></Button>} />
            <CardBody className="grid gap-3 sm:grid-cols-2">
              {trusted.map((d) => {
                const n = filesOn(d.id, files).length;
                return (
                  <Link key={d.id} href={`/app/devices/?device=${d.id}`} className={cn("flex items-center gap-3 rounded-xl border p-3 transition-colors hover:border-peach", d.id === current.id ? "border-peach bg-primary-light/40" : "border-border")}>
                    <DeviceIcon kind={d.kind} online={d.status === "online"} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-medium">{d.name.replace("Alex's ", "")}</span>
                        {d.id === current.id && <Badge tone="primary">This device</Badge>}
                      </div>
                      <div className="truncate text-[12px] text-muted">
                        {n} files · {d.status === "online" ? (d.id === current.id ? "active now" : `seen ${timeAgo(d.lastSeen)}`) : `last seen ${timeAgo(d.lastSeen)}`}
                      </div>
                    </div>
                    <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                      <DeviceStatusBadge device={d} />
                      {d.id !== current.id && d.status === "online" && <RouteBadge route={d.route} />}
                    </div>
                  </Link>
                );
              })}
            </CardBody>
          </Card>

          {/* Recent files */}
          <Card className="overflow-hidden">
            <CardHeader title="Recent files" description="Newest first, across all your devices" action={<Button variant="ghost" size="sm" asChild><Link href="/app/files/">View all <ArrowRight /></Link></Button>} />
            <div className="mt-3 divide-y divide-border">
              {recent.map((f) => (
                <Link key={f.id} href={`/app/files/?file=${f.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-muted">
                  <FileIcon name={f.name} size="sm" className={cn(!f.replicas[current.id] && "opacity-60")} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium">{f.name}</div>
                    <div className="text-[12px] text-muted">
                      {formatBytes(f.size)} · {formatDate(f.modifiedAt)}
                      {!f.replicas[current.id] && <span className="text-[#a86f12]"> · not on this device</span>}
                    </div>
                  </div>
                  <div className="hidden md:block">
                    <EncryptionBadge encrypted={f.encrypted} />
                  </div>
                  <div className="hidden sm:block">
                    <AvailabilityStack file={f} devices={devices} currentId={current.id} />
                  </div>
                </Link>
              ))}
            </div>
          </Card>
        </div>

        {/* Right rail */}
        <div className="space-y-6">
          <Card>
            <CardHeader title="Quick actions" />
            <CardBody className="grid grid-cols-3 gap-2 sm:grid-cols-6 xl:grid-cols-3">
              {[
                { icon: Upload, label: "Import files", onClick: () => openDialog({ kind: "import" }) },
                { icon: QrCode, label: "Pair device", onClick: () => openDialog({ kind: "pair" }) },
                { icon: RefreshCw, label: "Compare", href: "/app/sync/" },
                { icon: FolderLock, label: "Vault", href: "/app/vault/" },
                { icon: Share2, label: "Share", href: "/app/shared/" },
                { icon: Lock, label: "Lock app", onClick: lock },
              ].map((a) => {
                const inner = (
                  <>
                    <span className="flex size-9 items-center justify-center rounded-xl bg-primary-light text-primary"><a.icon className="size-[18px]" /></span>
                    <span className="text-[12px] font-medium">{a.label}</span>
                  </>
                );
                const cls = "flex flex-col items-center gap-2 rounded-xl border border-border px-1 py-3 text-center transition-colors hover:border-peach hover:bg-primary-light/40";
                return a.href ? (
                  <Link key={a.label} href={a.href} className={cls}>{inner}</Link>
                ) : (
                  <button key={a.label} onClick={a.onClick} className={cn(cls, "cursor-pointer")}>{inner}</button>
                );
              })}
            </CardBody>
          </Card>

          <StorageBreakdown files={local} />

          <Card>
            <CardHeader title="Security health" />
            <CardBody className="space-y-3">
              {[
                ["App lock", "Fingerprint + PIN", true],
                ["Files hidden from system", "Private storage", true],
                ["Encryption keys", "Stored on device", true],
                ["Untrusted devices", nearby.length ? `${nearby.length} nearby, not paired` : "None nearby", nearby.length === 0],
              ].map(([t, s, ok]) => (
                <div key={t as string} className="flex items-center gap-3">
                  <ShieldCheck className={cn("size-[18px] shrink-0", ok ? "text-success" : "text-warning")} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium">{t as string}</div>
                    <div className="text-[12px] text-muted">{s as string}</div>
                  </div>
                </div>
              ))}
              <div className="pt-1">
                <div className="mb-1.5 flex justify-between text-[12px]"><span className="text-muted">Security score</span><span className="font-medium">92 / 100</span></div>
                <Progress value={92} tone="success" />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Recent activity" action={<Button variant="ghost" size="sm" asChild><Link href="/app/activity/">All</Link></Button>} />
            <CardBody className="space-y-4">
              {activity.slice(0, 5).map((a) => (
                <div key={a.id} className="flex gap-3">
                  <ActivityIcon type={a.type} status={a.status} />
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium">{a.title}</div>
                    <div className="truncate text-[12px] text-muted">{a.detail}</div>
                    <div className="text-[11px] text-subtle">{timeAgo(a.at)}</div>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
