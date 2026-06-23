"use client";

import { create } from "zustand";
import type { DeviceId } from "@/types";
import { useDemo } from "./demo-store";

/**
 * Simulated secure tunnel (not persisted). Walks through the same stages a
 * real connection would: coordinator lookup → direct attempt → relay
 * fallback → mutual authentication → session key.
 */
export type TunnelStatus = "idle" | "connecting" | "connected" | "failed";
export type StepState = "pending" | "running" | "done" | "skipped" | "failed";

export interface TunnelStep {
  id: string;
  label: string;
  state: StepState;
  note?: string;
}

export interface TunnelLog {
  id: number;
  at: string;
  msg: string;
  tone: "info" | "success" | "warning" | "danger";
}

export interface Invite {
  code: string;
  expiresAt: number;
  joined?: { name: string; words: string[] };
}

interface TunnelState {
  status: TunnelStatus;
  peerId?: DeviceId;
  route?: "direct" | "relay";
  steps: TunnelStep[];
  startedAt?: number;
  latency?: number;
  log: TunnelLog[];
  invite?: Invite;
  start: (peerId: DeviceId, opts?: { fail?: boolean }) => void;
  stop: () => void;
  newInvite: () => void;
  simulateJoin: () => void;
  answerJoin: (ok: boolean) => void;
}

const STEPS: Omit<TunnelStep, "state">[] = [
  { id: "lookup", label: "Find peer through coordinator" },
  { id: "direct", label: "Try direct peer-to-peer path" },
  { id: "relay", label: "Fall back to encrypted relay" },
  { id: "identity", label: "Exchange signed device identities" },
  { id: "verify", label: "Verify tunnel key on both sides" },
  { id: "session", label: "Establish forward-secret session key" },
];

let timers: number[] = [];
let logSeq = 0;
const clear = () => {
  timers.forEach((t) => window.clearTimeout(t));
  timers = [];
};
const code = () => {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = () => Array.from({ length: 4 }, () => a[Math.floor(Math.random() * a.length)]).join("");
  return `SSYNC-${part()}-${part()}-${part()}`;
};
const fresh = () => STEPS.map((s) => ({ ...s, state: "pending" as StepState }));

function initial(): Pick<TunnelState, "status" | "peerId" | "route" | "steps" | "startedAt" | "latency" | "log"> {
  const { devices, currentDeviceId } = useDemo.getState();
  const peer = devices.find((d) => d.trusted && d.id !== currentDeviceId && d.status === "online" && d.route === "relay");
  if (!peer) return { status: "idle", steps: fresh(), log: [] };
  return {
    status: "connected",
    peerId: peer.id,
    route: "relay",
    startedAt: Date.now() - 26 * 60_000,
    latency: 48,
    steps: STEPS.map((s) => ({ ...s, state: s.id === "direct" ? "skipped" : "done", note: s.id === "direct" ? "Blocked by NAT" : undefined })),
    log: [{ id: logSeq++, at: new Date(Date.now() - 26 * 60_000).toISOString(), msg: `Connected to ${peer.name} via encrypted relay`, tone: "success" }],
  };
}

