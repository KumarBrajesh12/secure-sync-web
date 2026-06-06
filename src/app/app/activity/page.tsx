"use client";

import * as React from "react";
import { Download } from "lucide-react";
import type { ActivityType } from "@/types";
import { useDemo } from "@/store/demo-store";
import { formatDateTime, timeAgo } from "@/lib/format";
import { PageHeader } from "@/components/common/page";
import { ActivityIcon, ACTIVITY_LABEL } from "@/components/common/activity-icon";
import { DeviceIcon } from "@/components/common/device-icon";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { comingSoon } from "@/lib/demo";
import { cn } from "@/lib/utils";

export default function ActivityPage() {
  const activity = useDemo((s) => s.activity);
  const devices = useDemo((s) => s.devices);
  const [type, setType] = React.useState<ActivityType | "all">("all");
  const rows = activity.filter((a) => type === "all" || a.type === type);

  return (
    <>
      <PageHeader
        title="Activity"
        description="A local audit log of file, device, encryption, sync and security events. Kept on this device."
        actions={<Button variant="outline" onClick={() => comingSoon("Export log")}><Download /> Export log</Button>}
      />
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {(["all", ...Object.keys(ACTIVITY_LABEL)] as const).map((t) => (
          <button
            key={t}
            onClick={() => setType(t as ActivityType | "all")}
            className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[13px]", type === t ? "border-primary bg-primary-light font-medium text-primary-strong" : "border-border bg-surface text-muted hover:text-foreground")}
          >
            {t === "all" ? "All activity" : ACTIVITY_LABEL[t as ActivityType]}
          </button>
        ))}
      </div>
      <Card className="p-2 sm:p-4">
        <ol className="relative">
          {rows.map((a, i) => {
            const dev = devices.find((d) => d.id === a.deviceId);
            return (
              <li key={a.id} className="relative flex gap-4 rounded-xl p-3 hover:bg-surface-muted">
                {i < rows.length - 1 && <span className="absolute left-[27px] top-12 h-[calc(100%-28px)] w-px bg-border" />}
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
              </li>
            );
          })}
        </ol>
      </Card>
    </>
  );
}
