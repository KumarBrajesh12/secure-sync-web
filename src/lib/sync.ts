import type { Device, DeviceId, FileItem, Replica } from "@/types";

/**
 * Manifest comparison — the heart of SecureSync.
 * Only metadata is compared; file content moves only when the user imports.
 */

export type DiffKind = "missing" | "updated" | "conflict" | "synced";

export interface Source {
  deviceId: DeviceId;
  replica: Replica;
  online: boolean;
}

export interface FileDiff {
  file: FileItem;
  kind: DiffKind;
  local?: Replica;
  /** Best device to pull from (newest version, online preferred). */
  source?: Source;
  sources: Source[];
  /** At least one source is online and can serve the file right now. */
  importable: boolean;
}

export interface SyncSummary {
  diffs: FileDiff[];
  missing: FileDiff[];
  updated: FileDiff[];
  conflicts: FileDiff[];
  synced: FileDiff[];
  /** Files this device has that some other device doesn't. */
  onlyHere: number;
  pendingBytes: number;
}

export function compareManifests(current: DeviceId, files: FileItem[], devices: Device[]): SyncSummary {
  const online = new Map(devices.map((d) => [d.id, d.status === "online" && d.trusted]));
  const known = new Set(devices.filter((d) => d.trusted).map((d) => d.id));

  const diffs: FileDiff[] = [];
  let onlyHere = 0;

  for (const file of files) {
    if (file.deletedAt) continue;
    const local = file.replicas[current];
    const sources: Source[] = Object.entries(file.replicas)
      .filter(([id]) => id !== current && known.has(id))
      .map(([deviceId, replica]) => ({ deviceId, replica, online: !!online.get(deviceId) }))
      .sort((a, b) => b.replica.version - a.replica.version || Number(b.online) - Number(a.online));

    if (local && sources.length < known.size - 1) onlyHere++;

    let kind: DiffKind = "synced";
    if (!local) {
      if (sources.length === 0) continue;
      kind = "missing";
    } else if (sources.some((s) => s.replica.version === local.version && s.replica.hash !== local.hash)) {
      kind = "conflict";
    } else if (sources.some((s) => s.replica.version > local.version)) {
      kind = "updated";
    }

    const candidates = kind === "conflict" ? sources.filter((s) => s.replica.hash !== local!.hash) : sources;
    const source = candidates.find((s) => s.online) ?? candidates[0];
    diffs.push({ file, kind, local, source, sources, importable: candidates.some((s) => s.online) });
  }

  // Newest first — what changed most recently is what the user cares about.
  diffs.sort((a, b) => (b.source?.replica.modifiedAt ?? b.file.modifiedAt).localeCompare(a.source?.replica.modifiedAt ?? a.file.modifiedAt));

  const by = (k: DiffKind) => diffs.filter((d) => d.kind === k);
  const missing = by("missing");
  const updated = by("updated");
  return {
    diffs,
    missing,
    updated,
    conflicts: by("conflict"),
    synced: by("synced"),
    onlyHere,
    pendingBytes: [...missing, ...updated].reduce((n, d) => n + d.file.size, 0),
  };
}

/** Files stored on a device (not deleted). */
export function filesOn(deviceId: DeviceId, files: FileItem[]) {
  return files.filter((f) => !f.deletedAt && f.replicas[deviceId]);
}

export function bytesOn(deviceId: DeviceId, files: FileItem[]) {
  return filesOn(deviceId, files).reduce((n, f) => n + f.size, 0);
}

/** Space SecureSync reserves for its private storage on each device (demo). */
export const PRIVATE_QUOTA = 64 * 1024 ** 3;
