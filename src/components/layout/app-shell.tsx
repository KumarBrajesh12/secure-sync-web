"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Dialog as D } from "radix-ui";
import { MoreHorizontal } from "lucide-react";
import { Toaster } from "sonner";
import { useDemo } from "@/store/demo-store";
import { useHydrated } from "@/store/use-hydrated";
import { useTransferEngine } from "@/store/use-transfer-engine";
import { useIdleLock } from "@/store/use-idle-lock";
import { setAbsoluteDates } from "@/lib/format";
import { ALL_NAV, MOBILE_TABS, findNav } from "@/config/navigation";
import { AppSidebar, SidebarContent, useNavBadges } from "./app-sidebar";
import { AppHeader } from "./app-header";
import { SearchOverlay } from "./search-overlay";
import { LockScreen } from "./lock-screen";
import { GlobalDialogs } from "./global-dialogs";
import { LogoMark } from "@/components/common/logo";
import { cn } from "@/lib/utils";

function MobileDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 bg-[#292724]/35 backdrop-blur-[2px] animate-fade-in lg:hidden" />
        <D.Content className="fixed inset-y-0 left-0 z-50 w-[280px] max-w-[85vw] bg-surface shadow-[var(--shadow-pop)] animate-slide-in-left focus:outline-none lg:hidden">
          <D.Title className="sr-only">Navigation</D.Title>
          <D.Description className="sr-only">Main navigation</D.Description>
          <SidebarContent onNavigate={() => onOpenChange(false)} />
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

/** Thumb-friendly bottom bar for phones. */
function MobileTabBar({ onMore }: { onMore: () => void }) {
  const pathname = usePathname();
  const active = findNav(pathname);
  const badges = useNavBadges();
  const tabs = MOBILE_TABS.map((h) => ALL_NAV.find((n) => n.href === h)!);
  const inMore = !tabs.some((t) => t.href === active?.href);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden" aria-label="Quick">
      <div className="grid grid-cols-5">
        {tabs.map((t) => {
          const on = active?.href === t.href;
          const count = t.badge ? badges[t.badge] : 0;
          return (
            <Link key={t.href} href={t.href} className={cn("relative flex h-16 flex-col items-center justify-center gap-1 text-[11px]", on ? "font-medium text-primary-strong" : "text-muted")}>
              <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", on && "bg-primary-light")}>
                <t.icon className={cn("size-5", on && "text-primary")} strokeWidth={1.8} />
              </span>
              {t.short ?? t.label}
              {!!count && <span className="absolute right-[calc(50%-22px)] top-2 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] font-semibold leading-4 text-white">{count}</span>}
            </Link>
          );
        })}
        <button onClick={onMore} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px]", inMore ? "font-medium text-primary-strong" : "text-muted")}>
          <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", inMore && "bg-primary-light")}>
            <MoreHorizontal className={cn("size-5", inMore && "text-primary")} />
          </span>
          More
        </button>
      </div>
    </nav>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <LogoMark className="size-10 animate-pulse" />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const signedIn = useDemo((s) => s.session.signedIn);
  const locked = useDemo((s) => s.session.locked);
  const [nav, setNav] = React.useState(false);
  const [search, setSearch] = React.useState(false);
  useTransferEngine();
  useIdleLock();
  const dateFormat = useDemo((s) => s.prefs.dateFormat);
  setAbsoluteDates(dateFormat === "Absolute");

  React.useEffect(() => {
    if (hydrated && !signedIn) router.replace("/login/");
  }, [hydrated, signedIn, router]);

  if (!hydrated || !signedIn) return <ShellSkeleton />;

  return (
    <div className="min-h-screen">
      <AppSidebar />
      <MobileDrawer open={nav} onOpenChange={setNav} />
      <div className="lg:pl-[248px]">
        <AppHeader onOpenNav={() => setNav(true)} onOpenSearch={() => setSearch(true)} />
        <main className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-5 sm:px-6 sm:pt-6 md:pb-12 lg:px-8 lg:pt-7">{children}</main>
      </div>
      <MobileTabBar onMore={() => setNav(true)} />
      <SearchOverlay open={search} onOpenChange={setSearch} />
      <GlobalDialogs />
      {locked && <LockScreen />}
      <Toaster
        position="bottom-right"
        offset={{ bottom: 24 }}
        mobileOffset={{ bottom: 84 }}
        toastOptions={{ className: "!rounded-xl !border-border !font-sans !text-[13px]" }}
      />
    </div>
  );
}
