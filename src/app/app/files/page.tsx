"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDownUp, Check, FolderInput, FolderPlus, Grid2X2, List, Lock, MoreHorizontal, Search, SlidersHorizontal, Star, Trash2, Upload, X } from "lucide-react";
import type { FileItem } from "@/types";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { useUI } from "@/store/ui-store";
import { formatBytes, formatDate } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/common/page";
import { FileIcon, extOf } from "@/components/common/file-icon";
import { AvailabilityStack, EncryptionBadge, LocalityLabel } from "@/components/files/file-bits";
import { FileActionsMenu, FileContextMenu, useFileActions } from "@/components/files/file-actions";
import { FileDetailsSheet } from "@/components/files/file-details";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox, Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { cn } from "@/lib/utils";

type View = "list" | "grid";
type Scope = "all" | "local" | "recent" | "favorites";
type Sort = "newest" | "name" | "size";
type Kind = "all" | "docs" | "images" | "media" | "archives" | "other";
type Sec = "all" | "encrypted" | "standard";

const KINDS: Record<Exclude<Kind, "all">, string[]> = {
  docs: ["pdf", "doc", "docx", "txt", "md", "xls", "xlsx", "csv", "ppt", "pptx"],
  images: ["jpg", "jpeg", "png", "svg", "heic", "fig"],
  media: ["mp3", "wav", "mp4", "mov"],
  archives: ["zip", "rar"],
  other: [],
};
const kindOf = (name: string): Exclude<Kind, "all"> => {
  const e = extOf(name);
  return (Object.keys(KINDS) as Exclude<Kind, "all">[]).find((k) => KINDS[k].includes(e)) ?? "other";
};

