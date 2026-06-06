"use client";

import { Check, Copy, Gauge, Globe, KeyRound, Network, Play, Server, ShieldCheck, Timer, Wifi } from "lucide-react";
import { toast } from "sonner";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { PageHeader, StatCard, DemoNote } from "@/components/common/page";
import { DeviceIcon, RouteBadge } from "@/components/common/device-icon";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { comingSoon } from "@/lib/demo";
import { cn } from "@/lib/utils";

const HANDSHAKE = [
  "Devices exchange signed identities",
  "Both sides verify the tunnel key (two-way)",
  "Mutual authentication completed",
  "Session key established (forward secret)",
  "Relay sees only encrypted bytes",
];

export default function TunnelPage() {
  const devices = useDemo((s) => s.devices);
  const current = useCurrentDevice();
  const peers = devices.filter((d) => d.id !== current.id && d.trusted);
  const remote = peers.find((d) => d.status === "online" && d.route === "relay") ?? peers.find((d) => d.status === "online");
  const viaRelay = remote?.route === "relay";

  return (
    <>
      <PageHeader
        title="Secure Tunnel"
        description="Reach your own devices — or share with someone — over the internet through an end-to-end encrypted tunnel."
        actions={
          <>
            <Button variant="outline" onClick={() => comingSoon("Connection diagnostics")}><Gauge /> Diagnostics</Button>
            <Button onClick={() => comingSoon("Start tunnel")}><Play /> Start tunnel</Button>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Tunnel status" value={remote ? "Connected" : "Idle"} icon={Network} tone={remote ? "success" : "neutral"} hint={remote ? `to ${remote.name.replace("Alex's ", "")}` : "No remote peer"} />
        <StatCard label="Route" value={viaRelay ? "Relay" : "Direct"} icon={viaRelay ? Server : Wifi} tone="info" hint={viaRelay ? "Direct path blocked by NAT" : "Peer-to-peer"} />
        <StatCard label="Latency" value={viaRelay ? "48 ms" : "6 ms"} icon={Timer} tone="warning" />
        <StatCard label="Transferred" value="1.4 GB" icon={Gauge} hint="This session" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader title="Connection path" description="Direct is always tried first. If NAT blocks it, traffic falls back to an encrypted relay." />
          <CardBody>
            <div className="flex flex-col items-center gap-4 rounded-2xl bg-[radial-gradient(circle_at_center,var(--primary-light),transparent_70%)] py-8 md:flex-row md:justify-between md:px-6">
              <div className="flex flex-col items-center gap-2 text-center">
                <DeviceIcon kind={current.kind} className="size-14 rounded-2xl [&_svg]:!size-7" />
                <div className="text-[13px] font-medium">{current.name.replace("Alex's ", "")}</div>
                <div className="text-[11px] text-muted">This device</div>
              </div>
              <div className="flex flex-1 flex-col items-center gap-3 md:px-4">
                <div className={cn("flex w-full items-center gap-2 text-[11px]", viaRelay ? "text-subtle" : "text-success")}>
                  <span className="h-0.5 flex-1 rounded border-t-2 border-dashed border-current" />
                  <span className="rounded-full border border-current px-2 py-0.5">{viaRelay ? "Direct P2P · blocked" : "Direct P2P · active"}</span>
                  <span className="h-0.5 flex-1 rounded border-t-2 border-dashed border-current" />
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-[12px] shadow-sm">
                  <Globe className="size-4 text-primary" /> Coordinator · introduces peers only
                </div>
                <div className={cn("flex w-full items-center gap-2 text-[11px]", viaRelay ? "text-primary-strong" : "text-subtle")}>
                  <span className="h-0.5 flex-1 border-t-2 border-current" />
                  <span className="flex items-center gap-1 rounded-full border border-current bg-surface px-2 py-0.5"><Server className="size-3" /> Encrypted relay {viaRelay ? "· active" : "· standby"}</span>
                  <span className="h-0.5 flex-1 border-t-2 border-current" />
                </div>
              </div>
              <div className="flex flex-col items-center gap-2 text-center">
                {remote ? <DeviceIcon kind={remote.kind} className="size-14 rounded-2xl [&_svg]:!size-7" /> : <div className="size-14 rounded-2xl border-2 border-dashed border-border-strong" />}
                <div className="text-[13px] font-medium">{remote?.name.replace("Alex's ", "") ?? "No peer"}</div>
                {remote && <RouteBadge route={remote.route} />}
              </div>
            </div>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {HANDSHAKE.map((h) => (
                <div key={h} className="flex items-center gap-2.5 rounded-xl border border-border px-3 py-2.5 text-[13px]">
                  <span className="flex size-5 items-center justify-center rounded-full bg-success-light text-success"><Check className="size-3" /></span>
                  {h}
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Tunnel invitation" description="Give this to the other side. They also need your approval — a two-way handshake." />
            <CardBody className="space-y-3">
              <div className="flex items-center gap-2 rounded-xl border border-dashed border-border-strong bg-surface-muted p-3">
                <KeyRound className="size-4 shrink-0 text-primary" />
                <code className="flex-1 truncate font-mono text-[13px]">SSYNC-7QK4-M2XD-91FA</code>
                <Button variant="ghost" size="icon-sm" aria-label="Copy" onClick={() => { void navigator.clipboard?.writeText("SSYNC-7QK4-M2XD-91FA"); toast.success("Invitation code copied"); }}>
                  <Copy />
                </Button>
              </div>
              <div className="text-[12px] text-muted">Expires in 15 minutes · single use</div>
              <Button variant="secondary" className="w-full" onClick={() => comingSoon("Generate new invitation")}>Generate new invitation</Button>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Session" />
            <CardBody className="space-y-2.5 text-[13px]">
              {[
                ["Protocol", "Noise IK · ChaCha20-Poly1305"],
                ["Identity", "Verified both ways"],
                ["Started", "26 minutes ago"],
                ["Relay can read data", "No"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><span className="text-muted">{k}</span><span className="text-right font-medium">{v}</span></div>
              ))}
              <div className="flex items-center gap-2 pt-2 text-[12px] text-success"><ShieldCheck className="size-4" /> End-to-end encrypted</div>
            </CardBody>
          </Card>
        </div>
      </div>
      <DemoNote className="mt-6">The tunnel, handshake and invitation code are simulated. No real network connection is made by this prototype.</DemoNote>
    </>
  );
}
