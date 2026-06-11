"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ActivityEvent, Device, DeviceId, FileItem, KeyRecord, ScenarioId } from "@/types";
import { buildScenario, type DemoData } from "@/data/scenarios";

/**
 * Single source of truth for the prototype.
 * Persisted to this browser's localStorage only — nothing is ever sent to a server.
 * Only file *metadata* is ever recorded; file contents are never read or stored.
 */
interface Session {
  signedIn: boolean;
  /** App lock (fingerprint / PIN) — simulated in the browser. */
  locked: boolean;
  onboarded: boolean;
}

export interface ImportMeta {
  name: string;
  size: number;
  lastModified?: number;
}

export interface DemoState extends DemoData {
  session: Session;

  setCurrentDevice: (id: DeviceId) => void;
  loadScenario: (id: ScenarioId) => void;
  resetDemo: () => void;
  signIn: () => void;
  signOut: () => void;
  lock: () => void;
  unlock: () => void;
  completeOnboarding: () => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  log: (e: Omit<ActivityEvent, "id" | "at" | "deviceId"> & { deviceId?: DeviceId }) => void;

  /* Files */
  importFiles: (items: ImportMeta[], opts: { folder: string; encrypt: boolean }) => string[];
  createFolder: (name: string) => boolean;
  renameFile: (id: string, name: string) => void;
  moveFiles: (ids: string[], folder: string) => void;
  copyFile: (id: string) => string | undefined;
  toggleFavorite: (id: string) => void;
  deleteFiles: (ids: string[]) => void;
  restoreFile: (id: string) => void;
  purgeFile: (id: string) => void;
  encryptFiles: (ids: string[]) => number;
  decryptFile: (id: string) => void;

  /* Devices */
  renameDevice: (id: DeviceId, name: string) => void;
  revokeDevice: (id: DeviceId) => void;
  setDeviceOnline: (id: DeviceId, online: boolean) => void;
  approveNearby: (nearbyId: string) => DeviceId | undefined;
  rejectNearby: (nearbyId: string) => void;
  rescanNearby: () => void;
  forgetDevice: (id: DeviceId) => void;
}

const initialSession: Session = { signedIn: false, locked: false, onboarded: false };
let seq = 0;
export const uid = (p: string) => `${p}-${Date.now().toString(36)}${(seq++).toString(36)}`;
const now = () => new Date().toISOString();
const hash = () => Math.random().toString(16).slice(2, 6);
const short = (d?: Device) => d?.name.replace("Alex's ", "") ?? "device";

function newKey(file: Pick<FileItem, "id" | "name">, deviceId: DeviceId): KeyRecord {
  return {
    id: uid("k"),
    fileId: file.id,
    fileName: file.name,
    createdAt: now(),
    version: 1,
    status: "active",
    deviceId,
    algorithm: "AES-256-GCM",
    recovery: true,
    lastUsedAt: now(),
  };
}

function uniqueName(name: string, taken: Set<string>) {
  if (!taken.has(name)) return name;
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";
  let i = 2;
  while (taken.has(`${base} (${i})${ext}`)) i++;
  return `${base} (${i})${ext}`;
}

