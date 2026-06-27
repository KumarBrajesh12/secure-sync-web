import { format, formatDistanceToNowStrict, isToday, isYesterday } from "date-fns";

export function formatBytes(bytes: number, digits = 1) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 100 ? Math.round(v) : v.toFixed(digits).replace(/\.0$/, "")} ${units[i]}`;
}

export function formatSpeed(bps: number) {
  return `${formatBytes(bps)}/s`;
}

/** Set by the app from the user's "Date format" preference. */
let absoluteDates = false;
export function setAbsoluteDates(on: boolean) {
  absoluteDates = on;
}

export function timeAgo(iso: string) {
  const d = new Date(iso);
  if (absoluteDates) return format(d, "d MMM, h:mm a");
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return "just now";
  return `${formatDistanceToNowStrict(d)} ago`;
}

export function formatDate(iso: string) {
  const d = new Date(iso);
  if (isToday(d)) return `Today, ${format(d, "h:mm a")}`;
  if (isYesterday(d)) return `Yesterday, ${format(d, "h:mm a")}`;
  return format(d, "d MMM yyyy");
}

export function formatDateTime(iso: string) {
  return format(new Date(iso), "d MMM yyyy, h:mm a");
}

export function formatEta(remainingBytes: number, bps: number) {
  if (!bps) return "—";
  const s = Math.round(remainingBytes / bps);
  if (s < 60) return `${s}s left`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s left`;
  return `${Math.floor(m / 60)}h ${m % 60}m left`;
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function pluralize(n: number, one: string, many = `${one}s`) {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}
