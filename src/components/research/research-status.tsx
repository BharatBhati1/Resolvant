import type { ResearchStatus } from "@/db/schema/research-projects";

const statusStyles: Record<ResearchStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  queued: "bg-yellow-500/10 text-yellow-600",
  running: "bg-blue-500/10 text-blue-600",
  completed: "bg-green-500/10 text-green-600",
  failed: "bg-destructive/10 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
};

export function ResearchStatusBadge({ status }: { status: ResearchStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusStyles[status]}`}
    >
      {status}
    </span>
  );
}