export const useTunnel = create<TunnelState>()((set, get) => {
  const addLog = (msg: string, tone: TunnelLog["tone"] = "info") =>
    set((s) => ({ log: [{ id: logSeq++, at: new Date().toISOString(), msg, tone }, ...s.log].slice(0, 40) }));
  const setStep = (id: string, state: StepState, note?: string) =>
    set((s) => ({ steps: s.steps.map((x) => (x.id === id ? { ...x, state, note } : x)) }));
  const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

  return {
    ...initial(),
    invite: undefined,

    start: (peerId, opts) => {
      clear();
      const demo = useDemo.getState();
      const peer = demo.devices.find((d) => d.id === peerId);
      if (!peer) return;
      const sameLan = peer.route === "lan";
      set({ status: "connecting", peerId, route: undefined, steps: fresh(), startedAt: undefined, latency: undefined });
      addLog(`Starting tunnel to ${peer.name}`);

      let t = 0;
      const step = (id: string, ms: number, fn: () => void) => {
        later(t, () => setStep(id, "running"));
        t += ms;
        later(t, fn);
      };

      step("lookup", 700, () => {
        if (peer.status !== "online") {
          setStep("lookup", "failed", "Peer is offline");
          set({ status: "failed" });
          addLog(`${peer.name} is offline — coordinator has no route`, "danger");
          clear();
          return;
        }
        setStep("lookup", "done", "Coordinator introduced both devices");
        addLog("Peer found via coordinator");
      });
      step("direct", 1000, () => {
        if (sameLan) {
          setStep("direct", "done", "UDP hole punch succeeded");
          setStep("relay", "skipped", "Not needed");
          set({ route: "direct" });
          addLog("Direct peer-to-peer path established", "success");
        } else {
          setStep("direct", "failed", "Blocked by symmetric NAT");
          addLog("Direct path blocked — falling back to relay", "warning");
        }
      });
      if (!sameLan) {
        step("relay", 800, () => {
          setStep("relay", "done", "Frankfurt relay · encrypted bytes only");
          set({ route: "relay" });
          addLog("Relay attached — relay cannot read content", "info");
        });
      }
      step("identity", 700, () => {
        setStep("identity", "done", "Device certificates exchanged");
        addLog("Signed identities exchanged");
      });
      step("verify", 900, () => {
        if (opts?.fail) {
          setStep("verify", "failed", "Peer rejected the tunnel key");
          set({ status: "failed" });
          addLog("Mutual authentication failed — tunnel closed", "danger");
          demo.log({ type: "security", title: "Tunnel authentication failed", detail: `${peer.name} rejected the tunnel key`, status: "failed", deviceId: peer.id });
          clear();
          return;
        }
        setStep("verify", "done", "Both devices confirmed the key");
        addLog("Mutual authentication completed", "success");
      });
      step("session", 600, () => {
        setStep("session", "done", "Noise IK · ChaCha20-Poly1305");
        const route = get().route;
        set({ status: "connected", startedAt: Date.now(), latency: route === "direct" ? 4 + Math.round(Math.random() * 6) : 38 + Math.round(Math.random() * 20) });
        addLog(`Secure session established (${route === "direct" ? "direct" : "relayed"})`, "success");
        useDemo.getState().log({ type: "security", title: "Tunnel connected", detail: `${peer.name} · ${route === "direct" ? "direct peer-to-peer" : "encrypted relay"} · mutual authentication verified`, status: "success", deviceId: peer.id });
      });
    },

    stop: () => {
      clear();
      const peer = useDemo.getState().devices.find((d) => d.id === get().peerId);
      set({ status: "idle", peerId: undefined, route: undefined, steps: fresh(), startedAt: undefined, latency: undefined });
      addLog(`Tunnel to ${peer?.name ?? "peer"} closed`);
    },

    newInvite: () => {
      set({ invite: { code: code(), expiresAt: Date.now() + 15 * 60_000 } });
      addLog("New single-use invitation generated");
    },

    simulateJoin: () => {
      const inv = get().invite;
      if (!inv) return;
      const words = ["harbor", "violet", "quartz"];
      set({ invite: { ...inv, joined: { name: "Priya Shah", words } } });
      addLog("Priya Shah entered your invitation — waiting for your approval", "warning");
    },

    answerJoin: (ok) => {
      const inv = get().invite;
      if (!inv?.joined) return;
      const who = inv.joined.name;
      set({ invite: undefined });
      addLog(ok ? `${who} approved — sharing tunnel open` : `${who} rejected`, ok ? "success" : "warning");
      useDemo.getState().log({ type: "share", title: ok ? "Sharing tunnel approved" : "Tunnel request rejected", detail: `${who} · two-way handshake ${ok ? "completed" : "declined"}`, status: ok ? "success" : "warning" });
    },
  };
});
