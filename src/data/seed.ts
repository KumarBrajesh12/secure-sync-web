import type {
  ActivityEvent,
  DeviceRequest,
  Infra,
  OrgPolicies,
  Device,
  FileItem,
  KeyRecord,
  Member,
  NearbyDevice,
  Notification,
  Replica,
  Share,
  Transfer,
} from "@/types";

/* ------------------------------------------------------------------ */
/* Time helpers — all demo timestamps are relative to "now".           */
/* ------------------------------------------------------------------ */
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
export const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const ahead = (ms: number) => new Date(Date.now() + ms).toISOString();

const KB = 1024;
const MB = 1024 * KB;
const GB = 1024 * MB;

export const USER = {
  name: "Alex Morgan",
  email: "alex@morgan.studio",
  initials: "AM",
  plan: "Personal · Business trial",
  org: "Morgan Studio",
};

/* ------------------------------------------------------------------ */
/* Devices                                                             */
/* ------------------------------------------------------------------ */
export const seedDevices = (): Device[] => [
  {
    id: "mac",
    name: "Alex's MacBook Pro",
    model: 'MacBook Pro 14" · M3',
    kind: "laptop",
    platform: "macOS",
    status: "online",
    trusted: true,
    route: "lan",
    lastSeen: ago(0),
    pairedAt: ago(142 * DAY),
    ip: "192.168.1.24",
    storageUsed: 14.2 * GB,
    storageTotal: 512 * GB,
    fingerprint: "7F3A · 91C2 · 4E8D",
  },
  {
    id: "android",
    name: "Alex's Android Phone",
    model: "Pixel 9 Pro",
    kind: "phone",
    platform: "Android",
    status: "online",
    trusted: true,
    route: "lan",
    lastSeen: ago(2 * MIN),
    pairedAt: ago(120 * DAY),
    ip: "192.168.1.31",
    storageUsed: 6.8 * GB,
    storageTotal: 256 * GB,
    fingerprint: "B21E · 0C7A · D953",
  },
  {
    id: "windows",
    name: "Alex's Windows Laptop",
    model: "ThinkPad X1 Carbon",
    kind: "laptop",
    platform: "Windows",
    status: "online",
    trusted: true,
    route: "relay",
    lastSeen: ago(6 * MIN),
    pairedAt: ago(98 * DAY),
    ip: "10.0.4.17",
    storageUsed: 11.9 * GB,
    storageTotal: 1024 * GB,
    fingerprint: "4C90 · E1F7 · 28AB",
  },
  {
    id: "ipad",
    name: "Alex's iPad",
    model: 'iPad Air 11"',
    kind: "tablet",
    platform: "iPadOS",
    status: "offline",
    trusted: true,
    route: "none",
    lastSeen: ago(2 * HOUR + 14 * MIN),
    pairedAt: ago(64 * DAY),
    ip: "192.168.1.40",
    storageUsed: 4.3 * GB,
    storageTotal: 128 * GB,
    fingerprint: "E67D · 3B15 · 9AF0",
  },
];

export const seedNearby = (): NearbyDevice[] => [
  { id: "nb-1", name: "Alex's iPad Pro", kind: "tablet", platform: "iPadOS", ip: "192.168.1.52", signal: 92 },
  { id: "nb-2", name: "Living Room PC", kind: "desktop", platform: "Windows", ip: "192.168.1.18", signal: 74 },
  { id: "nb-3", name: "Sam's Galaxy S24", kind: "phone", platform: "Android", ip: "192.168.1.66", signal: 48 },
];

/* ------------------------------------------------------------------ */
/* Files                                                               */
/* ------------------------------------------------------------------ */
const r = (version: number, hash: string, msAgo: number): Replica => ({ version, hash, modifiedAt: ago(msAgo) });

type FileSeed = Omit<FileItem, "createdAt" | "modifiedAt" | "favorite"> & {
  createdAgo: number;
  favorite?: boolean;
};

