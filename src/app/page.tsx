"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useDemo } from "@/store/demo-store";
import { useHydrated } from "@/store/use-hydrated";
import { LogoMark } from "@/components/common/logo";

export default function Home() {
  const router = useRouter();
  const hydrated = useHydrated();
  const signedIn = useDemo((s) => s.session.signedIn);
  React.useEffect(() => {
    if (hydrated) router.replace(signedIn ? "/app/overview/" : "/login/");
  }, [hydrated, signedIn, router]);
  return (
    <div className="flex min-h-screen items-center justify-center">
      <LogoMark className="size-10 animate-pulse" />
    </div>
  );
}
