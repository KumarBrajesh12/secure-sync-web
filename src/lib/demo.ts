import { toast } from "sonner";

/** Placeholder for actions whose full flow lands in a later prototype build. */
export function comingSoon(action: string) {
  toast(action, { description: "This flow is part of the next prototype build." });
}
