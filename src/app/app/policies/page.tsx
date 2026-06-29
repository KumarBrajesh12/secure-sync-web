"use client";

import * as React from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import type { OrgPolicies } from "@/types";
import { useDemo } from "@/store/demo-store";
import { PageHeader } from "@/components/common/page";
import { SettingsSection, SettingRow, SegmentRow } from "@/components/common/settings";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";

export default function PoliciesPage() {
  const saved = useDemo((s) => s.org.policies);
  const save = useDemo((s) => s.savePolicies);
  const [draft, setDraft] = React.useState<OrgPolicies>(saved);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const set = <K extends keyof OrgPolicies>(k: K, v: OrgPolicies[K]) => setDraft((d) => ({ ...d, [k]: v }));

  type BoolKey = { [P in keyof OrgPolicies]: OrgPolicies[P] extends boolean ? P : never }[keyof OrgPolicies];
  const toggle = (k: BoolKey, title: string, description?: string) => (
    <SettingRow key={k} title={title} description={description}>
      <Switch checked={draft[k] as boolean} onCheckedChange={(v) => set(k, v as never)} aria-label={title} />
    </SettingRow>
  );

  return (
    <>
      <PageHeader title="Security Policies" description="Rules every member device enforces locally. Admins set rules — they never gain access to plaintext files." />
      <div className="max-w-3xl space-y-6 pb-20">
        <Card className="flex items-start gap-3 border-peach bg-primary-light/40 p-4">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
          <p className="text-[13px] text-muted">
            <span className="font-medium text-foreground">Zero-knowledge administration.</span> Policies travel to devices as signed configuration. Encryption keys and file content never pass through the organization.
          </p>
        </Card>
        <SettingsSection title="Encryption">
          {toggle("encryptSensitive", "Require encryption for Finance & Legal folders")}
          {toggle("encryptAll", "Require encryption for all new files")}
          <SegmentRow title="Minimum unlock method" options={["PIN", "Biometric + PIN", "Biometric + password"] as const} value={draft.minUnlock} onChange={(v) => set("minUnlock", v)} />
        </SettingsSection>
        <SettingsSection title="Devices & access">
          {toggle("approveDevices", "Admin approval for new devices")}
          {toggle("remoteAccess", "Allow remote access through secure tunnel", "When off, devices sync only on the same local network")}
          <SegmentRow title="Revoke devices inactive for" options={["30 days", "90 days", "Never"] as const} value={draft.revokeInactive} onChange={(v) => set("revokeInactive", v)} />
        </SettingsSection>
        <SettingsSection title="Sharing">
          {toggle("internalOnly", "Restrict sharing to organization members")}
          <SegmentRow title="Invitation expiry" options={["1 hour", "24 hours", "7 days"] as const} value={draft.inviteExpiry} onChange={(v) => set("inviteExpiry", v)} />
          {toggle("externalDecrypt", "Allow granting decryption to external recipients")}
        </SettingsSection>
        <SettingsSection title="Recovery & audit">
          {toggle("recoveryKit", "Require personal recovery kit")}
          <SegmentRow title="Audit log retention" options={["90 days", "1 year", "3 years"] as const} value={draft.auditRetention} onChange={(v) => set("auditRetention", v)} />
        </SettingsSection>
      </div>

      {dirty && (
        <div className="fixed inset-x-3 bottom-20 z-30 mx-auto flex max-w-xl items-center gap-2 rounded-2xl border border-border bg-foreground p-2 pl-4 text-white shadow-[var(--shadow-pop)] animate-fade-in md:bottom-6 lg:left-[248px]">
          <span className="flex-1 text-[13px]">Unsaved policy changes</span>
          <Button size="sm" variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={() => setDraft(saved)}>Discard</Button>
          <Button size="sm" onClick={() => { save(draft); toast.success("Policies published", { description: "Member devices apply them on their next connection." }); }}>Publish</Button>
        </div>
      )}
    </>
  );
}
