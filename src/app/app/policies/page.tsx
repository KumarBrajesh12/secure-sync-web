"use client";

import { ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/common/page";
import { SettingsSection, SegmentRow, ToggleRow } from "@/components/common/settings";
import { Card } from "@/components/ui/card";

export default function PoliciesPage() {
  return (
    <>
      <PageHeader title="Security Policies" description="Rules every member device enforces locally. Admins set rules — they never gain access to plaintext files." />
      <div className="max-w-3xl space-y-6">
        <Card className="flex items-start gap-3 border-peach bg-primary-light/40 p-4">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
          <p className="text-[13px] text-muted">
            <span className="font-medium text-foreground">Zero-knowledge administration.</span> Policies travel to devices as signed configuration. Encryption keys and file content never pass through the organization.
          </p>
        </Card>
        <SettingsSection title="Encryption">
          <ToggleRow title="Require encryption for Finance & Legal folders" defaultOn />
          <ToggleRow title="Require encryption for all new files" />
          <SegmentRow title="Minimum unlock method" options={["PIN", "Biometric + PIN", "Biometric + password"]} defaultValue="Biometric + PIN" />
        </SettingsSection>
        <SettingsSection title="Devices & access">
          <ToggleRow title="Admin approval for new devices" defaultOn />
          <ToggleRow title="Allow remote access through secure tunnel" defaultOn />
          <SegmentRow title="Revoke devices inactive for" options={["30 days", "90 days", "Never"]} defaultValue="90 days" />
        </SettingsSection>
        <SettingsSection title="Sharing">
          <ToggleRow title="Restrict sharing to organization members" />
          <SegmentRow title="Invitation expiry" options={["1 hour", "24 hours", "7 days"]} defaultValue="24 hours" />
          <ToggleRow title="Allow granting decryption to external recipients" />
        </SettingsSection>
        <SettingsSection title="Recovery & audit">
          <ToggleRow title="Require personal recovery kit" defaultOn />
          <SegmentRow title="Audit log retention" options={["90 days", "1 year", "3 years"]} defaultValue="1 year" />
        </SettingsSection>
      </div>
    </>
  );
}
