"use client";

import { Laptop, LogOut, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useDemo } from "@/store/demo-store";
import { USER } from "@/data/seed";
import { timeAgo } from "@/lib/format";
import { SettingsSection, SettingRow, SegmentRow, ToggleRow } from "@/components/common/settings";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { comingSoon } from "@/lib/demo";

export default function AccountSettingsPage() {
  const router = useRouter();
  const devices = useDemo((s) => s.devices);
  const signOut = useDemo((s) => s.signOut);
  const current = useDemo((s) => s.currentDeviceId);

  return (
    <>
      <Card className="p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-foreground text-xl font-semibold text-white">{USER.initials}</span>
          <div className="flex-1">
            <div className="text-lg font-semibold">{USER.name}</div>
            <div className="text-[13px] text-muted">{USER.email}</div>
            <Badge tone="primary" className="mt-2">{USER.plan}</Badge>
          </div>
          <Button variant="outline" onClick={() => comingSoon("Change photo")}>Change photo</Button>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Display name</Label><Input defaultValue={USER.name} /></div>
          <div className="space-y-1.5"><Label>Email</Label><Input defaultValue={USER.email} type="email" /></div>
        </div>
      </Card>

      <SettingsSection title="Preferences">
        <SegmentRow title="Default file view" options={["List", "Grid"]} />
        <SegmentRow title="Date format" options={["Relative", "Absolute"]} />
        <ToggleRow title="Show previews of files on other devices" description="Missing files appear as previews in My Files" defaultOn />
      </SettingsSection>

      <SettingsSection title="Password">
        <SettingRow title="Account password" description="Used when biometrics are unavailable. Changed 3 months ago.">
          <Button variant="outline" size="sm" onClick={() => comingSoon("Change password")}>Change</Button>
        </SettingRow>
      </SettingsSection>

      <SettingsSection title="Signed-in sessions" description="Each paired device holds its own session.">
        {devices.filter((d) => d.trusted).map((d) => (
          <SettingRow
            key={d.id}
            title={<span className="flex items-center gap-2">{d.kind === "phone" ? <Smartphone className="size-4 text-muted" /> : <Laptop className="size-4 text-muted" />}{d.name}{d.id === current && <Badge tone="primary">This device</Badge>}</span>}
            description={`${d.platform} · ${d.status === "online" ? "active" : `last active ${timeAgo(d.lastSeen)}`}`}
          >
            {d.id !== current && <Button variant="ghost" size="sm" className="text-danger" onClick={() => comingSoon("Sign out device")}>Sign out</Button>}
          </SettingRow>
        ))}
      </SettingsSection>

      <Button variant="danger-outline" onClick={() => { signOut(); router.push("/login/"); }}>
        <LogOut /> Sign out of SecureSync
      </Button>
    </>
  );
}
