"use client";

import * as React from "react";
import { toast } from "sonner";
import { Activity, Globe, Loader2, Radio, RefreshCw, Server, Waypoints } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import type { Infra } from "@/types";
import { useDemo } from "@/store/demo-store";
import { timeAgo } from "@/lib/format";
import { PageHeader, StatCard, DemoNote } from "@/components/common/page";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const BANDWIDTH = Array.from({ length: 12 }, (_, i) => ({ h: `${i * 2}:00`, gb: [3, 2, 1.4, 1, 1.8, 4.2, 7.5, 8.8, 7.1, 6.4, 5.9, 4.6][i] }));

function DeploymentDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <DeploymentForm onClose={() => onOpenChange(false)} />}
    </Dialog>
  );
}

function DeploymentForm({ onClose }: { onClose: () => void }) {
  const infra = useDemo((s) => s.org.infra);
  const save = useDemo((s) => s.saveInfra);
  const [mode, setMode] = React.useState<Infra["mode"]>(infra.mode);
  const [url, setUrl] = React.useState(infra.coordinatorUrl);
  const [relays, setRelays] = React.useState(infra.relays);
  const urlOk = mode === "managed" || /^https:\/\/[^\s/]+\.[^\s]+$/.test(url);
  const anyRelay = relays.some((r) => r.enabled);

  return (
    <DialogContent title="Deployment settings" description="Where devices find each other and which relays they may use." className="sm:max-w-xl">
      <div className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-2">
          {([
            ["managed", "SecureSync-managed", "We run the coordinator and relays. Still zero-knowledge."],
            ["self-hosted", "Self-hosted", "Run them on your own servers or on-premise."],
          ] as const).map(([id, t, d]) => (
            <button key={id} type="button" onClick={() => setMode(id)} aria-pressed={mode === id} className={cn("rounded-xl border p-3 text-left", mode === id ? "border-primary bg-primary-light/50" : "border-border hover:border-border-strong")}>
              <div className="text-[13px] font-medium">{t}</div>
              <div className="text-[12px] text-muted">{d}</div>
            </button>
          ))}
        </div>
        {mode === "self-hosted" && (
          <div className="space-y-1.5">
            <Label htmlFor="coord">Coordinator URL</Label>
            <Input id="coord" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://sync.example.com" />
            {!urlOk && <p className="text-[12px] text-danger">Use an https:// address</p>}
          </div>
        )}
        <div>
          <div className="mb-1.5 text-[13px] font-medium">Relays</div>
          <div className="space-y-2">
            {relays.map((r) => (
              <label key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5">
                <span><span className="block text-[13px] font-medium">{r.name}</span><span className="text-[12px] text-muted">{r.region} · {r.latency} ms</span></span>
                <Switch checked={r.enabled} onCheckedChange={(v) => setRelays((rs) => rs.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)))} aria-label={r.name} />
              </label>
            ))}
          </div>
          {!anyRelay && <p className="mt-2 text-[12px] text-[#a86f12]">With no relays, devices behind strict NAT can only sync on the same network.</p>}
        </div>
      </div>
      <DialogFooter className="mt-5">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button disabled={!urlOk} onClick={() => { save({ mode, coordinatorUrl: url, relays }); toast.success("Deployment settings saved"); onClose(); }}>Save</Button>
      </DialogFooter>
    </DialogContent>
  );
}

export default function InfrastructurePage() {
  const infra = useDemo((s) => s.org.infra);
  const health = useDemo((s) => s.runHealthCheck);
  const [open, setOpen] = React.useState(false);
  const [checking, setChecking] = React.useState(false);

  const services = [
    { name: "Coordination server", role: "Introduces devices, never sees data", region: infra.mode === "self-hosted" ? infra.coordinatorUrl.replace("https://", "") : "SecureSync-managed", uptime: 100, status: "Healthy" },
    { name: "Signaling server", role: "Exchanges connection candidates", region: infra.mode === "self-hosted" ? "Self-hosted" : "SecureSync-managed", uptime: 99.98, status: "Healthy" },
    ...infra.relays.map((r) => ({ name: r.name, role: `Forwards encrypted bytes · ${r.latency} ms`, region: r.region, uptime: r.uptime, status: !r.enabled ? "Disabled" : r.uptime < 99.5 ? "Degraded" : "Healthy" })),
  ];

  return (
    <>
      <PageHeader
        title="Infrastructure"
        description="The small set of services that help devices find each other. None of them store or can read files."
        actions={
          <>
            <Button variant="outline" disabled={checking} onClick={() => { setChecking(true); setTimeout(() => { health(); setChecking(false); toast.success("Health check complete"); }, 1000); }}>
              {checking ? <Loader2 className="animate-spin" /> : <RefreshCw />} Health check
            </Button>
            <Button variant="outline" onClick={() => setOpen(true)}><Server /> Deployment settings</Button>
          </>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Active sessions" value="38" icon={Activity} hint={`Checked ${timeAgo(infra.lastCheck)}`} />
        <StatCard label="Direct connections" value="87%" icon={Waypoints} tone="success" hint="13% via relay" />
        <StatCard label="Relay bandwidth (24h)" value="54 GB" icon={Radio} tone="warning" hint="Encrypted only" />
        <StatCard label="Relays enabled" value={`${infra.relays.filter((r) => r.enabled).length} / ${infra.relays.length}`} icon={Globe} tone="info" hint={infra.mode === "self-hosted" ? "Self-hosted" : "Managed"} />
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="overflow-hidden">
          <CardHeader title="Services" description={`Deployment: ${infra.mode === "self-hosted" ? "self-hosted" : "SecureSync-managed"}`} />
          <div className="mt-3 divide-y divide-border border-t border-border">
            {services.map((s) => (
              <div key={s.name} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium">{s.name}</div>
                  <div className="truncate text-[12px] text-muted">{s.role} · {s.region}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[12px] text-muted">{s.uptime}% uptime</span>
                  <Badge tone={s.status === "Healthy" ? "success" : s.status === "Degraded" ? "warning" : "neutral"} dot>{s.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Relay bandwidth" description="Last 24 hours" />
          <CardBody className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={BANDWIDTH} margin={{ left: 0, right: 0, top: 8 }}>
                <defs>
                  <linearGradient id="bw" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="h" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted)" }} interval={2} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", fontSize: 12 }} formatter={(v) => [`${v} GB`, "Relayed"]} />
                <Area type="monotone" dataKey="gb" stroke="var(--primary)" strokeWidth={2} fill="url(#bw)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>
      <DemoNote className="mt-6">Service metrics are sample values for the prototype.</DemoNote>
      <DeploymentDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
