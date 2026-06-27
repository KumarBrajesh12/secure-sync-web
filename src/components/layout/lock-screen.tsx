"use client";

import * as React from "react";
import { Fingerprint, KeyRound } from "lucide-react";
import { useDemo, useCurrentDevice } from "@/store/demo-store";
import { LogoMark } from "@/components/common/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * App lock overlay. On a real device this is the OS biometric prompt
 * (Touch ID / Android BiometricPrompt / Windows Hello); here it is simulated.
 */
export function LockScreen() {
  const unlock = useDemo((s) => s.unlock);
  const device = useCurrentDevice();
  const [state, setState] = React.useState<"idle" | "scanning" | "ok">("idle");
  const biometric = useDemo((s) => s.prefs.biometric);
  const [mode, setMode] = React.useState<"bio" | "pin">(biometric ? "bio" : "pin");
  const [pin, setPin] = React.useState("");

  const scan = () => {
    setState("scanning");
    setTimeout(() => setState("ok"), 900);
    setTimeout(unlock, 1300);
  };

  const press = (k: string) => {
    const next = k === "⌫" ? pin.slice(0, -1) : (pin + k).slice(0, 4);
    setPin(next);
    if (next.length === 4) {
      setState("ok");
      setTimeout(unlock, 400);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background px-4 animate-fade-in">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,var(--peach),transparent_60%)] opacity-60" />
      <div className="relative w-full max-w-sm text-center">
        <LogoMark className="mx-auto size-12" />
        <h1 className="mt-5 text-xl font-semibold">SecureSync is locked</h1>
        <p className="mt-1 text-[13px] text-muted">Unlock to open private storage on {device.name.replace("Alex's ", "")}</p>

        {mode === "bio" ? (
          <button
            onClick={scan}
            disabled={state !== "idle"}
            className={cn(
              "group relative mx-auto mt-10 flex size-28 cursor-pointer items-center justify-center rounded-full border-2 bg-surface transition-colors",
              state === "ok" ? "border-success text-success" : "border-peach text-primary hover:border-primary",
            )}
            aria-label="Unlock with fingerprint"
          >
            {state === "scanning" && <span className="absolute inset-0 animate-ping rounded-full border-2 border-primary/40" />}
            <Fingerprint className="size-14" strokeWidth={1.3} />
          </button>
        ) : (
          <div className="mt-10">
            <div className="flex justify-center gap-3">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={cn("size-3.5 rounded-full border-2", i < pin.length ? "border-primary bg-primary" : "border-border-strong")} />
              ))}
            </div>
            <div className="mx-auto mt-6 grid max-w-[240px] grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k) =>
                k ? (
                  <button
                    key={k}
                    onClick={() => press(k)}
                    className="h-12 cursor-pointer rounded-xl border border-border bg-surface text-lg font-medium hover:bg-primary-light"
                  >
                    {k}
                  </button>
                ) : (
                  <span key="blank" />
                ),
              )}
            </div>
          </div>
        )}

        <p className="mt-5 h-5 text-[13px] text-muted">
          {state === "scanning" ? "Verifying…" : state === "ok" ? "Unlocked" : mode === "bio" ? "Touch the sensor to unlock" : "Enter any 4 digits (demo)"}
        </p>
        {biometric && <Button variant="link" className="mt-4" onClick={() => { setMode(mode === "bio" ? "pin" : "bio"); setPin(""); setState("idle"); }}>
          {mode === "bio" ? <><KeyRound className="!size-4" /> Use PIN instead</> : <><Fingerprint className="!size-4" /> Use fingerprint</>}
        </Button>}
        <p className="mt-8 text-[11px] text-subtle">Demo · biometric check is simulated in the browser prototype</p>
      </div>
    </div>
  );
}
