"use client";

import * as React from "react";
import { toast } from "sonner";
import { Check, Copy, KeyRound, Lock, Network, Search, Share2 } from "lucide-react";
import type { Share, SharePermission } from "@/types";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { formatBytes } from "@/lib/format";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { Switch } from "@/components/ui/controls";
import { FileIcon } from "@/components/common/file-icon";
import { cn } from "@/lib/utils";

const PERMS: { id: SharePermission; label: string; hint: string }[] = [
  { id: "view", label: "View only", hint: "Opens in their SecureSync, can't save a copy" },
  { id: "download", label: "Download", hint: "Can keep a copy on their device" },
  { id: "upload", label: "Can upload", hint: "Can send new versions back to you" },
];
const EXPIRY: [string, number | undefined][] = [["1 hour", 1], ["24 hours", 24], ["7 days", 168], ["30 days", 720], ["Never", undefined]];

export function CreateShareDialog({ open, onOpenChange, fileId }: { open: boolean; onOpenChange: (o: boolean) => void; fileId?: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <ShareForm initialFileId={fileId} onClose={() => onOpenChange(false)} />}
    </Dialog>
  );
}

function ShareForm({ initialFileId, onClose }: { initialFileId?: string; onClose: () => void }) {
  const files = useDemo((s) => s.files);
  const keys = useDemo((s) => s.keys);
  const devices = useDemo((s) => s.devices);
  const createShare = useDemo((s) => s.createShare);
  const me = useCurrentDevice();
  const local = files.filter((f) => !f.deletedAt && f.replicas[me.id]).sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));

  const [fileId, setFileId] = React.useState(initialFileId && local.some((f) => f.id === initialFileId) ? initialFileId : "");
  const [q, setQ] = React.useState("");
  const [person, setPerson] = React.useState("");
  const [contact, setContact] = React.useState("");
  const [perm, setPerm] = React.useState<SharePermission>("download");
  const [expiry, setExpiry] = React.useState("24 hours");
  const [oneTime, setOneTime] = React.useState(false);
  const [decrypt, setDecrypt] = React.useState(false);
  const [touched, setTouched] = React.useState(false);
  const [created, setCreated] = React.useState<Share>();

  const file = local.find((f) => f.id === fileId);
  const key = keys.find((k) => k.id === file?.keyId);
  const keyHere = key?.deviceId === me.id;
  const keyDev = devices.find((d) => d.id === key?.deviceId);
  const contactOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) || /^\+?[\d\s-]{8,}$/.test(contact);
  const errors = { file: !file, person: !person.trim(), contact: !contactOk };
  const valid = !errors.file && !errors.person && !errors.contact;

  if (created) {
    return (
      <DialogContent title="Invitation ready" description={`Send this code to ${created.person}. They'll also need your approval when they connect.`} icon={<div className="rounded-xl bg-success-light p-2 text-success"><Check className="size-5" /></div>}>
        <div className="flex items-center gap-2 rounded-xl border border-dashed border-border-strong bg-surface-muted p-3">
          <KeyRound className="size-4 shrink-0 text-primary" />
          <code className="flex-1 truncate font-mono text-[15px] font-semibold tracking-wide">{created.code}</code>
          <Button variant="ghost" size="icon-sm" aria-label="Copy code" onClick={() => { void navigator.clipboard?.writeText(created.code ?? ""); toast.success("Invitation code copied"); }}><Copy /></Button>
        </div>
        <ol className="mt-4 space-y-2 text-[13px]">
          {[
            `${created.person} enters the code in SecureSync`,
            "Both of you confirm matching security words",
            `The file travels device-to-device through the secure tunnel${created.encrypted ? (created.decryptGranted ? " — they can decrypt it" : " — it stays encrypted for them") : ""}`,
          ].map((t, i) => (
            <li key={t} className="flex gap-2.5"><span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-semibold text-primary-strong">{i + 1}</span>{t}</li>
          ))}
        </ol>
        <DialogFooter className="mt-5">
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    );
  }

  return (
    <DialogContent title="Share securely" description="Files go straight from your device to theirs through an encrypted tunnel — never through a cloud." className="sm:max-w-xl" icon={<div className="rounded-xl bg-primary-light p-2 text-primary"><Share2 className="size-5" /></div>}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!valid || !file) return;
          const sh = createShare({ fileId: file.id, person: person.trim(), contact: contact.trim(), permission: perm, expiresInHours: EXPIRY.find(([l]) => l === expiry)?.[1], oneTime, decryptGranted: decrypt });
          if (sh) setCreated(sh);
        }}
      >
        <div className="space-y-1.5">
          <Label>File</Label>
          {file ? (
            <div className="flex items-center gap-3 rounded-xl border border-border p-2.5">
              <FileIcon name={file.name} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 truncate text-[13px] font-medium">{file.name}{file.encrypted && <Lock className="size-3.5 text-primary" />}</div>
                <div className="text-[12px] text-muted">{formatBytes(file.size)} · {file.folder}</div>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => setFileId("")}>Change</Button>
            </div>
          ) : (
            <div className={cn("rounded-xl border", touched && errors.file ? "border-danger" : "border-border")}>
              <div className="relative border-b border-border">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files on this device" className="h-10 w-full bg-transparent pl-9 pr-3 text-sm outline-none" />
              </div>
              <div className="max-h-40 overflow-y-auto p-1">
                {local.filter((f) => f.name.toLowerCase().includes(q.toLowerCase())).slice(0, 30).map((f) => (
                  <button type="button" key={f.id} onClick={() => setFileId(f.id)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-primary-light">
                    <FileIcon name={f.name} size="sm" className="size-7" />
                    <span className="min-w-0 flex-1 truncate text-[13px]">{f.name}</span>
                    {f.encrypted && <Lock className="size-3.5 text-primary" />}
                  </button>
                ))}
              </div>
            </div>
          )}
          {touched && errors.file && <p className="text-[12px] text-danger">Choose a file stored on this device</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sh-person">Recipient name</Label>
            <Input id="sh-person" value={person} onChange={(e) => setPerson(e.target.value)} placeholder="Priya Shah" className={touched && errors.person ? "border-danger" : ""} />
            {touched && errors.person && <p className="text-[12px] text-danger">Required</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sh-contact">Email or phone</Label>
            <Input id="sh-contact" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="priya@example.com" className={touched && errors.contact ? "border-danger" : ""} />
            {touched && errors.contact && <p className="text-[12px] text-danger">Enter a valid email or phone number</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Permission</Label>
          <div className="grid gap-2 sm:grid-cols-3">
            {PERMS.map((p) => (
              <button type="button" key={p.id} onClick={() => setPerm(p.id)} aria-pressed={perm === p.id} className={cn("rounded-xl border p-2.5 text-left transition-colors", perm === p.id ? "border-primary bg-primary-light/50" : "border-border hover:border-border-strong")}>
                <div className="text-[13px] font-medium">{p.label}</div>
                <div className="text-[11px] text-muted">{p.hint}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sh-exp">Expires after</Label>
            <NativeSelect id="sh-exp" value={expiry} onChange={(e) => setExpiry(e.target.value)}>
              {EXPIRY.map(([l]) => <option key={l}>{l}</option>)}
            </NativeSelect>
          </div>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 sm:mt-6">
            <span className="py-2 text-[13px]"><span className="font-medium">One-time access</span><span className="block text-[11px] text-muted">Closes after first open</span></span>
            <Switch checked={oneTime} onCheckedChange={setOneTime} />
          </label>
        </div>

        {file?.encrypted && (
          <div className="rounded-xl border border-peach bg-primary-light/40 p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-[13px] font-medium"><KeyRound className="size-4 text-primary" /> Let them decrypt</div>
                <div className="text-[12px] text-muted">
                  {keyHere ? "Grants a one-off decryption right for this recipient. Your key itself never leaves this device." : `The key is on ${keyDev?.name ?? "another device"} — grant decryption from there.`}
                </div>
              </div>
              <Switch checked={decrypt} disabled={!keyHere} onCheckedChange={setDecrypt} aria-label="Let them decrypt" />
            </div>
            {!decrypt && <p className="mt-2 text-[12px] text-muted">Without this, they receive the file still encrypted.</p>}
          </div>
        )}

        <p className="flex items-center gap-1.5 text-[12px] text-subtle"><Network className="size-3.5" /> Delivered through the secure tunnel after a two-way handshake.</p>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit">Create invitation</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
