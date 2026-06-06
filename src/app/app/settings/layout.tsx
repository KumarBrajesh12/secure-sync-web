"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SETTINGS_TABS } from "@/config/navigation";
import { PageHeader } from "@/components/common/page";
import { cn } from "@/lib/utils";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      <PageHeader title="Settings" description="Preferences are stored on this device only." />
      <div className="mb-6 flex w-full gap-1 overflow-x-auto rounded-xl bg-surface-muted p-1 sm:w-fit">
        {SETTINGS_TABS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "flex h-9 shrink-0 items-center rounded-lg px-4 text-[13px] font-medium",
              pathname.startsWith(t.href) ? "bg-surface text-foreground shadow-sm" : "text-muted hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>
      <div className="max-w-3xl space-y-6">{children}</div>
    </>
  );
}
