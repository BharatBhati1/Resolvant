import { AlertTriangle, CheckCircle2, HelpCircle, Scale } from "lucide-react";

import type { FindingStatus } from "./evidence.types";

const findingStatusConfig = {
  SUPPORTED: {
    label: "Supported",
    icon: CheckCircle2,
    className: "bg-green-500/10 text-green-600 dark:text-green-400",
  },
  PARTIALLY_SUPPORTED: {
    label: "Partially supported",
    icon: Scale,
    className: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  CONFLICTING: {
    label: "Conflicting",
    icon: AlertTriangle,
    className: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  INSUFFICIENT_EVIDENCE: {
    label: "Insufficient evidence",
    icon: HelpCircle,
    className: "bg-muted text-muted-foreground",
  },
} satisfies Record<
  FindingStatus,
  {
    label: string;
    icon: typeof CheckCircle2;
    className: string;
  }
>;

export function FindingStatusBadge({ status }: { status: FindingStatus }) {
  const config = findingStatusConfig[status];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${config.className}`}
    >
      <Icon className="size-3.5" />
      {config.label}
    </span>
  );
}
