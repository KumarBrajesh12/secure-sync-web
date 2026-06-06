"use client";

import Link from "next/link";
import { ArrowRight, Building2, HardDrive, Laptop, ShieldCheck, Users } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useDemo } from "@/store/demo-store";
import { USER, ago } from "@/data/seed";
import { timeAgo } from "@/lib/format";
import { PageHeader, StatCard } from "@/components/common/page";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/controls";

const STORAGE = [
  { team: "Design", gb: 182 },
  { team: "Engineering", gb: 141 },
  { team: "Finance", gb: 64 },
  { team: "Legal", gb: 22 },
  { team: "Leadership", gb: 38 },
];

const ADMIN_TIMES = [40, 180, 2880].map((m) => ago(m * 60_000));

export default function OrganizationPage() {
  const members = useDemo((s) => s.members);
  const active = members.filter((m) => m.status === "active");
  const devices = members.reduce((n, m) => n + m.devices, 0);

  return (
    <>
      <PageHeader
        eyebrow={<Badge tone="primary"><Building2 /> Business edition</Badge>}
        title={USER.org}
        description="Admins manage people, devices and policies — never the content of anyone's files."
        actions={<Button asChild><Link href="/app/members/">Invite members <ArrowRight /></Link></Button>}
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Members" value={members.length} icon={Users} hint={`${active.length} active`} />
        <StatCard label="Registered devices" value={devices} icon={Laptop} tone="info" hint="3 offline > 7 days" />
        <StatCard label="Data on member devices" value="447 GB" icon={HardDrive} tone="warning" hint="Never stored centrally" />
        <StatCard label="Policy compliance" value="94%" icon={ShieldCheck} tone="success" hint="1 device needs update" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardHeader title="Private storage by team" description="Reported metadata only (sizes) — file names and content stay on devices" />
          <CardBody className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={STORAGE} margin={{ left: -16, right: 8, top: 8 }}>
                <XAxis dataKey="team" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "var(--muted)" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "var(--muted)" }} unit=" GB" width={64} />
                <Tooltip cursor={{ fill: "var(--primary-light)" }} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", fontSize: 12 }} formatter={(v) => [`${v} GB`, "Stored"]} />
                <Bar dataKey="gb" fill="var(--primary)" radius={[8, 8, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Infrastructure health" action={<Button variant="ghost" size="sm" asChild><Link href="/app/infrastructure/">Open</Link></Button>} />
            <CardBody className="space-y-3 text-[13px]">
              {[["Coordination server", 100], ["Relay · Frankfurt", 99.9], ["Relay · Mumbai", 99.4]].map(([n, u]) => (
                <div key={n as string}>
                  <div className="mb-1 flex justify-between"><span>{n as string}</span><span className="text-muted">{u as number}%</span></div>
                  <Progress value={u as number} tone="success" />
                </div>
              ))}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Recent admin activity" />
            <CardBody className="space-y-3 text-[13px]">
              {[
                ["Daniel Kim approved a device", ADMIN_TIMES[0]],
                ["Policy: external sharing restricted", ADMIN_TIMES[1]],
                ["Grace Liu invited to Finance", ADMIN_TIMES[2]],
              ].map(([t, m]) => (
                <div key={t as string} className="flex justify-between gap-3"><span>{t as string}</span><span className="shrink-0 text-muted">{timeAgo(m as string)}</span></div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
