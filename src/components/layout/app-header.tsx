"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronRight, FlaskConical, Menu as MenuIcon, RotateCcw, Search, Wifi, WifiOff, Globe } from "lucide-react";
import { useDemo, useCurrentDevice, useProfile } from "@/store/demo-store";
import { findNav, SETTINGS_TABS } from "@/config/navigation";
import { SCENARIOS } from "@/data/scenarios";
import { timeAgo } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { ProfileMenu } from "./app-sidebar";
import { cn } from "@/lib/utils";

function Breadcrumb() {
  const pathname = usePathname();
  const item = findNav(pathname);
  const sub = SETTINGS_TABS.find((t) => pathname.startsWith(t.href));
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
      <Link href="/app/overview/" className="hidden text-muted hover:text-foreground sm:inline">
        SecureSync
      </Link>
      <ChevronRight className="hidden size-3.5 text-subtle sm:inline" />
      <span className={cn("truncate font-medium", sub ? "text-muted" : "text-foreground")}>{item?.label ?? "Overview"}</span>
      {sub && (
        <>
          <ChevronRight className="size-3.5 text-subtle" />
          <span className="truncate font-medium text-foreground">{sub.label}</span>
        </>
      )}
    </nav>
  );
}

/** Shows how this device currently reaches its peers. */
function ConnectionPill() {
  const devices = useDemo((s) => s.devices);
  const current = useCurrentDevice();
  const peers = devices.filter((d) => d.id !== current.id && d.trusted);
  const online = peers.filter((d) => d.status === "online");
  const relay = online.some((d) => d.route === "relay");
  const offline = online.length === 0;

  const Icon = offline ? WifiOff : relay ? Globe : Wifi;
  const label = offline ? "No peers online" : relay ? "LAN + relay" : "Same Wi-Fi";
  return (
    <Link
      href="/app/tunnel/"
      title={`${online.length + 1} of ${peers.length + 1} devices online, including this one`}
      className={cn(
        "hidden h-9 items-center gap-2 rounded-full border px-3 text-[12px] font-medium md:flex",
        offline ? "border-border bg-offline-light text-muted" : "border-success/20 bg-success-light text-success",
      )}
    >
      <span className="relative flex size-2">
        {!offline && <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-50" />}
        <span className={cn("relative inline-flex size-2 rounded-full", offline ? "bg-offline" : "bg-success")} />
      </span>
      <Icon className="size-3.5" />
      {label}
      <span className="text-muted">
        {/* Count this device too, so it matches "Connected devices" on Overview. */}
        · {online.length + 1}/{peers.length + 1}
      </span>
    </Link>
  );
}

function ScenarioMenu() {
  const scenario = useDemo((s) => s.scenario);
  const load = useDemo((s) => s.loadScenario);
  const reset = useDemo((s) => s.resetDemo);
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Demo scenarios" className="text-muted">
          <FlaskConical className="!size-[18px]" />
        </Button>
      </MenuTrigger>
      <MenuContent className="w-[300px]">
        <MenuLabel>Demo scenario</MenuLabel>
        {SCENARIOS.map((s) => (
          <MenuItem key={s.id} onSelect={() => load(s.id)} className={cn("items-start", s.id === scenario && "bg-primary-light")}>
            <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", s.id === scenario ? "bg-primary" : "bg-border-strong")} />
            <span>
              <span className="block font-medium">{s.name}</span>
              <span className="block text-[12px] text-muted">{s.description}</span>
            </span>
          </MenuItem>
        ))}
        <MenuSeparator />
        <MenuItem onSelect={reset}>
          <RotateCcw /> Reset demo data
        </MenuItem>
        <div className="px-2.5 pb-1 pt-1.5 text-[11px] text-subtle">Demo data lives only in this browser.</div>
      </MenuContent>
    </Menu>
  );
}

function Notifications() {
  const router = useRouter();
  const items = useDemo((s) => s.notifications);
  const markAll = useDemo((s) => s.markAllNotificationsRead);
  const markOne = useDemo((s) => s.markNotificationRead);
  const unread = items.filter((n) => !n.read).length;
  const dot = { success: "bg-success", info: "bg-info", warning: "bg-warning", danger: "bg-danger" };
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Notifications (${unread} unread)`} className="relative text-muted">
          <Bell className="!size-[18px]" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-white ring-2 ring-surface">{unread}</span>
          )}
        </Button>
      </MenuTrigger>
      <MenuContent className="w-[340px] max-w-[calc(100vw-24px)] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="text-sm font-semibold">Notifications</span>
          <button className="text-[12px] font-medium text-primary-strong hover:underline" onClick={markAll}>
            Mark all read
          </button>
        </div>
        <div className="max-h-[360px] overflow-y-auto p-1.5">
          {items.map((n) => (
            <MenuItem
              key={n.id}
              className="items-start gap-3 py-2.5"
              onSelect={() => {
                markOne(n.id);
                if (n.href) router.push(n.href);
              }}
            >
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-border-strong" : dot[n.tone])} />
              <span className="min-w-0">
                <span className={cn("block", !n.read && "font-medium")}>{n.title}</span>
                <span className="block text-[12px] text-muted">{n.body}</span>
                <span className="mt-0.5 block text-[11px] text-subtle">{timeAgo(n.at)}</span>
              </span>
            </MenuItem>
          ))}
        </div>
      </MenuContent>
    </Menu>
  );
}

export function AppHeader({ onOpenNav, onOpenSearch }: { onOpenNav: () => void; onOpenSearch: () => void }) {
  const profile = useProfile();
  return (
    <header className="sticky top-0 z-20 flex h-[60px] items-center gap-2 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:gap-3 sm:px-6 lg:h-[68px] lg:px-8">
      <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label="Open navigation" onClick={onOpenNav}>
        <MenuIcon className="!size-5" />
      </Button>
      <div className="min-w-0 flex-1">
        <Breadcrumb />
      </div>

      <button
        onClick={onOpenSearch}
        className="hidden h-9 w-[260px] items-center gap-2 rounded-[10px] border border-border bg-surface px-3 text-[13px] text-subtle transition-colors hover:border-border-strong xl:flex"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left">Search files, devices…</span>
        <kbd className="rounded border border-border bg-surface-muted px-1.5 text-[11px] text-muted">⌘K</kbd>
      </button>
      <Button variant="ghost" size="icon" className="text-muted xl:hidden" aria-label="Search" onClick={onOpenSearch}>
        <Search className="!size-[18px]" />
      </Button>

      <ConnectionPill />
      <ScenarioMenu />
      <Notifications />
      <ProfileMenu align="end">
        <button className="ml-1 flex size-9 items-center justify-center rounded-full bg-foreground text-[12px] font-semibold text-white" aria-label="Account menu">
          {profile.initials}
        </button>
      </ProfileMenu>
    </header>
  );
}
