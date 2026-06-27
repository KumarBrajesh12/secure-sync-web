"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Fingerprint, KeyRound, Lock } from "lucide-react";
import { useDemo } from "@/store/demo-store";
import { timeAgo } from "@/lib/format";
import { SettingsSection, SettingRow, PrefSegment, ToggleRow } from "@/components/common/settings";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { DemoNote } from "@/components/common/page";

function PinDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const setPref = useDemo((s) => s.setPref);
  const [pin, setPin] = React.useState("");
  const [again, setAgain] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  const err = !/^\d{6}$/.test(pin) ? "PIN must be exactly 6 digits" : /^(\d)\1+$/.test(pin) || "0123456789".includes(pin) ? "Avoid repeated or sequential digits" : pin !== again ? "PINs don't match" : null;
  const reset = () => { setPin(""); setAgain(""); setTouched(false); };
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent title="Change PIN" description="Your fallback when fingerprint or face unlock isn't available.">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (err) return;
            setPref("pinChangedAt", new Date().toISOString());
            useDemo.getState().log({ type: "security", title: "PIN changed", detail: "App-lock PIN updated on this device", status: "success" });
            toast.success("PIN updated");
            reset();
            onOpenChange(false);
          }}
        >
          <div className="space-y-1.5"><Label htmlFor="pin1">New PIN</Label><Input id="pin1" inputMode="numeric" maxLength={6} type="password" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} autoComplete="off" /></div>
          <div className="space-y-1.5"><Label htmlFor="pin2">Repeat PIN</Label><Input id="pin2" inputMode="numeric" maxLength={6} type="password" value={again} onChange={(e) => setAgain(e.target.value.replace(/\D/g, ""))} autoComplete="off" /></div>
          {touched && err && <p className="text-[12px] text-danger">{err}</p>}
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Save PIN</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function SecuritySettingsPage() {
  const lock = useDemo((s) => s.lock);
  const prefs = useDemo((s) => s.prefs);
  const devices = useDemo((s) => s.devices);
  const [pin, setPin] = React.useState(false);
  const log = (title: string, detail: string) => useDemo.getState().log({ type: "security", title, detail, status: "info" });

  return (
    <>
      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-primary-light text-primary"><Fingerprint className="size-7" strokeWidth={1.5} /></div>
        <div className="flex-1">
          <div className="font-semibold">App lock is on</div>
          <p className="text-[13px] text-muted">
            {prefs.biometric ? "Fingerprint or face unlock, with your PIN as fallback." : "PIN unlock only."} {prefs.autoLock === "Never" ? "Auto-lock is off." : `Locks after ${prefs.autoLock} of inactivity.`}
          </p>
        </div>
        <Button variant="outline" onClick={lock}><Lock /> Lock now</Button>
      </Card>

      <SettingsSection title="Unlock">
        <ToggleRow pref="biometric" title="Biometric unlock" description="Fingerprint / face via the device's own secure prompt" onChange={(v) => log(v ? "Biometric unlock enabled" : "Biometric unlock disabled", v ? "Fingerprint or face can unlock SecureSync" : "PIN required to unlock")} />
        <SettingRow title="PIN" description={`6-digit fallback PIN · changed ${timeAgo(prefs.pinChangedAt)}`}>
          <Button variant="outline" size="sm" onClick={() => setPin(true)}>Change PIN</Button>
        </SettingRow>
        <PrefSegment pref="autoLock" title="Auto-lock" description="Lock after inactivity — try 1 min and leave the app alone" options={["1 min", "5 min", "15 min", "Never"] as const} />
      </SettingsSection>

      <SettingsSection title="Encryption">
        <PrefSegment pref="encryptDefault" title="Default for new files" options={["Ask each time", "Encrypt", "Standard"] as const} />
        <ToggleRow pref="requireUnlockToDecrypt" title="Require unlock to decrypt" description="Re-authenticate before opening any encrypted file" />
        <ToggleRow pref="keepKeys" title="Keep keys after file deletion" description="Retain the key so recovered copies can still be opened" onChange={(v) => !v && toast.warning("Keys will be destroyed with their files", { description: "Deleted encrypted files will become unrecoverable." })} />
      </SettingsSection>

      <SettingsSection title="Privacy">
        <ToggleRow pref="hideFromSystem" title="Hide files from system file manager" description="Files stay inside SecureSync's private storage" />
        <ToggleRow pref="blockScreenshots" title="Block screenshots of encrypted files" />
        <ToggleRow pref="securityNotifications" title="Security notifications" description="New device, failed unlock, key destroyed" />
      </SettingsSection>

      <SettingsSection title="Trusted devices">
        <SettingRow title={`${devices.filter((d) => d.trusted).length} trusted devices`} description="Pair, rename or revoke devices from the Devices page.">
          <Button variant="outline" size="sm" asChild><Link href="/app/devices/">Manage</Link></Button>
        </SettingRow>
      </SettingsSection>

      <SettingsSection title="Recovery">
        <SettingRow title="Encrypted recovery kit" description="Lets you restore keys if this device is lost. Stored where you choose — never on our servers.">
          <Button variant="secondary" size="sm" asChild><Link href="/app/keys/"><KeyRound /> Open Key Manager</Link></Button>
        </SettingRow>
      </SettingsSection>
      <DemoNote>Biometric and PIN prompts are simulated in the web prototype. Preferences are saved in this browser only.</DemoNote>

      <PinDialog open={pin} onOpenChange={setPin} />
    </>
  );
}
