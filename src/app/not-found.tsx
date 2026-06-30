import Link from "next/link";
import { LogoMark } from "@/components/common/logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <LogoMark className="size-12" />
      <p className="mt-6 text-[13px] font-medium uppercase tracking-wider text-primary-strong">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">This page isn&apos;t on any of your devices</h1>
      <p className="mt-2 max-w-sm text-muted">The link may be old, or the page was moved. Your files are safe where you left them.</p>
      <Link href="/app/overview/" className="mt-6 inline-flex h-10 items-center rounded-[var(--radius-button)] bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover">
        Back to Overview
      </Link>
    </main>
  );
}
