"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Activity, ArrowDownUp, ArrowRight, CheckCircle2, Clock, Gauge, Inbox, Lock, LockOpen, Pause, Play, RefreshCw, RotateCcw, X } from "lucide-react";
import type { Transfer, TransferStatus } from "@/types";
import { useDemo } from "@/store/demo-store";
import { formatBytes, formatDateTime, formatEta, formatSpeed, timeAgo } from "@/lib/format";
import { PageHeader, EmptyState, StatCard } from "@/components/common/page";
import { FileIcon } from "@/components/common/file-icon";
import { DeviceIcon, RouteBadge } from "@/components/common/device-icon";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet } from "@/components/ui/dialog";
import { Progress, Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";

const GROUPS: Record<string, TransferStatus[]> = {
  active: ["active", "paused"],
  queued: ["queued"],
  completed: ["completed", "failed"],
};

const EMPTY: Record<string, { title: string; body: string }> = {
  active: { title: "No active transfers", body: "Imports you start from the Synchronization Center appear here." },
  queued: { title: "Queue is empty", body: "Up to three transfers run at once; the rest wait here." },
  completed: { title: "No history yet", body: "Finished and interrupted transfers are listed here." },
};

function StatusBadge({ t }: { t: Transfer }) {
  if (t.status === "completed") return <Badge tone="success">Completed {t.finishedAt && timeAgo(t.finishedAt)}</Badge>;
  if (t.status === "failed") return <Badge tone="danger">Interrupted</Badge>;
  if (t.status === "paused") return <Badge tone="warning">Paused</Badge>;
  if (t.status === "queued") return <Badge tone="neutral">Queued</Badge>;
  return <Badge tone="primary" dot>Transferring</Badge>;
}

function Controls({ t, size = "icon-sm" }: { t: Transfer; size?: "icon-sm" | "sm" }) {
  const { pauseTransfer, resumeTransfer, cancelTransfer, retryTransfer } = useDemo.getState();
  const label = size === "sm";
  return (
    <>
      {t.status === "active" && <Button variant="ghost" size={size} aria-label="Pause" onClick={() => pauseTransfer(t.id)}><Pause />{label && "Pause"}</Button>}
      {t.status === "paused" && <Button variant="ghost" size={size} aria-label="Resume" onClick={() => resumeTransfer(t.id)}><Play />{label && "Resume"}</Button>}
      {t.status === "failed" && <Button variant="ghost" size={size} aria-label="Retry" onClick={() => retryTransfer(t.id)}><RotateCcw />{label && "Retry"}</Button>}
      {t.status !== "completed" && (
        <Button variant="ghost" size={size} aria-label="Cancel" onClick={() => { cancelTransfer(t.id); toast(`${t.fileName} cancelled`, { description: "Partial data discarded." }); }}>
          <X />{label && "Cancel"}
        </Button>
      )}
    </>
  );
}

function TransferSheet({ t, onOpenChange }: { t?: Transfer; onOpenChange: (o: boolean) => void }) {
  const devices = useDemo((s) => s.devices);
  if (!t) return <Sheet open={false} onOpenChange={onOpenChange} title="">{null}</Sheet>;
  const from = devices.find((d) => d.id === t.from);
  const to = devices.find((d) => d.id === t.to);
  const left = t.size * (1 - t.progress / 100);
  return (
    <Sheet open onOpenChange={onOpenChange} title={t.fileName} description={`${formatBytes(t.size)} · ${t.encrypted ? "encrypted file" : "standard file"}`} footer={t.status !== "completed" ? <div className="flex justify-end gap-2"><Controls t={t} size="sm" /></div> : undefined}>
      <div className="space-y-5 p-5">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-border p-4">
          {[from, to].map((d, i) => (
            <React.Fragment key={i}>
              {i === 1 && <ArrowRight className="size-5 shrink-0 text-primary" />}
              <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
                {d && <DeviceIcon kind={d.kind} online={d.status === "online"} />}
                <div className="truncate text-[12px] font-medium">{d?.name.replace("Alex's ", "")}</div>
                <div className="text-[11px] text-muted">{i === 0 ? "Source" : "Destination"}</div>
              </div>
            </React.Fragment>
          ))}
        </div>
        <div>
          <div className="mb-1.5 flex justify-between text-[12px] text-muted">
            <span>{formatBytes(t.size - left)} of {formatBytes(t.size)}</span>
            <span>{Math.round(t.progress)}%</span>
          </div>
          <Progress value={t.progress} tone={t.status === "completed" ? "success" : t.status === "failed" ? "danger" : t.status === "paused" ? "warning" : "primary"} className="h-2" />
        </div>
        {t.error && <div className="rounded-xl bg-danger-light px-3 py-2.5 text-[13px] text-danger">{t.error}. Retry once the device is back online — the transfer resumes where it stopped.</div>}
        <div className="divide-y divide-border">
          {[
            ["Status", <StatusBadge key="s" t={t} />],
            ["Route", <RouteBadge key="r" route={t.route} />],
            ["Speed", t.status === "active" ? formatSpeed(t.speed) : "—"],
            ["Time left", t.status === "active" ? formatEta(left, t.speed) : "—"],
            ["In transit", "Encrypted (ChaCha20-Poly1305)"],
            ["At rest", t.encrypted ? <span key="e" className="flex items-center gap-1"><Lock className="size-3.5 text-primary" /> Stays encrypted</span> : <span key="e" className="flex items-center gap-1"><LockOpen className="size-3.5 text-muted" /> Standard file</span>],
            ["Started", formatDateTime(t.startedAt)],
            ["Finished", t.finishedAt ? formatDateTime(t.finishedAt) : "—"],
          ].map(([k, v]) => (
            <div key={k as string} className="flex items-center justify-between gap-4 py-2.5 text-[13px]"><span className="text-muted">{k}</span><span className="text-right font-medium">{v}</span></div>
          ))}
        </div>
        {t.status === "completed" && t.fileId && (
          <Button variant="outline" className="w-full" asChild><Link href={`/app/files/?file=${t.fileId}`}>Open in My Files</Link></Button>
        )}
      </div>
    </Sheet>
  );
}

export default function TransfersPage() {
  const transfers = useDemo((s) => s.transfers);
  const devices = useDemo((s) => s.devices);
  const clearCompleted = useDemo((s) => s.clearCompleted);
  const [tab, setTab] = React.useState("active");
  const [open, setOpen] = React.useState<string | null>(null);
  const name = (id: string) => devices.find((d) => d.id === id)?.name.replace("Alex's ", "") ?? id;
  const rows = transfers.filter((t) => GROUPS[tab].includes(t.status));

  const active = transfers.filter((t) => t.status === "active");
  const speed = active.reduce((n, t) => n + t.speed, 0);
  const moved = transfers.filter((t) => t.status === "completed").reduce((n, t) => n + t.size, 0);
  const relayShare = transfers.length ? Math.round((transfers.filter((t) => t.route === "relay").length / transfers.length) * 100) : 0;

  return (
    <>
      <PageHeader
        title="Transfers"
        description="File content moving between your devices. Every transfer is encrypted in transit and resumes if interrupted."
        actions={
          <>
            <Button variant="outline" asChild><Link href="/app/sync/"><RefreshCw /> Synchronization</Link></Button>
            {tab === "completed" && transfers.some((t) => t.status === "completed") && <Button variant="outline" onClick={clearCompleted}>Clear completed</Button>}
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Active now" value={active.length} icon={Activity} hint={`${transfers.filter((t) => t.status === "queued").length} queued`} />
        <StatCard label="Combined speed" value={speed ? formatSpeed(speed) : "—"} icon={Gauge} tone="info" />
        <StatCard label="Data moved" value={formatBytes(moved)} icon={CheckCircle2} tone="success" hint="Completed transfers" />
        <StatCard label="Via relay" value={`${relayShare}%`} icon={ArrowDownUp} tone="warning" hint="The rest went direct" />
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-border p-3 sm:p-4">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              {Object.keys(GROUPS).map((g) => (
                <TabsTrigger key={g} value={g} className="capitalize">
                  {g} <span className="rounded-full bg-primary-light px-1.5 text-[11px] text-primary-strong">{transfers.filter((t) => GROUPS[g].includes(t.status)).length}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={tab === "queued" ? Clock : Inbox} title={EMPTY[tab].title} description={EMPTY[tab].body} action={tab !== "completed" && <Button variant="outline" asChild><Link href="/app/sync/">Find files to import</Link></Button>} />
        ) : (
          <div className="divide-y divide-border">
            {rows.map((t) => (
              <div key={t.id} className="flex cursor-pointer flex-col gap-3 p-4 transition-colors hover:bg-surface-muted/60 md:flex-row md:items-center" onClick={() => setOpen(t.id)}>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <FileIcon name={t.fileName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium">{t.fileName}</span>
                      {t.encrypted && <Lock className="size-3.5 shrink-0 text-primary" />}
                    </div>
                    <div className="flex items-center gap-1.5 text-[12px] text-muted">
                      {name(t.from)} <ArrowRight className="size-3" /> {name(t.to)} · {formatBytes(t.size)}
                    </div>
                    {(t.status === "active" || t.status === "paused" || t.status === "failed") && (
                      <div className="mt-2 flex items-center gap-3">
                        <Progress value={t.progress} tone={t.status === "failed" ? "danger" : t.status === "paused" ? "warning" : "primary"} className="max-w-md" />
                        <span className="shrink-0 text-[12px] text-muted">
                          {Math.round(t.progress)}%{t.status === "active" && ` · ${formatSpeed(t.speed)} · ${formatEta(t.size * (1 - t.progress / 100), t.speed)}`}
                        </span>
                      </div>
                    )}
                    {t.error && <div className="mt-1 text-[12px] text-danger">{t.error}</div>}
                  </div>
                </div>
                <div className="flex items-center gap-2 md:justify-end" onClick={(e) => e.stopPropagation()}>
                  <RouteBadge route={t.route} />
                  <StatusBadge t={t} />
                  <div className="ml-auto flex gap-1 md:ml-2"><Controls t={t} /></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
      <TransferSheet t={transfers.find((t) => t.id === open)} onOpenChange={(o) => !o && setOpen(null)} />
    </>
  );
}
