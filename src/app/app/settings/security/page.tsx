"use client";

import { Fingerprint, Lock } from "lucide-react";
import { useDemo } from "@/store/demo-store";
import { SettingsSection, SettingRow, SegmentRow, ToggleRow } from "@/components/common/settings";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DemoNote } from "@/components/common/page";
import { comingSoon } from "@/lib/demo";

export default function SecuritySettingsPage() {
  const lock = useDemo((s) => s.lock);
  return (
    <>
      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-primary-light text-primary"><Fingerprint className="size-7" strokeWidth={1.5} /></div>
        <div className="flex-1">
          <div className="font-semibold">App lock is on</div>
          <p className="text-[13px] text-muted">SecureSync asks for your fingerprint or face each time it opens, with a PIN as fallback.</p>
        </div>
        <Button variant="outline" onClick={lock}><Lock /> Lock now</Button>
      </Card>

      <SettingsSection title="Unlock">
        <ToggleRow title="Biometric unlock" description="Fingerprint / face via the device's own secure prompt" defaultOn />
        <SettingRow title="PIN" description="6-digit fallback PIN is set">
          <Button variant="outline" size="sm" onClick={() => comingSoon("Change PIN")}>Change PIN</Button>
        </SettingRow>
        <SegmentRow title="Auto-lock" description="Lock after inactivity" options={["1 min", "5 min", "15 min", "Never"]} defaultValue="5 min" />
      </SettingsSection>

      <SettingsSection title="Encryption">
        <SegmentRow title="Default for new files" options={["Ask each time", "Encrypt", "Standard"]} />
        <ToggleRow title="Require unlock to decrypt" description="Re-authenticate before opening any encrypted file" defaultOn />
        <ToggleRow title="Keep keys after file deletion" description="Retain the key so recovered copies can still be opened" defaultOn />
      </SettingsSection>

      <SettingsSection title="Privacy">
        <ToggleRow title="Hide files from system file manager" description="Files stay inside SecureSync's private storage" defaultOn />
        <ToggleRow title="Block screenshots of encrypted files" defaultOn />
        <ToggleRow title="Security notifications" description="New device, failed unlock, key destroyed" defaultOn />
      </SettingsSection>

      <SettingsSection title="Recovery">
        <SettingRow title="Encrypted recovery kit" description="Lets you restore keys if this device is lost. Stored where you choose — never on our servers.">
          <Button variant="secondary" size="sm" onClick={() => comingSoon("Create recovery kit")}>Create kit</Button>
        </SettingRow>
      </SettingsSection>
      <DemoNote>Biometric and PIN prompts are simulated in the web prototype.</DemoNote>
    </>
  );
}
