"use client";

import * as React from "react";
import { AlertTriangle, Check, Copy, Laptop, Monitor } from "lucide-react";
import type { FileDiff } from "@/lib/sync";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { formatBytes, formatDateTime } from "@/lib/format";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Choice = "local" | "remote" | "both";

/** Side-by-side comparison of two edits to the same version. */
export function ConflictDialog({ diff, onOpenChange, onResolved }: { diff?: FileDiff; onOpenChange: (o: boolean) => void; onResolved: (choice: Choice, batch?: string) => void }) {
  const devices = useDemo((s) => s.devices);
  const resolve = useDemo((s) => s.resolveConflict);
  const me = useCurrentDevice();
  const [choice, setChoice] = React.useState<Choice>("both");
  const other = devices.find((d) => d.id === diff?.source?.deviceId);
  const short = (n?: string) => n?.replace("Alex's ", "");

  const options: { id: Choice; title: string; body: string; icon: typeof Check }[] = [
    { id: "local", title: `Keep ${short(me.name)}'s version`, body: "It becomes the newest version everywhere. The other edit is replaced when that device syncs.", icon: Laptop },
    { id: "remote", title: `Use ${short(other?.name)}'s version`, body: "Imports the other edit and replaces the copy on this device.", icon: Monitor },
    { id: "both", title: "Keep both", body: "The other edit is saved as a separate copy next to this one. Nothing is lost.", icon: Copy },
  ];

  return (
    <Dialog open={!!diff} onOpenChange={onOpenChange}>
      {diff && (
        <DialogContent
          title="Resolve version conflict"
          description={`${diff.file.name} was edited on two devices from the same version.`}
          className="sm:max-w-2xl"
          icon={<div className="rounded-xl bg-danger-light p-2 text-danger"><AlertTriangle className="size-5" /></div>}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { who: `${short(me.name)} (this device)`, r: diff.local },
              { who: short(other?.name), r: diff.source?.replica },
            ].map((side) => (
              <div key={side.who} className="rounded-2xl border border-border p-4">
                <div className="text-[13px] font-semibold">{side.who}</div>
                <dl className="mt-2 space-y-1 text-[12px]">
                  <div className="flex justify-between"><dt className="text-muted">Version</dt><dd>v{side.r?.version}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">Edited</dt><dd>{side.r && formatDateTime(side.r.modifiedAt)}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">Content hash</dt><dd className="font-mono">{side.r?.hash}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted">Size</dt><dd>{formatBytes(diff.file.size)}</dd></div>
                </dl>
              </div>
            ))}
          </div>

          <div role="radiogroup" className="mt-4 space-y-2">
            {options.map((o) => (
              <button
                key={o.id}
                role="radio"
                aria-checked={choice === o.id}
                onClick={() => setChoice(o.id)}
                className={cn("flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors", choice === o.id ? "border-primary bg-primary-light/50" : "border-border hover:border-border-strong")}
              >
                <span className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-2", choice === o.id ? "border-primary" : "border-border-strong")}>
                  {choice === o.id && <span className="size-1.5 rounded-full bg-primary" />}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium"><o.icon className="size-3.5 text-muted" /> {o.title}</span>
                  <span className="block text-[12px] text-muted">{o.body}</span>
                </span>
              </button>
            ))}
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Decide later</Button>
            <Button
              onClick={() => {
                const batch = resolve(diff.file.id, choice);
                onResolved(choice, batch);
                onOpenChange(false);
              }}
            >
              <Check /> Resolve
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
