"use client";

import { Activity, Globe, Radio, Server, Waypoints } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { PageHeader, StatCard, DemoNote } from "@/components/common/page";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { comingSoon } from "@/lib/demo";

const SERVICES = [
  { name: "Coordination server", role: "Introduces devices, never sees data", region: "Self-hosted · Bengaluru", uptime: "100%", status: "Healthy" },
  { name: "Signaling server", role: "Exchanges connection candidates", region: "Self-hosted · Bengaluru", uptime: "99.98%", status: "Healthy" },
  { name: "Relay · Frankfurt", role: "Forwards encrypted bytes when P2P fails", region: "eu-central", uptime: "99.9%", status: "Healthy" },
  { name: "Relay · Mumbai", role: "Forwards encrypted bytes when P2P fails", region: "ap-south", uptime: "99.4%", status: "Degraded" },
];

const BANDWIDTH = Array.from({ length: 12 }, (_, i) => ({ h: `${i * 2}:00`, gb: [3, 2, 1.4, 1, 1.8, 4.2, 7.5, 8.8, 7.1, 6.4, 5.9, 4.6][i] }));

export default function InfrastructurePage() {
  return (
    <>
      <PageHeader
        title="Infrastructure"
        description="The small set of services that help devices find each other. None of them store or can read files."
        actions={<Button variant="outline" onClick={() => comingSoon("Deployment settings")}><Server /> Deployment settings</Button>}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Active sessions" value="38" icon={Activity} />
        <StatCard label="Direct connections" value="87%" icon={Waypoints} tone="success" hint="13% via relay" />
        <StatCard label="Relay bandwidth (24h)" value="54 GB" icon={Radio} tone="warning" hint="Encrypted only" />
        <StatCard label="Regions" value="2" icon={Globe} tone="info" />
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="overflow-hidden">
          <CardHeader title="Services" />
          <div className="mt-3 divide-y divide-border border-t border-border">
            {SERVICES.map((s) => (
              <div key={s.name} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium">{s.name}</div>
                  <div className="text-[12px] text-muted">{s.role} · {s.region}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[12px] text-muted">{s.uptime} uptime</span>
                  <Badge tone={s.status === "Healthy" ? "success" : "warning"} dot>{s.status}</Badge>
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
    </>
  );
}
