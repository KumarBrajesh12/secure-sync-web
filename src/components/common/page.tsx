import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const TONES = {
  primary: "bg-primary-light text-primary",
  success: "bg-success-light text-success",
  info: "bg-info-light text-info",
  warning: "bg-warning-light text-warning",
  danger: "bg-danger-light text-danger",
  neutral: "bg-offline-light text-muted",
};
export type Tone = keyof typeof TONES;

export function IconBubble({ icon: Icon, tone = "primary", className }: { icon: LucideIcon; tone?: Tone; className?: string }) {
  return (
    <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", TONES[tone], className)}>
      <Icon className="size-5" strokeWidth={1.8} />
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "primary",
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: LucideIcon;
  tone?: Tone;
}) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[13px] text-muted">{label}</div>
          <div className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">{value}</div>
        </div>
        <IconBubble icon={icon} tone={tone} />
      </div>
      {hint && <div className="mt-2 text-[12px] text-muted">{hint}</div>}
    </Card>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full bg-primary-light/70" />
        <div className="relative flex size-14 items-center justify-center rounded-2xl border border-peach bg-surface text-primary shadow-sm">
          <Icon className="size-6" strokeWidth={1.7} />
        </div>
      </div>
      <h3 className="text-[15px] font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-[13px] text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Honest label for anything simulated in the browser prototype. */
export function DemoNote({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start gap-2 rounded-xl border border-dashed border-border-strong bg-surface-muted px-3 py-2 text-[12px] text-muted", className)}>
      <span className="mt-px rounded bg-peach px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-primary-strong">Demo</span>
      <span>{children}</span>
    </div>
  );
}
