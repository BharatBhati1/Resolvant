import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth/auth";

function DashboardSkeleton() {
  return (
    <main className="min-h-screen bg-background">
      <header className="flex h-16 items-center justify-between border-b px-6">
        <Link href="/dashboard" className="text-xl font-bold">
          Relevant
        </Link>

        <div className="h-4 w-24 animate-pulse rounded bg-muted" />
      </header>

      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="space-y-3">
          <div className="h-9 w-72 animate-pulse rounded bg-muted" />
          <div className="h-4 w-64 animate-pulse rounded bg-muted" />
        </div>

        <div className="mt-10 h-40 animate-pulse rounded-xl bg-muted" />
      </section>
    </main>
  );
}

async function DashboardContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/sign-in");
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="flex h-16 items-center justify-between border-b px-6">
        <Link href="/dashboard" className="text-xl font-bold">
          Relevant
        </Link>

        <p className="text-sm text-muted-foreground">
          {session.user.name
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase())}
        </p>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back,{" "}
            {session.user.name
              .toLowerCase()
              .replace(/\b\w/g, (char) => char.toUpperCase())}
            .
          </h1>

          <p className="text-muted-foreground">
            Your research workspace starts here.
          </p>
        </div>

        <div className="mt-10 rounded-xl border p-8">
          <h2 className="text-lg font-semibold">Your workspace</h2>

          <p className="mt-2 text-sm text-muted-foreground">
            Research projects, evidence and reports will appear here.
          </p>
        </div>
      </section>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
