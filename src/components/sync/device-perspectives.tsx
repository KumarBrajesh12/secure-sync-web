"use client";

import * as React from "react";
import { CheckCircle2, Eye } from "lucide-react";
import { useDemo } from "@/store/demo-store";
import { compareManifests } from "@/lib/sync";
import { Card } from "@/components/ui/card";
import { DeviceIcon } from "@/components/common/device-icon";
import { cn } from "@/lib/utils";

/**
 * Every device sees only what *it* is missing. This card shows each device's
 * view side by side, so a demo can explain the idea in one glance.
 */
export function DevicePerspectives() {
  const files = useDemo((s) => s.files);
  const devices = useDemo((s) => s.devices);
  const current = useDemo((s) => s.currentDeviceId);
  const setCurrent = useDemo((s) => s.setCurrentDevice);
  const views = React.useMemo(
    () =>
      devices
        .filter((d) => d.trusted)
        .map((d) => {
          const s = compareManifests(d.id, files, devices);
          return { d, todo: s.missing.length + s.updated.length + s.conflicts.length };
        }),
    [files, devices],
  );

  return (
    <Card className="p-4">
      <div className="text-[13px] font-semibold">How each device sees it</div>
      <p className="mt-0.5 text-[12px] text-muted">A device that has everything shows nothing to import.</p>
      <div className="mt-3 space-y-1.5">
        {views.map(({ d, todo }) => (
          <button
            key={d.id}
            onClick={() => setCurrent(d.id)}
            disabled={d.id === current}
            className={cn("flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors", d.id === current ? "bg-primary-light" : "hover:bg-surface-muted")}
          >
            <DeviceIcon kind={d.kind} online={d.status === "online"} className="size-7 rounded-lg [&_svg]:!size-3.5 [&>span]:hidden" />
            <span className="min-w-0 flex-1 truncate text-[12px] font-medium">{d.name.replace("Alex's ", "")}</span>
            {todo === 0 ? (
              <span className="flex items-center gap-1 text-[11px] text-success"><CheckCircle2 className="size-3.5" /> Complete</span>
            ) : (
              <span className="text-[11px] font-medium text-primary-strong">{todo} to review</span>
            )}
            {d.id !== current && <Eye className="size-3.5 text-subtle" aria-label="View as this device" />}
          </button>
        ))}
      </div>
    </Card>
  );
}
