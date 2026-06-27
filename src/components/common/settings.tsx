"use client";

import * as React from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { useDemo, type Prefs } from "@/store/demo-store";
import { cn } from "@/lib/utils";

export function SettingsSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} description={description} />
      <div className="mt-3 divide-y divide-border border-t border-border">{children}</div>
    </Card>
  );
}

export function SettingRow({ title, description, children }: { title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode }) {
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

/** Toggle row. Pass `pref` to bind it to a saved preference, or leave it for local-only state. */
export function ToggleRow({
  title,
  description,
  defaultOn = false,
  pref,
  onChange,
}: {
  title: string;
  description?: string;
  defaultOn?: boolean;
  pref?: { [K in keyof Prefs]: Prefs[K] extends boolean ? K : never }[keyof Prefs];
  onChange?: (v: boolean) => void;
}) {
  const saved = useDemo((s) => (pref ? (s.prefs[pref] as boolean) : undefined));
  const setPref = useDemo((s) => s.setPref);
  const [local, setLocal] = React.useState(defaultOn);
  const on = saved ?? local;
  return (
    <SettingRow title={title} description={description}>
      <Switch
        checked={on}
        aria-label={title}
        onCheckedChange={(v) => {
          if (pref) setPref(pref, v as never);
          else setLocal(v);
          onChange?.(v);
        }}
      />
    </SettingRow>
  );
}

export function SegmentRow<T extends string>({
  title,
  description,
  options,
  defaultValue,
  value,
  onChange,
}: {
  title: string;
  description?: string;
  options: readonly T[];
  defaultValue?: T;
  value?: T;
  onChange?: (v: T) => void;
}) {
  const [local, setLocal] = React.useState<T>(defaultValue ?? options[0]);
  const v = value ?? local;
  return (
    <SettingRow title={title} description={description}>
      <div role="radiogroup" aria-label={title} className="flex flex-wrap gap-1 rounded-xl bg-surface-muted p-1">
        {options.map((o) => (
          <button
            key={o}
            role="radio"
            aria-checked={v === o}
            onClick={() => {
              setLocal(o);
              onChange?.(o);
            }}
            className={cn("h-8 rounded-lg px-3 text-[13px]", v === o ? "bg-surface font-medium text-foreground shadow-sm" : "text-muted hover:text-foreground")}
          >
            {o}
          </button>
        ))}
      </div>
    </SettingRow>
  );
}

/** Segment bound to a saved preference. */
export function PrefSegment<K extends keyof Prefs>({ pref, title, description, options }: { pref: K; title: string; description?: string; options: readonly Prefs[K][] }) {
  const value = useDemo((s) => s.prefs[pref]);
  const setPref = useDemo((s) => s.setPref);
  return <SegmentRow title={title} description={description} options={options as unknown as readonly string[]} value={value as unknown as string} onChange={(v) => setPref(pref, v as unknown as Prefs[K])} />;
}
