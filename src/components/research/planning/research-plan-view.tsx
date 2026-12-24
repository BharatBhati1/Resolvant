import { CheckCircle2, FileText, ListChecks } from "lucide-react";

import type { ResearchPlan } from "@/server/planning/planning.schema";

interface ResearchPlanViewProps {
  plan: ResearchPlan;
  status: "draft" | "approved";
}

export function ResearchPlanView({ plan, status }: ResearchPlanViewProps) {
  const isApproved = status === "approved";

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2">
          <FileText className="size-5 text-muted-foreground" />
          <h3 className="text-lg font-semibold">Research Plan</h3>
        </div>

        <span
          className={
            isApproved
              ? "rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-600"
              : "rounded-full bg-yellow-500/10 px-3 py-1 text-xs font-medium text-yellow-600"
          }
        >
          {isApproved ? "Approved" : "Draft"}
        </span>
      </div>

      <section className="space-y-2">
        <h4 className="text-sm font-semibold">Research Objective</h4>

        <p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
          {plan.objective}
        </p>
      </section>

      <PlanList title="Research Topics" items={plan.topics} />

      <PlanList
        title="Research Subquestions"
        items={plan.subQuestions}
        numbered
      />

      <PlanList title="Search Queries" items={plan.searchQueries} />

      <PlanList title="Inclusion Criteria" items={plan.inclusionCriteria} />

      <PlanList title="Exclusion Criteria" items={plan.exclusionCriteria} />

      <PlanList
        title="Completion Criteria"
        items={plan.completionCriteria}
        icon={<CheckCircle2 className="size-4" />}
      />
    </div>
  );
}

interface PlanListProps {
  title: string;
  items: string[];
  numbered?: boolean;
  icon?: React.ReactNode;
}

function PlanList({ title, items, numbered = false, icon }: PlanListProps) {
  const ListTag = numbered ? "ol" : "ul";

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        {icon ?? <ListChecks className="size-4 text-muted-foreground" />}

        <h4 className="text-sm font-semibold">{title}</h4>
      </div>

      <ListTag className="space-y-2">
        {items.map((item, index) => (
          <li
            key={`${index}-${item}`}
            className="flex items-start gap-3 text-sm leading-6 text-muted-foreground"
          >
            <span className="shrink-0 font-medium text-foreground">
              {numbered ? `${index + 1}.` : "•"}
            </span>

            <span>{item}</span>
          </li>
        ))}
      </ListTag>
    </section>
  );
}
