"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

import type { ResearchSource, SourceStatus as Status } from "./source.types";

import { SourceCard } from "./source-card";

interface SourceListProps {
  sources: ResearchSource[];
  retryingSourceId: string | null;
  onView: (source: ResearchSource) => void;
  onRetry: (sourceId: string) => void;
}

type Filter = "all" | Status;

const filters: { label: string; value: Filter }[] = [
  { label: "All", value: "all" },
  { label: "Extracted", value: "extracted" },
  { label: "Discovered", value: "discovered" },
  { label: "Fetching", value: "fetching" },
  { label: "Failed", value: "failed" },
];

export function SourceList({
  sources,
  retryingSourceId,
  onView,
  onRetry,
}: SourceListProps) {
  const [filter, setFilter] = useState<Filter>("extracted");
  const [search, setSearch] = useState("");

  const filteredSources = useMemo(() => {
    const query = search.trim().toLowerCase();

    return sources.filter((source) => {
      const matchesFilter = filter === "all" || source.status === filter;

      const matchesSearch =
        !query ||
        source.title.toLowerCase().includes(query) ||
        source.domain.toLowerCase().includes(query) ||
        source.snippet?.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [sources, filter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold">Discovered sources</h3>
          <p className="text-sm text-muted-foreground">
            {filteredSources.length} of {sources.length} sources
          </p>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search sources..."
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === item.value
                ? "border-primary bg-primary text-primary-foreground"
                : "hover:bg-muted"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filteredSources.length === 0 ? (
        <div className="rounded-xl border border-dashed py-12 text-center">
          <p className="font-medium">No sources found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try changing your search or filter.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSources.map((source) => (
            <SourceCard
              key={source.id}
              source={source}
              isRetrying={retryingSourceId === source.id}
              onView={onView}
              onRetry={onRetry}
            />
          ))}
        </div>
      )}
    </div>
  );
}
