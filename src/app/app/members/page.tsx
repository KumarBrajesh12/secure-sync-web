"use client";

import * as React from "react";
import { toast } from "sonner";
import { Check, MoreHorizontal, Search, ShieldOff, ShieldCheck, Smartphone, Trash2, UserPlus, Users, X } from "lucide-react";
import type { Member, MemberRole } from "@/types";
import { useDemo, useProfile } from "@/store/demo-store";
import { timeAgo } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/common/page";
import { PromptDialog } from "@/components/common/prompt-dialog";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { cn } from "@/lib/utils";

const ROLES: MemberRole[] = ["Admin", "Member", "Viewer"];
const STATUS: Record<Member["status"], "success" | "warning" | "danger"> = { active: "success", invited: "warning", suspended: "danger" };
const GRID = "grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1.5fr)_130px_100px_70px_110px_110px_40px]";

function InviteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const teams = useDemo((s) => s.org.teams);
  const members = useDemo((s) => s.members);
  const invite = useDemo((s) => s.inviteMember);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [team, setTeam] = React.useState(teams[0] ?? "");
  const [role, setRole] = React.useState<MemberRole>("Member");
  const [touched, setTouched] = React.useState(false);
  const emailErr = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Enter a valid email" : members.some((m) => m.email.toLowerCase() === email.toLowerCase()) ? "Already a member" : null;
  const reset = () => { setName(""); setEmail(""); setRole("Member"); setTouched(false); };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent title="Invite member" description="They'll get an invitation to join Morgan Studio. Their devices still need approval." icon={<div className="rounded-xl bg-primary-light p-2 text-primary"><UserPlus className="size-5" /></div>}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (!name.trim() || emailErr) return;
            invite({ name: name.trim(), email: email.trim(), team, role });
            toast.success(`Invitation sent to ${email.trim()}`);
            reset();
            onOpenChange(false);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="inv-name">Name</Label>
              <Input id="inv-name" value={name} onChange={(e) => setName(e.target.value)} />
              {touched && !name.trim() && <p className="text-[12px] text-danger">Required</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-email">Work email</Label>
              <Input id="inv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              {touched && emailErr && <p className="text-[12px] text-danger">{emailErr}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-team">Team</Label>
              <NativeSelect id="inv-team" value={team} onChange={(e) => setTeam(e.target.value)}>{teams.map((t) => <option key={t}>{t}</option>)}</NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-role">Role</Label>
              <NativeSelect id="inv-role" value={role} onChange={(e) => setRole(e.target.value as MemberRole)}>{ROLES.map((r) => <option key={r}>{r}</option>)}</NativeSelect>
            </div>
          </div>
          <p className="rounded-xl bg-surface-muted px-3 py-2.5 text-[12px] text-muted">Roles control administration, not file access. Admins can&apos;t open anyone&apos;s files.</p>
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Send invitation</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function MembersPage() {
  const profile = useProfile();
  const rawMembers = useDemo((s) => s.members);
  // The owner is you — show your saved profile name and email.
  const members = React.useMemo(() => rawMembers.map((m) => (m.role === "Owner" ? { ...m, name: profile.name, email: profile.email } : m)), [rawMembers, profile.name, profile.email]);
  const org = useDemo((s) => s.org);
  const store = useDemo.getState;
  const [team, setTeam] = React.useState<string | null>(null);
  const [q, setQ] = React.useState("");
  const [inviting, setInviting] = React.useState(false);
  const [newTeam, setNewTeam] = React.useState(false);
  const [removing, setRemoving] = React.useState<Member>();
  const [moving, setMoving] = React.useState<Member>();
  const [moveTo, setMoveTo] = React.useState("");

  const rows = members.filter((m) => (!team || m.team === team) && `${m.name} ${m.email}`.toLowerCase().includes(q.toLowerCase()));
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name ?? "Member";

  return (
    <>
      <PageHeader
        title="Members & Teams"
        description="Invite people, group them into teams and approve the devices they use."
        actions={
          <>
            <Button variant="outline" onClick={() => setNewTeam(true)}><Users /> New team</Button>
            <Button onClick={() => setInviting(true)}><UserPlus /> Invite member</Button>
          </>
        }
      />

      {org.requests.length > 0 && (
        <Card className="mb-6 overflow-hidden border-peach">
          <CardHeader title={<span className="flex items-center gap-2"><Smartphone className="size-4 text-primary" /> Device approvals</span>} description="New devices can't join organization sessions until an admin approves them." />
          <div className="mt-3 divide-y divide-border border-t border-border">
            {org.requests.map((r) => (
              <div key={r.id} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium">{r.device}</div>
                  <div className="text-[12px] text-muted">{nameOf(r.memberId)} · {r.platform} · requested {timeAgo(r.at)}</div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => { store().answerDeviceRequest(r.id, false); toast("Device rejected"); }}><X /> Reject</Button>
                  <Button size="sm" onClick={() => { store().answerDeviceRequest(r.id, true); toast.success("Device approved"); }}><Check /> Approve</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <button onClick={() => setTeam(null)} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[13px]", !team ? "border-primary bg-primary-light font-medium text-primary-strong" : "border-border bg-surface text-muted")}>All teams <span className="text-subtle">{members.length}</span></button>
        {org.teams.map((t) => (
          <button key={t} onClick={() => setTeam(team === t ? null : t)} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[13px]", team === t ? "border-primary bg-primary-light font-medium text-primary-strong" : "border-border bg-surface text-muted hover:text-foreground")}>
            {t} <span className="text-subtle">{members.filter((m) => m.team === t).length}</span>
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-border p-3 sm:p-4">
          <div className="relative sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search members" className="h-9 pl-9" />
          </div>
        </div>
        <div className={cn("hidden gap-4 border-b border-border bg-surface-muted px-4 py-2.5 text-[12px] font-medium text-muted lg:grid", GRID)}>
          <span>Member</span><span>Team</span><span>Role</span><span>Devices</span><span>Status</span><span>Last active</span><span />
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={Users} title={team ? `No one in ${team} yet` : "No matching members"} action={<Button variant="outline" onClick={() => setInviting(true)}><UserPlus /> Invite member</Button>} />
        ) : (
          <div className="divide-y divide-border">
            {rows.map((m) => (
              <div key={m.id} className={cn("grid items-center gap-3 px-4 py-3 lg:gap-4", GRID)}>
                <div className="flex min-w-0 items-center gap-3">
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold", m.status === "suspended" ? "bg-offline-light text-muted" : "bg-peach text-primary-strong")}>
                    {m.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium">{m.name}</div>
                    <div className="truncate text-[12px] text-muted">{m.email}<span className="lg:hidden"> · {m.team} · {m.role} · {m.status}</span></div>
                  </div>
                </div>
                <span className="hidden truncate text-[13px] lg:block">{m.team}</span>
                <span className="hidden lg:block"><Badge tone={m.role === "Owner" ? "primary" : m.role === "Admin" ? "info" : "outline"}>{m.role}</Badge></span>
                <span className="hidden text-[13px] lg:block">{m.devices}</span>
                <span className="hidden lg:block"><Badge tone={STATUS[m.status]} dot className="capitalize">{m.status}</Badge></span>
                <span className="hidden text-[13px] text-muted lg:block">{m.status === "invited" ? "Invited" : timeAgo(m.lastActive)}</span>
                {m.role === "Owner" ? (
                  <span className="text-right text-[11px] text-subtle">You</span>
                ) : (
                  <Menu>
                    <MenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={`Manage ${m.name}`}><MoreHorizontal /></Button>
                    </MenuTrigger>
                    <MenuContent className="w-[220px]">
                      <MenuLabel>Role</MenuLabel>
                      {ROLES.map((r) => (
                        <MenuItem key={r} onSelect={() => { if (r !== m.role) { store().updateMember(m.id, { role: r }); toast.success(`${m.name} is now ${r}`); } }}>
                          <Check className={cn(r !== m.role && "opacity-0")} /> {r}
                        </MenuItem>
                      ))}
                      <MenuSeparator />
                      <MenuItem onSelect={() => { setMoveTo(m.team); setMoving(m); }}><Users /> Change team</MenuItem>
                      {m.status === "suspended" ? (
                        <MenuItem onSelect={() => { store().updateMember(m.id, { status: "active" }); toast.success("Access restored"); }}><ShieldCheck /> Restore access</MenuItem>
                      ) : m.status === "active" ? (
                        <MenuItem onSelect={() => { store().updateMember(m.id, { status: "suspended" }); toast(`${m.name} suspended`); }}><ShieldOff /> Suspend access</MenuItem>
                      ) : (
                        <MenuItem onSelect={() => toast.success(`Invitation re-sent to ${m.email}`)}><UserPlus /> Resend invitation</MenuItem>
                      )}
                      <MenuSeparator />
                      <MenuItem danger onSelect={() => setRemoving(m)}><Trash2 /> Remove from organization</MenuItem>
                    </MenuContent>
                  </Menu>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <InviteDialog open={inviting} onOpenChange={setInviting} />
      <PromptDialog
        open={newTeam}
        onOpenChange={setNewTeam}
        title="New team"
        label="Team name"
        confirmLabel="Create team"
        validate={(v) => (org.teams.some((t) => t.toLowerCase() === v.toLowerCase()) ? "That team already exists" : null)}
        onSubmit={(v) => { store().createTeam(v); toast.success(`Team “${v}” created`); }}
      />
      <Dialog open={!!moving} onOpenChange={(o) => !o && setMoving(undefined)}>
        <DialogContent title={`Move ${moving?.name}`}>
          <div className="space-y-1.5">
            <Label htmlFor="mv-team">Team</Label>
            <NativeSelect id="mv-team" value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>{org.teams.map((t) => <option key={t}>{t}</option>)}</NativeSelect>
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setMoving(undefined)}>Cancel</Button>
            <Button onClick={() => { if (moving) { store().updateMember(moving.id, { team: moveTo }); toast.success(`Moved to ${moveTo}`); } setMoving(undefined); }}>Move</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(undefined)}
        title={`Remove ${removing?.name}?`}
        description="Their devices leave organization sessions and shared org policies. Files on their own devices stay theirs."
        confirmLabel="Remove member"
        onConfirm={() => { if (removing) { store().removeMember(removing.id); toast.success(`${removing.name} removed`); } }}
      />
    </>
  );
}
