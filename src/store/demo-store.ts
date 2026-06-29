"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ActivityEvent, Device, DeviceId, FileItem, Infra, KeyRecord, Member, MemberRole, Notification, OrgPolicies, ScenarioId, Share, SharePermission, Transfer } from "@/types";
import { compareManifests } from "@/lib/sync";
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
  /** When the Secure Vault was last unlocked (auto-locks after VAULT_TIMEOUT). */
  vaultUnlockedAt?: string;
}

export interface Prefs {
  displayName: string;
  email: string;
  defaultView: "List" | "Grid";
  dateFormat: "Relative" | "Absolute";
  showPreviews: boolean;
  biometric: boolean;
  autoLock: "1 min" | "5 min" | "15 min" | "Never";
  encryptDefault: "Ask each time" | "Encrypt" | "Standard";
  requireUnlockToDecrypt: boolean;
  keepKeys: boolean;
  hideFromSystem: boolean;
  blockScreenshots: boolean;
  securityNotifications: boolean;
  binRetention: "7 days" | "30 days" | "90 days" | "Never";
  autoCleanup: boolean;
  cacheBytes: number;
  passwordChangedAt: string;
  pinChangedAt: string;
  endedSessions: string[];
}

export const DEFAULT_PREFS: Prefs = {
  displayName: "Alex Morgan",
  email: "alex@morgan.studio",
  defaultView: "List",
  dateFormat: "Relative",
  showPreviews: true,
  biometric: true,
  autoLock: "5 min",
  encryptDefault: "Ask each time",
  requireUnlockToDecrypt: true,
  keepKeys: true,
  hideFromSystem: true,
  blockScreenshots: true,
  securityNotifications: true,
  binRetention: "30 days",
  autoCleanup: false,
  cacheBytes: 42 * 1024 ** 2,
  passwordChangedAt: new Date(Date.now() - 92 * 86_400_000).toISOString(),
  pinChangedAt: new Date(Date.now() - 40 * 86_400_000).toISOString(),
  endedSessions: [],
};

export interface ImportMeta {
  name: string;
  size: number;
  lastModified?: number;
}

export interface DemoState extends DemoData {
  session: Session;
  prefs: Prefs;
  setPref: <K extends keyof Prefs>(key: K, value: Prefs[K]) => void;
  emptyRecycleBin: () => number;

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

  /* Sync & transfers */
  compareNow: () => void;
  /** Queue imports of missing / newer files to the current device. Returns the batch id. */
  requestImport: (fileIds: string[]) => { batch: string; queued: number; skipped: number };
  resolveConflict: (fileId: string, choice: "local" | "remote" | "both") => string | undefined;
  /** Advance the simulated transfer engine; returns transfers that finished during this tick. */
  tick: (dtMs: number) => { completed: Transfer[]; failed: Transfer[] };
  pauseTransfer: (id: string) => void;
  resumeTransfer: (id: string) => void;
  cancelTransfer: (id: string) => void;
  retryTransfer: (id: string) => void;
  clearCompleted: () => void;

  /* Sharing */
  createShare: (o: { fileId: string; person: string; contact: string; permission: SharePermission; expiresInHours?: number; oneTime: boolean; decryptGranted: boolean }) => Share | undefined;
  revokeShare: (id: string) => void;
  extendShare: (id: string, hours: number) => void;
  setSharePermission: (id: string, p: SharePermission) => void;
  markShareAccepted: (id: string) => void;
  acceptIncoming: (id: string) => void;
  declineIncoming: (id: string) => void;

  /* Business */
  inviteMember: (o: { name: string; email: string; team: string; role: MemberRole }) => void;
  updateMember: (id: string, patch: Partial<Pick<Member, "role" | "team" | "status">>) => void;
  removeMember: (id: string) => void;
  createTeam: (name: string) => boolean;
  answerDeviceRequest: (id: string, approve: boolean) => void;
  savePolicies: (p: OrgPolicies) => void;
  saveInfra: (i: Partial<Infra>) => void;
  runHealthCheck: () => void;

  /* Keys */
  rotateKey: (id: string) => void;
  setKeyRecovery: (id: string, on: boolean) => void;
  destroyKey: (id: string) => void;

  /* Vault */
  unlockVault: () => void;
  lockVault: () => void;
}

const initialSession: Session = { signedIn: false, locked: false, onboarded: false };
const MAX_ACTIVE = 3;

/**
 * Demo transfer speed: realistic-looking numbers, but scaled so a demo import
 * finishes in roughly 2–7 seconds regardless of file size.
 */
