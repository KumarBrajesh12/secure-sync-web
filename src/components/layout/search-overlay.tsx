"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Dialog as D } from "radix-ui";
import { ArrowRight, Lock, Search } from "lucide-react";
import { useDemo } from "@/store/demo-store";
import { ALL_NAV } from "@/config/navigation";
import { FileIcon } from "@/components/common/file-icon";
import { DeviceIcon } from "@/components/common/device-icon";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";

type Result = { id: string; group: string; label: string; sub?: string; href: string; icon: React.ReactNode };

/** Global search over local metadata only — nothing leaves the browser. */
export function SearchOverlay({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const files = useDemo((s) => s.files);
  const devices = useDemo((s) => s.devices);
  const [q, setQ] = React.useState("");
  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const results = React.useMemo<Result[]>(() => {
    const term = q.trim().toLowerCase();
    const match = (s: string) => !term || s.toLowerCase().includes(term);
    const pages = ALL_NAV.filter((n) => match(n.label)).slice(0, term ? 6 : 4).map<Result>((n) => ({
      id: n.href,
      group: "Pages",
      label: n.label,
      href: n.href,
      icon: <n.icon className="size-4 text-muted" />,
    }));
    const fs = files
      .filter((f) => !f.deletedAt && (match(f.name) || match(f.folder)))
      .slice(0, term ? 8 : 4)
      .map<Result>((f) => ({
        id: f.id,
        group: "Files",
        label: f.name,
        sub: `${f.folder} · ${formatBytes(f.size)}`,
        href: `/app/files/?file=${f.id}`,
        icon: (
          <span className="relative">
            <FileIcon name={f.name} size="sm" />
            {f.encrypted && <Lock className="absolute -bottom-1 -right-1 size-3 rounded-full bg-surface p-px text-primary" />}
          </span>
        ),
      }));
    const ds = devices.filter((d) => match(d.name)).slice(0, 4).map<Result>((d) => ({
      id: d.id,
      group: "Devices",
      label: d.name,
      sub: `${d.platform} · ${d.status}`,
      href: "/app/devices/",
      icon: <DeviceIcon kind={d.kind} online={d.status === "online"} className="size-8 rounded-lg [&_svg]:!size-4" />,
    }));
    return [...fs, ...ds, ...pages];
  }, [q, files, devices]);

  const go = (r: Result) => {
    onOpenChange(false);
    setQ("");
    router.push(r.href);
  };

  let lastGroup = "";
  return (
    <D.Root open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setQ(""); setIndex(0); }}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-[#292724]/35 backdrop-blur-[2px] animate-fade-in" />
        <D.Content className="fixed inset-x-3 top-[10vh] z-50 mx-auto max-w-xl overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-pop)] animate-fade-in">
          <D.Title className="sr-only">Search</D.Title>
          <D.Description className="sr-only">Search files, devices and pages stored on this device</D.Description>
          <div className="flex items-center gap-3 border-b border-border px-4">
            <Search className="size-4 text-muted" />
            <input
              autoFocus
              value={q}
              onChange={(e) => { setQ(e.target.value); setIndex(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setIndex((i) => Math.min(i + 1, results.length - 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
                if (e.key === "Enter" && results[index]) go(results[index]);
              }}
              placeholder="Search local files, devices and pages…"
              className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-subtle"
            />
            <kbd className="rounded border border-border px-1.5 text-[11px] text-muted">Esc</kbd>
          </div>
          <div className="max-h-[60vh] overflow-y-auto p-2">
            {results.length === 0 && <div className="px-3 py-10 text-center text-[13px] text-muted">No matches on this device.</div>}
            {results.map((r, i) => {
              const header = r.group !== lastGroup ? (lastGroup = r.group) : null;
              return (
                <React.Fragment key={r.group + r.id}>
                  {header && <div className="px-3 pb-1 pt-2.5 text-[11px] font-medium uppercase tracking-wider text-subtle">{header}</div>}
                  <button
                    onMouseEnter={() => setIndex(i)}
                    onClick={() => go(r)}
                    className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left", i === index && "bg-primary-light")}
                  >
                    {r.icon}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">{r.label}</span>
                      {r.sub && <span className="block truncate text-[12px] text-muted">{r.sub}</span>}
                    </span>
                    {i === index && <ArrowRight className="size-4 text-primary" />}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
          <div className="border-t border-border bg-surface-muted px-4 py-2 text-[11px] text-muted">Search runs on this device&apos;s local index — nothing is sent anywhere.</div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
