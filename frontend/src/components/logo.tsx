export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <rect width="40" height="40" rx="10" className="fill-[var(--logo-bg)]" />
      <path
        d="M11 28V12h7.2c3.1 0 5.2 1.7 5.2 4.3 0 1.8-1 3.2-2.6 3.8L24 28h-3.4l-2.8-6.8H14.2V28H11zm3.2-9.6h3.6c1.5 0 2.4-.8 2.4-2s-.9-2-2.4-2h-3.6v4z"
        className="fill-[var(--logo-fg)]"
      />
      <circle cx="29" cy="14" r="2.5" className="fill-[var(--logo-accent)]" />
      <circle cx="29" cy="22" r="2" className="fill-[var(--logo-accent)]" opacity="0.7" />
      <circle cx="29" cy="29" r="1.5" className="fill-[var(--logo-accent)]" opacity="0.45" />
      <path
        d="M25 14h2M25 22h2M25 29h2"
        className="stroke-[var(--logo-accent)]"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.5"
      />
    </svg>
  );
}

export function Logo({ showText = true, size = "md" }: { showText?: boolean; size?: "sm" | "md" | "lg" }) {
  const sizes = {
    sm: { icon: "h-7 w-7", text: "text-base", gap: "gap-2" },
    md: { icon: "h-9 w-9", text: "text-lg", gap: "gap-2.5" },
    lg: { icon: "h-11 w-11", text: "text-xl", gap: "gap-3" },
  };
  const s = sizes[size];

  return (
    <div
      className={`flex items-center ${s.gap}`}
      style={
        {
          "--logo-bg": "#0f766e",
          "--logo-fg": "#ffffff",
          "--logo-accent": "#5eead4",
        } as React.CSSProperties
      }
    >
      <LogoMark className={s.icon} />
      {showText && (
        <div className="flex flex-col leading-none">
          <span className={`font-display font-bold tracking-tight text-app ${s.text}`}>
            RAGBench
          </span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
            Eval Lab
          </span>
        </div>
      )}
    </div>
  );
}
