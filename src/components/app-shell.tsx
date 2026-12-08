"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  GraduationCap,
  LayoutDashboard,
  PlugZap,
  ShieldCheck,
} from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { institution } from "@/data/demo-data";
import { cn } from "@/lib/utils";

const navigation = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Student portal", href: "/student-portal", icon: GraduationCap },
  { label: "Institutional dashboard", href: "/institutional-dashboard", icon: Building2 },
  { label: "Integration centre", href: "/integration-centre", icon: PlugZap },
  { label: "Simulation control", href: "/simulation-centre", icon: Activity },
  { label: "Verification centre", href: "/verification-centre", icon: BadgeCheck },
];

function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="MarkTrial overview">
      <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#4c91c5] to-[#28739f] text-white shadow-sm shadow-sky-950/20">
        <ShieldCheck aria-hidden="true" size={21} strokeWidth={2} />
      </span>
      <span className="min-w-0">
        <span
          className={cn(
            "block text-base font-semibold leading-5 tracking-tight",
            dark ? "text-white" : "text-slate-950",
          )}
        >
          MarkTrial
        </span>
        <span className={cn("block text-[11px] leading-4", dark ? "text-slate-400" : "text-slate-500")}>
          Track. Verify. Trust.
        </span>
      </span>
    </Link>
  );
}

function NavigationLinks({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main navigation"
      className={cn(
        mobile
          ? "flex min-w-max gap-1 px-4 pb-3"
          : "flex flex-col gap-1",
      )}
    >
      {navigation.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/" && pathname.startsWith(`${item.href}/`));
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl text-sm font-medium transition-colors",
              mobile ? "px-3 py-2.5" : "px-3 py-2.5",
              active
                ? mobile
                  ? "bg-[#eaf2f8] text-[#17385f]"
                  : "bg-white/10 text-white shadow-sm ring-1 ring-white/10"
                : mobile
                  ? "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  : "text-slate-300 hover:bg-white/5 hover:text-white",
            )}
          >
            <Icon
              aria-hidden="true"
              size={18}
              strokeWidth={1.8}
              className={active && !mobile ? "text-sky-300" : undefined}
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col border-r border-slate-800 bg-[#111c32] px-4 py-6 text-white lg:flex">
        <div className="px-2">
          <Brand dark />
        </div>
        <div className="mt-10 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          Academic operations
        </div>
        <div className="mt-3">
          <NavigationLinks />
        </div>
        <div className="mt-auto space-y-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
              <span className="size-2 rounded-full bg-emerald-400 ring-4 ring-emerald-400/10" />
              Demo environment
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-400">
              Fictional data only. No university systems are connected.
            </p>
          </div>
          <Link
            href="/login"
            className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
          >
            Demo sign-in
            <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </aside>

      <div className="lg:pl-[272px]">
        <header className="border-b border-slate-200/80 bg-white lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Brand />
            <Badge variant="info">DEMO MODE</Badge>
          </div>
          <div className="overflow-x-auto border-t border-slate-100">
            <NavigationLinks mobile />
          </div>
        </header>

        <header className="hidden h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-8 lg:flex">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Building2 aria-hidden="true" size={17} />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-800">{institution.name}</p>
              <p className="mt-0.5 text-xs text-slate-500">Academic year {institution.academicYear}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="info">DEMO MODE</Badge>
            <span className="text-xs font-medium text-slate-500">Prototype workspace</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1480px] px-4 py-7 sm:px-6 sm:py-9 lg:px-10 lg:py-10">
          {children}
          <footer className="mt-12 border-t border-slate-200 pt-5 text-xs leading-5 text-slate-500">
            MarkTrial is an innovation-event prototype. All records shown are fictional and for demonstration only.
          </footer>
        </main>
      </div>
    </div>
  );
}
