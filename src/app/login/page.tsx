"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Fingerprint, HardDrive, KeyRound, Laptop, Lock, ShieldCheck, Smartphone, Tablet, WifiOff } from "lucide-react";
import { useDemo } from "@/store/demo-store";
import { USER } from "@/data/seed";
import { Logo } from "@/components/common/logo";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/controls";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";

function DevicesIllustration() {
  const node = "absolute flex flex-col items-center gap-2";
  const chip = "flex size-14 items-center justify-center rounded-2xl border border-white/60 bg-white/90 text-primary shadow-lg backdrop-blur";
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[380px]">
      <svg viewBox="0 0 380 380" className="absolute inset-0 size-full" aria-hidden>
        <circle cx="190" cy="190" r="150" fill="none" stroke="white" strokeOpacity=".35" strokeDasharray="4 6" />
        <circle cx="190" cy="190" r="95" fill="none" stroke="white" strokeOpacity=".25" />
        {[
          [190, 40],
          [320, 265],
          [60, 265],
        ].map(([x, y]) => (
          <line key={`${x}${y}`} x1="190" y1="190" x2={x} y2={y} stroke="white" strokeOpacity=".7" strokeWidth="1.5" strokeDasharray="3 5">
            <animate attributeName="stroke-dashoffset" from="16" to="0" dur="1.2s" repeatCount="indefinite" />
          </line>
        ))}
      </svg>
      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2">
        <div className="flex size-20 items-center justify-center rounded-[24px] bg-white text-primary shadow-xl">
          <ShieldCheck className="size-10" strokeWidth={1.5} />
        </div>
      </div>
      <div className={node} style={{ left: "50%", top: "10.5%", transform: "translate(-50%,-50%)" }}>
        <div className={chip}><Laptop className="size-6" /></div>
      </div>
      <div className={node} style={{ left: "84%", top: "70%", transform: "translate(-50%,-50%)" }}>
        <div className={chip}><Smartphone className="size-6" /></div>
      </div>
      <div className={node} style={{ left: "16%", top: "70%", transform: "translate(-50%,-50%)" }}>
        <div className={chip}><Tablet className="size-6" /></div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const signIn = useDemo((s) => s.signIn);
  const onboarded = useDemo((s) => s.session.onboarded);
  const [show, setShow] = React.useState(false);
  const [busy, setBusy] = React.useState<"pw" | "bio" | null>(null);
  const [email, setEmail] = React.useState(USER.email);
  const [password, setPassword] = React.useState("demo-password");
  const [forgot, setForgot] = React.useState(false);
  const [touched, setTouched] = React.useState(false);
  const emailError = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Enter a valid email address" : null;
  const pwError = password.length < 6 ? "Password must be at least 6 characters" : null;

  const go = (via: "pw" | "bio") => {
    setBusy(via);
    setTimeout(() => {
      signIn();
      router.push(onboarded ? "/app/overview/" : "/onboarding/");
    }, via === "bio" ? 1100 : 600);
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#F6A061] via-primary to-[#E3772F] p-10 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[420px] rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 size-[380px] rounded-full bg-white/10" />
        <div className="relative flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-white text-primary"><ShieldCheck className="size-5" /></div>
          <span className="text-lg font-semibold">SecureSync</span>
        </div>
        <div className="relative flex flex-1 items-center">
          <DevicesIllustration />
        </div>
        <div className="relative max-w-md">
          <h2 className="text-[28px] font-semibold leading-tight">Your files. Your devices.<br />Your control.</h2>
          <p className="mt-3 text-white/85">A private file manager that keeps everything on your own devices and syncs them directly — over your Wi-Fi or an encrypted tunnel. No cloud copy, ever.</p>
          <div className="mt-6 flex flex-wrap gap-2 text-[12px]">
            {[
              [WifiOff, "No cloud storage"],
              [Lock, "Optional per-file encryption"],
              [HardDrive, "Keys never leave the device"],
            ].map(([I, t]) => {
              const Icon = I as typeof Lock;
              return (
                <span key={t as string} className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                  <Icon className="size-3.5" /> {t as string}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="flex flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo className="lg:invisible" />
          <span className="text-[13px] text-muted">
            New here? <Link href="/onboarding/" className="font-medium text-primary-strong hover:underline">Create account</Link>
          </span>
        </div>

        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
          <h1 className="text-[28px] font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-1 text-muted">Unlock SecureSync on this device.</p>

          <button
            onClick={() => go("bio")}
            disabled={!!busy}
            className="group mt-8 flex w-full cursor-pointer items-center gap-4 rounded-2xl border border-peach bg-primary-light/60 p-4 text-left transition-colors hover:border-primary disabled:opacity-70"
          >
            <span className="relative flex size-12 items-center justify-center rounded-xl bg-surface text-primary shadow-sm">
              {busy === "bio" && <span className="absolute inset-0 animate-ping rounded-xl border-2 border-primary/40" />}
              <Fingerprint className="size-7" strokeWidth={1.5} />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-semibold">{busy === "bio" ? "Verifying fingerprint…" : "Unlock with fingerprint"}</span>
              <span className="block text-[12px] text-muted">Touch ID · Windows Hello · Android biometrics</span>
            </span>
          </button>

          <div className="my-6 flex items-center gap-3 text-[12px] text-subtle">
            <span className="h-px flex-1 bg-border" /> or use your password <span className="h-px flex-1 bg-border" />
          </div>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setTouched(true);
              if (!emailError && !pwError) go("pw");
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" aria-invalid={touched && !!emailError} className={touched && emailError ? "border-danger" : ""} />
              {touched && emailError && <p className="text-[12px] text-danger">{emailError}</p>}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="pw">Password</Label>
                <button type="button" onClick={() => setForgot(true)} className="text-[12px] font-medium text-primary-strong hover:underline">Forgot password?</button>
              </div>
              <div className="relative">
                <Input id="pw" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" autoComplete="off" />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted hover:text-foreground" aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {touched && pwError && <p className="text-[12px] text-danger">{pwError}</p>}
            </div>
            <label className="flex items-center gap-2 text-[13px] text-muted">
              <Checkbox defaultChecked /> Remember this device
            </label>
            <Button type="submit" size="lg" className="w-full" disabled={!!busy}>
              {busy === "pw" ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <div className="mt-8 rounded-xl border border-dashed border-border-strong bg-surface-muted p-3 text-[12px] text-muted">
            <span className="font-medium text-foreground">Prototype:</span> any credentials work. Nothing is sent to a server — all demo data stays in this browser.
          </div>
        </div>

        <p className="text-center text-[12px] text-subtle">© 2026 SecureSync · Local-first by design</p>

        <Dialog open={forgot} onOpenChange={setForgot}>
          <DialogContent title="Forgot your password?" description="Because nothing is stored on our servers, recovery happens on your own devices." icon={<div className="rounded-xl bg-primary-light p-2 text-primary"><KeyRound className="size-5" /></div>}>
            <div className="space-y-2.5">
              {[
                ["Unlock from a paired device", "Approve a reset from another device that's already signed in — like your phone."],
                ["Use your recovery kit", "The encrypted recovery file you saved during setup restores access and keys."],
                ["Reset this device", "Start fresh here. Files on your other devices are untouched and can sync back."],
              ].map(([t, d], i) => (
                <div key={t} className="flex gap-3 rounded-xl border border-border p-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-light text-[12px] font-semibold text-primary-strong">{i + 1}</span>
                  <div><div className="text-[13px] font-medium">{t}</div><div className="text-[12px] text-muted">{d}</div></div>
                </div>
              ))}
            </div>
            <DialogFooter className="mt-5">
              <Button variant="outline" onClick={() => setForgot(false)}>Close</Button>
              <Button onClick={() => { setForgot(false); go("bio"); }}>Unlock with phone instead</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
