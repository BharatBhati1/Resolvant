export default function ResearchLoading() {
  return (
    <section className="space-y-8">
      <div className="h-10 w-48 animate-pulse rounded bg-muted" />

      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-40 animate-pulse rounded-xl border bg-muted/30"
          />
        ))}
      </div>
    </section>
  );
}
