"use client";

import Link from "next/link";
import * as React from "react";
import { ArrowRight, CheckCircle2, Loader2, Lock, XCircle } from "lucide-react";
import { useDemo } from "@/store/demo-store";
import { formatBytes, formatEta, formatSpeed } from "@/lib/format";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/controls";
import { FileIcon } from "@/components/common/file-icon";
import { RouteBadge } from "@/components/common/device-icon";

/** Live view of one import batch. Closing it keeps the transfers running. */
export function ImportProgressDialog({ batch, onOpenChange }: { batch: string | null; onOpenChange: (o: boolean) => void }) {
  const all = useDemo((s) => s.transfers);
  const transfers = React.useMemo(() => all.filter((t) => t.batch === batch), [all, batch]);
  const devices = useDemo((s) => s.devices);
  const retry = useDemo((s) => s.retryTransfer);

  const total = transfers.reduce((n, t) => n + t.size, 0);
  const done = transfers.reduce((n, t) => n + (t.size * t.progress) / 100, 0);
  const pct = total ? (done / total) * 100 : 0;
  const finished = transfers.length > 0 && transfers.every((t) => t.status === "completed");
  const failed = transfers.filter((t) => t.status === "failed");
  const speed = transfers.filter((t) => t.status === "active").reduce((n, t) => n + t.speed, 0);
  const name = (id: string) => devices.find((d) => d.id === id)?.name.replace("Alex's ", "");

  return (
    <Dialog open={!!batch && transfers.length > 0} onOpenChange={onOpenChange}>
      <DialogContent
        title={finished ? "Import complete" : failed.length ? "Import needs attention" : "Importing to this device"}
        description={finished ? `${transfers.length} ${transfers.length === 1 ? "file is" : "files are"} now stored locally.` : `${transfers.length} ${transfers.length === 1 ? "file" : "files"} · ${formatBytes(total)} · encrypted in transit`}
        icon={
          <div className={finished ? "rounded-xl bg-success-light p-2 text-success" : failed.length ? "rounded-xl bg-danger-light p-2 text-danger" : "rounded-xl bg-primary-light p-2 text-primary"}>
            {finished ? <CheckCircle2 className="size-5" /> : failed.length ? <XCircle className="size-5" /> : <Loader2 className="size-5 animate-spin" />}
          </div>
        }
      >
        <div className="mb-4">
          <div className="mb-1.5 flex justify-between text-[12px] text-muted">
            <span>{formatBytes(done)} of {formatBytes(total)}</span>
            <span>{finished ? "Done" : speed ? `${formatSpeed(speed)} · ${formatEta(total - done, speed)}` : "Waiting…"}</span>
          </div>
          <Progress value={pct} tone={finished ? "success" : failed.length ? "danger" : "primary"} className="h-2" />
        </div>
        <div className="max-h-64 space-y-2 overflow-y-auto">
          {transfers.map((t) => (
            <div key={t.id} className="flex items-center gap-3 rounded-xl border border-border p-2.5">
              <FileIcon name={t.fileName} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[13px] font-medium">{t.fileName}</span>
                  {t.encrypted && <Lock className="size-3 shrink-0 text-primary" />}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <Progress value={t.progress} tone={t.status === "completed" ? "success" : t.status === "failed" ? "danger" : "primary"} />
                  <span className="w-20 shrink-0 text-right text-[11px] text-muted">
                    {t.status === "completed" ? "Done" : t.status === "queued" ? "Queued" : t.status === "failed" ? "Failed" : t.status === "paused" ? "Paused" : `${Math.round(t.progress)}%`}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-subtle">from {name(t.from)}{t.error ? ` · ${t.error}` : ""}</div>
              </div>
              <div className="hidden sm:block"><RouteBadge route={t.route} /></div>
              {t.status === "failed" && <Button size="sm" variant="outline" onClick={() => retry(t.id)}>Retry</Button>}
            </div>
          ))}
        </div>
        <DialogFooter className="mt-4">
          {finished ? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
              <Button asChild onClick={() => onOpenChange(false)}>
                <Link href="/app/files/">View in My Files <ArrowRight /></Link>
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild><Link href="/app/transfers/">Open Transfers</Link></Button>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Continue in background</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
