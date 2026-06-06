import { FileText, KeyRound, RefreshCw, Share2, ShieldAlert, Smartphone } from "lucide-react";
import type { ActivityStatus, ActivityType } from "@/types";
import { cn } from "@/lib/utils";

const ICON = { file: FileText, device: Smartphone, encryption: KeyRound, sync: RefreshCw, share: Share2, security: ShieldAlert };
const TONE: Record<ActivityStatus, string> = {
  success: "bg-success-light text-success",
  info: "bg-info-light text-info",
  warning: "bg-warning-light text-warning",
  failed: "bg-danger-light text-danger",
};

export const ACTIVITY_LABEL: Record<ActivityType, string> = {
  file: "File operations",
  device: "Device events",
  encryption: "Encryption",
  sync: "Synchronization",
  share: "Sharing",
  security: "Security",
};

export function ActivityIcon({ type, status, className }: { type: ActivityType; status: ActivityStatus; className?: string }) {
  const Icon = ICON[type];
  return (
    <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", TONE[status], className)}>
      <Icon className="size-4" />
    </span>
  );
}
