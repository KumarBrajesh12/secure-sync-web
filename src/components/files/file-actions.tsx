"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ContextMenu as CM } from "radix-ui";
import {
  ArrowDownToLine,
  Copy,
  Download,
  Fingerprint,
  FolderInput,
  Info,
  Lock,
  LockOpen,
  Pencil,
  Share2,
  Star,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import type { FileItem } from "@/types";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PromptDialog } from "@/components/common/prompt-dialog";
import { extOf } from "@/components/common/file-icon";
import { cn } from "@/lib/utils";

export type FileAction = "details" | "favorite" | "rename" | "move" | "copy" | "export" | "encrypt" | "decrypt" | "share" | "delete" | "import";

interface ActionDef {
  id: FileAction;
  label: string;
  icon: LucideIcon;
  danger?: boolean;
  disabled?: boolean;
  separatorBefore?: boolean;
}

/** Which actions make sense for a file, from the current device's point of view. */
export function actionsFor(f: FileItem, deviceId: string): ActionDef[] {
  const local = !!f.replicas[deviceId];
  if (!local) {
    return [
      { id: "details", label: "View details", icon: Info },
      { id: "import", label: "Import to this device", icon: ArrowDownToLine },
      { id: "favorite", label: f.favorite ? "Remove from favorites" : "Add to favorites", icon: Star },
    ];
  }
  return [
    { id: "details", label: "View details", icon: Info },
    { id: "favorite", label: f.favorite ? "Remove from favorites" : "Add to favorites", icon: Star },
    { id: "rename", label: "Rename", icon: Pencil, separatorBefore: true },
    { id: "move", label: "Move to folder", icon: FolderInput },
    { id: "copy", label: "Make a copy", icon: Copy },
    { id: "export", label: "Export a copy", icon: Download },
    f.encrypted
      ? { id: "decrypt", label: "Decrypt", icon: LockOpen, separatorBefore: true }
      : { id: "encrypt", label: "Encrypt", icon: Lock, separatorBefore: true },
    { id: "share", label: "Share securely", icon: Share2 },
    { id: "delete", label: "Move to recycle bin", icon: Trash2, danger: true, separatorBefore: true },
  ];
}

type Pending =
  | { kind: "rename"; file: FileItem }
  | { kind: "move"; ids: string[] }
  | { kind: "delete"; ids: string[] }
  | { kind: "decrypt"; file: FileItem }
  | null;

/**
 * Owns the dialogs behind file actions so any list, grid, menu or drawer can
 * trigger them with `run(action, ids)`.
 */
