"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, HardDrive, Laptop, Lock, ShieldCheck, Upload, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox, Progress, Switch, Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { FileIcon } from "@/components/common/file-icon";
import { DemoNote, EmptyState, StatCard } from "@/components/common/page";
import { Logo } from "@/components/common/logo";
import { ConfirmDialog } from "@/components/common/confirm-dialog";

const SWATCHES = [
  ["Primary", "--primary", "Main actions"],
  ["Primary hover", "--primary-hover", "Hover / pressed"],
  ["Primary light", "--primary-light", "Selected navigation"],
  ["Peach", "--peach", "Highlights"],
  ["Background", "--background", "App canvas"],
  ["Surface", "--surface", "Cards, panels"],
  ["Foreground", "--foreground", "Primary text"],
  ["Muted", "--muted", "Secondary text"],
  ["Border", "--border", "Dividers"],
  ["Success", "--success", "Synced"],
  ["Info", "--info", "Connected"],
  ["Warning", "--warning", "Pending import"],
  ["Danger", "--danger", "Security warning"],
  ["Offline", "--offline", "Unavailable"],
] as const;

const FILES = ["Proposal.pdf", "Report.xlsx", "Deck.pptx", "Notes.docx", "Photo.jpg", "Logo.svg", "Design.fig", "Call.mp3", "Demo.mp4", "Backup.zip", "Data.json", "Export.sql", "Setup.exe", "App.apk", "Archive.rar", "Unknown.bin"];

export default function DesignSystemPage() {
  const [confirm, setConfirm] = React.useState(false);
  const [on, setOn] = React.useState(true);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <Logo />
        <Button variant="outline" size="sm" asChild>
          <Link href="/app/overview/">
            <ArrowLeft /> Back to app
          </Link>
        </Button>
      </div>
      <h1 className="text-[28px] font-semibold tracking-tight">Design system</h1>
      <p className="mt-1 text-muted">Warm light-orange identity · Inter · Lucide icons · 14px cards · 10px buttons</p>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Colour tokens</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {SWATCHES.map(([name, v, use]) => (
            <div key={v} className="overflow-hidden rounded-xl border border-border bg-surface">
              <div className="h-14 border-b border-border" style={{ background: `var(${v})` }} />
              <div className="p-2.5">
                <div className="text-[13px] font-medium">{name}</div>
                <div className="font-mono text-[11px] text-muted">{v}</div>
                <div className="text-[11px] text-subtle">{use}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Typography" description="Inter, medium & semibold headings" />
          <CardBody className="space-y-2">
            <div className="text-[30px] font-semibold tracking-tight">Page heading 30</div>
            <div className="text-[22px] font-semibold">Section heading 22</div>
            <div className="text-base font-semibold">Card heading 16</div>
            <div className="text-sm">Body text 14 — Your files. Your devices. Your control.</div>
            <div className="text-[12px] text-muted">Metadata 12 · 2.4 MB · Modified 2h ago</div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Buttons & badges" />
          <CardBody className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button>
                <Upload /> Import files
              </Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger" onClick={() => setConfirm(true)}>
                Destroy key
              </Button>
              <Button disabled>Disabled</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="success" dot>Synced</Badge>
              <Badge tone="info" dot>Connected</Badge>
              <Badge tone="warning" dot>Pending import</Badge>
              <Badge tone="danger" dot>Failed</Badge>
              <Badge tone="neutral" dot>Offline</Badge>
              <Badge tone="primary"><Lock /> Encrypted</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Switch checked={on} onCheckedChange={setOn} />
              <Checkbox defaultChecked />
              <Tabs defaultValue="a">
                <TabsList>
                  <TabsTrigger value="a">Active</TabsTrigger>
                  <TabsTrigger value="b">Queued</TabsTrigger>
                  <TabsTrigger value="c">Completed</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            <Input placeholder="Search local files…" />
            <Progress value={64} />
          </CardBody>
        </Card>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">File types</h2>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {FILES.map((f) => (
            <div key={f} className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-surface p-3">
              <FileIcon name={f} />
              <span className="text-[11px] text-muted">{f.split(".")[1].toUpperCase()}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total files" value="1,284" icon={HardDrive} hint="On this device" />
        <StatCard label="Connected devices" value="3 / 4" icon={Laptop} tone="info" hint="iPad offline" />
        <StatCard label="Encrypted files" value="342" icon={ShieldCheck} tone="success" hint="Keys stored locally" />
        <StatCard label="Network" value="Direct" icon={Wifi} tone="warning" hint="Same Wi-Fi · LAN" />
      </section>

      <Card className="mt-10">
        <EmptyState icon={ShieldCheck} title="Everything is in sync" description="No files are missing on this device. New differences will appear here when another device changes." />
      </Card>
      <DemoNote className="mt-4">Simulated operations are always labelled like this in the prototype.</DemoNote>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Permanently destroy key?"
        description="Files encrypted with this key can never be decrypted again."
        confirmLabel="Destroy key"
        confirmText="DESTROY"
        onConfirm={() => {}}
      />
    </main>
  );
}