export const useDemo = create<DemoState>()(
  persist(
    (set, get) => {
      const log: DemoState["log"] = ({ deviceId, ...e }) =>
        set((s) => ({
          activity: [{ ...e, id: uid("a"), at: now(), deviceId: deviceId ?? get().currentDeviceId }, ...s.activity].slice(0, 200),
        }));
      const mapFiles = (ids: string[], fn: (f: FileItem) => FileItem) =>
        set((s) => ({ files: s.files.map((f) => (ids.includes(f.id) ? fn(f) : f)) }));

      return {
        ...buildScenario("default"),
        session: initialSession,
        log,

        setCurrentDevice: (id) => set({ currentDeviceId: id }),
        loadScenario: (id) => set((s) => ({ ...buildScenario(id), session: s.session })),
        resetDemo: () => set((s) => ({ ...buildScenario("default"), session: { ...s.session, locked: false } })),

        signIn: () => set((s) => ({ session: { ...s.session, signedIn: true, locked: false } })),
        signOut: () => set((s) => ({ session: { ...s.session, signedIn: false } })),
        lock: () => set((s) => ({ session: { ...s.session, locked: true } })),
        unlock: () => set((s) => ({ session: { ...s.session, locked: false } })),
        completeOnboarding: () => set((s) => ({ session: { ...s.session, onboarded: true } })),

        markAllNotificationsRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
        markNotificationRead: (id) => set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),

        /* ---------------- Files ---------------- */
        importFiles: (items, { folder, encrypt }) => {
          const { currentDeviceId: dev, files } = get();
          const taken = new Set(files.filter((f) => !f.deletedAt && f.folder === folder).map((f) => f.name));
          const created: FileItem[] = [];
          const keys: KeyRecord[] = [];
          for (const it of items) {
            const name = uniqueName(it.name, taken);
            taken.add(name);
            const id = uid("f");
            const file: FileItem = {
              id,
              name,
              size: it.size,
              folder,
              createdAt: now(),
              modifiedAt: now(),
              encrypted: encrypt,
              favorite: false,
              origin: dev,
              replicas: { [dev]: { version: 1, hash: hash(), modifiedAt: now() } },
            };
            if (encrypt) {
              const k = newKey(file, dev);
              file.keyId = k.id;
              keys.push(k);
            }
            created.push(file);
          }
          set((s) => ({
            files: [...created, ...s.files],
            keys: [...keys, ...s.keys],
            folders: s.folders.includes(folder) ? s.folders : [...s.folders, folder].sort(),
          }));
          log({
            type: encrypt ? "encryption" : "file",
            title: created.length === 1 ? "File added" : `${created.length} files added`,
            detail: `${created.map((f) => f.name).slice(0, 3).join(", ")}${created.length > 3 ? "…" : ""} → ${folder}${encrypt ? " · encrypted with new local keys" : ""}`,
            status: "success",
            resource: created[0]?.name,
          });
          return created.map((f) => f.id);
        },

        createFolder: (name) => {
          const n = name.trim();
          if (!n || get().folders.some((f) => f.toLowerCase() === n.toLowerCase())) return false;
          set((s) => ({ folders: [...s.folders, n].sort() }));
          log({ type: "file", title: "Folder created", detail: n, status: "info" });
          return true;
        },

        renameFile: (id, name) => {
          const old = get().files.find((f) => f.id === id)?.name;
          mapFiles([id], (f) => ({ ...f, name }));
          set((s) => ({ keys: s.keys.map((k) => (k.fileId === id ? { ...k, fileName: name } : k)) }));
          log({ type: "file", title: "File renamed", detail: `${old} → ${name}`, status: "info", resource: name });
        },

        moveFiles: (ids, folder) => {
          mapFiles(ids, (f) => ({ ...f, folder }));
          log({ type: "file", title: ids.length === 1 ? "File moved" : `${ids.length} files moved`, detail: `to ${folder}`, status: "info" });
        },

        copyFile: (id) => {
          const { files, currentDeviceId: dev } = get();
          const src = files.find((f) => f.id === id);
          if (!src) return;
          const taken = new Set(files.filter((f) => f.folder === src.folder).map((f) => f.name));
          const dot = src.name.lastIndexOf(".");
          const copyName = uniqueName(dot > 0 ? `${src.name.slice(0, dot)} copy${src.name.slice(dot)}` : `${src.name} copy`, taken);
          const nid = uid("f");
          const copy: FileItem = { ...src, id: nid, name: copyName, favorite: false, createdAt: now(), modifiedAt: now(), origin: dev, replicas: { [dev]: { version: 1, hash: hash(), modifiedAt: now() } } };
          let key: KeyRecord | undefined;
          if (src.encrypted) {
            key = newKey(copy, dev);
            copy.keyId = key.id;
          }
          set((s) => ({ files: [copy, ...s.files], keys: key ? [key, ...s.keys] : s.keys }));
          log({ type: "file", title: "File copied", detail: `${src.name} → ${copyName}`, status: "info", resource: copyName });
          return nid;
        },

        toggleFavorite: (id) => mapFiles([id], (f) => ({ ...f, favorite: !f.favorite })),

        deleteFiles: (ids) => {
          const names = get().files.filter((f) => ids.includes(f.id)).map((f) => f.name);
          mapFiles(ids, (f) => ({ ...f, deletedAt: now(), favorite: false }));
          // Keys are never deleted with the file — they're retained on their device.
          set((s) => ({ keys: s.keys.map((k) => (ids.includes(k.fileId) && k.status === "active" ? { ...k, status: "retained" } : k)) }));
          log({ type: "file", title: ids.length === 1 ? "Moved to recycle bin" : `${ids.length} files moved to recycle bin`, detail: names.slice(0, 3).join(", "), status: "info", resource: names[0] });
          const retained = get().files.filter((f) => ids.includes(f.id) && f.encrypted).length;
          if (retained) log({ type: "encryption", title: "Keys retained", detail: `${retained} encryption ${retained === 1 ? "key" : "keys"} kept on device after deletion`, status: "info" });
        },

        restoreFile: (id) => {
          const f = get().files.find((x) => x.id === id);
          mapFiles([id], (x) => ({ ...x, deletedAt: undefined }));
          set((s) => ({ keys: s.keys.map((k) => (k.fileId === id && k.status === "retained" ? { ...k, status: "active" } : k)) }));
          log({ type: "file", title: "File restored", detail: f?.name ?? "", status: "success", resource: f?.name });
        },

        purgeFile: (id) => {
          const f = get().files.find((x) => x.id === id);
          set((s) => ({ files: s.files.filter((x) => x.id !== id) }));
          log({ type: "file", title: "Permanently deleted", detail: `${f?.name}${f?.encrypted ? " · key still retained" : ""}`, status: "warning", resource: f?.name });
        },

        encryptFiles: (ids) => {
          const { files, currentDeviceId: dev } = get();
          const targets = files.filter((f) => ids.includes(f.id) && !f.encrypted && f.replicas[dev]);
          const keys = targets.map((f) => newKey(f, dev));
          set((s) => ({
            files: s.files.map((f) => {
              const i = targets.findIndex((t) => t.id === f.id);
              return i < 0 ? f : { ...f, encrypted: true, keyId: keys[i].id };
            }),
            keys: [...keys, ...s.keys],
          }));
          if (targets.length)
            log({ type: "encryption", title: targets.length === 1 ? "File encrypted" : `${targets.length} files encrypted`, detail: `${targets.map((t) => t.name).slice(0, 3).join(", ")} · keys created on ${short(get().devices.find((d) => d.id === dev))}`, status: "success", resource: targets[0].name });
          return targets.length;
        },

        decryptFile: (id) => {
          const f = get().files.find((x) => x.id === id);
          mapFiles([id], (x) => ({ ...x, encrypted: false }));
          set((s) => ({ keys: s.keys.map((k) => (k.id === f?.keyId ? { ...k, status: "retained", lastUsedAt: now() } : k)) }));
          log({ type: "encryption", title: "File decrypted", detail: `${f?.name} stored as a standard file · key retained`, status: "info", resource: f?.name });
        },

        /* ---------------- Devices ---------------- */
        renameDevice: (id, name) => {
          const old = get().devices.find((d) => d.id === id)?.name;
          set((s) => ({ devices: s.devices.map((d) => (d.id === id ? { ...d, name } : d)) }));
          log({ type: "device", title: "Device renamed", detail: `${old} → ${name}`, status: "info", deviceId: id });
        },

        revokeDevice: (id) => {
          const d = get().devices.find((x) => x.id === id);
          set((s) => ({ devices: s.devices.map((x) => (x.id === id ? { ...x, trusted: false, status: "offline", route: "none" } : x)) }));
          log({ type: "security", title: "Device revoked", detail: `${d?.name} can no longer start sessions or compare files`, status: "warning", deviceId: id });
        },

        setDeviceOnline: (id, online) => {
          set((s) => ({
            devices: s.devices.map((d) =>
              d.id === id ? { ...d, status: online ? "online" : "offline", route: online ? (d.ip.startsWith("192.168") ? "lan" : "relay") : "none", lastSeen: now() } : d,
            ),
          }));
          const d = get().devices.find((x) => x.id === id);
          log({ type: "device", title: online ? "Device connected" : "Device went offline", detail: `${d?.name}${online ? ` via ${d?.route === "lan" ? "same Wi-Fi" : "encrypted relay"}` : ""}`, status: online ? "success" : "info", deviceId: id });
        },

        approveNearby: (nearbyId) => {
          const nb = get().nearby.find((n) => n.id === nearbyId);
          if (!nb) return;
          const id = `dev-${nearbyId}`;
          const fp = [0, 1, 2].map(() => Math.random().toString(16).slice(2, 6).toUpperCase()).join(" · ");
          const device: Device = {
            id,
            name: nb.name,
            model: nb.platform === "iPadOS" ? "iPad" : nb.kind === "phone" ? "Smartphone" : "Desktop PC",
            kind: nb.kind,
            platform: nb.platform,
            status: "online",
            trusted: true,
            route: "lan",
            lastSeen: now(),
            pairedAt: now(),
            ip: nb.ip,
            storageUsed: 0,
            storageTotal: 256 * 1024 ** 3,
            fingerprint: fp,
          };
          set((s) => ({ devices: [...s.devices.filter((d) => d.id !== id), device], nearby: s.nearby.filter((n) => n.id !== nearbyId) }));
          log({ type: "device", title: "Device paired", detail: `${nb.name} approved on both devices · fingerprint verified`, status: "success", deviceId: id });
          return id;
        },

        rejectNearby: (nearbyId) => {
          const nb = get().nearby.find((n) => n.id === nearbyId);
          set((s) => ({ nearby: s.nearby.filter((n) => n.id !== nearbyId) }));
          log({ type: "security", title: "Pairing request rejected", detail: `${nb?.name} was not approved`, status: "warning" });
        },

        forgetDevice: (id) => {
          const d = get().devices.find((x) => x.id === id);
          if (!d || d.id === get().currentDeviceId) return;
          set((s) => ({
            devices: s.devices.filter((x) => x.id !== id),
            // Its copies no longer count — the device is gone from the trust list.
            files: s.files.map((f) => {
              if (!f.replicas[id]) return f;
              const rest = { ...f.replicas };
              delete rest[id];
              return { ...f, replicas: rest };
            }),
          }));
          log({ type: "security", title: "Device removed", detail: `${d.name} removed · must be paired again to reconnect`, status: "info" });
        },

        rescanNearby: () => {
          const fresh = buildScenario("default").nearby;
          set((s) => {
            const known = new Set([...s.nearby.map((n) => n.id), ...s.devices.map((d) => d.id.replace("dev-", ""))]);
            return { nearby: [...s.nearby, ...fresh.filter((n) => !known.has(n.id))] };
          });
        },
      };
    },
    {
      name: "securesync-demo",
      storage: createJSONStorage(() => localStorage),
      version: 2,
      // Demo data shape changed — start from a fresh scenario but keep the session.
      migrate: (persisted) => {
        const p = persisted as Partial<DemoState> | undefined;
        return { ...buildScenario("default"), session: p?.session ?? initialSession } as DemoState;
      },
    },
  ),
);

/** Convenience selectors */
export const useCurrentDevice = () => useDemo((s) => s.devices.find((d) => d.id === s.currentDeviceId) ?? s.devices[0]);
export const useDevice = (id?: DeviceId) => useDemo((s) => s.devices.find((d) => d.id === id));
