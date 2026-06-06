"use client";

import * as React from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";

export function SettingsSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} description={description} />
      <div className="mt-3 divide-y divide-border border-t border-border">{children}</div>
    </Card>
  );
}

export function SettingRow({
  title,
  description,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="text-[13px] font-medium">{title}</div>
        {description && <div className="text-[12px] text-muted">{description}</div>}
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </div>
  );
}

/** Toggle row with local state (prototype preferences). */
export function ToggleRow({ title, description, defaultOn = false }: { title: string; description?: string; defaultOn?: boolean }) {
  const [on, setOn] = React.useState(defaultOn);
  return (
    <SettingRow title={title} description={description}>
      <Switch checked={on} onCheckedChange={setOn} aria-label={title} />
    </SettingRow>
  );
}

export function SegmentRow({ title, description, options, defaultValue }: { title: string; description?: string; options: string[]; defaultValue?: string }) {
  const [v, setV] = React.useState(defaultValue ?? options[0]);
  return (
    <SettingRow title={title} description={description}>
      <div className="flex flex-wrap gap-1 rounded-xl bg-surface-muted p-1">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => setV(o)}
            className={`h-8 rounded-lg px-3 text-[13px] ${v === o ? "bg-surface font-medium text-foreground shadow-sm" : "text-muted hover:text-foreground"}`}
          >
            {o}
          </button>
        ))}
      </div>
    </SettingRow>
  );
}
