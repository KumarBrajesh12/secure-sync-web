import type { KeyStatus } from "@/types";

export const KEY_STATUS: Record<KeyStatus, { label: string; tone: "success" | "warning" | "neutral" | "danger" }> = {
  active: { label: "Active", tone: "success" },
  retained: { label: "Retained", tone: "warning" },
  rotated: { label: "Rotated", tone: "neutral" },
  destroyed: { label: "Destroyed", tone: "danger" },
};
