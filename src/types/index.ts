/**
 * Domain model for the SecureSync prototype.
 * Everything lives in the browser (localStorage) — there is no server.
 * The shapes are intentionally close to what a native engine would expose,
 * so the UI can later be wired to the real local-first sync core.
 */

export type DeviceId = string;

export type DeviceKind = "laptop" | "phone" | "tablet" | "desktop";
export type DevicePlatform = "macOS" | "Android" | "Windows" | "iPadOS" | "iOS" | "Linux";
export type DeviceStatus = "online" | "offline";
/** How this device is currently reachable from the current device. */
export type NetworkRoute = "lan" | "direct" | "relay" | "none";

export interface Device {
  id: DeviceId;
  name: string;
  model: string;
  kind: DeviceKind;
  platform: DevicePlatform;
  status: DeviceStatus;
  trusted: boolean;
  route: NetworkRoute;
  lastSeen: string; // ISO
  pairedAt: string; // ISO
  ip: string; // demo value only
  storageUsed: number; // bytes used by SecureSync private storage
  storageTotal: number; // device capacity
  fingerprint: string; // short demo identity fingerprint
}

/** A nearby device discovered on the LAN that has not been paired yet. */
export interface NearbyDevice {
  id: string;
  name: string;
  kind: DeviceKind;
  platform: DevicePlatform;
  ip: string;
  signal: number; // 0..100
}

/** A copy of a file held by one device. */
export interface Replica {
  version: number;
  hash: string; // short content hash (demo)
  modifiedAt: string; // ISO
}

export interface FileItem {
  id: string;
  name: string;
  size: number; // bytes
  folder: string;
  createdAt: string;
  modifiedAt: string;
  encrypted: boolean;
  keyId?: string;
  favorite: boolean;
  /** Which devices hold this file and at what version. Absence = not stored there. */
  replicas: Record<DeviceId, Replica>;
  /** Soft-deleted into the recycle bin (on all devices). */
  deletedAt?: string;
  /** Device the file was first added from. */
  origin: DeviceId;
}

export type KeyStatus = "active" | "retained" | "rotated" | "destroyed";

export interface KeyRecord {
  id: string;
  fileId: string;
  fileName: string;
  createdAt: string;
  version: number;
  status: KeyStatus;
  /** Keys never leave the device that generated them. */
  deviceId: DeviceId;
  algorithm: string;
  recovery: boolean;
  lastUsedAt?: string;
}

export type TransferStatus = "active" | "paused" | "queued" | "completed" | "failed";

export interface Transfer {
  id: string;
  fileId?: string;
  fileName: string;
  size: number;
  from: DeviceId;
  to: DeviceId;
  progress: number; // 0..100
  speed: number; // bytes/sec
  status: TransferStatus;
  route: Exclude<NetworkRoute, "none">;
  encrypted: boolean;
  startedAt: string;
  finishedAt?: string;
  /** Imports started together (one "Import selected" click). */
  batch?: string;
  /** The source copy being pulled — applied to the destination on completion. */
  replica?: Replica;
  error?: string;
}

export type SharePermission = "view" | "download" | "upload";
export type ShareStatus = "active" | "pending" | "expired" | "revoked";

export interface Share {
  id: string;
  fileId?: string;
  fileName: string;
  size?: number;
  /** Single-use invitation code the recipient enters (demo value). */
  code?: string;
  direction: "outgoing" | "incoming";
  person: string;
  contact: string;
  createdAt: string;
  expiresAt?: string;
  permission: SharePermission;
  encrypted: boolean;
  /** Recipient was explicitly authorized to decrypt. */
  decryptGranted: boolean;
  oneTime: boolean;
  status: ShareStatus;
}

export type ActivityType = "file" | "device" | "encryption" | "sync" | "share" | "security";
export type ActivityStatus = "success" | "warning" | "failed" | "info";

export interface ActivityEvent {
  id: string;
  type: ActivityType;
  title: string;
  detail: string;
  deviceId: DeviceId;
  resource?: string;
  at: string;
  status: ActivityStatus;
}

export type MemberRole = "Owner" | "Admin" | "Member" | "Viewer";

export interface Member {
  id: string;
  name: string;
  email: string;
  team: string;
  role: MemberRole;
  devices: number;
  status: "active" | "invited" | "suspended";
  lastActive: string;
}

export interface DeviceRequest {
  id: string;
  memberId: string;
  device: string;
  platform: DevicePlatform;
  at: string;
}

export interface OrgPolicies {
  encryptSensitive: boolean;
  encryptAll: boolean;
  minUnlock: "PIN" | "Biometric + PIN" | "Biometric + password";
  approveDevices: boolean;
  remoteAccess: boolean;
  revokeInactive: "30 days" | "90 days" | "Never";
  internalOnly: boolean;
  inviteExpiry: "1 hour" | "24 hours" | "7 days";
  externalDecrypt: boolean;
  recoveryKit: boolean;
  auditRetention: "90 days" | "1 year" | "3 years";
}

export interface Infra {
  mode: "managed" | "self-hosted";
  coordinatorUrl: string;
  relays: { id: string; name: string; region: string; enabled: boolean; uptime: number; latency: number }[];
  lastCheck: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  tone: "success" | "info" | "warning" | "danger";
  href?: string;
}

export type ScenarioId = "default" | "synced" | "encrypted" | "offline" | "relay" | "fresh";

export interface Scenario {
  id: ScenarioId;
  name: string;
  description: string;
}
