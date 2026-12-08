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

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="MarkTrial overview">
      <span className="flex size-10 items-center justify-center rounded-xl bg-[#142b4a] text-white">
        <ShieldCheck aria-hidden="true" size={21} strokeWidth={2.2} />
      </span>
      <span className="min-w-0">
        <span className="block text-base font-semibold leading-5 tracking-tight text-slate-950">
          MarkTrial
        </span>
        <span className="block text-[11px] leading-4 text-slate-500">Track. Verify. Trust.</span>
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
                ? "bg-[#edf3fa] text-[#17385f]"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
            )}
          >
            <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f7f9fc] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-slate-200 bg-white px-4 py-6 lg:flex">
        <div className="px-2">
          <Brand />
        </div>
        <div className="mt-9 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          Workspace
        </div>
        <div className="mt-3">
          <NavigationLinks />
        </div>
        <div className="mt-auto space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
              <span className="size-2 rounded-full bg-teal-500" />
              Demo environment
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Fictional data only. No university systems are connected.
            </p>
          </div>
          <Link
            href="/login"
            className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            Demo sign-in
            <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </aside>

      <div className="lg:pl-[264px]">
        <header className="border-b border-slate-200 bg-white lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Brand />
            <Badge variant="info">DEMO MODE</Badge>
          </div>
          <div className="overflow-x-auto border-t border-slate-100">
            <NavigationLinks mobile />
          </div>
        </header>

        <header className="hidden h-[68px] items-center justify-between border-b border-slate-200 bg-white px-8 lg:flex">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>{institution.name}</span>
            <span aria-hidden="true" className="text-slate-300">/</span>
            <span className="font-medium text-slate-700">{institution.academicYear}</span>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="info">DEMO MODE</Badge>
            <span className="text-sm text-slate-500">Prototype workspace</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-6 sm:py-9 lg:px-8 lg:py-10">
          {children}
          <footer className="mt-12 border-t border-slate-200 pt-5 text-xs leading-5 text-slate-500">
            MarkTrial is an innovation-event prototype. All records shown are fictional and for demonstration only.
          </footer>
        </main>
      </div>
    </div>
  );
}