function demoSpeed(size: number, route: Transfer["route"]) {
  const seconds = Math.min(7, Math.max(2, Math.log10(Math.max(size, 1024)) - 3)) * (route === "relay" ? 1.4 : 1);
  return size / seconds;
}

function makeTransfer(file: FileItem, from: DeviceId, to: DeviceId, route: Transfer["route"], replica: Transfer["replica"], batch: string): Transfer {
  return {
    id: `t-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    fileId: file.id,
    fileName: file.name,
    size: file.size,
    from,
    to,
    progress: 0,
    speed: demoSpeed(file.size, route),
    status: "queued",
    route,
    encrypted: file.encrypted,
    startedAt: new Date().toISOString(),
    batch,
    replica: replica ? { ...replica } : undefined,
  };
}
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
        prefs: DEFAULT_PREFS,
        log,

        setPref: (key, value) => set((s) => ({ prefs: { ...s.prefs, [key]: value } })),

        emptyRecycleBin: () => {
          const bin = get().files.filter((f) => f.deletedAt);
          if (!bin.length) return 0;
          set((s) => ({ files: s.files.filter((f) => !f.deletedAt) }));
          const enc = bin.filter((f) => f.encrypted).length;
          log({ type: "file", title: "Recycle bin emptied", detail: `${bin.length} ${bin.length === 1 ? "file" : "files"} permanently deleted${enc ? ` · ${enc} ${enc === 1 ? "key" : "keys"} still retained` : ""}`, status: "warning" });
          return bin.length;
        },

        setCurrentDevice: (id) => set({ currentDeviceId: id }),
        loadScenario: (id) => set((s) => ({ ...buildScenario(id), session: s.session })),
        resetDemo: () => set((s) => ({ ...buildScenario("default"), prefs: DEFAULT_PREFS, session: { ...s.session, locked: false, vaultUnlockedAt: undefined } })),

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
          // By default keys are kept when a file is deleted; the user can opt out in Security settings.
          const keep = get().prefs.keepKeys;
          set((s) => ({ keys: s.keys.map((k) => (ids.includes(k.fileId) && k.status === "active" ? { ...k, status: keep ? "retained" : "destroyed" } : k)) }));
          log({ type: "file", title: ids.length === 1 ? "Moved to recycle bin" : `${ids.length} files moved to recycle bin`, detail: names.slice(0, 3).join(", "), status: "info", resource: names[0] });
          const retained = get().files.filter((f) => ids.includes(f.id) && f.encrypted).length;
          if (retained)
            log(get().prefs.keepKeys
              ? { type: "encryption", title: "Keys retained", detail: `${retained} encryption ${retained === 1 ? "key" : "keys"} kept on device after deletion`, status: "info" }
              : { type: "encryption", title: "Keys destroyed", detail: `${retained} encryption ${retained === 1 ? "key" : "keys"} destroyed with the deleted files`, status: "warning" });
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

        /* ---------------- Sync & transfers ---------------- */
        compareNow: () => {
          const { currentDeviceId: cur, files, devices } = get();
          const sum = compareManifests(cur, files, devices);
          const online = devices.filter((d) => d.trusted && d.status === "online" && d.id !== cur).length;
          set({ lastComparedAt: now() });
          log({
            type: "sync",
            title: "Manifests compared",
            detail: `${online} online ${online === 1 ? "device" : "devices"} · ${sum.missing.length} missing, ${sum.updated.length} newer, ${sum.conflicts.length} ${sum.conflicts.length === 1 ? "conflict" : "conflicts"}`,
            status: sum.conflicts.length ? "warning" : "success",
          });
        },

        requestImport: (fileIds) => {
          const { currentDeviceId: cur, files, devices, transfers } = get();
          const sum = compareManifests(cur, files, devices);
          const batch = uid("b");
          const busy = new Set(transfers.filter((t) => t.to === cur && ["active", "queued", "paused"].includes(t.status)).map((t) => t.fileId));
          const created: Transfer[] = [];
          let skipped = 0;
          for (const id of fileIds) {
            const d = sum.diffs.find((x) => x.file.id === id && (x.kind === "missing" || x.kind === "updated"));
            const src = d?.sources.find((s) => s.online && s.replica.version === Math.max(...d.sources.filter((o) => o.online).map((o) => o.replica.version)));
            if (!d || !src || busy.has(id)) {
              skipped++;
              continue;
            }
            const dev = devices.find((x) => x.id === src.deviceId)!;
            created.push(makeTransfer(d.file, src.deviceId, cur, dev.route === "relay" ? "relay" : "lan", src.replica, batch));
          }
          if (created.length) {
            set((s) => ({ transfers: [...created, ...s.transfers] }));
            log({ type: "sync", title: created.length === 1 ? "Import started" : `${created.length} imports started`, detail: created.map((t) => t.fileName).slice(0, 3).join(", ") + (created.length > 3 ? "…" : ""), status: "info" });
          }
          return { batch, queued: created.length, skipped };
        },

        resolveConflict: (fileId, choice) => {
          const { currentDeviceId: cur, files, devices } = get();
          const d = compareManifests(cur, files, devices).conflicts.find((x) => x.file.id === fileId);
          if (!d || !d.local || !d.source) return;
          const local = d.local;
          const src = d.source;
          const srcDev = devices.find((x) => x.id === src.deviceId)!;
          const top = Math.max(...Object.values(d.file.replicas).map((r) => r.version));
          if (choice === "local") {
            // Keep this device's copy as the newest version; other devices will see it as an update.
            mapFiles([fileId], (f) => ({ ...f, modifiedAt: now(), replicas: { ...f.replicas, [cur]: { version: top + 1, hash: local.hash, modifiedAt: now() } } }));
            log({ type: "sync", title: "Conflict resolved", detail: `${d.file.name} · kept this device's version as v${top + 1}`, status: "success", resource: d.file.name });
            return;
          }
          if (choice === "remote") {
            const t = makeTransfer(d.file, src.deviceId, cur, srcDev.route === "relay" ? "relay" : "lan", src.replica, uid("b"));
            set((s) => ({ transfers: [t, ...s.transfers] }));
            log({ type: "sync", title: "Conflict resolved", detail: `${d.file.name} · taking version from ${short(srcDev)}`, status: "info", resource: d.file.name });
            return t.batch;
          }
          // Keep both: the other device's edit becomes a separate "conflict copy" file.
          const dot = d.file.name.lastIndexOf(".");
          const copyName = dot > 0 ? `${d.file.name.slice(0, dot)} (${short(srcDev)}'s copy)${d.file.name.slice(dot)}` : `${d.file.name} (${short(srcDev)}'s copy)`;
          const copy: FileItem = { ...d.file, id: uid("f"), name: copyName, favorite: false, createdAt: now(), modifiedAt: src.replica.modifiedAt, origin: src.deviceId, replicas: { [src.deviceId]: { ...src.replica } } };
          mapFiles([fileId], (f) => ({ ...f, replicas: { ...f.replicas, [src.deviceId]: { ...local } } }));
          const t = makeTransfer(copy, src.deviceId, cur, srcDev.route === "relay" ? "relay" : "lan", src.replica, uid("b"));
          set((s) => ({ files: [copy, ...s.files], transfers: [t, ...s.transfers] }));
          log({ type: "sync", title: "Conflict resolved", detail: `${d.file.name} · kept both — ${copyName}`, status: "success", resource: copyName });
          return t.batch;
        },

        tick: (dt) => {
          const { transfers, devices } = get();
          const online = (id: string) => devices.some((d) => d.id === id && d.status === "online" && d.trusted);
          const completed: Transfer[] = [];
          const failed: Transfer[] = [];
          let slots = MAX_ACTIVE - transfers.filter((t) => t.status === "active").length;
          let changed = false;
          const next = transfers
            .slice()
            .reverse() // oldest first for fair queueing
            .map((t) => {
              if (t.status === "queued" && slots > 0 && online(t.from)) {
                slots--;
                changed = true;
                return { ...t, status: "active" as const, startedAt: now(), speed: t.speed || demoSpeed(t.size, t.route) };
              }
              if (t.status !== "active") return t;
              changed = true;
              if (!online(t.from) || !online(t.to)) {
                const f = { ...t, status: "failed" as const, speed: 0, error: "Source device went offline" };
                failed.push(f);
                return f;
              }
              const speed = t.speed || demoSpeed(t.size, t.route);
              const jitter = 0.85 + Math.random() * 0.3;
              const progress = Math.min(100, t.progress + ((speed * jitter * dt) / 1000 / t.size) * 100);
              if (progress >= 100) {
                const f = { ...t, progress: 100, status: "completed" as const, finishedAt: now() };
                completed.push(f);
                return f;
              }
              return { ...t, progress, speed };
            })
            .reverse();
          if (!changed) return { completed, failed };

          set((s) => {
            let filesNext = s.files;
            for (const t of completed) {
              if (!t.fileId) continue;
              filesNext = filesNext.map((f) => {
                const rep = t.replica ?? f.replicas[t.from];
                return f.id === t.fileId && rep ? { ...f, replicas: { ...f.replicas, [t.to]: { ...rep } } } : f;
              });
            }
            const notes: Notification[] = completed.length
              ? [{ id: uid("n"), title: completed.length === 1 ? "Import complete" : `${completed.length} imports complete`, body: completed.map((t) => t.fileName).join(", "), at: now(), read: false, tone: "success", href: "/app/files/" }]
              : [];
            return { transfers: next, files: filesNext, notifications: [...notes, ...s.notifications].slice(0, 30) };
          });
          for (const t of completed)
            log({ type: "file", title: "File imported", detail: `${t.fileName} from ${short(devices.find((d) => d.id === t.from))}${t.encrypted ? " · still encrypted" : ""}`, status: "success", resource: t.fileName, deviceId: t.to });
          for (const t of failed)
            log({ type: "sync", title: "Transfer interrupted", detail: `${t.fileName} · ${t.error}`, status: "failed", resource: t.fileName, deviceId: t.to });
          return { completed, failed };
        },

        pauseTransfer: (id) => set((s) => ({ transfers: s.transfers.map((t) => (t.id === id && (t.status === "active" || t.status === "queued") ? { ...t, status: "paused" } : t)) })),
        resumeTransfer: (id) => set((s) => ({ transfers: s.transfers.map((t) => (t.id === id && t.status === "paused" ? { ...t, status: "queued", speed: t.speed || demoSpeed(t.size, t.route) } : t)) })),
        cancelTransfer: (id) => {
          const t = get().transfers.find((x) => x.id === id);
          set((s) => ({ transfers: s.transfers.filter((x) => x.id !== id) }));
          if (t) log({ type: "sync", title: "Transfer cancelled", detail: `${t.fileName} · partial data discarded`, status: "info", resource: t.fileName });
        },
        retryTransfer: (id) =>
          set((s) => ({ transfers: s.transfers.map((t) => (t.id === id && t.status === "failed" ? { ...t, status: "queued", error: undefined, speed: demoSpeed(t.size, t.route) } : t)) })),
        clearCompleted: () => set((s) => ({ transfers: s.transfers.filter((t) => t.status !== "completed") })),

        /* ---------------- Sharing ---------------- */
        createShare: (o) => {
          const f = get().files.find((x) => x.id === o.fileId);
          if (!f) return;
          const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
          const part = () => Array.from({ length: 4 }, () => a[Math.floor(Math.random() * a.length)]).join("");
          const share: Share = {
            id: uid("s"),
            fileId: f.id,
            fileName: f.name,
            size: f.size,
            code: `SHARE-${part()}-${part()}`,
            direction: "outgoing",
            person: o.person,
            contact: o.contact,
            createdAt: now(),
            expiresAt: o.expiresInHours ? new Date(Date.now() + o.expiresInHours * 3_600_000).toISOString() : undefined,
            permission: o.permission,
            encrypted: f.encrypted,
            decryptGranted: f.encrypted && o.decryptGranted,
            oneTime: o.oneTime,
            status: "pending",
          };
          set((s) => ({ shares: [share, ...s.shares] }));
          log({ type: "share", title: "Share invitation created", detail: `${f.name} → ${o.person} · ${o.permission}${o.oneTime ? " · one-time" : ""}${share.decryptGranted ? " · decryption granted" : ""}`, status: "success", resource: f.name });
          return share;
        },
        revokeShare: (id) => {
          const sh = get().shares.find((x) => x.id === id);
          set((s) => ({ shares: s.shares.map((x) => (x.id === id ? { ...x, status: "revoked" as const } : x)) }));
          log({ type: "share", title: "Access revoked", detail: `${sh?.fileName} · ${sh?.person} can no longer open the tunnel`, status: "warning", resource: sh?.fileName });
        },
        extendShare: (id, hours) => {
          set((s) => ({
            shares: s.shares.map((x) => {
              if (x.id !== id) return x;
              const base = Math.max(Date.now(), x.expiresAt ? new Date(x.expiresAt).getTime() : Date.now());
              return { ...x, expiresAt: new Date(base + hours * 3_600_000).toISOString(), status: x.status === "expired" ? ("active" as const) : x.status };
            }),
          }));
          const sh = get().shares.find((x) => x.id === id);
          log({ type: "share", title: "Expiry extended", detail: `${sh?.fileName} · +${hours < 48 ? `${hours}h` : `${hours / 24} days`}`, status: "info", resource: sh?.fileName });
        },
        setSharePermission: (id, p) => {
          set((s) => ({ shares: s.shares.map((x) => (x.id === id ? { ...x, permission: p } : x)) }));
          const sh = get().shares.find((x) => x.id === id);
          log({ type: "share", title: "Permission changed", detail: `${sh?.fileName} · ${sh?.person} can now ${p}`, status: "info", resource: sh?.fileName });
        },
        markShareAccepted: (id) => {
          const sh = get().shares.find((x) => x.id === id);
          set((s) => ({ shares: s.shares.map((x) => (x.id === id ? { ...x, status: "active" as const } : x)) }));
          log({ type: "share", title: "Recipient connected", detail: `${sh?.person} completed the two-way handshake for ${sh?.fileName}`, status: "success", resource: sh?.fileName });
        },
        acceptIncoming: (id) => {
          const sh = get().shares.find((x) => x.id === id);
          if (!sh) return;
          const dev = get().currentDeviceId;
          const fid = uid("f");
          const file: FileItem = {
            id: fid,
            name: sh.fileName,
            size: sh.size ?? 2 * 1024 ** 2,
            folder: "Shared with me",
            createdAt: now(),
            modifiedAt: now(),
            encrypted: sh.encrypted,
            favorite: false,
            origin: dev,
            replicas: { [dev]: { version: 1, hash: hash(), modifiedAt: now() } },
          };
          let key: KeyRecord | undefined;
          if (sh.encrypted && sh.decryptGranted) {
            key = newKey(file, dev);
            file.keyId = key.id;
          }
          set((s) => ({
            shares: s.shares.map((x) => (x.id === id ? { ...x, status: "active" as const, fileId: fid } : x)),
            files: sh.permission === "upload" ? s.files : [file, ...s.files],
            keys: key && sh.permission !== "upload" ? [key, ...s.keys] : s.keys,
            folders: s.folders.includes("Shared with me") ? s.folders : [...s.folders, "Shared with me"].sort(),
          }));
          log({ type: "share", title: "Share accepted", detail: `${sh.fileName} from ${sh.person}${sh.permission === "upload" ? " · you can upload to it" : " · saved to Shared with me"}`, status: "success", resource: sh.fileName });
        },
        declineIncoming: (id) => {
          const sh = get().shares.find((x) => x.id === id);
          set((s) => ({ shares: s.shares.map((x) => (x.id === id ? { ...x, status: "revoked" as const } : x)) }));
          log({ type: "share", title: "Share declined", detail: `${sh?.fileName} from ${sh?.person}`, status: "info", resource: sh?.fileName });
        },

        /* ---------------- Business ---------------- */
        inviteMember: ({ name, email, team, role }) => {
          const m: Member = { id: uid("m"), name, email, team, role, devices: 0, status: "invited", lastActive: now() };
          set((s) => ({ members: [...s.members, m] }));
          log({ type: "security", title: "Member invited", detail: `${name} (${email}) · ${team} · ${role}`, status: "info" });
        },
        updateMember: (id, patch) => {
          const m = get().members.find((x) => x.id === id);
          set((s) => ({ members: s.members.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
          const what = patch.role ? `role → ${patch.role}` : patch.team ? `team → ${patch.team}` : patch.status === "suspended" ? "access suspended" : patch.status === "active" ? "access restored" : "updated";
          log({ type: "security", title: "Member updated", detail: `${m?.name} · ${what}`, status: patch.status === "suspended" ? "warning" : "info" });
        },
        removeMember: (id) => {
          const m = get().members.find((x) => x.id === id);
          set((s) => ({ members: s.members.filter((x) => x.id !== id), org: { ...s.org, requests: s.org.requests.filter((r) => r.memberId !== id) } }));
          log({ type: "security", title: "Member removed", detail: `${m?.name} · their devices can no longer join org sessions`, status: "warning" });
        },
        createTeam: (name) => {
          const n = name.trim();
          if (!n || get().org.teams.some((t) => t.toLowerCase() === n.toLowerCase())) return false;
          set((s) => ({ org: { ...s.org, teams: [...s.org.teams, n].sort() } }));
          log({ type: "security", title: "Team created", detail: n, status: "info" });
          return true;
        },
        answerDeviceRequest: (id, approve) => {
          const r = get().org.requests.find((x) => x.id === id);
          if (!r) return;
          set((s) => ({
            org: { ...s.org, requests: s.org.requests.filter((x) => x.id !== id) },
            members: approve ? s.members.map((m) => (m.id === r.memberId ? { ...m, devices: m.devices + 1 } : m)) : s.members,
          }));
          const m = get().members.find((x) => x.id === r.memberId);
          log({ type: "device", title: approve ? "Member device approved" : "Member device rejected", detail: `${r.device} · ${m?.name}`, status: approve ? "success" : "warning" });
        },
        savePolicies: (p) => {
          set((s) => ({ org: { ...s.org, policies: p } }));
          log({ type: "security", title: "Organization policies updated", detail: "Signed policy pushed to member devices on next connection", status: "success" });
        },
        saveInfra: (i) => {
          set((s) => ({ org: { ...s.org, infra: { ...s.org.infra, ...i } } }));
          log({ type: "security", title: "Deployment settings saved", detail: `${(i.mode ?? get().org.infra.mode) === "self-hosted" ? "Self-hosted" : "SecureSync-managed"} coordinator · ${get().org.infra.relays.filter((r) => r.enabled).length} relays enabled`, status: "success" });
        },
        runHealthCheck: () => {
          set((s) => ({
            org: {
              ...s.org,
              infra: {
                ...s.org.infra,
                lastCheck: now(),
                relays: s.org.infra.relays.map((r) => ({ ...r, latency: Math.max(20, Math.round(r.latency * (0.85 + Math.random() * 0.3))) })),
              },
            },
          }));
        },

        /* ---------------- Keys ---------------- */
        rotateKey: (id) => {
          const k = get().keys.find((x) => x.id === id);
          if (!k || k.status === "destroyed") return;
          const next: KeyRecord = { ...k, id: uid("k"), version: k.version + 1, status: k.status === "retained" ? "retained" : "active", createdAt: now(), lastUsedAt: now() };
          set((s) => ({
            keys: [next, ...s.keys.map((x) => (x.id === id ? { ...x, status: "rotated" as const } : x))],
            files: s.files.map((f) => (f.keyId === id ? { ...f, keyId: next.id } : f)),
          }));
          log({ type: "encryption", title: "Key rotated", detail: `${k.fileName} re-encrypted with key v${next.version} · old key retired`, status: "success", resource: k.fileName, deviceId: k.deviceId });
        },

        setKeyRecovery: (id, on) => {
          const k = get().keys.find((x) => x.id === id);
          set((s) => ({ keys: s.keys.map((x) => (x.id === id ? { ...x, recovery: on } : x)) }));
          log({ type: "encryption", title: on ? "Recovery enabled" : "Recovery disabled", detail: `${k?.fileName} · ${on ? "included in your encrypted recovery kit" : "removed from recovery kit"}`, status: "info", resource: k?.fileName });
        },

        destroyKey: (id) => {
          const k = get().keys.find((x) => x.id === id);
          if (!k) return;
          set((s) => ({ keys: s.keys.map((x) => (x.id === id ? { ...x, status: "destroyed" as const, recovery: false } : x)) }));
          log({ type: "security", title: "Key permanently destroyed", detail: `${k.fileName} · any remaining encrypted copies are now unrecoverable`, status: "warning", resource: k.fileName, deviceId: k.deviceId });
        },

        /* ---------------- Vault ---------------- */
        unlockVault: () => {
          set((s) => ({ session: { ...s.session, vaultUnlockedAt: now() } }));
          log({ type: "security", title: "Vault unlocked", detail: "Fingerprint verified · auto-locks in 5 minutes", status: "success" });
        },
        lockVault: () => {
          set((s) => ({ session: { ...s.session, vaultUnlockedAt: undefined } }));
          log({ type: "security", title: "Vault locked", detail: "Decrypted previews cleared from memory", status: "info" });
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
export const VAULT_TIMEOUT = 5 * 60_000;

export const useCurrentDevice = () => useDemo((s) => s.devices.find((d) => d.id === s.currentDeviceId) ?? s.devices[0]);
/** Display name / email / initials from saved preferences. */
export const useProfile = () => {
  const name = useDemo((s) => s.prefs.displayName);
  const email = useDemo((s) => s.prefs.email);
  const initials = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return { name, email, initials };
};

export const useDevice = (id?: DeviceId) => useDemo((s) => s.devices.find((d) => d.id === id));
