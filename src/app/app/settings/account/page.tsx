"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { KeyRound, Laptop, LogOut, Monitor, Smartphone, Tablet } from "lucide-react";
import { useDemo } from "@/store/demo-store";
import { timeAgo } from "@/lib/format";
import { SettingsSection, SettingRow, PrefSegment, ToggleRow } from "@/components/common/settings";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/common/confirm-dialog";

const ICON = { laptop: Laptop, phone: Smartphone, tablet: Tablet, desktop: Monitor };

function PasswordDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const setPref = useDemo((s) => s.setPref);
  const [cur, setCur] = React.useState("");
  const [next, setNext] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  const score = [next.length >= 10, /[A-Z]/.test(next) && /[a-z]/.test(next), /\d/.test(next), /[^A-Za-z0-9]/.test(next)].filter(Boolean).length;
  const err = !cur ? "Enter your current password" : next.length < 10 ? "Use at least 10 characters" : next === cur ? "Choose a different password" : next !== confirm ? "Passwords don't match" : null;
  const reset = () => { setCur(""); setNext(""); setConfirm(""); setTouched(false); };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent title="Change password" description="Used when biometrics aren't available. Your files' encryption keys aren't affected." icon={<div className="rounded-xl bg-primary-light p-2 text-primary"><KeyRound className="size-5" /></div>}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (err) return;
            setPref("passwordChangedAt", new Date().toISOString());
            useDemo.getState().log({ type: "security", title: "Password changed", detail: "Other devices keep their sessions until they next unlock", status: "success" });
            toast.success("Password changed");
            reset();
            onOpenChange(false);
          }}
        >
          <div className="space-y-1.5"><Label htmlFor="pw-cur">Current password</Label><Input id="pw-cur" type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="off" /></div>
          <div className="space-y-1.5">
            <Label htmlFor="pw-new">New password</Label>
            <Input id="pw-new" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
            <Progress value={(score / 4) * 100} tone={score < 2 ? "danger" : score < 4 ? "warning" : "success"} />
          </div>
          <div className="space-y-1.5"><Label htmlFor="pw-conf">Confirm new password</Label><Input id="pw-conf" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" /></div>
          {touched && err && <p className="text-[12px] text-danger">{err}</p>}
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Change password</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AccountSettingsPage() {
  const router = useRouter();
  const devices = useDemo((s) => s.devices);
  const prefs = useDemo((s) => s.prefs);
  const setPref = useDemo((s) => s.setPref);
  const signOut = useDemo((s) => s.signOut);
  const current = useDemo((s) => s.currentDeviceId);
  const [name, setName] = React.useState(prefs.displayName);
  const [email, setEmail] = React.useState(prefs.email);
  const [pw, setPw] = React.useState(false);
  const [ending, setEnding] = React.useState<string>();
  const [leaving, setLeaving] = React.useState(false);

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const dirty = name.trim() !== prefs.displayName || email.trim() !== prefs.email;
  const initials = (name.trim() || "?").split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const endingDev = devices.find((d) => d.id === ending);

  return (
    <>
      <Card className="p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-foreground text-xl font-semibold text-white">{initials}</span>
          <div className="flex-1">
            <div className="text-lg font-semibold">{prefs.displayName}</div>
            <div className="text-[13px] text-muted">{prefs.email}</div>
            <Badge tone="primary" className="mt-2">Personal · Business trial</Badge>
          </div>
        </div>
        <form
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !emailOk) return;
            setPref("displayName", name.trim());
            setPref("email", email.trim());
            toast.success("Profile saved", { description: "Stored on this device and shared only with your paired devices." });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="acc-name">Display name</Label>
              <Input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} />
              {!name.trim() && <p className="text-[12px] text-danger">Required</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acc-email">Email</Label>
              <Input id="acc-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              {!emailOk && <p className="text-[12px] text-danger">Enter a valid email</p>}
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            {dirty && <Button type="button" variant="ghost" onClick={() => { setName(prefs.displayName); setEmail(prefs.email); }}>Discard</Button>}
            <Button type="submit" disabled={!dirty || !name.trim() || !emailOk}>Save profile</Button>
          </div>
        </form>
      </Card>

      <SettingsSection title="Preferences">
        <PrefSegment pref="defaultView" title="Default file view" options={["List", "Grid"] as const} />
        <PrefSegment pref="dateFormat" title="Date format" options={["Relative", "Absolute"] as const} />
        <ToggleRow pref="showPreviews" title="Show previews of files on other devices" description="When off, My Files lists only what's stored on this device" />
      </SettingsSection>

      <SettingsSection title="Password">
        <SettingRow title="Account password" description={`Used when biometrics are unavailable. Changed ${timeAgo(prefs.passwordChangedAt)}.`}>
          <Button variant="outline" size="sm" onClick={() => setPw(true)}>Change</Button>
        </SettingRow>
      </SettingsSection>

      <SettingsSection title="Signed-in devices" description="Each paired device holds its own session.">
        {devices.filter((d) => d.trusted).map((d) => {
          const Icon = ICON[d.kind];
          const ended = prefs.endedSessions.includes(d.id);
          return (
            <SettingRow
              key={d.id}
              title={<span className="flex items-center gap-2"><Icon className="size-4 text-muted" />{d.name}{d.id === current && <Badge tone="primary">This device</Badge>}</span>}
              description={ended ? "Signed out · must unlock with password to continue" : `${d.platform} · ${d.status === "online" ? "active" : `last active ${timeAgo(d.lastSeen)}`}`}
            >
              {d.id !== current && !ended && <Button variant="ghost" size="sm" className="text-danger hover:bg-danger-light hover:text-danger" onClick={() => setEnding(d.id)}>Sign out</Button>}
              {ended && <Badge tone="neutral">Signed out</Badge>}
            </SettingRow>
          );
        })}
      </SettingsSection>

      <Button variant="danger-outline" onClick={() => setLeaving(true)}><LogOut /> Sign out of SecureSync</Button>

      <PasswordDialog open={pw} onOpenChange={setPw} />
      <ConfirmDialog
        open={!!ending}
        onOpenChange={(o) => !o && setEnding(undefined)}
        title={`Sign out ${endingDev?.name}?`}
        description="It stays paired, but needs your password before it can open SecureSync again."
        confirmLabel="Sign out device"
        onConfirm={() => {
          if (!endingDev) return;
          setPref("endedSessions", [...prefs.endedSessions, endingDev.id]);
          useDemo.getState().log({ type: "security", title: "Session ended", detail: `${endingDev.name} signed out remotely`, status: "info", deviceId: endingDev.id });
          toast.success(`${endingDev.name} signed out`);
        }}
      />
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        tone="primary"
        title="Sign out of SecureSync?"
        description="Your files stay in private storage on this device. You'll need your fingerprint or password to get back in."
        confirmLabel="Sign out"
        onConfirm={() => { signOut(); router.push("/login/"); }}
      />
    </>
  );
}
