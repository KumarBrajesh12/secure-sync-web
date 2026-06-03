"use client";

import * as React from "react";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

function Overlay() {
  return <D.Overlay className="fixed inset-0 z-50 bg-[#292724]/35 backdrop-blur-[2px] animate-fade-in" />;
}

/** Centered modal. On phones it becomes a bottom sheet for easy thumb reach. */
export function DialogContent({
  className,
  children,
  title,
  description,
  icon,
  ...props
}: React.ComponentProps<typeof D.Content> & {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <D.Portal>
      <Overlay />
      <D.Content
        className={cn(
          "fixed z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden bg-surface shadow-[var(--shadow-pop)] focus:outline-none",
          "inset-x-0 bottom-0 rounded-t-[20px] animate-fade-in",
          "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-w-lg sm:rounded-[18px] sm:animate-pop-in sm:[transform:translate(-50%,-50%)]",
          className,
        )}
        {...props}
      >
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-border-strong sm:hidden" />
        <div className="flex items-start gap-3 px-5 pt-4 sm:px-6 sm:pt-6">
          {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
          <div className="min-w-0 flex-1">
            <D.Title className="text-[17px] font-semibold text-foreground">{title}</D.Title>
            {description ? (
              <D.Description className="mt-1 text-[13px] text-muted">{description}</D.Description>
            ) : (
              <D.Description className="sr-only">{typeof title === "string" ? title : "Dialog"}</D.Description>
            )}
          </div>
          <D.Close className="-mr-1 rounded-lg p-1.5 text-muted hover:bg-primary-light hover:text-foreground" aria-label="Close">
            <X className="size-4" />
          </D.Close>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">{children}</div>
      </D.Content>
    </D.Portal>
  );
}

export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "-mx-5 -mb-4 mt-2 flex flex-col-reverse gap-2 border-t border-border bg-surface-muted px-5 py-4 sm:-mx-6 sm:flex-row sm:justify-end sm:px-6",
        className,
      )}
      {...props}
    />
  );
}

/** Right-side details drawer (full-screen on phones). */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  side = "right",
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  side?: "right" | "left";
  className?: string;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <Overlay />
        <D.Content
          className={cn(
            "fixed inset-y-0 z-50 flex w-full flex-col bg-surface shadow-[var(--shadow-pop)] focus:outline-none",
            side === "right"
              ? "right-0 sm:max-w-[440px] animate-slide-in-right"
              : "left-0 max-w-[300px] animate-slide-in-left",
            className,
          )}
        >
          <div className="flex items-start gap-3 border-b border-border px-5 py-4">
            <div className="min-w-0 flex-1">
              <D.Title className="truncate text-base font-semibold">{title}</D.Title>
              <D.Description className={cn("text-[13px] text-muted", !description && "sr-only")}>
                {description ?? "Details panel"}
              </D.Description>
            </div>
            <D.Close className="rounded-lg p-1.5 text-muted hover:bg-primary-light hover:text-foreground" aria-label="Close">
              <X className="size-4" />
            </D.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          {footer && <div className="border-t border-border bg-surface-muted px-5 py-4">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
