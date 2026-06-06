import { Laptop, Monitor, Smartphone, Tablet } from "lucide-react";
import type { Device, DeviceKind, NetworkRoute } from "@/types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const ICONS = { laptop: Laptop, phone: Smartphone, tablet: Tablet, desktop: Monitor };

export function DeviceIcon({ kind, online = true, className }: { kind: DeviceKind; online?: boolean; className?: string }) {
  const Icon = ICONS[kind];
  return (
    <div
      className={cn(
        "relative flex size-10 shrink-0 items-center justify-center rounded-xl",
        online ? "bg-primary-light text-primary" : "bg-offline-light text-offline",
        className,
      )}
    >
      <Icon className="size-5" strokeWidth={1.8} />
      <span
        className={cn(
          "absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface",
          online ? "bg-success" : "bg-offline",
        )}
      />
    </div>
  );
}

export const ROUTE_LABEL: Record<NetworkRoute, string> = {
  lan: "Same Wi-Fi",
  direct: "Direct P2P",
  relay: "Encrypted relay",
  none: "Unreachable",
};

export function DeviceStatusBadge({ device }: { device: Pick<Device, "status" | "trusted"> }) {
  if (!device.trusted) return <Badge tone="warning" dot>Untrusted</Badge>;
  return device.status === "online" ? (
    <Badge tone="success" dot>Online</Badge>
  ) : (
    <Badge tone="neutral" dot>Offline</Badge>
  );
}

export function RouteBadge({ route }: { route: NetworkRoute }) {
  const tone = route === "lan" || route === "direct" ? "info" : route === "relay" ? "warning" : "neutral";
  return <Badge tone={tone}>{ROUTE_LABEL[route]}</Badge>;
}
