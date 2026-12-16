import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

interface ResearchPaginationProps {
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  search: string;
  status?: string;
  sort: "createdAt" | "updatedAt";
  order: "asc" | "desc";
}

export function ResearchPagination({
  page,
  totalPages,
  hasNextPage,
  hasPreviousPage,
  search,
  status,
  sort,
  order,
}: ResearchPaginationProps) {
  function getPageUrl(nextPage: number) {
    const params = new URLSearchParams();

    params.set("page", String(nextPage));
    params.set("sort", sort);
    params.set("order", order);

    if (search) params.set("search", search);
    if (status) params.set("status", status);

    return `/dashboard/research?${params.toString()}`;
  }

  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-col gap-4 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        Page {page} of {totalPages}
      </p>

      <div className="flex items-center gap-2">
        <Link
          href={getPageUrl(page - 1)}
          aria-disabled={!hasPreviousPage}
          tabIndex={hasPreviousPage ? 0 : -1}
          className={`${buttonVariants({ variant: "outline", size: "sm" })} ${
            !hasPreviousPage ? "pointer-events-none opacity-50" : ""
          }`}
        >
          <ChevronLeft className="size-4" />
          Previous
        </Link>

        <Link
          href={getPageUrl(page + 1)}
          aria-disabled={!hasNextPage}
          tabIndex={hasNextPage ? 0 : -1}
          className={`${buttonVariants({ variant: "outline", size: "sm" })} ${
            !hasNextPage ? "pointer-events-none opacity-50" : ""
          }`}
        >
          Next
          <ChevronRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
