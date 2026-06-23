"use client";

import * as React from "react";
import { toast } from "sonner";
import { AlertTriangle, Check, Copy, Gauge, Globe, KeyRound, Loader2, Minus, Network, Play, RefreshCw, Server, ShieldCheck, Square, Timer, UserPlus, Wifi, X, Zap } from "lucide-react";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { useTunnel, type StepState } from "@/store/tunnel-store";
import { formatDateTime } from "@/lib/format";
import { PageHeader, StatCard, DemoNote } from "@/components/common/page";
import { DeviceIcon, RouteBadge } from "@/components/common/device-icon";
import { DiagnosticsDialog } from "@/components/tunnel/diagnostics-dialog";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/select";
import { cn } from "@/lib/utils";

function useClock() {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const dur = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m ${String(s % 60).padStart(2, "0")}s`;
};

function StepIcon({ state }: { state: StepState }) {
  const base = "flex size-6 shrink-0 items-center justify-center rounded-full";
  if (state === "done") return <span className={cn(base, "bg-success-light text-success")}><Check className="size-3.5" /></span>;
  if (state === "running") return <span className={cn(base, "bg-primary-light text-primary")}><Loader2 className="size-3.5 animate-spin" /></span>;
  if (state === "failed") return <span className={cn(base, "bg-danger-light text-danger")}><X className="size-3.5" /></span>;
  if (state === "skipped") return <span className={cn(base, "bg-surface-muted text-subtle")}><Minus className="size-3.5" /></span>;
  return <span className={cn(base, "bg-surface-muted text-subtle")}><span className="size-1.5 rounded-full bg-current" /></span>;
}

export default function TunnelPage() {
  const devices = useDemo((s) => s.devices);
  const current = useCurrentDevice();
  const t = useTunnel();
  const now = useClock();
  const [diag, setDiag] = React.useState(false);
  const peers = devices.filter((d) => d.trusted && d.id !== current.id);
  const [target, setTarget] = React.useState<string>(() => t.peerId ?? peers.find((p) => p.status === "online")?.id ?? peers[0]?.id ?? "");
  const connected = t.status === "connected";
  const busy = t.status === "connecting";
  const peer = devices.find((d) => d.id === (t.status === "idle" ? target : t.peerId ?? target));
  const relay = t.route === "relay";
  const invRemaining = t.invite ? t.invite.expiresAt - now : 0;

  React.useEffect(() => {
    if (t.invite && invRemaining <= 0) useTunnel.setState({ invite: undefined });
  }, [t.invite, invRemaining]);

  const pathTone = (active: boolean, blocked?: boolean) => (blocked ? "text-danger" : active ? "text-success" : "text-subtle");
  const directState = t.steps.find((s) => s.id === "direct")?.state;
  const relayState = t.steps.find((s) => s.id === "relay")?.state;

  return (
    <>
      <PageHeader
        title="Secure Tunnel"
        description="Reach your own devices — or share with someone — over the internet through an end-to-end encrypted tunnel."
        actions={
          <>
            <Button variant="outline" onClick={() => setDiag(true)}><Gauge /> Diagnostics</Button>
            {connected || busy ? (
              <Button variant="danger-outline" onClick={() => { t.stop(); toast("Tunnel closed"); }}><Square /> Stop tunnel</Button>
            ) : (
              <Button disabled={!target} onClick={() => t.start(target)}><Play /> Start tunnel</Button>
            )}
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Tunnel status" value={connected ? "Connected" : busy ? "Connecting…" : t.status === "failed" ? "Failed" : "Idle"} icon={Network} tone={connected ? "success" : t.status === "failed" ? "danger" : busy ? "warning" : "neutral"} hint={peer ? `with ${peer.name.replace("Alex's ", "")}` : "No peer selected"} />
        <StatCard label="Route" value={t.route === "direct" ? "Direct" : relay ? "Relay" : "—"} icon={relay ? Server : Wifi} tone="info" hint={t.route === "direct" ? "Peer-to-peer" : relay ? "Direct path blocked by NAT" : "Not connected"} />
        <StatCard label="Latency" value={t.latency ? `${t.latency} ms` : "—"} icon={Zap} tone="warning" />
        <StatCard label="Session time" value={connected && t.startedAt ? dur(now - t.startedAt) : "—"} icon={Timer} tone="neutral" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader
              title="Connection path"
              description="Direct is always tried first. If NAT blocks it, traffic falls back to an encrypted relay that only sees ciphertext."
              action={
                !connected && !busy && (
                  <NativeSelect value={target} onChange={(e) => setTarget(e.target.value)} className="w-48" aria-label="Device to connect to">
                    {peers.map((p) => <option key={p.id} value={p.id} disabled={p.status !== "online"}>{p.name.replace("Alex's ", "")}{p.status !== "online" ? " (offline)" : ""}</option>)}
                  </NativeSelect>
                )
              }
            />
            <CardBody>
              <div className="flex flex-col items-center gap-4 rounded-2xl bg-[radial-gradient(circle_at_center,var(--primary-light),transparent_70%)] py-8 md:flex-row md:justify-between md:px-6">
                <div className="flex flex-col items-center gap-2 text-center">
                  <DeviceIcon kind={current.kind} className="size-14 rounded-2xl [&_svg]:!size-7" />
                  <div className="text-[13px] font-medium">{current.name.replace("Alex's ", "")}</div>
                  <div className="text-[11px] text-muted">This device</div>
                </div>
                <div className="flex w-full flex-1 flex-col items-center gap-3 md:px-4">
                  <div className={cn("flex w-full items-center gap-2 text-[11px]", pathTone(directState === "done", directState === "failed"))}>
                    <span className={cn("h-0.5 flex-1 border-t-2 border-dashed border-current", directState === "running" && "animate-pulse")} />
                    <span className="rounded-full border border-current bg-surface px-2 py-0.5 whitespace-nowrap">
                      Direct P2P · {directState === "done" ? "active" : directState === "failed" ? "blocked" : directState === "running" ? "trying…" : "idle"}
                    </span>
                    <span className={cn("h-0.5 flex-1 border-t-2 border-dashed border-current", directState === "running" && "animate-pulse")} />
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-[12px] shadow-sm">
                    <Globe className="size-4 text-primary" /> Coordinator · introduces peers only
                  </div>
                  <div className={cn("flex w-full items-center gap-2 text-[11px]", relayState === "done" ? "text-primary-strong" : relayState === "running" ? "text-primary" : "text-subtle")}>
                    <span className={cn("h-0.5 flex-1 border-t-2 border-current", relayState === "running" && "animate-pulse")} />
                    <span className="flex items-center gap-1 whitespace-nowrap rounded-full border border-current bg-surface px-2 py-0.5"><Server className="size-3" /> Encrypted relay · {relayState === "done" ? "active" : relayState === "running" ? "attaching…" : "standby"}</span>
                    <span className={cn("h-0.5 flex-1 border-t-2 border-current", relayState === "running" && "animate-pulse")} />
                  </div>
                </div>
                <div className="flex flex-col items-center gap-2 text-center">
                  {peer ? <DeviceIcon kind={peer.kind} online={peer.status === "online"} className="size-14 rounded-2xl [&_svg]:!size-7" /> : <div className="size-14 rounded-2xl border-2 border-dashed border-border-strong" />}
                  <div className="text-[13px] font-medium">{peer?.name.replace("Alex's ", "") ?? "No peer"}</div>
                  {peer && (peer.status === "online" ? <RouteBadge route={peer.route} /> : <Badge tone="neutral">Offline</Badge>)}
                </div>
              </div>

              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {t.steps.map((s) => (
                  <div key={s.id} className={cn("flex items-start gap-2.5 rounded-xl border px-3 py-2.5", s.state === "failed" ? "border-danger/30 bg-danger-light/40" : s.state === "running" ? "border-peach" : "border-border")}>
                    <StepIcon state={s.state} />
                    <div className="min-w-0">
                      <div className={cn("text-[13px]", s.state === "pending" || s.state === "skipped" ? "text-muted" : "font-medium")}>{s.label}</div>
                      {s.note && <div className="text-[12px] text-muted">{s.note}</div>}
                    </div>
                  </div>
                ))}
              </div>

              {t.status === "failed" && (
                <div className="mt-4 flex flex-col gap-3 rounded-xl border border-danger/30 bg-danger-light/50 p-3 sm:flex-row sm:items-center">
                  <AlertTriangle className="size-5 shrink-0 text-danger" />
                  <p className="flex-1 text-[13px] text-danger">The tunnel couldn&apos;t be established. No data was exchanged.</p>
                  <Button size="sm" variant="outline" onClick={() => t.peerId && t.start(t.peerId)}><RefreshCw /> Reconnect</Button>
                </div>
              )}
              {!busy && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {connected && <Button size="sm" variant="outline" onClick={() => t.peerId && t.start(t.peerId)}><RefreshCw /> Reconnect</Button>}
                  <Button size="sm" variant="ghost" disabled={!target || peer?.status !== "online"} onClick={() => t.start(t.status === "idle" ? target : t.peerId ?? target, { fail: true })}>
                    <AlertTriangle /> Simulate failed handshake
                  </Button>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Connection log" description="Local to this device" />
            <CardBody>
              {t.log.length === 0 ? (
                <p className="text-[13px] text-muted">No tunnel activity yet.</p>
              ) : (
                <ol className="max-h-64 space-y-2 overflow-y-auto font-mono text-[12px]">
                  {t.log.map((l) => (
                    <li key={l.id} className="flex gap-3">
                      <span className="shrink-0 text-subtle">{new Date(l.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                      <span className={cn(l.tone === "success" && "text-success", l.tone === "warning" && "text-[#a86f12]", l.tone === "danger" && "text-danger")}>{l.msg}</span>
                    </li>
                  ))}
                </ol>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Share through a tunnel" description="Give someone a single-use invitation. They need the code, and you approve them — a two-way handshake." />
            <CardBody className="space-y-3">
              {t.invite ? (
                <>
                  <div className="flex items-center gap-2 rounded-xl border border-dashed border-border-strong bg-surface-muted p-3">
                    <KeyRound className="size-4 shrink-0 text-primary" />
                    <code className="flex-1 truncate font-mono text-[13px]">{t.invite.code}</code>
                    <Button variant="ghost" size="icon-sm" aria-label="Copy invitation" onClick={() => { void navigator.clipboard?.writeText(t.invite!.code); toast.success("Invitation copied"); }}>
                      <Copy />
                    </Button>
                  </div>
                  <div className="text-[12px] text-muted">Expires in {dur(invRemaining)} · single use · demo code</div>
                  {t.invite.joined ? (
                    <div className="rounded-xl border border-peach bg-primary-light/50 p-3">
                      <div className="text-[13px] font-medium">{t.invite.joined.name} wants to connect</div>
                      <div className="mt-1 text-[12px] text-muted">Confirm they see these words:</div>
                      <div className="mt-2 flex gap-1.5">{t.invite.joined.words.map((w) => <span key={w} className="rounded-md bg-surface px-2 py-1 font-mono text-[12px] font-medium text-primary-strong">{w}</span>)}</div>
                      <div className="mt-3 flex gap-2">
                        <Button size="sm" variant="outline" className="flex-1" onClick={() => { t.answerJoin(false); toast("Request rejected"); }}>Reject</Button>
                        <Button size="sm" className="flex-1" onClick={() => { t.answerJoin(true); toast.success("Sharing tunnel approved"); }}>Approve</Button>
                      </div>
                    </div>
                  ) : (
                    <Button variant="ghost" size="sm" className="w-full" onClick={t.simulateJoin}><UserPlus /> Simulate someone joining</Button>
                  )}
                </>
              ) : (
                <Button variant="secondary" className="w-full" onClick={t.newInvite}><KeyRound /> Generate invitation</Button>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Session" />
            <CardBody className="space-y-2.5 text-[13px]">
              {[
                ["Protocol", connected ? "Noise IK · ChaCha20-Poly1305" : "—"],
                ["Identity", connected ? "Verified both ways" : "—"],
                ["Started", connected && t.startedAt ? formatDateTime(new Date(t.startedAt).toISOString()) : "—"],
                ["Network", t.route === "direct" ? (peer?.route === "lan" ? "Same Wi-Fi" : "Internet · direct") : relay ? "Internet · relayed" : "—"],
                ["Relay can read data", relay ? "No — ciphertext only" : "No relay in use"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><span className="text-muted">{k}</span><span className="text-right font-medium">{v}</span></div>
              ))}
              {connected && <div className="flex items-center gap-2 pt-2 text-[12px] text-success"><ShieldCheck className="size-4" /> End-to-end encrypted</div>}
            </CardBody>
          </Card>
        </div>
      </div>
      <DemoNote className="mt-6">The tunnel, handshake, relay and invitation are simulated. This prototype makes no network connections.</DemoNote>
      <DiagnosticsDialog open={diag} onOpenChange={setDiag} />
    </>
  );
}
