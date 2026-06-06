"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

export default function SettingsIndex() {
  const router = useRouter();
  React.useEffect(() => router.replace("/app/settings/account/"), [router]);
  return null;
}