const files: FileSeed[] = [
  {
    id: "f-01", name: "Project Proposal.pdf", size: 2.4 * MB, folder: "Work", encrypted: false, origin: "mac", createdAgo: 21 * DAY, favorite: true,
    replicas: { mac: r(3, "a91f", 3 * HOUR), windows: r(3, "a91f", 3 * HOUR), ipad: r(3, "a91f", 3 * HOUR) },
  },
  {
    id: "f-02", name: "Financial Report.xlsx", size: 1.8 * MB, folder: "Finance", encrypted: true, keyId: "k-02", origin: "mac", createdAgo: 40 * DAY, favorite: true,
    replicas: { mac: r(2, "c3d0", 1 * DAY), android: r(2, "c3d0", 1 * DAY), windows: r(2, "c3d0", 1 * DAY), ipad: r(2, "c3d0", 1 * DAY) },
  },
  {
    id: "f-03", name: "Product Demo.mp4", size: 248 * MB, folder: "Media", encrypted: false, origin: "mac", createdAgo: 12 * DAY,
    replicas: { mac: r(1, "77be", 12 * DAY), windows: r(1, "77be", 12 * DAY) },
  },
  {
    id: "f-04", name: "Architecture Diagram.png", size: 3.1 * MB, folder: "Design", encrypted: false, origin: "mac", createdAgo: 9 * DAY,
    replicas: { mac: r(2, "5e21", 5 * HOUR), windows: r(2, "5e21", 5 * HOUR) },
  },
  {
    id: "f-05", name: "Design System.fig", size: 18.6 * MB, folder: "Design", encrypted: false, origin: "mac", createdAgo: 30 * DAY, favorite: true,
    replicas: { mac: r(4, "e0aa", 2 * DAY), ipad: r(4, "e0aa", 2 * DAY) },
  },
  {
    id: "f-06", name: "Backup Archive.zip", size: 1.2 * GB, folder: "Backups", encrypted: true, keyId: "k-06", origin: "mac", createdAgo: 6 * DAY,
    replicas: { mac: r(1, "0b4c", 6 * DAY), windows: r(1, "0b4c", 6 * DAY) },
  },
  {
    id: "f-07", name: "Meeting Recording.mp3", size: 42 * MB, folder: "Meetings", encrypted: false, origin: "android", createdAgo: 2 * DAY,
    replicas: { mac: r(1, "9d13", 2 * DAY), android: r(1, "9d13", 2 * DAY), windows: r(1, "9d13", 2 * DAY), ipad: r(1, "9d13", 2 * DAY) },
  },
  {
    id: "f-08", name: "Database Export.sql", size: 86 * MB, folder: "Engineering", encrypted: false, origin: "windows", createdAgo: 15 * DAY,
    // Same version number, different content on two devices → conflict.
    replicas: { mac: r(5, "41fa", 4 * HOUR), windows: r(5, "8c07", 50 * MIN), android: r(4, "2d6e", 3 * DAY) },
  },
  {
    id: "f-09", name: "Personal Documents.pdf", size: 5.6 * MB, folder: "Personal", encrypted: true, keyId: "k-09", origin: "mac", createdAgo: 70 * DAY,
    replicas: { mac: r(1, "f2c8", 70 * DAY), android: r(1, "f2c8", 70 * DAY), windows: r(1, "f2c8", 70 * DAY), ipad: r(1, "f2c8", 70 * DAY) },
  },
  {
    id: "f-10", name: "Company Presentation.pptx", size: 12.4 * MB, folder: "Work", encrypted: false, origin: "mac", createdAgo: 18 * DAY,
    // Windows has a newer version than the Mac.
    replicas: { mac: r(3, "6a90", 2 * DAY), windows: r(4, "b7e1", 35 * MIN), android: r(4, "b7e1", 30 * MIN) },
  },
  {
    id: "f-11", name: "Passport Scan.jpg", size: 2.2 * MB, folder: "Personal", encrypted: true, keyId: "k-11", origin: "android", createdAgo: 55 * DAY,
    replicas: { android: r(1, "d4e9", 55 * DAY), mac: r(1, "d4e9", 55 * DAY) },
  },
  {
    id: "f-12", name: "Trip Photos 2026.zip", size: 640 * MB, folder: "Photos", encrypted: false, origin: "android", createdAgo: 40 * MIN,
    replicas: { android: r(1, "1c55", 40 * MIN) },
  },
  {
    id: "f-13", name: "Voice Note – Ideas.mp3", size: 4.1 * MB, folder: "Notes", encrypted: false, origin: "android", createdAgo: 18 * MIN,
    replicas: { android: r(1, "aa02", 18 * MIN) },
  },
  {
    id: "f-14", name: "Whiteboard Sketch.heic", size: 3.8 * MB, folder: "Photos", encrypted: false, origin: "android", createdAgo: 1 * DAY,
    replicas: { android: r(1, "39b7", 1 * DAY), ipad: r(1, "39b7", 1 * DAY) },
  },
  {
    id: "f-15", name: "Tax Return 2025.pdf", size: 1.1 * MB, folder: "Finance", encrypted: true, keyId: "k-15", origin: "mac", createdAgo: 80 * DAY,
    replicas: { mac: r(1, "5f60", 80 * DAY), windows: r(1, "5f60", 80 * DAY) },
  },
  {
    id: "f-16", name: "Client Contract.docx", size: 420 * KB, folder: "Legal", encrypted: true, keyId: "k-16", origin: "windows", createdAgo: 11 * DAY,
    replicas: { mac: r(2, "ce31", 4 * DAY), windows: r(2, "ce31", 4 * DAY), android: r(2, "ce31", 4 * DAY) },
  },
  {
    id: "f-17", name: "API Keys Backup.json", size: 12 * KB, folder: "Engineering", encrypted: true, keyId: "k-17", origin: "mac", createdAgo: 25 * DAY,
    replicas: { mac: r(1, "7aa4", 25 * DAY) },
  },
  {
    id: "f-18", name: "Brand Logo.svg", size: 64 * KB, folder: "Design", encrypted: false, origin: "mac", createdAgo: 33 * DAY,
    replicas: { mac: r(1, "0e9f", 33 * DAY), ipad: r(1, "0e9f", 33 * DAY), windows: r(1, "0e9f", 33 * DAY) },
  },
  {
    id: "f-19", name: "Team Budget.csv", size: 210 * KB, folder: "Finance", encrypted: false, origin: "windows", createdAgo: 8 * DAY,
    replicas: { mac: r(2, "8b3d", 3 * DAY), windows: r(2, "8b3d", 3 * DAY), android: r(2, "8b3d", 3 * DAY) },
  },
  {
    id: "f-20", name: "Field App Build.apk", size: 58 * MB, folder: "Engineering", encrypted: false, origin: "windows", createdAgo: 4 * DAY,
    replicas: { android: r(1, "e5c1", 4 * DAY), windows: r(1, "e5c1", 4 * DAY) },
  },
  {
    id: "f-21", name: "Installer Setup.exe", size: 96 * MB, folder: "Engineering", encrypted: false, origin: "windows", createdAgo: 7 * DAY,
    replicas: { windows: r(1, "2290", 7 * DAY) },
  },
  {
    id: "f-22", name: "Research Notes.txt", size: 38 * KB, folder: "Notes", encrypted: false, origin: "ipad", createdAgo: 14 * DAY,
    replicas: { mac: r(6, "b0d8", 6 * HOUR), android: r(6, "b0d8", 6 * HOUR), windows: r(6, "b0d8", 6 * HOUR), ipad: r(6, "b0d8", 6 * HOUR) },
  },
  {
    id: "f-23", name: "Sprint Retro.docx", size: 260 * KB, folder: "Work", encrypted: false, origin: "ipad", createdAgo: 5 * DAY,
    replicas: { mac: r(1, "44c2", 5 * DAY), ipad: r(1, "44c2", 5 * DAY) },
  },
  {
    id: "f-24", name: "Wedding Video.mov", size: 2.1 * GB, folder: "Personal", encrypted: false, origin: "ipad", createdAgo: 3 * DAY,
    // Only on the iPad, which is offline → "source offline" state.
    replicas: { ipad: r(1, "fe17", 3 * DAY) },
  },
  {
    id: "f-25", name: "Old Invoice #1042.pdf", size: 310 * KB, folder: "Finance", encrypted: true, keyId: "k-25", origin: "mac", createdAgo: 120 * DAY,
    replicas: { mac: r(1, "93ad", 120 * DAY) },
  },
];

