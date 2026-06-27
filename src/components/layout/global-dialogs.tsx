"use client";

import { toast } from "sonner";
import { useUI } from "@/store/ui-store";
import { useDemo } from "@/store/demo-store";
import { ImportDialog } from "@/components/files/import-dialog";
import { PromptDialog } from "@/components/common/prompt-dialog";
import { PairDialog } from "@/components/devices/pair-dialog";
import { CreateShareDialog } from "@/components/sharing/create-share-dialog";

/** Dialogs that can be opened from anywhere (header, overview, quick actions). */
export function GlobalDialogs() {
  const dialog = useUI((s) => s.dialog);
  const close = useUI((s) => s.close);
  const folders = useDemo((s) => s.folders);
  const createFolder = useDemo((s) => s.createFolder);

  return (
    <>
      <ImportDialog
        key={dialog?.kind === "import" ? `${dialog.folder ?? "inbox"}-${dialog.encrypt ? 1 : 0}` : "closed"}
        open={dialog?.kind === "import"}
        defaultFolder={dialog?.kind === "import" ? dialog.folder : undefined}
        defaultEncrypt={dialog?.kind === "import" ? dialog.encrypt : undefined}
        onOpenChange={(o) => !o && close()}
      />
      <PromptDialog
        open={dialog?.kind === "new-folder"}
        onOpenChange={(o) => !o && close()}
        title="New folder"
        description="Folders exist inside SecureSync only — they don't appear in your system file manager."
        label="Folder name"
        confirmLabel="Create folder"
        validate={(v) => (folders.some((f) => f.toLowerCase() === v.toLowerCase()) ? "A folder with this name already exists" : v.length > 40 ? "Keep it under 40 characters" : null)}
        onSubmit={(v) => {
          createFolder(v);
          toast.success(`Folder “${v}” created`);
        }}
      />
      <CreateShareDialog open={dialog?.kind === "share"} fileId={dialog?.kind === "share" ? dialog.fileId : undefined} onOpenChange={(o) => !o && close()} />
      <PairDialog open={dialog?.kind === "pair"} initialNearbyId={dialog?.kind === "pair" ? dialog.nearbyId : undefined} onOpenChange={(o) => !o && close()} />
    </>
  );
}
