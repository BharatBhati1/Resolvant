import Link from "next/link";
import { Search, X } from "lucide-react";

import { researchStatuses } from "@/db/schema/research-projects";
import { buttonVariants } from "@/components/ui/button";

interface ResearchListControlsProps {
  search: string;
  status?: (typeof researchStatuses)[number];
  sort: "createdAt" | "updatedAt";
  order: "asc" | "desc";
}

export function ResearchListControls({
  search,
  status,
  sort,
  order,
}: ResearchListControlsProps) {
  return (
    <form
      action="/dashboard/research"
      method="GET"
      className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <div className="min-w-0 flex-1 space-y-2">
        <label htmlFor="search" className="text-sm font-medium">
          Search research
        </label>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

          <input
            id="search"
            name="search"
            type="search"
            defaultValue={search}
            placeholder="Search by title..."
            maxLength={150}
            className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="status" className="text-sm font-medium">
          Status
        </label>

        <select
          id="status"
          name="status"
          defaultValue={status ?? ""}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm sm:w-36"
        >
          <option value="">All statuses</option>

          {researchStatuses.map((item) => (
            <option key={item} value={item}>
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label htmlFor="sort" className="text-sm font-medium">
          Sort by
        </label>

        <select
          id="sort"
          name="sort"
          defaultValue={sort}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm sm:w-40"
        >
          <option value="updatedAt">Last updated</option>
          <option value="createdAt">Date created</option>
        </select>
      </div>

      <div className="space-y-2">
        <label htmlFor="order" className="text-sm font-medium">
          Order
        </label>

        <select
          id="order"
          name="order"
          defaultValue={order}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm sm:w-32"
        >
          <option value="desc">Newest first</option>
          <option value="asc">Oldest first</option>
        </select>
      </div>

      <button type="submit" className={buttonVariants({ variant: "default" })}>
        Apply filters
      </button>

      <Link
        href="/dashboard/research"
        className={buttonVariants({ variant: "outline" })}
      >
        <X className="size-4" />
        Clear
      </Link>
    </form>
  );
}
