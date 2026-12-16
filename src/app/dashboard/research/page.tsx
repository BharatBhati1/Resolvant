import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { Plus } from "lucide-react";

import { auth } from "@/lib/auth/auth";
import { researchListSchema } from "@/lib/validations/research-list";
import { getUserResearch } from "@/server/services/research.service";

import { buttonVariants } from "@/components/ui/button";
import { ResearchCard } from "@/components/research/research-card";
import { ResearchEmptyState } from "@/components/research/research-empty-state";
import { ResearchListControls } from "@/components/research/research-list-controls";
import { ResearchPagination } from "@/components/research/research-pagination";
import { ResearchNoResults } from "@/components/research/research-no-results";

interface ResearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ResearchPage({
  searchParams,
}: ResearchPageProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/sign-in");
  }

  const params = await searchParams;
  const queryParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") {
      queryParams.set(key, value);
    }
  }

  const validation = researchListSchema.safeParse(
    Object.fromEntries(queryParams.entries()),
  );

  if (!validation.success) {
    redirect("/dashboard/research");
  }

  const filters = validation.data;

  const result = await getUserResearch(session.user.id, {
    page: filters.page,
    limit: filters.limit,
    status: filters.status,
    search: filters.search,
    sortBy: filters.sort,
    sortOrder: filters.order,
  });

  const { items: research, pagination } = result;

  const hasFilters = Boolean(filters.search || filters.status);

  const isFirstTimeUser = pagination.total === 0 && !hasFilters;

  return (
    <section className="space-y-8">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Research</h1>

          <p className="text-muted-foreground">
            Create and manage your research projects.
          </p>
        </div>

        <Link
          href="/dashboard/research/new"
          className={buttonVariants({ variant: "default" })}
        >
          <Plus className="size-4" />
          New Research
        </Link>
      </div>

      {/* First-time user */}
      {isFirstTimeUser ? (
        <ResearchEmptyState />
      ) : (
        <>
          {/* Search and filters */}
          <ResearchListControls
            search={filters.search}
            status={filters.status}
            sort={filters.sort}
            order={filters.order}
          />

          {/* No matching research */}
          {pagination.total === 0 ? (
            <ResearchNoResults />
          ) : (
            <>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Your projects</h2>

                  <span className="text-sm text-muted-foreground">
                    {pagination.total}{" "}
                    {pagination.total === 1 ? "project" : "projects"}
                  </span>
                </div>

                {/* Research cards */}
                <div className="grid gap-4 md:grid-cols-2">
                  {research.map((item) => (
                    <ResearchCard key={item.id} research={item} />
                  ))}
                </div>
              </div>

              {/* Pagination */}
              <ResearchPagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                hasNextPage={pagination.hasNextPage}
                hasPreviousPage={pagination.hasPreviousPage}
                search={filters.search}
                status={filters.status}
                sort={filters.sort}
                order={filters.order}
              />
            </>
          )}
        </>
      )}
    </section>
  );
}
