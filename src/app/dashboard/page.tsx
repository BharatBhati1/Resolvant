"use client";

import { useDashboardUser } from "@/components/dashboard/authenticated-dashboard";

export default function DashboardPage() {
  const user = useDashboardUser();

  const userName = user.name.replace(/\b\w/g, (char) => char.toUpperCase());

  return (
    <>
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back, {userName}.
        </h1>

        <p className="text-muted-foreground">
          Your research workspace starts here.
        </p>
      </div>

      <div className="mt-10 rounded-xl border p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Your workspace</h2>

        <p className="mt-2 text-sm text-muted-foreground">
          Research projects, evidence and reports will appear here.
        </p>
      </div>
    </>
  );
}
