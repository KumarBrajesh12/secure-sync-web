import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="var(--primary)" />
      <path
        d="M16 6.5 9 9.2v5.9c0 4.6 3 8.6 7 10.4 4-1.8 7-5.8 7-10.4V9.2L16 6.5Z"
        fill="#fff"
        fillOpacity=".95"
      />
      <path
        d="M12.6 16.4a3.4 3.4 0 0 1 5.9-2.3m.9 1.5a3.4 3.4 0 0 1-5.9 2.3"
        stroke="var(--primary)"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      <path d="m18.7 12.6-.2 1.6-1.6-.3M13.3 19.4l.2-1.6 1.6.3" stroke="var(--primary)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function Logo({ className, subtitle = true }: { className?: string; subtitle?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <div className="leading-tight">
        <div className="text-[15px] font-semibold tracking-tight text-foreground">SecureSync</div>
        {subtitle && <div className="text-[11px] text-muted">Local-first file vault</div>}
      </div>
    </div>
  );
}
