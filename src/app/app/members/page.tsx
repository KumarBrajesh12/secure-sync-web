"use client";

import { MoreHorizontal, UserPlus, Users } from "lucide-react";
import type { Member } from "@/types";
import { useDemo } from "@/store/demo-store";
import { timeAgo } from "@/lib/format";
import { PageHeader } from "@/components/common/page";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { comingSoon } from "@/lib/demo";

const STATUS: Record<Member["status"], "success" | "warning" | "danger"> = { active: "success", invited: "warning", suspended: "danger" };

export default function MembersPage() {
  const members = useDemo((s) => s.members);
  const teams = Array.from(new Set(members.map((m) => m.team)));

  return (
    <>
      <PageHeader
        title="Members & Teams"
        description="Invite people, group them into teams and approve the devices they use."
        actions={
          <>
            <Button variant="outline" onClick={() => comingSoon("Create team")}><Users /> New team</Button>
            <Button onClick={() => comingSoon("Invite member")}><UserPlus /> Invite member</Button>
          </>
        }
      />
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {teams.map((t) => (
          <span key={t} className="shrink-0 rounded-full border border-border bg-surface px-3 py-1.5 text-[13px]">
            {t} <span className="text-subtle">{members.filter((m) => m.team === t).length}</span>
          </span>
        ))}
      </div>
      <Card className="overflow-hidden">
        <div className="hidden grid-cols-[minmax(0,1.5fr)_120px_100px_80px_110px_120px_40px] gap-4 border-b border-border bg-surface-muted px-4 py-2.5 text-[12px] font-medium text-muted lg:grid">
          <span>Member</span><span>Team</span><span>Role</span><span>Devices</span><span>Status</span><span>Last active</span><span />
        </div>
        <div className="divide-y divide-border">
          {members.map((m) => (
            <div key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 lg:grid-cols-[minmax(0,1.5fr)_120px_100px_80px_110px_120px_40px] lg:gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-peach text-[12px] font-semibold text-primary-strong">
                  {m.name.split(" ").map((p) => p[0]).join("")}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-medium">{m.name}</div>
                  <div className="truncate text-[12px] text-muted">{m.email}<span className="lg:hidden"> · {m.team} · {m.role}</span></div>
                </div>
              </div>
              <span className="hidden text-[13px] lg:block">{m.team}</span>
              <span className="hidden lg:block"><Badge tone={m.role === "Owner" ? "primary" : m.role === "Admin" ? "info" : "outline"}>{m.role}</Badge></span>
              <span className="hidden text-[13px] lg:block">{m.devices}</span>
              <span className="hidden lg:block"><Badge tone={STATUS[m.status]} dot className="capitalize">{m.status}</Badge></span>
              <span className="hidden text-[13px] text-muted lg:block">{timeAgo(m.lastActive)}</span>
              <Button variant="ghost" size="icon-sm" aria-label="Member actions" onClick={() => comingSoon(`Manage ${m.name}`)}><MoreHorizontal /></Button>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
