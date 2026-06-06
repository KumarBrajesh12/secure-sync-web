"use client";

import * as React from "react";
import { Clock, KeyRound, Lock, Plus, Share2 } from "lucide-react";
import type { ShareStatus } from "@/types";
import { useDemo } from "@/store/demo-store";
import { formatDate } from "@/lib/format";
import { PageHeader, EmptyState } from "@/components/common/page";
import { FileIcon } from "@/components/common/file-icon";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { comingSoon } from "@/lib/demo";

const STATUS: Record<ShareStatus, "success" | "warning" | "neutral" | "danger"> = { active: "success", pending: "warning", expired: "neutral", revoked: "danger" };

export default function SharedPage() {
  const shares = useDemo((s) => s.shares);
  const [dir, setDir] = React.useState<"outgoing" | "incoming">("outgoing");
  const rows = shares.filter((s) => s.direction === dir);

  return (
    <>
      <PageHeader
        title="Shared Files"
        description="Files you send to people through the secure tunnel. Encrypted files stay encrypted unless you grant decryption."
        actions={<Button onClick={() => comingSoon("Create share")}><Plus /> New share</Button>}
      />
      <Card className="overflow-hidden">
        <div className="border-b border-border p-3 sm:p-4">
          <Tabs value={dir} onValueChange={(v) => setDir(v as typeof dir)}>
            <TabsList>
              <TabsTrigger value="outgoing">Shared by me</TabsTrigger>
              <TabsTrigger value="incoming">Shared with me</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={Share2} title="No shares yet" />
        ) : (
          <div className="divide-y divide-border">
            {rows.map((s) => (
              <div key={s.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <FileIcon name={s.fileName} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium">{s.fileName}</span>
                      {s.encrypted && <Lock className="size-3.5 shrink-0 text-primary" />}
                    </div>
                    <div className="truncate text-[12px] text-muted">
                      {dir === "outgoing" ? "To" : "From"} {s.person} · {s.contact}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 md:justify-end">
                  <Badge tone="outline" className="capitalize">{s.permission}</Badge>
                  {s.oneTime && <Badge tone="info">One-time</Badge>}
                  {s.encrypted && <Badge tone={s.decryptGranted ? "primary" : "neutral"}><KeyRound /> {s.decryptGranted ? "Can decrypt" : "Encrypted only"}</Badge>}
                  <Badge tone="neutral"><Clock /> {s.expiresAt ? `Expires ${formatDate(s.expiresAt)}` : "No expiry"}</Badge>
                  <Badge tone={STATUS[s.status]} dot className="capitalize">{s.status}</Badge>
                  {s.status === "active" || s.status === "pending" ? (
                    <Button variant="ghost" size="sm" className="text-danger" onClick={() => comingSoon(dir === "outgoing" ? "Revoke access" : "Accept share")}>
                      {dir === "outgoing" ? "Revoke" : "Accept"}
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
