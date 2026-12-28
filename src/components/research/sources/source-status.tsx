import { CheckCircle2, Clock3, Loader2, XCircle } from "lucide-react";

import type { SourceStatus as Status } from "./source.types";

const statusConfig = {
  discovered: {
    label: "Discovered",
    icon: Clock3,
    className: "bg-muted text-muted-foreground",
  },
  fetching: {
    label: "Extracting",
    icon: Loader2,
    className: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  extracted: {
    label: "Extracted",
    icon: CheckCircle2,
    className: "bg-green-500/10 text-green-600 dark:text-green-400",
  },
  failed: {
    label: "Failed",
    icon: XCircle,
    className: "bg-destructive/10 text-destructive",
  },
} satisfies Record<
  Status,
  {
    label: string;
    icon: typeof Clock3;
    className: string;
  }
>;

export function SourceStatus({ status }: { status: Status }) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${config.className}`}
    >
      <Icon
        className={`size-3.5 ${status === "fetching" ? "animate-spin" : ""}`}
      />
      {config.label}
    </span>
  );
}
