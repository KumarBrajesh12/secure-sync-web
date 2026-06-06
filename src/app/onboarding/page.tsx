"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  EyeOff,
  Fingerprint,
  FolderLock,
  Globe,
  KeyRound,
  Laptop,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
  WifiOff,
} from "lucide-react";
import { useDemo } from "@/store/demo-store";
import { Logo } from "@/components/common/logo";
import { FakeQR } from "@/components/common/qr";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/controls";
import { cn } from "@/lib/utils";

const STEPS = ["Welcome", "Protect", "Pair", "Ready"];

const PRINCIPLES = [
  { icon: WifiOff, title: "Local-first, no cloud", body: "Files live in SecureSync's private storage on your own devices. We never keep a copy." },
  { icon: RefreshCw, title: "Device-to-device sync", body: "Phones, laptops and tablets on the same Wi-Fi compare file lists and exchange only what's missing." },
  { icon: FolderLock, title: "Encrypt what matters", body: "Encrypt any file on demand. Its key stays on the device that created it — even after the file is deleted." },
  { icon: Globe, title: "Secure tunnel when away", body: "Reach your own devices over the internet through an end-to-end encrypted tunnel with a two-way handshake." },
];

export default function OnboardingPage() {
  const router = useRouter();
  const signIn = useDemo((s) => s.signIn);
  const complete = useDemo((s) => s.completeOnboarding);
  const [step, setStep] = React.useState(0);
  const [bio, setBio] = React.useState(true);
  const [hide, setHide] = React.useState(true);
  const [paired, setPaired] = React.useState(false);

  const finish = () => {
    signIn();
    complete();
    router.push("/app/overview/");
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,var(--primary-light),transparent_55%)]">
      <div className="mx-auto flex min-h-screen max-w-4xl flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between">
          <Logo />
          <button onClick={finish} className="text-[13px] font-medium text-muted hover:text-foreground">Skip setup</button>
        </div>

        {/* Stepper */}
        <ol className="mx-auto mt-8 flex w-full max-w-md items-center">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <span className={cn("flex size-8 items-center justify-center rounded-full text-[13px] font-semibold transition-colors", i < step ? "bg-primary text-white" : i === step ? "bg-primary text-white ring-4 ring-peach" : "border border-border-strong bg-surface text-muted")}>
                  {i < step ? <Check className="size-4" /> : i + 1}
                </span>
                <span className={cn("text-[12px]", i <= step ? "font-medium text-foreground" : "text-muted")}>{s}</span>
              </div>
              {i < STEPS.length - 1 && <span className={cn("mx-2 mb-5 h-0.5 flex-1 rounded", i < step ? "bg-primary" : "bg-border")} />}
            </li>
          ))}
        </ol>

        <Card className="mt-8 flex-1 p-5 sm:p-8">
          {step === 0 && (
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">A private home for your files</h1>
              <p className="mt-1 text-muted">Here&apos;s what makes SecureSync different from cloud drives.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {PRINCIPLES.map((p) => (
                  <div key={p.title} className="rounded-xl border border-border p-4">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary-light text-primary"><p.icon className="size-5" /></div>
                    <div className="mt-3 font-semibold">{p.title}</div>
                    <p className="mt-1 text-[13px] text-muted">{p.body}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                Available on
                {[[Laptop, "macOS"], [Monitor, "Windows"], [Monitor, "Linux"], [Smartphone, "Android"], [Smartphone, "iOS"], [Tablet, "iPadOS"]].map(([I, n]) => {
                  const Icon = I as typeof Laptop;
                  return <span key={n as string} className="flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1"><Icon className="size-3.5" />{n as string}</span>;
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Protect SecureSync on this device</h1>
              <p className="mt-1 text-muted">Choose how the app unlocks and how your files stay out of sight.</p>
              <div className="mt-6 space-y-3">
                {[
                  { icon: Fingerprint, title: "Unlock with fingerprint or face", body: "Uses the device's own biometric prompt. Falls back to a PIN.", on: bio, set: setBio },
                  { icon: EyeOff, title: "Hide files from the system file manager", body: "Files are kept inside SecureSync's private storage and don't appear in Gallery, Finder or Explorer.", on: hide, set: setHide },
                ].map((o) => (
                  <label key={o.title} className="flex cursor-pointer items-start gap-4 rounded-xl border border-border p-4 hover:border-border-strong">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary"><o.icon className="size-5" /></div>
                    <div className="flex-1">
                      <div className="font-semibold">{o.title}</div>
                      <p className="text-[13px] text-muted">{o.body}</p>
                    </div>
                    <Switch checked={o.on} onCheckedChange={o.set} />
                  </label>
                ))}
                <div className="flex items-start gap-4 rounded-xl border border-dashed border-border-strong bg-surface-muted p-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface text-primary"><KeyRound className="size-5" /></div>
                  <p className="text-[13px] text-muted"><span className="font-medium text-foreground">Encryption keys are created on this device and never synced.</span> When you share an encrypted file, the recipient only gets access if you explicitly authorize it.</p>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
              <div className="mx-auto rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <FakeQR seed="onboarding-pair" size={188} />
                <div className="mt-3 text-center font-mono text-xl font-semibold tracking-[0.3em]">482 917</div>
                <div className="text-center text-[11px] text-muted">Code expires in 4:59</div>
              </div>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Pair your other devices</h1>
                <p className="mt-1 text-muted">Open SecureSync on your phone, tablet or laptop on the same Wi-Fi and scan this code — or enter the 6-digit code.</p>
                <ol className="mt-5 space-y-2 text-[13px]">
                  {["Both devices show the same security fingerprint", "You approve the pairing on both devices", "The devices exchange identity keys — no files yet"].map((t, i) => (
                    <li key={t} className="flex items-center gap-2.5"><span className="flex size-6 items-center justify-center rounded-full bg-primary-light text-[12px] font-semibold text-primary-strong">{i + 1}</span>{t}</li>
                  ))}
                </ol>
                <div className={cn("mt-6 flex items-center gap-3 rounded-xl border p-3 transition-colors", paired ? "border-success/30 bg-success-light" : "border-border")}>
                  <div className={cn("flex size-10 items-center justify-center rounded-xl", paired ? "bg-surface text-success" : "bg-primary-light text-primary")}><Smartphone className="size-5" /></div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">Alex&apos;s Android Phone</div>
                    <div className="text-[12px] text-muted">{paired ? "Paired · fingerprint B21E · 0C7A · D953 verified" : "Found nearby · 192.168.1.31"}</div>
                  </div>
                  {paired ? <Check className="size-5 text-success" /> : <Button size="sm" onClick={() => setPaired(true)}>Approve</Button>}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col items-center py-6 text-center">
              <div className="flex size-16 items-center justify-center rounded-full bg-success-light text-success"><Check className="size-8" /></div>
              <h1 className="mt-5 text-2xl font-semibold tracking-tight sm:text-[28px]">You&apos;re all set</h1>
              <p className="mt-1 max-w-md text-muted">SecureSync is ready. Your devices will compare file lists whenever they&apos;re on the same network, and you choose what to import.</p>
            </div>
          )}
        </Card>

        <div className="mt-6 flex items-center justify-between">
          <Button variant="ghost" onClick={() => (step === 0 ? router.push("/login/") : setStep(step - 1))}>
            <ArrowLeft /> Back
          </Button>
          {step < 3 ? (
            <Button onClick={() => setStep(step + 1)}>
              {step === 0 ? "Get started" : "Continue"} <ArrowRight />
            </Button>
          ) : (
            <Button onClick={finish}>Open SecureSync <ArrowRight /></Button>
          )}
        </div>
      </div>
    </div>
  );
}
