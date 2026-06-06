"use client";

import { Lock, LockOpen } from "lucide-react";
import type { Device, FileItem } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/menu";
import { DeviceIcon } from "@/components/common/device-icon";
import { cn } from "@/lib/utils";

export function EncryptionBadge({ encrypted, className }: { encrypted: boolean; className?: string }) {
  return encrypted ? (
    <Badge tone="primary" className={className}>
      <Lock /> Encrypted
    </Badge>
  ) : (
    <Badge tone="neutral" className={className}>
      <LockOpen /> Standard
    </Badge>
  );
}

/** Small stacked device icons showing where a file is stored. */
export function AvailabilityStack({ file, devices, currentId, max = 4 }: { file: FileItem; devices: Device[]; currentId: string; max?: number }) {
  const holders = devices.filter((d) => file.replicas[d.id]);
  return (
    <div className="flex items-center">
      <div className="flex -space-x-1.5">
        {holders.slice(0, max).map((d) => (
          <Tooltip key={d.id} content={`${d.name}${d.id === currentId ? " (this device)" : ""} · v${file.replicas[d.id].version}`}>
            <span>
              <DeviceIcon
                kind={d.kind}
                online={d.status === "online"}
                className={cn("size-6 rounded-full border-2 border-surface [&_svg]:!size-3 [&>span]:hidden", d.id === currentId && "bg-primary text-white")}
              />
            </span>
          </Tooltip>
        ))}
      </div>
      {holders.length > max && <span className="ml-1 text-[11px] text-muted">+{holders.length - max}</span>}
    </div>
  );
}

/** Where is this file, from the current device's point of view. */
export function LocalityLabel({ file, devices, currentId }: { file: FileItem; devices: Device[]; currentId: string }) {
  if (file.replicas[currentId]) return <span className="text-[12px] text-success">Stored on this device</span>;
  const src = devices.find((d) => d.id !== currentId && file.replicas[d.id] && d.status === "online") ?? devices.find((d) => file.replicas[d.id]);
  return (
    <span className="text-[12px] text-[#a86f12]">
      On {src?.name.replace("Alex's ", "") ?? "another device"} · not stored locally
    </span>
  );
}
