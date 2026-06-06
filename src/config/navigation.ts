import {
  Activity,
  ArrowLeftRight,
  Building2,
  FolderLock,
  FolderOpen,
  KeyRound,
  LayoutDashboard,
  Network,
  RefreshCw,
  Server,
  Settings,
  Share2,
  ShieldCheck,
  Smartphone,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Short label for the mobile bottom bar. */
  short?: string;
  /** Key of a live counter shown as a badge. */
  badge?: "sync" | "transfers" | "shares";
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV: NavSection[] = [
  {
    title: "Workspace",
    items: [
      { label: "Overview", short: "Home", href: "/app/overview/", icon: LayoutDashboard },
      { label: "My Files", short: "Files", href: "/app/files/", icon: FolderOpen },
      { label: "Devices", href: "/app/devices/", icon: Smartphone },
      { label: "Synchronization", short: "Sync", href: "/app/sync/", icon: RefreshCw, badge: "sync" },
    ],
  },
  {
    title: "Security & network",
    items: [
      { label: "Secure Vault", href: "/app/vault/", icon: FolderLock },
      { label: "Key Manager", href: "/app/keys/", icon: KeyRound },
      { label: "Secure Tunnel", href: "/app/tunnel/", icon: Network },
      { label: "Transfers", href: "/app/transfers/", icon: ArrowLeftRight, badge: "transfers" },
      { label: "Shared Files", href: "/app/shared/", icon: Share2, badge: "shares" },
      { label: "Activity", href: "/app/activity/", icon: Activity },
      { label: "Settings", href: "/app/settings/account/", icon: Settings },
    ],
  },
  {
    title: "Business",
    items: [
      { label: "Organization", href: "/app/organization/", icon: Building2 },
      { label: "Members & Teams", href: "/app/members/", icon: Users },
      { label: "Security Policies", href: "/app/policies/", icon: ShieldCheck },
      { label: "Infrastructure", href: "/app/infrastructure/", icon: Server },
    ],
  },
];

export const ALL_NAV = NAV.flatMap((s) => s.items);

/** Items pinned to the phone bottom bar; everything else lives in "More". */
export const MOBILE_TABS = ["/app/overview/", "/app/files/", "/app/sync/", "/app/devices/"];

export const SETTINGS_TABS = [
  { label: "Account", href: "/app/settings/account/" },
  { label: "Security", href: "/app/settings/security/" },
  { label: "Storage", href: "/app/settings/storage/" },
];

export function findNav(pathname: string) {
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  if (p.startsWith("/app/settings/")) return ALL_NAV.find((i) => i.label === "Settings");
  return ALL_NAV.find((i) => p.startsWith(i.href));
}
