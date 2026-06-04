"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ActivityEvent, DeviceId, ScenarioId } from "@/types";
import { buildScenario, type DemoData } from "@/data/scenarios";

/**
 * Single source of truth for the prototype.
 * Persisted to this browser's localStorage only — nothing is ever sent to a server.
 * Feature actions (sync, vault, tunnel…) are added phase by phase.
 */
interface Session {
  signedIn: boolean;
  /** App lock (fingerprint / PIN) — simulated in the browser. */
  locked: boolean;
  onboarded: boolean;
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
  toggleFavorite: (fileId: string) => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  log: (e: Omit<ActivityEvent, "id" | "at" | "deviceId"> & { deviceId?: DeviceId }) => void;
}

const initialSession: Session = { signedIn: false, locked: false, onboarded: false };
let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}${(seq++).toString(36)}`;

export const useDemo = create<DemoState>()(
  persist(
    (set, get) => ({
      ...buildScenario("default"),
      session: initialSession,

      setCurrentDevice: (id) => set({ currentDeviceId: id }),

      loadScenario: (id) => set((s) => ({ ...buildScenario(id), session: s.session })),

      resetDemo: () => set((s) => ({ ...buildScenario("default"), session: { ...s.session, locked: false } })),

      signIn: () => set((s) => ({ session: { ...s.session, signedIn: true, locked: false } })),
      signOut: () => set((s) => ({ session: { ...s.session, signedIn: false } })),
      lock: () => set((s) => ({ session: { ...s.session, locked: true } })),
      unlock: () => set((s) => ({ session: { ...s.session, locked: false } })),
      completeOnboarding: () => set((s) => ({ session: { ...s.session, onboarded: true } })),

      toggleFavorite: (fileId) =>
        set((s) => ({ files: s.files.map((f) => (f.id === fileId ? { ...f, favorite: !f.favorite } : f)) })),

      markAllNotificationsRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
      markNotificationRead: (id) =>
        set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),

      log: ({ deviceId, ...e }) =>
        set((s) => ({
          activity: [{ ...e, id: uid("a"), at: new Date().toISOString(), deviceId: deviceId ?? get().currentDeviceId }, ...s.activity].slice(0, 200),
        })),
    }),
    {
      name: "securesync-demo-v1",
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
);

/** Convenience selectors */
export const useCurrentDevice = () =>
  useDemo((s) => s.devices.find((d) => d.id === s.currentDeviceId) ?? s.devices[0]);

export const useDevice = (id?: DeviceId) => useDemo((s) => s.devices.find((d) => d.id === id));
