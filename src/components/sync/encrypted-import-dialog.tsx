"use client";

import { KeyRound, Lock } from "lucide-react";
import type { FileDiff } from "@/lib/sync";
import { useDemo } from "@/store/demo-store";
import { formatBytes } from "@/lib/format";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileIcon } from "@/components/common/file-icon";

/** Shown before importing encrypted files: they arrive encrypted; keys never travel. */
export function EncryptedImportDialog({
  diffs,
  open,
  onOpenChange,
  onConfirm,
}: {
  diffs: FileDiff[];
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onConfirm: () => void;
}) {
  const keys = useDemo((s) => s.keys);
  const devices = useDemo((s) => s.devices);
  const enc = diffs.filter((d) => d.file.encrypted);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={`Import ${enc.length} encrypted ${enc.length === 1 ? "file" : "files"}?`}
        description="They'll be copied to this device still encrypted."
        icon={<div className="rounded-xl bg-primary-light p-2 text-primary"><Lock className="size-5" /></div>}
      >
        <div className="max-h-48 space-y-2 overflow-y-auto">
          {enc.map((d) => {
            const k = keys.find((x) => x.id === d.file.keyId);
            const kd = devices.find((x) => x.id === k?.deviceId);
            return (
              <div key={d.file.id} className="flex items-center gap-3 rounded-xl border border-border p-2.5">
                <FileIcon name={d.file.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{d.file.name}</div>
                  <div className="flex items-center gap-1 text-[12px] text-muted"><KeyRound className="size-3" /> Key on {kd?.name.replace("Alex's ", "") ?? "another device"} · {formatBytes(d.file.size)}</div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 rounded-xl bg-primary-light/60 px-3 py-2.5 text-[12px] text-muted">
          Encryption keys never sync. To open these files here, you&apos;ll need to authorize decryption from the device that holds the key — unless you&apos;ve already granted it.
        </p>
        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => { onConfirm(); onOpenChange(false); }}>Import encrypted</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
