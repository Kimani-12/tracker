import Link from "next/link";
import { ArrowRight, GraduationCap, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_80px_-40px_rgba(20,43,74,0.35)] md:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden min-h-[560px] flex-col justify-between overflow-hidden bg-[#142b4a] p-10 text-white md:flex lg:p-12">
          <div className="absolute -right-24 -top-20 size-80 rounded-full border border-white/10" />
          <div className="absolute -right-10 -top-6 size-52 rounded-full border border-white/10" />
          <div className="relative flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-white/10">
              <ShieldCheck aria-hidden="true" size={21} />
            </span>
            <span className="text-lg font-semibold tracking-tight">MarkTrial</span>
          </div>
          <div className="relative max-w-sm">
            <Badge className="border-white/15 bg-white/10 text-blue-100">Track. Verify. Trust.</Badge>
            <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight">Clearer records.<br />Stronger accountability.</h1>
            <p className="mt-4 text-sm leading-6 text-blue-100/75">
              A prototype for helping universities spot missing marks and keep assessment records visible.
            </p>
          </div>
          <p className="relative text-xs text-blue-100/55">A demonstration platform · Fictional data only</p>
        </section>

        <section className="flex min-h-[560px] flex-col justify-center p-6 sm:p-10 lg:p-12">
          <div className="mb-8 flex items-center justify-between md:hidden">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-[#142b4a] text-white">
                <ShieldCheck aria-hidden="true" size={19} />
              </span>
              <span className="font-semibold text-slate-950">MarkTrial</span>
            </div>
            <Badge variant="info">DEMO MODE</Badge>
          </div>
          <div className="mb-7">
            <Badge variant="info" className="mb-4">DEMO MODE</Badge>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Welcome to MarkTrial</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Explore a fictional academic marks tracking workspace. No account or real university connection is required.
            </p>
          </div>

          <div className="mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#1d4e80] shadow-sm">
                <GraduationCap aria-hidden="true" size={19} />
              </span>
              <div>
                <p className="text-sm font-medium text-slate-800">Prototype access</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Browse all sections using fictional sample students, departments and assessment records.
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/"
            className={cn(
              buttonVariants(),
              "h-11 w-full rounded-xl bg-[#17385f] text-sm text-white hover:bg-[#102944]",
            )}
          >
            Enter demo workspace <ArrowRight aria-hidden="true" size={16} />
          </Link>
          <p className="mt-5 text-center text-xs leading-5 text-slate-400">
            Demo only · Authentication is not enabled in this phase
          </p>
          <Link href="/" className="mt-7 text-center text-sm font-medium text-[#1d4e80] hover:text-[#142b4a]">
            Return to overview
          </Link>
        </section>
      </div>
    </main>
  );
}
