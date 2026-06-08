"use client";

import * as React from "react";
import { FolderPlus, Grid2X2, List, Lock, MoreHorizontal, Search, Star, Upload } from "lucide-react";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { formatBytes, formatDate } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/common/page";
import { FileIcon } from "@/components/common/file-icon";
import { AvailabilityStack, EncryptionBadge, LocalityLabel } from "@/components/files/file-bits";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { comingSoon } from "@/lib/demo";
import { useUI } from "@/store/ui-store";
import { cn } from "@/lib/utils";

type View = "list" | "grid";
type Scope = "all" | "local" | "recent" | "favorites";

export default function FilesPage() {
  const files = useDemo((s) => s.files);
  const devices = useDemo((s) => s.devices);
  const toggleFavorite = useDemo((s) => s.toggleFavorite);
  const current = useCurrentDevice();
  const folderList = useDemo((s) => s.folders);
  const openDialog = useUI((s) => s.open);
  const [view, setView] = React.useState<View>("list");
  const [scope, setScope] = React.useState<Scope>("all");
  const [q, setQ] = React.useState("");
  const [folder, setFolder] = React.useState<string | null>(null);

  const live = files.filter((f) => !f.deletedAt);
  const folders = folderList;
  const shown = live
    .filter((f) => (scope === "local" ? f.replicas[current.id] : scope === "favorites" ? f.favorite : true))
    .filter((f) => !folder || f.folder === folder)
    .filter((f) => f.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt))
    .slice(0, scope === "recent" ? 8 : undefined);

  return (
    <>
      <PageHeader
        title="My Files"
        description="Everything in SecureSync's private storage. These files don't appear in your system file manager."
        actions={
          <>
            <Button variant="outline" onClick={() => openDialog({ kind: "new-folder" })}>
              <FolderPlus /> New folder
            </Button>
            <Button onClick={() => openDialog({ kind: "import", folder: folder ?? undefined })}>
              <Upload /> Import files
            </Button>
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
        <div className="flex flex-col gap-3 border-b border-border p-3 sm:flex-row sm:items-center sm:p-4">
          <Tabs value={scope} onValueChange={(v) => setScope(v as Scope)}>
            <TabsList>
              <TabsTrigger value="all">All files</TabsTrigger>
              <TabsTrigger value="local">On this device</TabsTrigger>
              <TabsTrigger value="recent">Recent</TabsTrigger>
              <TabsTrigger value="favorites">Favorites</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex flex-1 items-center gap-2 sm:justify-end">
            <div className="relative flex-1 sm:max-w-[260px]">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files" className="h-9 pl-9" />
            </div>
            <div className="flex rounded-[10px] border border-border p-0.5">
              {([["list", List], ["grid", Grid2X2]] as const).map(([v, I]) => (
                <button key={v} onClick={() => setView(v)} aria-label={`${v} view`} className={cn("rounded-lg p-1.5", view === v ? "bg-primary-light text-primary" : "text-muted hover:text-foreground")}>
                  <I className="size-4" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {shown.length === 0 ? (
          <EmptyState icon={Search} title="No files match" description="Try another search or folder." />
        ) : view === "list" ? (
          <div>
            <div className="hidden grid-cols-[minmax(0,1fr)_110px_120px_130px_120px_40px] gap-4 border-b border-border bg-surface-muted px-4 py-2.5 text-[12px] font-medium text-muted lg:grid">
              <span>Name</span>
              <span>Size</span>
              <span>Modified</span>
              <span>Security</span>
              <span>Available on</span>
              <span />
            </div>
            <div className="divide-y divide-border">
              {shown.map((f) => (
                <div key={f.id} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-surface-muted/60 lg:grid-cols-[minmax(0,1fr)_110px_120px_130px_120px_40px] lg:gap-4", !f.replicas[current.id] && "bg-[repeating-linear-gradient(135deg,transparent,transparent_8px,#fdf6ef_8px,#fdf6ef_16px)]")}>
                  <div className="flex min-w-0 items-center gap-3">
                    <FileIcon name={f.name} size="sm" className={cn(!f.replicas[current.id] && "opacity-60")} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[13px] font-medium">{f.name}</span>
                        {f.encrypted && <Lock className="size-3.5 shrink-0 text-primary lg:hidden" />}
                        <button onClick={() => toggleFavorite(f.id)} aria-label="Toggle favorite" className="shrink-0">
                          <Star className={cn("size-3.5", f.favorite ? "fill-warning text-warning" : "text-border-strong hover:text-subtle")} />
                        </button>
                      </div>
                      <div className="truncate text-[12px] text-muted lg:hidden">
                        {formatBytes(f.size)} · {formatDate(f.modifiedAt)}
                      </div>
                      <div className="hidden lg:block">
                        <LocalityLabel file={f} devices={devices} currentId={current.id} />
                      </div>
                    </div>
                  </div>
                  <span className="hidden text-[13px] text-muted lg:block">{formatBytes(f.size)}</span>
                  <span className="hidden text-[13px] text-muted lg:block">{formatDate(f.modifiedAt)}</span>
                  <span className="hidden lg:block"><EncryptionBadge encrypted={f.encrypted} /></span>
                  <span className="hidden lg:block"><AvailabilityStack file={f} devices={devices} currentId={current.id} /></span>
                  <Button variant="ghost" size="icon-sm" aria-label="File actions" onClick={() => comingSoon(`Actions for ${f.name}`)}>
                    <MoreHorizontal />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 sm:p-4 lg:grid-cols-4 2xl:grid-cols-5">
            {shown.map((f) => (
              <div key={f.id} className={cn("group relative rounded-xl border border-border p-3 transition-colors hover:border-peach", !f.replicas[current.id] && "border-dashed")}>
                <div className="flex h-24 items-center justify-center rounded-lg bg-surface-muted">
                  <FileIcon name={f.name} size="lg" className={cn(!f.replicas[current.id] && "opacity-60")} />
                </div>
                {f.encrypted && <Lock className="absolute right-5 top-5 size-4 text-primary" />}
                <div className="mt-2.5 truncate text-[13px] font-medium">{f.name}</div>
                <div className="text-[12px] text-muted">{formatBytes(f.size)} · {formatDate(f.modifiedAt)}</div>
                <div className="mt-2 flex items-center justify-between">
                  <AvailabilityStack file={f} devices={devices} currentId={current.id} max={3} />
                  {!f.replicas[current.id] && <span className="text-[11px] font-medium text-[#a86f12]">Preview</span>}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="border-t border-border px-4 py-2.5 text-[12px] text-muted">
          {shown.length} of {live.length} files · striped rows are previews of files stored on another device
        </div>
      </Card>
    </>
  );
}
