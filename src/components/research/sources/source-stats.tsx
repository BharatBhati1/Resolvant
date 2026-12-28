import { CheckCircle2, FileSearch, XCircle } from "lucide-react";

import type { ResearchSourcesResponse } from "./source.types";

interface SourceStatsProps {
  data: ResearchSourcesResponse;
}

export function SourceStats({ data }: SourceStatsProps) {
  const stats = [
    {
      label: "Discovered",
      value: data.totalSources,
      icon: FileSearch,
    },
    {
      label: "Extracted",
      value: data.extractedSources,
      icon: CheckCircle2,
    },
    {
      label: "Failed",
      value: data.failedSources,
      icon: XCircle,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div key={stat.label} className="rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{stat.label}</p>

              <Icon className="size-5 text-muted-foreground" />
            </div>

            <p className="mt-3 text-3xl font-semibold tabular-nums">
              {stat.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}
