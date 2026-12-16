export default function ResearchDetailsLoading() {
  return (
    <section className="animate-pulse space-y-8">
      <div className="h-8 w-36 rounded bg-muted" />

      <div className="space-y-4">
        <div className="h-4 w-40 rounded bg-muted" />
        <div className="h-10 w-2/3 rounded bg-muted" />
        <div className="flex gap-4">
          <div className="h-4 w-32 rounded bg-muted" />
          <div className="h-4 w-32 rounded bg-muted" />
        </div>
      </div>

      <div className="h-40 rounded-xl border bg-muted/30" />

      <div className="h-48 rounded-xl border bg-muted/30" />
    </section>
  );
}