function FilesInner() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const files = useDemo((s) => s.files);
  const devices = useDemo((s) => s.devices);
  const folders = useDemo((s) => s.folders);
  const current = useCurrentDevice();
  const openDialog = useUI((s) => s.open);

  const prefs = useDemo((s) => s.prefs);
  const [view, setView] = React.useState<View>(prefs.defaultView === "Grid" ? "grid" : "list");
  const [scope, setScope] = React.useState<Scope>("all");
  const [q, setQ] = React.useState("");
  const [folder, setFolder] = React.useState<string | null>(null);
  const [sort, setSort] = React.useState<Sort>("newest");
  const [kind, setKind] = React.useState<Kind>("all");
  const [sec, setSec] = React.useState<Sec>("all");
  const [selected, setSelected] = React.useState<string[]>([]);

  const detailsId = params.get("file");
  const showDetails = React.useCallback(
    (id: string | null) => router.replace(id ? `${pathname}?file=${id}` : pathname, { scroll: false }),
    [router, pathname],
  );
  const { run, dialogs } = useFileActions({ onDetails: showDetails });

  const live = files.filter((f) => !f.deletedAt && (prefs.showPreviews || f.replicas[current.id]));
  let shown = live
    .filter((f) => (scope === "local" ? f.replicas[current.id] : scope === "favorites" ? f.favorite : true))
    .filter((f) => !folder || f.folder === folder)
    .filter((f) => kind === "all" || kindOf(f.name) === kind)
    .filter((f) => sec === "all" || (sec === "encrypted") === f.encrypted)
    .filter((f) => f.name.toLowerCase().includes(q.toLowerCase()));
  shown = [...shown].sort((a, b) =>
    sort === "name" ? a.name.localeCompare(b.name) : sort === "size" ? b.size - a.size : b.modifiedAt.localeCompare(a.modifiedAt),
  );
  if (scope === "recent") shown = shown.slice(0, 8);

  const visibleSelected = selected.filter((id) => shown.some((f) => f.id === id));
  const allChecked = shown.length > 0 && visibleSelected.length === shown.length;
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const selFiles = live.filter((f) => visibleSelected.includes(f.id));
  const selLocal = selFiles.filter((f) => f.replicas[current.id]).map((f) => f.id);
  const filtersOn = (kind !== "all" ? 1 : 0) + (sec !== "all" ? 1 : 0);

  const rowAction = (f: FileItem) => (a: Parameters<typeof run>[0]) => run(a, [f.id]);

  return (
    <>
      <PageHeader
        title="My Files"
        description="Everything in SecureSync's private storage. These files don't appear in your system file manager."
        actions={
          <>
            <Button variant="outline" onClick={() => openDialog({ kind: "new-folder" })}><FolderPlus /> New folder</Button>
            <Button onClick={() => openDialog({ kind: "import", folder: folder ?? undefined })}><Upload /> Import files</Button>
          </>
        }
      />

      {/* Folders */}
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <button onClick={() => setFolder(null)} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[13px]", !folder ? "border-primary bg-primary-light font-medium text-primary-strong" : "border-border bg-surface text-muted hover:text-foreground")}>
          All folders
        </button>
        {folders.map((f) => (
          <button key={f} onClick={() => setFolder(f === folder ? null : f)} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px]", folder === f ? "border-primary bg-primary-light font-medium text-primary-strong" : "border-border bg-surface text-muted hover:text-foreground")}>
            <FileIcon name="folder" className="size-4 rounded bg-transparent [&_svg]:size-3.5" />
            {f}
            <span className="text-subtle">{live.filter((x) => x.folder === f).length}</span>
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:p-4 xl:flex-row xl:items-center">
          <Tabs value={scope} onValueChange={(v) => setScope(v as Scope)}>
            <TabsList>
              <TabsTrigger value="all">All files</TabsTrigger>
              <TabsTrigger value="local">On this device</TabsTrigger>
              <TabsTrigger value="recent">Recent</TabsTrigger>
              <TabsTrigger value="favorites">Favorites</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex flex-1 items-center gap-2 xl:justify-end">
            <div className="relative min-w-0 flex-1 xl:max-w-[240px]">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files" className="h-9 pl-9" />
            </div>
            <Menu>
              <MenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 relative" aria-label="Filters">
                  <SlidersHorizontal /> <span className="hidden sm:inline">Filter</span>
                  {filtersOn > 0 && <span className="flex size-4 items-center justify-center rounded-full bg-primary text-[10px] text-white">{filtersOn}</span>}
                </Button>
              </MenuTrigger>
              <MenuContent className="w-[220px]">
                <MenuLabel>File type</MenuLabel>
                {([["all", "All types"], ["docs", "Documents"], ["images", "Images & design"], ["media", "Audio & video"], ["archives", "Archives"], ["other", "Other formats"]] as const).map(([k, l]) => (
                  <MenuItem key={k} onSelect={(e) => { e.preventDefault(); setKind(k); }}>
                    <Check className={cn(kind !== k && "opacity-0")} /> {l}
                  </MenuItem>
                ))}
                <MenuSeparator />
                <MenuLabel>Security</MenuLabel>
                {([["all", "Any"], ["encrypted", "Encrypted only"], ["standard", "Standard only"]] as const).map(([k, l]) => (
                  <MenuItem key={k} onSelect={(e) => { e.preventDefault(); setSec(k); }}>
                    <Check className={cn(sec !== k && "opacity-0")} /> {l}
                  </MenuItem>
                ))}
                {filtersOn > 0 && (
                  <>
                    <MenuSeparator />
                    <MenuItem onSelect={() => { setKind("all"); setSec("all"); }}><X /> Clear filters</MenuItem>
                  </>
                )}
              </MenuContent>
            </Menu>
            <Menu>
              <MenuTrigger asChild>
                <Button variant="outline" size="icon-sm" className="size-9" aria-label="Sort"><ArrowDownUp /></Button>
              </MenuTrigger>
              <MenuContent className="w-[180px]">
                <MenuLabel>Sort by</MenuLabel>
                {([["newest", "Newest first"], ["name", "Name"], ["size", "Largest first"]] as const).map(([k, l]) => (
                  <MenuItem key={k} onSelect={() => setSort(k)}><Check className={cn(sort !== k && "opacity-0")} /> {l}</MenuItem>
                ))}
              </MenuContent>
            </Menu>
            <div className="flex rounded-[10px] border border-border p-0.5">
              {([["list", List], ["grid", Grid2X2]] as const).map(([v, I]) => (
                <button key={v} onClick={() => setView(v)} aria-label={`${v} view`} aria-pressed={view === v} className={cn("rounded-lg p-1.5", view === v ? "bg-primary-light text-primary" : "text-muted hover:text-foreground")}>
                  <I className="size-4" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {shown.length === 0 ? (
          live.length === 0 ? (
            <EmptyState icon={Upload} title="No files yet" description="Import files to keep them in private storage on this device." action={<Button onClick={() => openDialog({ kind: "import" })}><Upload /> Import files</Button>} />
          ) : (
            <EmptyState icon={Search} title="No files match" description="Try another search, folder or filter." action={<Button variant="outline" onClick={() => { setQ(""); setFolder(null); setKind("all"); setSec("all"); setScope("all"); }}>Clear all</Button>} />
          )
        ) : view === "list" ? (
          <div>
            <div className="flex items-center gap-3 border-b border-border bg-surface-muted px-4 py-2.5 text-[12px] font-medium text-muted xl:grid xl:grid-cols-[18px_minmax(0,1fr)_80px_150px_110px_100px_36px] xl:gap-4">
              <Checkbox checked={allChecked ? true : visibleSelected.length ? "indeterminate" : false} onCheckedChange={() => setSelected(allChecked ? [] : shown.map((f) => f.id))} aria-label="Select all" />
              <span>Name</span>
              <span className="hidden xl:block">Size</span>
              <span className="hidden xl:block">Modified</span>
              <span className="hidden xl:block">Security</span>
              <span className="hidden xl:block">Available on</span>
            </div>
            <div className="divide-y divide-border">
              {shown.map((f) => {
                const here = !!f.replicas[current.id];
                const sel = visibleSelected.includes(f.id);
                return (
                  <FileContextMenu key={f.id} file={f} onAction={rowAction(f)}>
                    <div
                      className={cn(
                        "grid cursor-pointer grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-muted/70 xl:grid-cols-[18px_minmax(0,1fr)_80px_150px_110px_100px_36px] xl:gap-4",
                        sel && "bg-primary-light/50 hover:bg-primary-light/60",
                        !here && !sel && "bg-[repeating-linear-gradient(135deg,transparent,transparent_8px,#fdf6ef_8px,#fdf6ef_16px)]",
                      )}
                      onClick={() => showDetails(f.id)}
                    >
                      <span onClick={(e) => e.stopPropagation()}>
                        <Checkbox checked={sel} onCheckedChange={() => toggle(f.id)} aria-label={`Select ${f.name}`} />
                      </span>
                      <div className="flex min-w-0 items-center gap-3">
                        <FileIcon name={f.name} size="sm" className={cn(!here && "opacity-60")} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[13px] font-medium">{f.name}</span>
                            {f.encrypted && <Lock className="size-3.5 shrink-0 text-primary xl:hidden" aria-label="Encrypted" />}
                            {f.favorite && <Star className="size-3.5 shrink-0 fill-warning text-warning" aria-label="Favorite" />}
                          </div>
                          <div className="truncate text-[12px] text-muted xl:hidden">
                            {formatBytes(f.size)} · {formatDate(f.modifiedAt)} · {here ? f.folder : <span className="text-[#a86f12]">on another device</span>}
                          </div>
                          <div className="hidden xl:block"><LocalityLabel file={f} devices={devices} currentId={current.id} /></div>
                        </div>
                      </div>
                      <span className="hidden text-[13px] text-muted xl:block">{formatBytes(f.size)}</span>
                      <span className="hidden text-[13px] text-muted xl:block">{formatDate(f.modifiedAt)}</span>
                      <span className="hidden xl:block"><EncryptionBadge encrypted={f.encrypted} /></span>
                      <span className="hidden xl:block"><AvailabilityStack file={f} devices={devices} currentId={current.id} /></span>
                      <span onClick={(e) => e.stopPropagation()} className="flex items-center justify-end gap-2">
                        <span className="hidden sm:block xl:hidden"><AvailabilityStack file={f} devices={devices} currentId={current.id} max={3} /></span>
                        <FileActionsMenu file={f} onAction={rowAction(f)}>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${f.name}`}><MoreHorizontal /></Button>
                        </FileActionsMenu>
                      </span>
                    </div>
                  </FileContextMenu>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 sm:p-4 lg:grid-cols-4 2xl:grid-cols-5">
            {shown.map((f) => {
              const here = !!f.replicas[current.id];
              const sel = visibleSelected.includes(f.id);
              return (
                <FileContextMenu key={f.id} file={f} onAction={rowAction(f)}>
                  <div
                    onClick={() => showDetails(f.id)}
                    className={cn("group relative cursor-pointer rounded-xl border p-3 transition-colors", sel ? "border-primary bg-primary-light/40" : "border-border hover:border-peach", !here && "border-dashed")}
                  >
                    <div className="flex h-24 items-center justify-center rounded-lg bg-surface-muted">
                      <FileIcon name={f.name} size="lg" className={cn(!here && "opacity-60")} />
                    </div>
                    <span onClick={(e) => e.stopPropagation()} className={cn("absolute left-5 top-5 transition-opacity", sel ? "opacity-100" : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100")}>
                      <Checkbox checked={sel} onCheckedChange={() => toggle(f.id)} aria-label={`Select ${f.name}`} className="bg-surface" />
                    </span>
                    {f.encrypted && <Lock className="absolute right-5 top-5 size-4 text-primary" />}
                    <div className="mt-2.5 flex items-center gap-1">
                      <span className="truncate text-[13px] font-medium">{f.name}</span>
                      {f.favorite && <Star className="size-3 shrink-0 fill-warning text-warning" />}
                    </div>
                    <div className="text-[12px] text-muted">{formatBytes(f.size)} · {formatDate(f.modifiedAt)}</div>
                    <div className="mt-2 flex items-center justify-between">
                      <AvailabilityStack file={f} devices={devices} currentId={current.id} max={3} />
                      {here ? (
                        <span onClick={(e) => e.stopPropagation()}>
                          <FileActionsMenu file={f} onAction={rowAction(f)}>
                            <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${f.name}`}><MoreHorizontal /></Button>
                          </FileActionsMenu>
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-[#a86f12]">Preview</span>
                      )}
                    </div>
                  </div>
                </FileContextMenu>
              );
            })}
          </div>
        )}
        <div className="border-t border-border px-4 py-2.5 text-[12px] text-muted">
          {shown.length} of {live.length} files · striped rows are previews of files stored on another device · right-click for actions
        </div>
      </Card>

      {/* Multi-select toolbar */}
      {visibleSelected.length > 0 && (
        <div className="fixed inset-x-3 bottom-20 z-30 mx-auto flex max-w-2xl items-center gap-2 rounded-2xl border border-border bg-foreground p-2 pl-4 text-white shadow-[var(--shadow-pop)] animate-fade-in md:bottom-6 lg:left-[248px] lg:ml-auto lg:mr-auto">
          <span className="flex-1 truncate text-[13px]">
            <span className="font-semibold">{visibleSelected.length}</span> selected · {formatBytes(selFiles.reduce((n, f) => n + f.size, 0))}
          </span>
          <Button size="sm" variant="ghost" className="text-white hover:bg-white/10 hover:text-white" disabled={!selLocal.length} onClick={() => run("move", selLocal)}><FolderInput /> <span className="hidden sm:inline">Move</span></Button>
          <Button size="sm" variant="ghost" className="text-white hover:bg-white/10 hover:text-white" disabled={!selLocal.length} onClick={() => run("encrypt", selLocal)}><Lock /> <span className="hidden sm:inline">Encrypt</span></Button>
          <Button size="sm" variant="ghost" className="text-[#ffb3b3] hover:bg-white/10 hover:text-[#ffb3b3]" disabled={!selLocal.length} onClick={() => run("delete", selLocal)}><Trash2 /> <span className="hidden sm:inline">Delete</span></Button>
          <Button size="icon-sm" variant="ghost" className="text-white hover:bg-white/10 hover:text-white" aria-label="Clear selection" onClick={() => setSelected([])}><X /></Button>
        </div>
      )}

      <FileDetailsSheet file={live.find((f) => f.id === detailsId)} onOpenChange={(o) => !o && showDetails(null)} onAction={run} />
      {dialogs}
    </>
  );
}

export default function FilesPage() {
  return (
    <React.Suspense fallback={null}>
      <FilesInner />
    </React.Suspense>
  );
}
