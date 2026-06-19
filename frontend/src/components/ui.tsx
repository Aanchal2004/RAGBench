import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type ButtonHTMLAttributes } from "react";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 dark:focus-visible:ring-offset-[var(--background)]",
  {
    variants: {
      variant: {
        default: "bg-teal-700 text-white shadow-sm hover:bg-teal-600 dark:bg-teal-600 dark:hover:bg-teal-500",
        secondary: "bg-surface-muted text-app hover:opacity-90",
        outline: "border border-app bg-surface text-app hover:bg-surface-muted",
        ghost: "text-muted hover:bg-surface-muted hover:text-app",
        destructive: "bg-red-600 text-white hover:bg-red-700",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-8 px-3 text-xs",
        lg: "h-11 px-6",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = "Button";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("rounded-2xl border border-app bg-surface shadow-app", className)}>
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("border-b border-app px-6 py-4", className)}>{children}</div>;
}

export function CardTitle({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <h3 className={cn("font-display text-base font-semibold text-app", className)}>{children}</h3>;
}

export function CardDescription({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <p className={cn("text-sm text-muted", className)}>{children}</p>;
}

export function CardContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("px-6 py-4", className)}>{children}</div>;
}

export function Badge({
  className,
  variant = "default",
  children,
}: {
  className?: string;
  variant?: "default" | "success" | "warning" | "error" | "muted";
  children: React.ReactNode;
}) {
  const variants = {
    default: "bg-[var(--primary-muted)] text-[var(--primary-fg)] ring-1 ring-[var(--primary-light)]",
    success: "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/25 dark:text-emerald-300",
    warning: "bg-amber-500/15 text-amber-700 ring-1 ring-amber-500/25 dark:text-amber-300",
    error: "bg-red-500/15 text-red-700 ring-1 ring-red-500/25 dark:text-red-300",
    muted: "bg-surface-muted text-muted ring-1 ring-[var(--border)]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "h-5 w-5 animate-spin rounded-full border-2 border-[var(--border)] border-t-teal-600 dark:border-t-teal-400",
        className,
      )}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-app bg-surface-muted px-6 py-16 text-center">
      <h3 className="font-display text-lg font-semibold text-app">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  subtext,
  accent,
}: {
  label: string;
  value: string;
  subtext?: string;
  accent?: "teal" | "amber" | "sky" | "stone";
}) {
  const accents = {
    teal: "border-teal-500/20 bg-teal-500/5",
    amber: "border-amber-500/20 bg-amber-500/5",
    sky: "border-sky-500/20 bg-sky-500/5",
    stone: "border-app bg-surface-muted/50",
  };

  return (
    <Card className={cn("overflow-hidden border", accents[accent ?? "stone"])}>
      <CardContent className="py-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
        <p className="font-mono-metrics mt-2 text-3xl font-semibold tracking-tight text-app">{value}</p>
        {subtext && <p className="mt-1 text-xs text-muted">{subtext}</p>}
      </CardContent>
    </Card>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, "default" | "success" | "warning" | "error" | "muted"> = {
    completed: "success",
    running: "warning",
    pending: "muted",
    failed: "error",
  };
  return <Badge variant={map[status] || "muted"}>{status}</Badge>;
}

export function Select({
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full rounded-lg border border-app bg-surface px-3 py-2.5 text-sm text-app shadow-sm transition focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20",
        className,
      )}
      {...props}
    />
  );
}
