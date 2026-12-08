import { ArrowRight, CircleDashed, Database, KeyRound, Layers3 } from "lucide-react";
import Link from "next/link";

import { PageHeading } from "@/components/page-heading";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { integrationSources } from "@/data/demo-data";

const sourceIcons = [Database, Layers3, KeyRound];

export default function IntegrationCentrePage() {
  return (
    <div>
      <PageHeading
        eyebrow="Integration centre"
        title="Designed to connect, not replace"
        description="MarkTrial is a prototype layer for monitoring assessment records alongside existing university systems."
      />

      <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50/70 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm">
            <CircleDashed aria-hidden="true" size={20} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-blue-950">No live connections</h2>
              <Badge variant="info">Prototype only</Badge>
            </div>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-blue-900/75">
              The systems below are integration concepts, not connected services. This demo makes no network requests to university platforms and contains no credentials.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {integrationSources.map((source, index) => {
          const Icon = sourceIcons[index];
          return (
            <Card key={source.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                    <Icon aria-hidden="true" size={19} />
                  </span>
                  <Badge variant="outline">Not connected</Badge>
                </div>
                <CardTitle className="pt-3 text-base">{source.name}</CardTitle>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{source.category}</p>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 text-slate-500">{source.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="mt-5">
        <CardHeader>
          <CardTitle className="text-base">A measured integration approach</CardTitle>
          <p className="mt-1 text-sm text-slate-500">Future integration would be planned with each institution.</p>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          {[
            ["01", "Agree on data boundaries", "Define the minimum records and permissions needed."],
            ["02", "Connect through approved APIs", "Use institution-managed access and documented interfaces."],
            ["03", "Monitor record completeness", "Surface exceptions without replacing existing academic systems."],
          ].map(([number, title, detail]) => (
            <div key={number} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs font-semibold tracking-wide text-[#3577ad]">{number}</p>
              <h3 className="mt-2 text-sm font-semibold text-slate-800">{title}</h3>
              <p className="mt-1.5 text-sm leading-5 text-slate-500">{detail}</p>
            </div>
          ))}
        </CardContent>
      </Card>
      <Link href="/simulation-centre" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#1d4e80] hover:text-[#142b4a]">
        Explore sample scenarios <ArrowRight aria-hidden="true" size={16} />
      </Link>
    </div>
  );
}
