"use client";

import Link from "next/link";
import type { FileItem } from "@/types";
import { extOf } from "@/components/common/file-icon";
import { PRIVATE_QUOTA } from "@/lib/sync";
import { formatBytes } from "@/lib/format";
import { Card, CardBody, CardHeader } from "@/components/ui/card";

const GROUPS = [
  { label: "Documents", color: "#F28C45", ext: ["pdf", "doc", "docx", "txt", "md", "xls", "xlsx", "csv", "ppt", "pptx"] },
  { label: "Media", color: "#458BC7", ext: ["mp3", "wav", "mp4", "mov"] },
  { label: "Images", color: "#8A5CC7", ext: ["jpg", "jpeg", "png", "svg", "heic", "fig"] },
  { label: "Archives", color: "#E4A13B", ext: ["zip", "rar"] },
  { label: "Other", color: "#9B948C", ext: [] as string[] },
];

/** Where this device's private storage goes, by file type. */
export function StorageBreakdown({ files }: { files: FileItem[] }) {
  const sizes = GROUPS.map((g) => ({
    ...g,
    bytes: files
      .filter((f) => {
        const e = extOf(f.name);
        return g.ext.length ? g.ext.includes(e) : !GROUPS.some((x) => x.ext.includes(e));
      })
      .reduce((n, f) => n + f.size, 0),
  }));
  const used = sizes.reduce((n, s) => n + s.bytes, 0);

  return (
    <Card>
      <CardHeader title="Private storage" description={`${formatBytes(used)} of ${formatBytes(PRIVATE_QUOTA, 0)} on this device`} action={<Link href="/app/settings/storage/" className="text-[12px] font-medium text-primary-strong hover:underline">Manage</Link>} />
      <CardBody>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-primary-light" role="img" aria-label="Storage by type">
          {sizes.filter((s) => s.bytes).map((s) => (
            <span key={s.label} style={{ width: `${(s.bytes / PRIVATE_QUOTA) * 100}%`, background: s.color, minWidth: 3 }} className="h-full border-r-2 border-surface last:border-r-0" />
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
          {sizes.map((s) => (
            <div key={s.label} className="flex items-center gap-2 text-[12px]">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
              <span className="flex-1 text-muted">{s.label}</span>
              <span className="font-medium">{formatBytes(s.bytes)}</span>
            </div>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
