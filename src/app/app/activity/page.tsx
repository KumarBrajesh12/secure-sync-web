"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { isToday, isYesterday, format } from "date-fns";
import { AlertTriangle, Download, History, Search, ShieldAlert } from "lucide-react";
import type { ActivityEvent, ActivityType } from "@/types";
import { useDemo } from "@/store/demo-store";
import { formatDateTime, timeAgo } from "@/lib/format";
import { PageHeader, EmptyState, StatCard } from "@/components/common/page";
import { ActivityIcon, ACTIVITY_LABEL } from "@/components/common/activity-icon";
import { DeviceIcon } from "@/components/common/device-icon";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Sheet } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return format(d, "EEEE, d MMMM");
};

const RELATED: Partial<Record<ActivityType, { href: string; label: string }>> = {
  file: { href: "/app/files/", label: "Open My Files" },
  sync: { href: "/app/sync/", label: "Open Synchronization" },
  encryption: { href: "/app/keys/", label: "Open Key Manager" },
  share: { href: "/app/shared/", label: "Open Shared Files" },
  device: { href: "/app/devices/", label: "Open Devices" },
  security: { href: "/app/settings/security/", label: "Open Security settings" },
};

/** Builds a CSV of the local audit log in the browser — nothing is uploaded. */
function exportCsv(rows: ActivityEvent[], deviceName: (id: string) => string) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    ["time", "type", "status", "title", "detail", "device", "resource"].join(","),
    ...rows.map((a) => [a.at, a.type, a.status, a.title, a.detail, deviceName(a.deviceId), a.resource ?? ""].map(esc).join(",")),
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `securesync-activity-${format(new Date(), "yyyy-MM-dd")}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ActivityPage() {
  const activity = useDemo((s) => s.activity);
  const devices = useDemo((s) => s.devices);
  const [type, setType] = React.useState<ActivityType | "all">("all");
  const [status, setStatus] = React.useState<"all" | "attention">("all");
  const [device, setDevice] = React.useState("all");
  const [q, setQ] = React.useState("");
  const [open, setOpen] = React.useState<string | null>(null);

  const deviceName = (id: string) => devices.find((d) => d.id === id)?.name ?? id;
  const rows = activity
    .filter((a) => type === "all" || a.type === type)
    .filter((a) => status === "all" || a.status === "failed" || a.status === "warning")
    .filter((a) => device === "all" || a.deviceId === device)
    .filter((a) => `${a.title} ${a.detail} ${a.resource ?? ""}`.toLowerCase().includes(q.toLowerCase()));

  const groups: [string, ActivityEvent[]][] = [];
  for (const a of rows) {
    const label = dayLabel(a.at);
    const g = groups.find(([l]) => l === label);
    if (g) g[1].push(a);
    else groups.push([label, [a]]);
  }
  const selected = activity.find((a) => a.id === open);
  const selDev = devices.find((d) => d.id === selected?.deviceId);

  return (
    <>
      <PageHeader
        title="Activity"
        description="A local audit log of file, device, encryption, sync and security events. Kept on this device only."
        actions={
          <Button variant="outline" disabled={!rows.length} onClick={() => { exportCsv(rows, deviceName); toast.success(`Exported ${rows.length} events`, { description: "Saved as CSV by your browser." }); }}>
            <Download /> Export CSV
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Events today" value={activity.filter((a) => isToday(new Date(a.at))).length} icon={History} />
        <StatCard label="Security events" value={activity.filter((a) => a.type === "security").length} icon={ShieldAlert} tone="info" />
        <StatCard label="Need attention" value={activity.filter((a) => a.status === "warning").length} icon={AlertTriangle} tone="warning" />
        <StatCard label="Failed" value={activity.filter((a) => a.status === "failed").length} icon={AlertTriangle} tone="danger" />
      </div>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {(["all", ...Object.keys(ACTIVITY_LABEL)] as const).map((t) => (
          <button
            key={t}
            onClick={() => setType(t as ActivityType | "all")}
            aria-pressed={type === t}
            className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[13px]", type === t ? "border-primary bg-primary-light font-medium text-primary-strong" : "border-border bg-surface text-muted hover:text-foreground")}
          >
            {t === "all" ? "All activity" : ACTIVITY_LABEL[t as ActivityType]}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-border p-3 sm:flex-row sm:p-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events, files, devices" className="h-9 pl-9" />
          </div>
          <div className="flex gap-2">
            <NativeSelect value={device} onChange={(e) => setDevice(e.target.value)} className="flex-1 sm:w-48" aria-label="Device">
              <option value="all">All devices</option>
              {devices.map((d) => <option key={d.id} value={d.id}>{d.name.replace("Alex's ", "")}</option>)}
            </NativeSelect>
            <NativeSelect value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="flex-1 sm:w-44" aria-label="Status">
              <option value="all">Any status</option>
              <option value="attention">Needs attention</option>
            </NativeSelect>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={History} title="No matching activity" description="Try another filter or search." />
        ) : (
          <div className="p-2 sm:p-4">
            {groups.map(([label, items]) => (
              <section key={label} className="mb-2">
                <h3 className="sticky top-[60px] z-10 bg-surface/95 px-3 py-2 text-[12px] font-medium uppercase tracking-wider text-subtle backdrop-blur lg:top-[68px]">{label}</h3>
                <ol>
                  {items.map((a, i) => {
                    const dev = devices.find((d) => d.id === a.deviceId);
                    return (
                      <li key={a.id}>
                        <button onClick={() => setOpen(a.id)} className="relative flex w-full gap-4 rounded-xl p-3 text-left hover:bg-surface-muted">
                          {i < items.length - 1 && <span className="absolute left-[27px] top-12 h-[calc(100%-28px)] w-px bg-border" />}
                          <ActivityIcon type={a.type} status={a.status} className="relative z-10 size-8" />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[13px] font-medium">{a.title}</span>
                              {a.status === "failed" && <Badge tone="danger">Failed</Badge>}
                              {a.status === "warning" && <Badge tone="warning">Attention</Badge>}
                            </div>
                            <p className="text-[13px] text-muted">{a.detail}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-subtle">
                              {dev && (
                                <span className="flex items-center gap-1.5">
                                  <DeviceIcon kind={dev.kind} online={dev.status === "online"} className="size-5 rounded-md [&_svg]:!size-3 [&>span]:hidden" />
                                  {dev.name.replace("Alex's ", "")}
                                </span>
                              )}
                              <span title={formatDateTime(a.at)}>{timeAgo(a.at)}</span>
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        )}
      </Card>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setOpen(null)} title={selected?.title ?? ""} description={selected ? ACTIVITY_LABEL[selected.type] : undefined}>
        {selected && (
          <div className="space-y-4 p-5">
            <div className="flex items-start gap-3 rounded-2xl border border-border p-4">
              <ActivityIcon type={selected.type} status={selected.status} className="size-10" />
              <p className="text-[13px]">{selected.detail}</p>
            </div>
            <div className="divide-y divide-border">
              {[
                ["When", formatDateTime(selected.at)],
                ["Device", selDev?.name ?? "—"],
                ["Category", ACTIVITY_LABEL[selected.type]],
                ["Result", { success: "Succeeded", info: "Recorded", warning: "Needs attention", failed: "Failed" }[selected.status]],
                ["Related item", selected.resource ?? "—"],
                ["Event ID", selected.id.toUpperCase()],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5 text-[13px]"><span className="text-muted">{k}</span><span className="text-right font-medium">{v}</span></div>
              ))}
            </div>
            <p className="rounded-xl bg-surface-muted px-3 py-2.5 text-[12px] text-muted">This log lives on this device. It never contains file contents or key material.</p>
            {RELATED[selected.type] && (
              <Button variant="outline" className="w-full" asChild>
                <Link href={RELATED[selected.type]!.href}>{RELATED[selected.type]!.label}</Link>
              </Button>
            )}
          </div>
        )}
      </Sheet>
    </>
  );
}