export function useFileActions(opts: { onDetails?: (id: string) => void } = {}) {
  const files = useDemo((s) => s.files);
  const keys = useDemo((s) => s.keys);
  const devices = useDemo((s) => s.devices);
  const folders = useDemo((s) => s.folders);
  const device = useCurrentDevice();
  const store = useDemo.getState;
  const router = useRouter();
  const [pending, setPending] = React.useState<Pending>(null);
  const [moveTo, setMoveTo] = React.useState("");

  const byId = React.useCallback((id: string) => files.find((f) => f.id === id), [files]);

  const run = React.useCallback(
    (action: FileAction, ids: string[]) => {
      const first = byId(ids[0]);
      if (!first) return;
      const s = store();
      switch (action) {
        case "details":
          opts.onDetails?.(first.id);
          break;
        case "favorite":
          ids.forEach((id) => s.toggleFavorite(id));
          break;
        case "rename":
          setPending({ kind: "rename", file: first });
          break;
        case "move":
          setMoveTo(first.folder);
          setPending({ kind: "move", ids });
          break;
        case "copy": {
          s.copyFile(first.id);
          toast.success(`Copy of ${first.name} created`);
          break;
        }
        case "export":
          s.log({ type: "file", title: "File exported", detail: `${first.name} saved outside SecureSync`, status: "info", resource: first.name });
          toast.success(`${first.name} exported`, { description: "Demo: a real device saves a decrypted copy to a folder you choose." });
          break;
        case "encrypt": {
          const n = s.encryptFiles(ids);
          if (n) toast.success(n === 1 ? `${first.name} encrypted` : `${n} files encrypted`, { description: `Key${n > 1 ? "s" : ""} created and kept on ${device.name.replace("Alex's ", "")}.` });
          else toast("Nothing to encrypt", { description: "Selected files are already encrypted or not stored here." });
          break;
        }
        case "decrypt":
          setPending({ kind: "decrypt", file: first });
          break;
        case "share":
          toast(`Share ${first.name}`, { description: "Secure sharing arrives with the Shared Files flow.", action: { label: "Open", onClick: () => router.push("/app/shared/") } });
          break;
        case "delete":
          setPending({ kind: "delete", ids });
          break;
        case "import":
          router.push("/app/sync/");
          break;
      }
    },
    [byId, store, opts, device.name, router],
  );

  const deleting = pending?.kind === "delete" ? files.filter((f) => pending.ids.includes(f.id)) : [];
  const encCount = deleting.filter((f) => f.encrypted).length;
  const decryptKey = pending?.kind === "decrypt" ? keys.find((k) => k.id === pending.file.keyId) : undefined;
  const keyHere = decryptKey?.deviceId === device.id;
  const keyDevice = devices.find((d) => d.id === decryptKey?.deviceId);

  const dialogs = (
    <>
      <PromptDialog
        open={pending?.kind === "rename"}
        onOpenChange={(o) => !o && setPending(null)}
        title="Rename file"
        label="File name"
        initial={pending?.kind === "rename" ? pending.file.name : ""}
        selectStem
        validate={(v) => {
          if (pending?.kind !== "rename") return null;
          const f = pending.file;
          if (/[\\/:*?"<>|]/.test(v)) return "Names can't contain \\ / : * ? \" < > |";
          if (files.some((x) => x.id !== f.id && !x.deletedAt && x.folder === f.folder && x.name.toLowerCase() === v.toLowerCase())) return "A file with this name already exists in this folder";
          return null;
        }}
        onSubmit={(v) => {
          if (pending?.kind !== "rename") return;
          const f = pending.file;
          const oldExt = extOf(f.name);
          store().renameFile(f.id, v);
          toast.success("File renamed", { description: oldExt && extOf(v) !== oldExt ? "Heads up: the file extension changed." : undefined });
        }}
      />

      <Dialog open={pending?.kind === "move"} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent title="Move to folder" description={pending?.kind === "move" && pending.ids.length > 1 ? `${pending.ids.length} files selected` : undefined}>
          <div className="space-y-1.5">
            <Label htmlFor="move-folder">Destination</Label>
            <NativeSelect id="move-folder" value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
              {folders.map((f) => <option key={f}>{f}</option>)}
            </NativeSelect>
          </div>
          <DialogFooter className="mt-5">
            <Button variant="outline" onClick={() => setPending(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (pending?.kind !== "move") return;
                store().moveFiles(pending.ids, moveTo);
                toast.success(`Moved to ${moveTo}`);
                setPending(null);
              }}
            >
              Move
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={pending?.kind === "delete"}
        onOpenChange={(o) => !o && setPending(null)}
        title={deleting.length === 1 ? `Move “${deleting[0]?.name}” to the recycle bin?` : `Move ${deleting.length} files to the recycle bin?`}
        description="You can restore from Settings › Storage until the bin is emptied."
        confirmLabel="Move to bin"
        onConfirm={() => {
          if (pending?.kind !== "delete") return;
          store().deleteFiles(pending.ids);
          toast.success(deleting.length === 1 ? "Moved to recycle bin" : `${deleting.length} files moved to recycle bin`, {
            description: encCount ? `${encCount} encryption ${encCount === 1 ? "key is" : "keys are"} retained on this device.` : undefined,
          });
        }}
      >
        {encCount > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl bg-primary-light/60 px-3 py-2.5 text-[13px] text-muted">
            <Lock className="mt-0.5 size-4 shrink-0 text-primary" />
            <span><span className="font-medium text-foreground">{encCount} encrypted {encCount === 1 ? "file" : "files"}.</span> The {encCount === 1 ? "key stays" : "keys stay"} in Key Manager on the device that created {encCount === 1 ? "it" : "them"}, so recovered copies can still be opened.</span>
          </div>
        )}
      </ConfirmDialog>

      <Dialog open={pending?.kind === "decrypt"} onOpenChange={(o) => !o && setPending(null)}>
        <DialogContent
          title="Authorize decryption"
          description={pending?.kind === "decrypt" ? pending.file.name : undefined}
          icon={<div className="rounded-xl bg-primary-light p-2 text-primary"><Fingerprint className="size-5" /></div>}
        >
          {keyHere ? (
            <p className="text-[13px] text-muted">The file will be stored as a standard (unencrypted) file on this device. Its key is <span className="font-medium text-foreground">kept</span> in Key Manager so other encrypted copies stay readable.</p>
          ) : (
            <p className="text-[13px] text-muted">
              This file&apos;s key lives on <span className="font-medium text-foreground">{keyDevice?.name ?? "another device"}</span>. Keys never sync, so decryption must be approved there. {keyDevice?.status === "online" ? "A request will be sent to that device." : "That device is offline right now."}
            </p>
          )}
          <DialogFooter className="mt-5">
            <Button variant="outline" onClick={() => setPending(null)}>Cancel</Button>
            {keyHere ? (
              <Button
                onClick={() => {
                  if (pending?.kind !== "decrypt") return;
                  store().decryptFile(pending.file.id);
                  toast.success(`${pending.file.name} decrypted`, { description: "Demo: fingerprint confirmation simulated." });
                  setPending(null);
                }}
              >
                <Fingerprint /> Confirm with fingerprint
              </Button>
            ) : (
              <Button
                disabled={keyDevice?.status !== "online"}
                onClick={() => {
                  toast.success("Decryption request sent", { description: `Approve it on ${keyDevice?.name}.` });
                  setPending(null);
                }}
              >
                Request approval
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

  return { run, dialogs };
}

/** "⋯" dropdown for a single file. */
export function FileActionsMenu({ file, onAction, children }: { file: FileItem; onAction: (a: FileAction) => void; children: React.ReactNode }) {
  const device = useCurrentDevice();
  return (
    <Menu>
      <MenuTrigger asChild>{children}</MenuTrigger>
      <MenuContent className="w-[220px]">
        {actionsFor(file, device.id).map((a) => (
          <React.Fragment key={a.id}>
            {a.separatorBefore && <MenuSeparator />}
            <MenuItem danger={a.danger} disabled={a.disabled} onSelect={() => onAction(a.id)}>
              <a.icon /> {a.label}
            </MenuItem>
          </React.Fragment>
        ))}
      </MenuContent>
    </Menu>
  );
}

/** Right-click (desktop) / long-press menu wrapping a row or card. */
export function FileContextMenu({ file, onAction, children }: { file: FileItem; onAction: (a: FileAction) => void; children: React.ReactNode }) {
  const device = useCurrentDevice();
  return (
    <CM.Root>
      <CM.Trigger asChild>{children}</CM.Trigger>
      <CM.Portal>
        <CM.Content className="z-50 min-w-[220px] overflow-hidden rounded-xl border border-border bg-surface p-1.5 shadow-[var(--shadow-pop)] animate-fade-in">
          {actionsFor(file, device.id).map((a) => (
            <React.Fragment key={a.id}>
              {a.separatorBefore && <CM.Separator className="my-1 h-px bg-border" />}
              <CM.Item
                onSelect={() => onAction(a.id)}
                className={cn(
                  "flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] outline-none [&_svg]:size-4",
                  a.danger ? "text-danger data-[highlighted]:bg-danger-light" : "data-[highlighted]:bg-primary-light [&_svg]:text-muted",
                )}
              >
                <a.icon /> {a.label}
              </CM.Item>
            </React.Fragment>
          ))}
        </CM.Content>
      </CM.Portal>
    </CM.Root>
  );
}
