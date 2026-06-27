"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronsUpDown, CloudOff, Lock, LogOut, Palette, Settings, ShieldCheck } from "lucide-react";
import { NAV, findNav, type NavItem } from "@/config/navigation";
import { useDemo, useCurrentDevice, useProfile } from "@/store/demo-store";
import { compareManifests, bytesOn, PRIVATE_QUOTA } from "@/lib/sync";
import { formatBytes } from "@/lib/format";
import { USER } from "@/data/seed";
import { Logo } from "@/components/common/logo";
import { DeviceIcon } from "@/components/common/device-icon";
import { Progress } from "@/components/ui/controls";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { cn } from "@/lib/utils";

export function useNavBadges() {
  const files = useDemo((s) => s.files);
  const devices = useDemo((s) => s.devices);
  const current = useDemo((s) => s.currentDeviceId);
  const transfers = useDemo((s) => s.transfers);
  const shares = useDemo((s) => s.shares);
  return React.useMemo(() => {
    const sum = compareManifests(current, files, devices);
    return {
      sync: sum.missing.length + sum.updated.length + sum.conflicts.length,
      transfers: transfers.filter((t) => t.status === "active" || t.status === "queued").length,
      shares: shares.filter((s) => s.direction === "incoming" && s.status === "pending").length,
    };
  }, [files, devices, current, transfers, shares]);
}

function NavLink({ item, active, count, onNavigate }: { item: NavItem; active: boolean; count?: number; onNavigate?: () => void }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-9 items-center gap-3 rounded-[10px] px-3 text-sm transition-colors",
        active ? "bg-primary-light font-medium text-primary-strong" : "text-muted hover:bg-surface-muted hover:text-foreground",
      )}
    >
      <Icon className={cn("size-[18px] shrink-0", active ? "text-primary" : "text-subtle group-hover:text-muted")} strokeWidth={1.8} />
      <span className="flex-1 truncate">{item.label}</span>
      {!!count && (
        <span className={cn("min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold leading-5", active ? "bg-primary text-white" : "bg-peach text-primary-strong")}>
          {count}
        </span>
      )}
    </Link>
  );
}

export function DeviceSwitcher({ compact }: { compact?: boolean }) {
  const devices = useDemo((s) => s.devices);
  const setCurrent = useDemo((s) => s.setCurrentDevice);
  const current = useCurrentDevice();
  return (
    <Menu>
      <MenuTrigger asChild>
        <button className="flex w-full items-center gap-2.5 rounded-xl border border-border bg-surface p-2 text-left transition-colors hover:border-border-strong">
          <DeviceIcon kind={current.kind} online={current.status === "online"} className="size-9" />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] text-subtle">This device</div>
            <div className="truncate text-[13px] font-medium">{current.name.replace("Alex's ", "")}</div>
          </div>
          {!compact && <ChevronsUpDown className="size-4 text-subtle" />}
        </button>
      </MenuTrigger>
      <MenuContent align="start" side="top" className="w-[260px]">
        <MenuLabel>View the app as…</MenuLabel>
        {devices.filter((d) => d.trusted).map((d) => (
          <MenuItem key={d.id} onSelect={() => setCurrent(d.id)} className={cn(d.id === current.id && "bg-primary-light")}>
            <DeviceIcon kind={d.kind} online={d.status === "online"} className="size-7 rounded-lg [&_svg]:!size-3.5" />
            <span className="flex-1 truncate">{d.name.replace("Alex's ", "")}</span>
            {d.id === current.id && <span className="text-[11px] text-primary-strong">Current</span>}
          </MenuItem>
        ))}
        <MenuSeparator />
        <div className="px-2.5 py-1.5 text-[11px] text-subtle">Demo: switch to see what each device is missing.</div>
      </MenuContent>
    </Menu>
  );
}

export function ProfileMenu({ children, align = "start" }: { children: React.ReactNode; align?: "start" | "end" }) {
  const router = useRouter();
  const lock = useDemo((s) => s.lock);
  const signOut = useDemo((s) => s.signOut);
  const profile = useProfile();
  return (
    <Menu>
      <MenuTrigger asChild>{children}</MenuTrigger>
      <MenuContent align={align} className="w-[240px]">
        <div className="px-2.5 py-2">
          <div className="text-[13px] font-medium">{profile.name}</div>
          <div className="text-[12px] text-muted">{profile.email}</div>
        </div>
        <MenuSeparator />
        <MenuItem onSelect={() => router.push("/app/settings/account/")}>
          <Settings /> Account settings
        </MenuItem>
        <MenuItem onSelect={() => router.push("/app/settings/security/")}>
          <ShieldCheck /> Security & app lock
        </MenuItem>
        <MenuItem onSelect={() => router.push("/design-system/")}>
          <Palette /> Design system
        </MenuItem>
        <MenuItem onSelect={lock}>
          <Lock /> Lock SecureSync
        </MenuItem>
        <MenuSeparator />
        <MenuItem
          danger
          onSelect={() => {
            signOut();
            router.push("/login/");
          }}
        >
          <LogOut /> Sign out
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = findNav(pathname);
  const badges = useNavBadges();
  const current = useCurrentDevice();
  const files = useDemo((s) => s.files);
  const used = bytesOn(current.id, files);
  const quota = PRIVATE_QUOTA;
  const profile = useProfile();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[68px] shrink-0 items-center px-5">
        <Link href="/app/overview/" onClick={onNavigate}>
          <Logo />
        </Link>
      </div>

      <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pb-4 pt-1" aria-label="Main">
        {NAV.map((section) => (
          <div key={section.title}>
            <div className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-wider text-subtle">{section.title}</div>
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink key={item.href} item={item} active={active?.href === item.href} count={item.badge ? badges[item.badge] : undefined} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-3 border-t border-border p-3">
        <div className="rounded-xl bg-surface-muted p-3 [@media(max-height:820px)]:hidden">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-medium text-foreground">Private storage</span>
            <span className="text-muted">
              {formatBytes(used)} / {formatBytes(quota, 0)}
            </span>
          </div>
          <Progress value={(used / quota) * 100} className="mt-2" />
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
            <CloudOff className="size-3.5 text-primary" /> On this device only · no cloud copy
          </div>
        </div>
        <DeviceSwitcher />
        <ProfileMenu>
          <button className="flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left hover:bg-surface-muted">
            <span className="flex size-8 items-center justify-center rounded-full bg-foreground text-[12px] font-semibold text-white">{profile.initials}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium">{profile.name}</span>
              <span className="block truncate text-[11px] text-muted">{USER.plan}</span>
            </span>
            <ChevronsUpDown className="size-4 text-subtle" />
          </button>
        </ProfileMenu>
      </div>
    </div>
  );
}

export function AppSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-border bg-surface lg:block">
      <SidebarContent />
    </aside>
  );
}
