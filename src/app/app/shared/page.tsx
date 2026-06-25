"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, Clock, Copy, Inbox, KeyRound, Lock, Plus, Send, Share2, ShieldOff, UserCheck, X } from "lucide-react";
import type { Share, SharePermission, ShareStatus } from "@/types";
import { useDemo } from "@/store/demo-store";
import { useUI } from "@/store/ui-store";
import { formatDate, formatDateTime, timeAgo } from "@/lib/format";
import { PageHeader, EmptyState, StatCard } from "@/components/common/page";
import { FileIcon } from "@/components/common/file-icon";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";

const STATUS: Record<ShareStatus, "success" | "warning" | "neutral" | "danger"> = { active: "success", pending: "warning", expired: "neutral", revoked: "danger" };
const STATUS_LABEL: Record<ShareStatus, string> = { active: "Active", pending: "Waiting", expired: "Expired", revoked: "Revoked" };
const PERM_LABEL: Record<SharePermission, string> = { view: "View only", download: "Download", upload: "Can upload" };

const effective = (s: Share): ShareStatus => (s.status === "active" || s.status === "pending") && s.expiresAt && new Date(s.expiresAt).getTime() < Date.now() ? "expired" : s.status;

function ShareSheet({ share, onOpenChange, onRevoke }: { share?: Share; onOpenChange: (o: boolean) => void; onRevoke: () => void }) {
  const store = useDemo.getState;
  if (!share) return <Sheet open={false} onOpenChange={onOpenChange} title="">{null}</Sheet>;
  const st = effective(share);
  const out = share.direction === "outgoing";
  const live = st === "active" || st === "pending";

  return (
    <Sheet
      open
      onOpenChange={onOpenChange}
      title={share.fileName}
      description={`${out ? "Shared with" : "Shared by"} ${share.person}`}
      footer={
        out ? (
          live ? (
            <Button variant="danger-outline" className="w-full" onClick={onRevoke}><ShieldOff /> Revoke access</Button>
          ) : (
            <Button variant="outline" className="w-full" onClick={() => { store().extendShare(share.id, 24 * 7); toast.success("Share reopened for 7 days"); }}>Reopen for 7 days</Button>
          )
        ) : share.status === "pending" ? (
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => { store().declineIncoming(share.id); toast("Share declined"); onOpenChange(false); }}><X /> Decline</Button>
            <Button className="flex-1" onClick={() => { store().acceptIncoming(share.id); toast.success("Share accepted", { description: share.permission === "upload" ? "You can now upload to it." : "Saved to Shared with me." }); }}><Check /> Accept</Button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-4 p-5">
        <div className="flex items-center gap-3 rounded-2xl border border-border p-4">
          <FileIcon name={share.fileName} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={STATUS[st]} dot>{STATUS_LABEL[st]}</Badge>
              {share.oneTime && <Badge tone="info">One-time</Badge>}
              {share.encrypted && <Badge tone={share.decryptGranted ? "primary" : "neutral"}><KeyRound /> {share.decryptGranted ? "Can decrypt" : "Encrypted only"}</Badge>}
            </div>
            <div className="mt-1.5 text-[12px] text-muted">{share.contact}</div>
          </div>
        </div>

        {out && share.code && live && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 rounded-xl border border-dashed border-border-strong bg-surface-muted p-3">
              <KeyRound className="size-4 shrink-0 text-primary" />
              <code className="flex-1 truncate font-mono text-[13px]">{share.code}</code>
              <Button variant="ghost" size="icon-sm" aria-label="Copy invitation" onClick={() => { void navigator.clipboard?.writeText(share.code ?? ""); toast.success("Invitation copied"); }}><Copy /></Button>
            </div>
            {st === "pending" && (
              <Button variant="ghost" size="sm" className="w-full" onClick={() => { store().markShareAccepted(share.id); toast.success(`${share.person} connected`); }}>
                <UserCheck /> Simulate recipient accepting
              </Button>
            )}
          </div>
        )}

        {share.encrypted && (
          <p className="rounded-xl bg-primary-light/60 px-3 py-2.5 text-[12px] text-muted">
            Encrypted content stays encrypted in transit and at rest. {share.decryptGranted ? "This recipient was explicitly authorized to decrypt it." : "The recipient can't read it unless you grant decryption."}
          </p>
        )}
      </div>

      <section className="border-t border-border px-5 py-3">
        <h4 className="py-2 text-[12px] font-medium uppercase tracking-wider text-subtle">Access</h4>
        <div className="flex items-center justify-between gap-4 py-2 text-[13px]">
          <span className="text-muted">Permission</span>
          {out && live ? (
            <NativeSelect className="w-40" value={share.permission} onChange={(e) => { store().setSharePermission(share.id, e.target.value as SharePermission); toast.success("Permission updated"); }} aria-label="Permission">
              {(Object.keys(PERM_LABEL) as SharePermission[]).map((p) => <option key={p} value={p}>{PERM_LABEL[p]}</option>)}
            </NativeSelect>
          ) : (
            <span className="font-medium">{PERM_LABEL[share.permission]}</span>
          )}
        </div>
        <div className="flex items-center justify-between gap-4 py-2 text-[13px]">
          <span className="text-muted">Expires</span>
          <span className="font-medium">{share.expiresAt ? formatDateTime(share.expiresAt) : "Never"}</span>
        </div>
        {out && live && (
          <div className="flex gap-2 pb-2">
            <Button variant="outline" size="sm" onClick={() => { store().extendShare(share.id, 24); toast.success("Extended by 24 hours"); }}>+24 hours</Button>
            <Button variant="outline" size="sm" onClick={() => { store().extendShare(share.id, 168); toast.success("Extended by 7 days"); }}>+7 days</Button>
          </div>
        )}
        <div className="flex items-center justify-between gap-4 py-2 text-[13px]"><span className="text-muted">Created</span><span className="font-medium">{formatDateTime(share.createdAt)}</span></div>
        {share.fileId && !out && share.status === "active" && (
          <Link href={`/app/files/?file=${share.fileId}`} className="mt-2 block text-[13px] font-medium text-primary-strong hover:underline">Open in My Files</Link>
        )}
      </section>
    </Sheet>
  );
}

