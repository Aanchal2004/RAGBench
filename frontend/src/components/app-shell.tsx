"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, History, Menu, PlayCircle, X, LayoutDashboard } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/benchmark", label: "New Benchmark", icon: PlayCircle },
  { href: "/history", label: "Run History", icon: History },
  { href: "/results", label: "Compare", icon: BarChart3 },
];

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  active: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
        active
          ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-text)] shadow-sm ring-1 ring-[var(--primary-light)]"
          : "text-muted hover:bg-[var(--nav-hover-bg)] hover:text-app",
      )}
    >
      <Icon className="h-4 w-4 shrink-0" strokeWidth={active ? 2.25 : 2} />
      <span>{label}</span>
    </Link>
  );
}

function SidebarContent({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <>
      <div className="px-4 py-5">
        <Link href="/" onClick={onNavigate} className="block transition-opacity hover:opacity-90">
          <Logo size="md" />
        </Link>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {links.map((link) => (
          <NavLink
            key={link.href}
            {...link}
            active={isActive(link.href)}
            onClick={onNavigate}
          />
        ))}
      </nav>

      <div className="mt-auto space-y-3 border-t border-app p-4">
        <ThemeToggle className="w-full justify-center" showLabel />
        <Link
          href="/benchmark"
          onClick={onNavigate}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-600 dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          <PlayCircle className="h-4 w-4" />
          Run Benchmark
        </Link>
      </div>
    </>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <div className="min-h-screen bg-app">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-app bg-surface/95 backdrop-blur-md lg:flex">
        <SidebarContent pathname={pathname} />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-40 border-b border-app bg-surface/95 backdrop-blur-md lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link href="/">
              <Logo size="sm" />
            </Link>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                type="button"
                className="rounded-lg p-2 text-muted hover:bg-surface-muted"
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label="Toggle menu"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <nav className="border-t border-app bg-surface px-3 py-3">
              <div className="flex flex-col gap-1">
                {links.map((link) => (
                  <NavLink
                    key={link.href}
                    {...link}
                    active={isActive(link.href)}
                    onClick={() => setMobileOpen(false)}
                  />
                ))}
              </div>
            </nav>
          )}
        </header>

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-app sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
