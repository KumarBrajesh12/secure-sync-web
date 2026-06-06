"use client";

import { CloudOff, HardDrive, Trash2 } from "lucide-react";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { bytesOn, PRIVATE_QUOTA } from "@/lib/sync";
import { formatBytes, formatDate } from "@/lib/format";
import { SettingsSection, SettingRow, SegmentRow, ToggleRow } from "@/components/common/settings";
import { FileIcon } from "@/components/common/file-icon";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/controls";
import { comingSoon } from "@/lib/demo";

export default function StorageSettingsPage() {
  const files = useDemo((s) => s.files);
  const current = useCurrentDevice();
  const used = bytesOn(current.id, files);
  const bin = files.filter((f) => f.deletedAt);

  return (
    <>
      <Card className="p-5">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary-light text-primary"><HardDrive className="size-5" /></div>
          <div className="flex-1">
            <div className="font-semibold">Private storage on {current.name.replace("Alex's ", "")}</div>
            <div className="text-[13px] text-muted">App-controlled folder · hidden from the system file manager</div>
          </div>
        </div>
        <div className="mt-5 flex items-end justify-between">
          <div className="text-2xl font-semibold">{formatBytes(used)}</div>
          <div className="text-[13px] text-muted">of {formatBytes(PRIVATE_QUOTA, 0)} allotted · {formatBytes(PRIVATE_QUOTA - used)} free</div>
        </div>
        <Progress value={(used / PRIVATE_QUOTA) * 100} className="mt-2 h-2.5" />
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-surface-muted px-3 py-2.5 text-[12px] text-muted">
          <CloudOff className="size-4 text-primary" /> SecureSync has no cloud storage. Files exist only on devices you own.
        </div>
      </Card>

      <SettingsSection title="Recycle bin" description="Deleted files are kept here before permanent removal. Their encryption keys are retained separately.">
        {bin.length === 0 && <SettingRow title="Recycle bin is empty" />}
        {bin.map((f) => (
          <SettingRow key={f.id} title={<span className="flex items-center gap-2"><FileIcon name={f.name} size="sm" />{f.name}</span>} description={`${formatBytes(f.size)} · deleted ${formatDate(f.deletedAt!)}`}>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => comingSoon("Restore file")}>Restore</Button>
              <Button variant="ghost" size="sm" className="text-danger" onClick={() => comingSoon("Delete permanently")}><Trash2 /> Delete</Button>
            </div>
          </SettingRow>
        ))}
      </SettingsSection>

      <SettingsSection title="Retention & cleanup">
        <SegmentRow title="Empty recycle bin after" options={["7 days", "30 days", "90 days", "Never"]} defaultValue="30 days" />
        <ToggleRow title="Remove imported previews when space is low" description="Keeps files on their source device" />
        <SettingRow title="Thumbnail & preview cache" description="42 MB">
          <Button variant="outline" size="sm" onClick={() => comingSoon("Clear cache")}>Clear cache</Button>
        </SettingRow>
      </SettingsSection>
    </>
  );
}