export default function SharedPage() {
  const shares = useDemo((s) => s.shares);
  const openDialog = useUI((s) => s.open);
  const store = useDemo.getState;
  const [dir, setDir] = React.useState<"outgoing" | "incoming">("outgoing");
  const [open, setOpen] = React.useState<string | null>(null);
  const [revoking, setRevoking] = React.useState<Share>();
  const rows = shares.filter((s) => s.direction === dir);
  const out = shares.filter((s) => s.direction === "outgoing");

  return (
    <>
      <PageHeader
        title="Shared Files"
        description="Files you send to people through the secure tunnel. Encrypted files stay encrypted unless you grant decryption."
        actions={<Button onClick={() => openDialog({ kind: "share" })}><Plus /> New share</Button>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Active shares" value={out.filter((s) => effective(s) === "active").length} icon={Share2} tone="success" />
        <StatCard label="Waiting for recipient" value={out.filter((s) => effective(s) === "pending").length} icon={Send} tone="warning" />
        <StatCard label="Incoming requests" value={shares.filter((s) => s.direction === "incoming" && s.status === "pending").length} icon={Inbox} tone="info" />
        <StatCard label="Decryption granted" value={shares.filter((s) => s.decryptGranted && (s.status === "active" || s.status === "pending")).length} icon={KeyRound} tone="primary" />
      </div>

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
          <EmptyState icon={Share2} title={dir === "outgoing" ? "You haven't shared anything" : "Nothing shared with you"} description={dir === "outgoing" ? "Create an invitation to send a file directly to someone's device." : "When someone shares with you, it shows up here for approval."} action={dir === "outgoing" && <Button onClick={() => openDialog({ kind: "share" })}><Plus /> New share</Button>} />
        ) : (
          <div className="divide-y divide-border">
            {rows.map((s) => {
              const st = effective(s);
              return (
                <div key={s.id} onClick={() => setOpen(s.id)} className="flex cursor-pointer flex-col gap-3 p-4 transition-colors hover:bg-surface-muted/60 md:flex-row md:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <FileIcon name={s.fileName} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-medium">{s.fileName}</span>
                        {s.encrypted && <Lock className="size-3.5 shrink-0 text-primary" />}
                      </div>
                      <div className="truncate text-[12px] text-muted">{dir === "outgoing" ? "To" : "From"} {s.person} · {s.contact} · {timeAgo(s.createdAt)}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 md:justify-end" onClick={(e) => e.stopPropagation()}>
                    <Badge tone="outline">{PERM_LABEL[s.permission]}</Badge>
                    {s.oneTime && <Badge tone="info">One-time</Badge>}
                    {s.encrypted && <Badge tone={s.decryptGranted ? "primary" : "neutral"}><KeyRound /> {s.decryptGranted ? "Can decrypt" : "Encrypted only"}</Badge>}
                    <Badge tone="neutral"><Clock /> {s.expiresAt ? (st === "expired" ? `Expired ${formatDate(s.expiresAt)}` : `Until ${formatDate(s.expiresAt)}`) : "No expiry"}</Badge>
                    <Badge tone={STATUS[st]} dot>{STATUS_LABEL[st]}</Badge>
                    {dir === "outgoing" && (st === "active" || st === "pending") && (
                      <Button variant="ghost" size="sm" className="text-danger hover:bg-danger-light hover:text-danger" onClick={() => setRevoking(s)}>Revoke</Button>
                    )}
                    {dir === "incoming" && s.status === "pending" && (
                      <>
                        <Button variant="ghost" size="sm" onClick={() => { store().declineIncoming(s.id); toast("Share declined"); }}>Decline</Button>
                        <Button size="sm" onClick={() => { store().acceptIncoming(s.id); toast.success("Share accepted"); }}>Accept</Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <ShareSheet share={shares.find((s) => s.id === open)} onOpenChange={(o) => !o && setOpen(null)} onRevoke={() => setRevoking(shares.find((s) => s.id === open))} />
      <ConfirmDialog
        open={!!revoking}
        onOpenChange={(o) => !o && setRevoking(undefined)}
        title={`Revoke access for ${revoking?.person}?`}
        description={`${revoking?.fileName} — the invitation stops working and any open tunnel for it closes.`}
        confirmLabel="Revoke access"
        onConfirm={() => {
          if (!revoking) return;
          store().revokeShare(revoking.id);
          toast.success("Access revoked");
        }}
      >
        <p className="text-[13px] text-muted">If they already downloaded a copy, it stays on their device. {revoking?.encrypted && !revoking.decryptGranted ? "It's still encrypted, so they can't read it." : ""}</p>
      </ConfirmDialog>
    </>
  );
}