export const seedFiles = (): FileItem[] =>
  files.map(({ createdAgo, favorite, ...f }) => {
    const latest = Object.values(f.replicas).reduce((a, b) => (a.modifiedAt > b.modifiedAt ? a : b));
    const item: FileItem = { ...f, favorite: !!favorite, createdAt: ago(createdAgo), modifiedAt: latest.modifiedAt };
    // The invoice was deleted 9 days ago — its key is intentionally retained.
    if (f.id === "f-25") item.deletedAt = ago(9 * DAY);
    return item;
  });

/* ------------------------------------------------------------------ */
/* Keys — generated and kept on the device that encrypted the file.    */
/* ------------------------------------------------------------------ */
export const seedKeys = (): KeyRecord[] => [
  { id: "k-02", fileId: "f-02", fileName: "Financial Report.xlsx", createdAt: ago(40 * DAY), version: 2, status: "active", deviceId: "mac", algorithm: "AES-256-GCM", recovery: true, lastUsedAt: ago(1 * DAY) },
  { id: "k-06", fileId: "f-06", fileName: "Backup Archive.zip", createdAt: ago(6 * DAY), version: 1, status: "active", deviceId: "mac", algorithm: "XChaCha20-Poly1305", recovery: true, lastUsedAt: ago(6 * DAY) },
  { id: "k-09", fileId: "f-09", fileName: "Personal Documents.pdf", createdAt: ago(70 * DAY), version: 1, status: "active", deviceId: "mac", algorithm: "AES-256-GCM", recovery: false, lastUsedAt: ago(12 * DAY) },
  { id: "k-11", fileId: "f-11", fileName: "Passport Scan.jpg", createdAt: ago(55 * DAY), version: 1, status: "active", deviceId: "android", algorithm: "AES-256-GCM", recovery: true, lastUsedAt: ago(20 * DAY) },
  { id: "k-15", fileId: "f-15", fileName: "Tax Return 2025.pdf", createdAt: ago(80 * DAY), version: 3, status: "active", deviceId: "mac", algorithm: "AES-256-GCM", recovery: true, lastUsedAt: ago(30 * DAY) },
  { id: "k-16", fileId: "f-16", fileName: "Client Contract.docx", createdAt: ago(11 * DAY), version: 2, status: "active", deviceId: "windows", algorithm: "AES-256-GCM", recovery: false, lastUsedAt: ago(4 * DAY) },
  { id: "k-17", fileId: "f-17", fileName: "API Keys Backup.json", createdAt: ago(25 * DAY), version: 1, status: "active", deviceId: "mac", algorithm: "XChaCha20-Poly1305", recovery: false },
  { id: "k-25", fileId: "f-25", fileName: "Old Invoice #1042.pdf", createdAt: ago(120 * DAY), version: 1, status: "retained", deviceId: "mac", algorithm: "AES-256-GCM", recovery: true, lastUsedAt: ago(9 * DAY) },
  { id: "k-31", fileId: "f-x31", fileName: "Medical Records 2024.pdf", createdAt: ago(210 * DAY), version: 2, status: "rotated", deviceId: "mac", algorithm: "AES-256-GCM", recovery: true, lastUsedAt: ago(90 * DAY) },
];

