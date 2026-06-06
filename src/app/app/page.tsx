"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

export default function AppIndex() {
  const router = useRouter();
  React.useEffect(() => router.replace("/app/overview/"), [router]);
  return null;
}
