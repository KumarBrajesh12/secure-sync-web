"use client";

import * as React from "react";
import { toast } from "sonner";
import { CloudOff, HardDrive, Lock, RotateCcw, Trash2 } from "lucide-react";
import type { FileItem } from "@/types";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { bytesOn, PRIVATE_QUOTA } from "@/lib/sync";
import { formatBytes, formatDate } from "@/lib/format";
import { SettingsSection, SettingRow, PrefSegment, ToggleRow } from "@/components/common/settings";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FileIcon } from "@/components/common/file-icon";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/controls";

export default function StorageSettingsPage() {
  const files = useDemo((s) => s.files);
  const prefs = useDemo((s) => s.prefs);
  const store = useDemo.getState;
  const current = useCurrentDevice();
  const used = bytesOn(current.id, files);
  const bin = files.filter((f) => f.deletedAt).sort((a, b) => b.deletedAt!.localeCompare(a.deletedAt!));
  const binBytes = bin.reduce((n, f) => n + f.size, 0);
  const [purging, setPurging] = React.useState<FileItem>();
  const [emptying, setEmptying] = React.useState(false);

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
        <div className="mt-5 flex flex-wrap items-end justify-between gap-2">
          <div className="text-2xl font-semibold">{formatBytes(used)}</div>
          <div className="text-[13px] text-muted">of {formatBytes(PRIVATE_QUOTA, 0)} allotted · {formatBytes(PRIVATE_QUOTA - used)} free</div>
        </div>
        <Progress value={(used / PRIVATE_QUOTA) * 100} className="mt-2 h-2.5" />
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[12px]">
          {[["Files", formatBytes(used)], ["Recycle bin", formatBytes(binBytes)], ["Cache", formatBytes(prefs.cacheBytes)]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-surface-muted p-2.5"><div className="font-semibold">{v}</div><div className="text-muted">{k}</div></div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-surface-muted px-3 py-2.5 text-[12px] text-muted">
          <CloudOff className="size-4 shrink-0 text-primary" /> SecureSync has no cloud storage. Files exist only on devices you own.
        </div>
      </Card>

      <SettingsSection title="Recycle bin" description="Deleted files wait here before permanent removal. Encryption keys are retained separately in Key Manager.">
        {bin.length === 0 && <SettingRow title="Recycle bin is empty" description="Files you delete appear here." />}
        {bin.map((f) => (
          <SettingRow
            key={f.id}
            title={<span className="flex min-w-0 items-center gap-2"><FileIcon name={f.name} size="sm" /><span className="truncate">{f.name}</span>{f.encrypted && <Lock className="size-3.5 shrink-0 text-primary" />}</span>}
            description={`${formatBytes(f.size)} · deleted ${formatDate(f.deletedAt!)} · from ${f.folder}`}
          >
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => { store().restoreFile(f.id); toast.success(`${f.name} restored`, { description: `Back in ${f.folder}.` }); }}><RotateCcw /> Restore</Button>
              <Button variant="ghost" size="sm" className="text-danger hover:bg-danger-light hover:text-danger" onClick={() => setPurging(f)}><Trash2 /> Delete</Button>
            </div>
          </SettingRow>
        ))}
        {bin.length > 1 && (
          <div className="flex justify-end px-5 py-3">
            <Button variant="danger-outline" size="sm" onClick={() => setEmptying(true)}><Trash2 /> Empty recycle bin</Button>
          </div>
        )}
      </SettingsSection>

      <SettingsSection title="Retention & cleanup">
        <PrefSegment pref="binRetention" title="Empty recycle bin after" options={["7 days", "30 days", "90 days", "Never"] as const} />
        <ToggleRow pref="autoCleanup" title="Free space automatically" description="Remove local copies that also exist on another device when space is low" />
        <SettingRow title="Thumbnail & preview cache" description={prefs.cacheBytes ? `${formatBytes(prefs.cacheBytes)} · rebuilt as you browse` : "Empty"}>
          <Button variant="outline" size="sm" disabled={!prefs.cacheBytes} onClick={() => { store().setPref("cacheBytes", 0); toast.success("Cache cleared"); }}>Clear cache</Button>
        </SettingRow>
      </SettingsSection>

      <ConfirmDialog
        open={!!purging}
        onOpenChange={(o) => !o && setPurging(undefined)}
        title={`Permanently delete ${purging?.name}?`}
        description="It's removed from this device for good. This can't be undone."
        confirmLabel="Delete permanently"
        onConfirm={() => {
          if (!purging) return;
          store().purgeFile(purging.id);
          toast.success("Deleted permanently", { description: purging.encrypted ? "Its encryption key is still retained in Key Manager." : undefined });
        }}
      >
        {purging?.encrypted && <p className="rounded-xl bg-primary-light/60 px-3 py-2.5 text-[12px] text-muted">The key stays in Key Manager, so copies that exist elsewhere can still be opened.</p>}
      </ConfirmDialog>
      <ConfirmDialog
        open={emptying}
        onOpenChange={setEmptying}
        title={`Permanently delete ${bin.length} files?`}
        description={`${formatBytes(binBytes)} will be freed. This can't be undone.`}
        confirmLabel="Empty recycle bin"
        onConfirm={() => {
          const n = store().emptyRecycleBin();
          toast.success(`${n} files deleted permanently`);
        }}
      />
    </>
  );
}