/* ------------------------------------------------------------------ */
/* Transfers                                                           */
/* ------------------------------------------------------------------ */
export const seedTransfers = (): Transfer[] => [
  { id: "t-1", fileId: "f-03", fileName: "Product Demo.mp4", size: 248 * MB, from: "mac", to: "windows", progress: 62, speed: 18.4 * MB, status: "active", route: "relay", encrypted: false, startedAt: ago(1 * MIN) },
  { id: "t-2", fileId: "f-12", fileName: "Trip Photos 2026.zip", size: 640 * MB, from: "android", to: "mac", progress: 18, speed: 42.6 * MB, status: "active", route: "lan", encrypted: false, startedAt: ago(30 * 1000) },
  { id: "t-3", fileId: "f-06", fileName: "Backup Archive.zip", size: 1.2 * GB, from: "mac", to: "android", progress: 0, speed: 0, status: "queued", route: "lan", encrypted: true, startedAt: ago(0) },
  { id: "t-4", fileId: "f-05", fileName: "Design System.fig", size: 18.6 * MB, from: "mac", to: "windows", progress: 34, speed: 0, status: "paused", route: "relay", encrypted: false, startedAt: ago(12 * MIN) },
  { id: "t-5", fileId: "f-07", fileName: "Meeting Recording.mp3", size: 42 * MB, from: "android", to: "mac", progress: 100, speed: 38 * MB, status: "completed", route: "lan", encrypted: false, startedAt: ago(2 * DAY), finishedAt: ago(2 * DAY - 2000) },
  { id: "t-6", fileId: "f-16", fileName: "Client Contract.docx", size: 420 * KB, from: "windows", to: "android", progress: 100, speed: 2.1 * MB, status: "completed", route: "relay", encrypted: true, startedAt: ago(4 * DAY), finishedAt: ago(4 * DAY - 400) },
  { id: "t-7", fileId: "f-24", fileName: "Wedding Video.mov", size: 2.1 * GB, from: "ipad", to: "mac", progress: 41, speed: 0, status: "failed", route: "lan", encrypted: false, startedAt: ago(2 * HOUR + 20 * MIN) },
];

