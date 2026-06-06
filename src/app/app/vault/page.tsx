"use client";

import { FolderLock, KeyRound, Lock, LockOpen, ShieldCheck, Upload } from "lucide-react";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { formatBytes, formatDate, timeAgo } from "@/lib/format";
import { PageHeader, StatCard } from "@/components/common/page";
import { FileIcon } from "@/components/common/file-icon";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { comingSoon } from "@/lib/demo";

export default function VaultPage() {
  const files = useDemo((s) => s.files);
  const keys = useDemo((s) => s.keys);
  const devices = useDemo((s) => s.devices);
  const current = useCurrentDevice();
  const enc = files.filter((f) => f.encrypted && !f.deletedAt);
  const bytes = enc.reduce((n, f) => n + f.size, 0);

  return (
    <>
      <PageHeader
        title="Secure Vault"
        description="Encrypted files. Content is unreadable without the key, and keys never leave the device that created them."
        actions={<Button onClick={() => comingSoon("Import & encrypt")}><Upload /> Import & encrypt</Button>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Vault status" value="Locked" icon={Lock} hint="Auto-locks after 5 min" />
        <StatCard label="Encrypted files" value={enc.length} icon={FolderLock} tone="warning" />
        <StatCard label="Encrypted size" value={formatBytes(bytes)} icon={ShieldCheck} tone="success" />
        <StatCard label="Keys on this device" value={keys.filter((k) => k.deviceId === current.id && k.status !== "destroyed").length} icon={KeyRound} tone="info" />
      </div>

      <Card className="mb-6 flex flex-col gap-3 border-peach bg-primary-light/40 p-4 sm:flex-row sm:items-center">
        <KeyRound className="size-5 shrink-0 text-primary" />
        <p className="flex-1 text-[13px] text-muted">
          <span className="font-medium text-foreground">Keys don&apos;t travel with files.</span> When an encrypted file syncs to another device it arrives still encrypted. Decrypting there needs your explicit authorization from the key&apos;s device.
        </p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {enc.map((f) => {
          const key = keys.find((k) => k.id === f.keyId);
          const keyDev = devices.find((d) => d.id === key?.deviceId);
          const keyHere = key?.deviceId === current.id;
          return (
            <Card key={f.id} className="p-4">
              <div className="flex items-start gap-3">
                <div className="relative">
                  <FileIcon name={f.name} />
                  <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-white ring-2 ring-surface"><Lock className="size-3" /></span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{f.name}</div>
                  <div className="text-[12px] text-muted">{formatBytes(f.size)} · encrypted {formatDate(f.createdAt)}</div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                {keyHere ? <Badge tone="success"><KeyRound /> Key on this device</Badge> : <Badge tone="warning"><KeyRound /> Key on {keyDev?.name.replace("Alex's ", "")}</Badge>}
                {f.replicas[current.id] ? <Badge tone="neutral">Stored here</Badge> : <Badge tone="outline">Not stored here</Badge>}
              </div>
              <div className="mt-3 text-[11px] text-subtle">{key?.algorithm} · last used {key?.lastUsedAt ? timeAgo(key.lastUsedAt) : "never"}</div>
              <div className="mt-4 flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => comingSoon(`Decrypt ${f.name}`)}><LockOpen /> Decrypt</Button>
                <Button variant="secondary" size="sm" className="flex-1" onClick={() => comingSoon(`Share ${f.name} securely`)}>Share securely</Button>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
