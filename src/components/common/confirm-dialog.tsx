"use client";

import * as React from "react";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Confirmation for destructive or security-sensitive actions.
 * Pass `confirmText` to require the user to type a phrase (e.g. key destruction).
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  tone = "danger",
  confirmText,
  children,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  confirmText?: string;
  children?: React.ReactNode;
  onConfirm: () => void;
}) {
  const [typed, setTyped] = React.useState("");
  const blocked = confirmText ? typed.trim() !== confirmText : false;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) setTyped("");
        onOpenChange(o);
      }}
    >
      <DialogContent
        title={title}
        description={description}
        icon={
          <div className={tone === "danger" ? "rounded-xl bg-danger-light p-2 text-danger" : "rounded-xl bg-primary-light p-2 text-primary"}>
            {tone === "danger" ? <AlertTriangle className="size-5" /> : <ShieldAlert className="size-5" />}
          </div>
        }
      >
        {children}
        {confirmText && (
          <div className="mt-3 space-y-1.5">
            <p className="text-[13px] text-muted">
              Type <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-foreground">{confirmText}</span> to continue.
            </p>
            <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus />
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            disabled={blocked}
            onClick={() => {
              onConfirm();
              setTyped("");
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