/* ------------------------------------------------------------------ */
/* Sharing                                                             */
/* ------------------------------------------------------------------ */
export const seedShares = (): Share[] => [
  { id: "s-1", fileName: "Project Proposal.pdf", direction: "outgoing", person: "Priya Shah", contact: "priya@northwind.io", createdAt: ago(2 * DAY), expiresAt: ahead(5 * DAY), permission: "download", encrypted: false, decryptGranted: false, oneTime: false, status: "active" },
  { id: "s-2", fileName: "Financial Report.xlsx", direction: "outgoing", person: "Daniel Kim", contact: "daniel@morgan.studio", createdAt: ago(6 * HOUR), expiresAt: ahead(1 * DAY), permission: "view", encrypted: true, decryptGranted: true, oneTime: true, status: "pending" },
  { id: "s-3", fileName: "Design System.fig", direction: "outgoing", person: "Lena Fischer", contact: "lena@studio.de", createdAt: ago(20 * DAY), expiresAt: ago(6 * DAY), permission: "download", encrypted: false, decryptGranted: false, oneTime: false, status: "expired" },
  { id: "s-4", fileName: "Client Contract.docx", direction: "outgoing", person: "Marcus Lee", contact: "marcus@lee-legal.com", createdAt: ago(9 * DAY), permission: "view", encrypted: true, decryptGranted: false, oneTime: false, status: "revoked" },
  { id: "s-5", fileName: "Q3 Brand Assets.zip", direction: "incoming", person: "Priya Shah", contact: "priya@northwind.io", createdAt: ago(3 * HOUR), expiresAt: ahead(3 * DAY), permission: "download", encrypted: true, decryptGranted: true, oneTime: false, status: "active" },
  { id: "s-6", fileName: "Onboarding Checklist.docx", direction: "incoming", person: "Daniel Kim", contact: "daniel@morgan.studio", createdAt: ago(1 * DAY), permission: "upload", encrypted: false, decryptGranted: false, oneTime: false, status: "pending" },
];

/* ------------------------------------------------------------------ */
/* Activity                                                            */
/* ------------------------------------------------------------------ */
export const seedActivity = (): ActivityEvent[] => [
  { id: "a-1", type: "sync", title: "Synchronization completed", detail: "Compared manifests with 2 devices · 3 differences found", deviceId: "mac", at: ago(2 * MIN), status: "success" },
  { id: "a-2", type: "file", title: "File added", detail: "Voice Note – Ideas.mp3 added to private storage", deviceId: "android", resource: "Voice Note – Ideas.mp3", at: ago(18 * MIN), status: "info" },
  { id: "a-3", type: "device", title: "Device connected", detail: "Alex's Windows Laptop connected via encrypted relay", deviceId: "windows", at: ago(26 * MIN), status: "success" },
  { id: "a-4", type: "file", title: "New version detected", detail: "Company Presentation.pptx v4 on Windows Laptop", deviceId: "windows", resource: "Company Presentation.pptx", at: ago(35 * MIN), status: "warning" },
  { id: "a-5", type: "sync", title: "Version conflict", detail: "Database Export.sql changed on two devices", deviceId: "windows", resource: "Database Export.sql", at: ago(50 * MIN), status: "warning" },
  { id: "a-6", type: "device", title: "Device went offline", detail: "Alex's iPad has not been seen on the network", deviceId: "ipad", at: ago(2 * HOUR + 14 * MIN), status: "info" },
  { id: "a-7", type: "share", title: "Share invitation created", detail: "Financial Report.xlsx shared with Daniel Kim · one-time view", deviceId: "mac", resource: "Financial Report.xlsx", at: ago(6 * HOUR), status: "success" },
  { id: "a-8", type: "encryption", title: "File encrypted", detail: "Backup Archive.zip encrypted with a new local key", deviceId: "mac", resource: "Backup Archive.zip", at: ago(6 * DAY), status: "success" },
  { id: "a-9", type: "security", title: "Failed unlock attempt", detail: "Fingerprint not recognised · fell back to PIN", deviceId: "android", at: ago(1 * DAY + 3 * HOUR), status: "failed" },
  { id: "a-10", type: "encryption", title: "Key retained after deletion", detail: "Old Invoice #1042.pdf deleted · key k-25 kept on this device", deviceId: "mac", resource: "Old Invoice #1042.pdf", at: ago(9 * DAY), status: "info" },
  { id: "a-11", type: "security", title: "Tunnel handshake verified", detail: "Mutual authentication with Windows Laptop", deviceId: "windows", at: ago(26 * MIN), status: "success" },
  { id: "a-12", type: "device", title: "Pairing request rejected", detail: "Unknown device 'Galaxy-Tab' was not approved", deviceId: "mac", at: ago(12 * DAY), status: "warning" },
];

