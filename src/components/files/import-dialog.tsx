"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CloudOff, FileUp, Lock, LockOpen, Trash2, Upload } from "lucide-react";
import { useDemo, useCurrentDevice, type ImportMeta } from "@/store/demo-store";
import { formatBytes } from "@/lib/format";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { FileIcon } from "@/components/common/file-icon";
import { cn } from "@/lib/utils";

const SAMPLES: ImportMeta[] = [
  { name: "Scanned Receipt.jpg", size: 1.4 * 1024 ** 2 },
  { name: "Lease Agreement.pdf", size: 820 * 1024 },
  { name: "Podcast Draft.wav", size: 64 * 1024 ** 2 },
];

/**
 * Import files into private storage.
 * The browser picker gives us File objects — we read ONLY name, size and date.
 * Contents are never read, uploaded or stored by the prototype.
 */
export function ImportDialog({ open, onOpenChange, defaultFolder, defaultEncrypt: explicitEncrypt }: { open: boolean; onOpenChange: (o: boolean) => void; defaultFolder?: string; defaultEncrypt?: boolean }) {
  const encryptPref = useDemo((s) => s.prefs.encryptDefault);
  const defaultEncrypt = explicitEncrypt ?? encryptPref === "Encrypt";
  const router = useRouter();
  const folders = useDemo((s) => s.folders);
  const importFiles = useDemo((s) => s.importFiles);
  const device = useCurrentDevice();
  const [items, setItems] = React.useState<ImportMeta[]>([]);
  const [folder, setFolder] = React.useState(defaultFolder ?? "Inbox");
  const [encrypt, setEncrypt] = React.useState(defaultEncrypt);
  const [drag, setDrag] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);

  const reset = () => {
    setItems([]);
    setEncrypt(defaultEncrypt);
    setFolder(defaultFolder ?? "Inbox");
  };

  const add = (list: FileList | null) => {
    if (!list) return;
    const metas = Array.from(list).map((f) => ({ name: f.name, size: f.size, lastModified: f.lastModified }));
    setItems((prev) => [...prev, ...metas]);
  };

  const total = items.reduce((n, i) => n + i.size, 0);

  const submit = () => {
    const ids = importFiles(items, { folder, encrypt });
    toast.success(`${ids.length} ${ids.length === 1 ? "file" : "files"} added to ${folder}`, {
      description: encrypt ? "Encrypted with new keys kept on this device." : "Stored in private storage on this device.",
      action: { label: "View", onClick: () => router.push(ids.length === 1 ? `/app/files/?file=${ids[0]}` : "/app/files/") },
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent title="Import files" description={`Add files to private storage on ${device.name.replace("Alex's ", "")}. Any file type is accepted.`} className="sm:max-w-xl">
        <input ref={input} type="file" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
          className={cn("flex flex-col items-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors", drag ? "border-primary bg-primary-light" : "border-border-strong bg-surface-muted")}
        >
          <div className="flex size-12 items-center justify-center rounded-2xl bg-surface text-primary shadow-sm"><FileUp className="size-6" /></div>
          <div className="mt-3 text-sm font-medium">Drop files here or <button type="button" className="text-primary-strong underline-offset-2 hover:underline" onClick={() => input.current?.click()}>browse</button></div>
          <div className="mt-0.5 text-[12px] text-muted">Documents, media, archives, apps — every format is stored and synced</div>
          {items.length === 0 && (
            <button type="button" className="mt-3 text-[12px] font-medium text-muted underline-offset-2 hover:text-foreground hover:underline" onClick={() => setItems(SAMPLES)}>
              or use sample files
            </button>
          )}
        </div>

        {items.length > 0 && (
          <div className="mt-4 max-h-48 divide-y divide-border overflow-y-auto rounded-xl border border-border">
            {items.map((it, i) => (
              <div key={`${it.name}-${i}`} className="flex items-center gap-3 px-3 py-2">
                <FileIcon name={it.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{it.name}</div>
                  <div className="text-[12px] text-muted">{formatBytes(it.size)}</div>
                </div>
                <Button variant="ghost" size="icon-sm" aria-label={`Remove ${it.name}`} onClick={() => setItems(items.filter((_, j) => j !== i))}><Trash2 /></Button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="import-folder">Folder</Label>
            <NativeSelect id="import-folder" value={folder} onChange={(e) => setFolder(e.target.value)}>
              {folders.map((f) => <option key={f}>{f}</option>)}
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label>Protection</Label>
            <div className="grid grid-cols-2 gap-1 rounded-[var(--radius-button)] bg-surface-muted p-1">
              {[
                [false, LockOpen, "Standard"],
                [true, Lock, "Encrypt"],
              ].map(([v, I, l]) => {
                const Icon = I as typeof Lock;
                return (
                  <button key={l as string} type="button" onClick={() => setEncrypt(v as boolean)} className={cn("flex h-8 items-center justify-center gap-1.5 rounded-lg text-[13px]", encrypt === v ? "bg-surface font-medium shadow-sm" : "text-muted")}>
                    <Icon className={cn("size-3.5", encrypt === v && v && "text-primary")} /> {l as string}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        {encrypt && (
          <p className="mt-3 rounded-xl bg-primary-light/60 px-3 py-2 text-[12px] text-muted">
            A new key is created for each file and stays on {device.name.replace("Alex's ", "")}. It never syncs with the file — other devices get the encrypted copy only.
          </p>
        )}
        <p className="mt-3 flex items-center gap-1.5 text-[12px] text-subtle"><CloudOff className="size-3.5" /> Prototype records names and sizes only. Contents never leave your device.</p>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!items.length} onClick={submit}>
            <Upload /> Import {items.length ? `${items.length} · ${formatBytes(total)}` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
