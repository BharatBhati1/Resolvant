import { FileText, MessageSquareText } from "lucide-react";

interface ResearchOverviewProps {
  originalQuery: string;
  description: string | null;
}

export function ResearchOverview({
  originalQuery,
  description,
}: ResearchOverviewProps) {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border p-6">
        <div className="flex items-center gap-2">
          <MessageSquareText className="size-5 text-muted-foreground" />

          <h2 className="text-lg font-semibold">Research Question</h2>
        </div>

        <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
          {originalQuery}
        </p>
      </section>

      {description && (
        <section className="rounded-xl border p-6">
          <div className="flex items-center gap-2">
            <FileText className="size-5 text-muted-foreground" />

            <h2 className="text-lg font-semibold">Description</h2>
          </div>

          <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
            {description}
          </p>
        </section>
      )}
    </div>
  );
}
