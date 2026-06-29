import type { Device, DeviceId, FileItem, Scenario, ScenarioId } from "@/types";
import {
  seedActivity,
  seedDevices,
  seedFiles,
  seedKeys,
  seedMembers,
  seedNearby,
  seedNotifications,
  seedOrg,
  seedShares,
  seedTransfers,
} from "./seed";

export const SCENARIOS: Scenario[] = [
  { id: "default", name: "Everyday mix", description: "Missing files, a newer version, one conflict and an offline iPad." },
  { id: "synced", name: "Everything in sync", description: "All online devices hold the latest copy of every file." },
  { id: "encrypted", name: "Encrypted imports", description: "Phone is missing encrypted files that need authorization." },
  { id: "offline", name: "Source device offline", description: "Files exist only on devices that are currently offline." },
  { id: "relay", name: "Away from home", description: "Devices are on different networks and connect via encrypted relay." },
  { id: "fresh", name: "New device", description: "A freshly paired device with an empty private storage." },
];

export function buildScenario(id: ScenarioId) {
  let devices: Device[] = seedDevices();
  let files: FileItem[] = seedFiles();
  let currentDeviceId: DeviceId = "mac";

  switch (id) {
    case "synced": {
      const online = devices.filter((d) => d.status === "online").map((d) => d.id);
      files = files.map((f) => {
        const newest = Object.values(f.replicas).sort((a, b) => b.version - a.version || b.modifiedAt.localeCompare(a.modifiedAt))[0];
        const replicas = { ...f.replicas };
        for (const d of online) replicas[d] = { ...newest };
        // offline iPad copies are left as they were
        return { ...f, replicas };
      });
      break;
    }
    case "encrypted":
      currentDeviceId = "android";
      break;
    case "offline":
      devices = devices.map((d) => (d.id === "windows" || d.id === "ipad" ? { ...d, status: "offline", route: "none" } : d));
      currentDeviceId = "android";
      break;
    case "relay":
      devices = devices.map((d) =>
        d.status === "online" && d.id !== "mac"
          ? { ...d, route: "relay", ip: d.id === "android" ? "100.64.12.9" : d.ip }
          : d,
      );
      break;
    case "fresh":
      devices = [
        ...devices,
        {
          id: "ipadpro",
          name: "Alex's iPad Pro",
          model: 'iPad Pro 13" · M4',
          kind: "tablet",
          platform: "iPadOS",
          status: "online",
          trusted: true,
          route: "lan",
          lastSeen: new Date().toISOString(),
          pairedAt: new Date().toISOString(),
          ip: "192.168.1.52",
          storageUsed: 0,
          storageTotal: 512 * 1024 ** 3,
          fingerprint: "29D1 · 7C4B · A0E3",
        },
      ];
      currentDeviceId = "ipadpro";
      break;
  }

  return {
    scenario: id,
    currentDeviceId,
    lastComparedAt: new Date(Date.now() - 2 * 60_000).toISOString(),
    devices,
    nearby: seedNearby().filter((n) => !(id === "fresh" && n.id === "nb-1")),
    files,
    folders: Array.from(new Set([...files.map((f) => f.folder), "Inbox"])).sort(),
    keys: seedKeys(),
    // In the fully-synced scenario nothing is still moving.
    transfers: id === "synced" ? seedTransfers().filter((t) => t.status === "completed") : seedTransfers(),
    shares: seedShares(),
    activity: seedActivity(),
    members: seedMembers(),
    org: seedOrg(),
    notifications: seedNotifications(),
  };
}

export type DemoData = ReturnType<typeof buildScenario>;