/* ------------------------------------------------------------------ */
/* Business                                                            */
/* ------------------------------------------------------------------ */
export const seedMembers = (): Member[] => [
  { id: "m-1", name: "Alex Morgan", email: "alex@morgan.studio", team: "Leadership", role: "Owner", devices: 4, status: "active", lastActive: ago(1 * MIN) },
  { id: "m-2", name: "Daniel Kim", email: "daniel@morgan.studio", team: "Finance", role: "Admin", devices: 3, status: "active", lastActive: ago(40 * MIN) },
  { id: "m-3", name: "Priya Shah", email: "priya@morgan.studio", team: "Design", role: "Member", devices: 2, status: "active", lastActive: ago(3 * HOUR) },
  { id: "m-4", name: "Lena Fischer", email: "lena@morgan.studio", team: "Design", role: "Member", devices: 2, status: "active", lastActive: ago(1 * DAY) },
  { id: "m-5", name: "Marcus Lee", email: "marcus@morgan.studio", team: "Legal", role: "Viewer", devices: 1, status: "suspended", lastActive: ago(18 * DAY) },
  { id: "m-6", name: "Sofia Alvarez", email: "sofia@morgan.studio", team: "Engineering", role: "Member", devices: 3, status: "active", lastActive: ago(12 * MIN) },
  { id: "m-7", name: "Omar Haddad", email: "omar@morgan.studio", team: "Engineering", role: "Admin", devices: 2, status: "active", lastActive: ago(2 * HOUR) },
  { id: "m-8", name: "Grace Liu", email: "grace@morgan.studio", team: "Finance", role: "Member", devices: 0, status: "invited", lastActive: ago(2 * DAY) },
];

export const seedOrg = (): { teams: string[]; requests: DeviceRequest[]; policies: OrgPolicies; infra: Infra } => ({
  teams: ["Design", "Engineering", "Finance", "Leadership", "Legal"],
  requests: [
    { id: "r-1", memberId: "m-6", device: "Sofia's Pixel 8", platform: "Android", at: ago(35 * MIN) },
    { id: "r-2", memberId: "m-3", device: "Priya's MacBook Air", platform: "macOS", at: ago(3 * HOUR) },
  ],
  policies: {
    encryptSensitive: true,
    encryptAll: false,
    minUnlock: "Biometric + PIN",
    approveDevices: true,
    remoteAccess: true,
    revokeInactive: "90 days",
    internalOnly: false,
    inviteExpiry: "24 hours",
    externalDecrypt: false,
    recoveryKit: true,
    auditRetention: "1 year",
  },
  infra: {
    mode: "self-hosted",
    coordinatorUrl: "https://sync.morgan.studio",
    relays: [
      { id: "fra", name: "Relay · Frankfurt", region: "eu-central", enabled: true, uptime: 99.9, latency: 48 },
      { id: "bom", name: "Relay · Mumbai", region: "ap-south", enabled: true, uptime: 99.4, latency: 112 },
      { id: "iad", name: "Relay · Virginia", region: "us-east", enabled: false, uptime: 99.95, latency: 186 },
    ],
    lastCheck: ago(4 * MIN),
  },
});

export const seedNotifications = (): Notification[] => [
  { id: "n-1", title: "3 files missing on this device", body: "Your Android Phone has files this MacBook doesn't. Review and import.", at: ago(2 * MIN), read: false, tone: "warning", href: "/app/sync/" },
  { id: "n-2", title: "Version conflict", body: "Database Export.sql was edited on two devices.", at: ago(50 * MIN), read: false, tone: "danger", href: "/app/sync/" },
  { id: "n-3", title: "Windows Laptop connected", body: "Encrypted relay · handshake verified.", at: ago(26 * MIN), read: false, tone: "info", href: "/app/tunnel/" },
  { id: "n-4", title: "Transfer completed", body: "Meeting Recording.mp3 arrived from Android Phone.", at: ago(2 * DAY), read: true, tone: "success", href: "/app/transfers/" },
];
