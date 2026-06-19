"use client";

import * as React from "react";
import { ArrowRight, Inbox, Lock, Pause, Play, RotateCcw, X } from "lucide-react";
import type { TransferStatus } from "@/types";
import { useDemo } from "@/store/demo-store";
import { formatBytes, formatEta, formatSpeed, timeAgo } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/common/page";
import { FileIcon } from "@/components/common/file-icon";
import { RouteBadge } from "@/components/common/device-icon";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress, Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { toast } from "sonner";

const GROUPS: Record<string, TransferStatus[]> = {
  active: ["active", "paused"],
  queued: ["queued"],
  completed: ["completed", "failed"],
};

export default function TransfersPage() {
  const transfers = useDemo((s) => s.transfers);
  const devices = useDemo((s) => s.devices);
  const [tab, setTab] = React.useState("active");
  const { pauseTransfer, resumeTransfer, cancelTransfer, retryTransfer, clearCompleted } = useDemo.getState();
  const name = (id: string) => devices.find((d) => d.id === id)?.name.replace("Alex's ", "") ?? id;
  const rows = transfers.filter((t) => GROUPS[tab].includes(t.status));

  return (
    <>
      <PageHeader
        title="Transfers"
        description="File content moving between your devices. Every transfer is encrypted in transit."
        actions={tab === "completed" && transfers.some((t) => t.status === "completed") ? <Button variant="outline" onClick={clearCompleted}>Clear completed</Button> : undefined}
      />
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
          <EmptyState icon={Inbox} title="Nothing here" description="Imports you start from the Synchronization Center appear here." />
        ) : (
          <div className="divide-y divide-border">
            {rows.map((t) => (
              <div key={t.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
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
                  </div>
                </div>
                <div className="flex items-center gap-2 md:justify-end">
                  <RouteBadge route={t.route} />
                  {t.status === "completed" && <Badge tone="success">Completed {t.finishedAt && timeAgo(t.finishedAt)}</Badge>}
                  {t.status === "failed" && <Badge tone="danger">Interrupted · {t.error ?? "source offline"}</Badge>}
                  {t.status === "paused" && <Badge tone="warning">Paused</Badge>}
                  {t.status === "queued" && <Badge tone="neutral">Queued</Badge>}
                  <div className="ml-auto flex gap-1 md:ml-2">
                    {t.status === "active" && <Button variant="ghost" size="icon-sm" aria-label="Pause" onClick={() => pauseTransfer(t.id)}><Pause /></Button>}
                    {t.status === "paused" && <Button variant="ghost" size="icon-sm" aria-label="Resume" onClick={() => resumeTransfer(t.id)}><Play /></Button>}
                    {t.status === "failed" && <Button variant="ghost" size="icon-sm" aria-label="Retry" onClick={() => retryTransfer(t.id)}><RotateCcw /></Button>}
                    {t.status !== "completed" && <Button variant="ghost" size="icon-sm" aria-label="Cancel" onClick={() => { cancelTransfer(t.id); toast(`${t.fileName} cancelled`); }}><X /></Button>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
