"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

/** Single text-field dialog used for new folder, rename file, rename device. */
export function PromptDialog({
  open,
  onOpenChange,
  title,
  description,
  label,
  initial = "",
  confirmLabel = "Save",
  validate,
  onSubmit,
  selectStem,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  label: string;
  initial?: string;
  confirmLabel?: string;
  validate?: (v: string) => string | null;
  onSubmit: (v: string) => void;
  /** Pre-select the name without its extension (file rename). */
  selectStem?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <PromptBody
          title={title}
          description={description}
          label={label}
          initial={initial}
          confirmLabel={confirmLabel}
          validate={validate}
          selectStem={selectStem}
          onCancel={() => onOpenChange(false)}
          onSubmit={(v) => {
            onSubmit(v);
            onOpenChange(false);
          }}
        />
      )}
    </Dialog>
  );
}

function PromptBody({
  title,
  description,
  label,
  initial,
  confirmLabel,
  validate,
  selectStem,
  onCancel,
  onSubmit,
}: {
  title: string;
  description?: string;
  label: string;
  initial: string;
  confirmLabel: string;
  validate?: (v: string) => string | null;
  selectStem?: boolean;
  onCancel: () => void;
  onSubmit: (v: string) => void;
}) {
  const [value, setValue] = React.useState(initial);
  const [touched, setTouched] = React.useState(false);
  const error = !value.trim() ? "Required" : validate?.(value.trim()) ?? null;

  return (
    <DialogContent title={title} description={description}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!error) onSubmit(value.trim());
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="prompt-input">{label}</Label>
          <Input
            id="prompt-input"
            value={value}
            autoFocus
            onFocus={(e) => {
              const dot = initial.lastIndexOf(".");
              if (selectStem && dot > 0) e.currentTarget.setSelectionRange(0, dot);
              else e.currentTarget.select();
            }}
            onChange={(e) => {
              setValue(e.target.value);
              setTouched(true);
            }}
            aria-invalid={touched && !!error}
            className={touched && error ? "border-danger focus:border-danger focus:ring-danger/15" : ""}
          />
          {touched && error && <p className="text-[12px] text-danger">{error}</p>}
        </div>
        <DialogFooter className="mt-5">
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={touched && !!error}>{confirmLabel}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
