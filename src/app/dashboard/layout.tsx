import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth/auth";
import { DashboardUserProvider } from "@/components/dashboard/authenticated-dashboard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

function DashboardSkeleton() {
  return (
    <div className="min-h-screen">
      <header className="flex h-16 items-center justify-between border-b px-4 sm:px-6">
        <span className="text-xl font-bold">Relevant</span>
        <div className="h-4 w-24 animate-pulse rounded bg-muted" />
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="mt-8 h-40 animate-pulse rounded-xl bg-muted" />
      </main>
    </div>
  );
}

async function DashboardContent({ children }: { children: ReactNode }) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/sign-in");
  }

  const user = {
    name: session.user.name,
    email: session.user.email,
  };

  const userName = user.name.replace(/\b\w/g, (char) => char.toUpperCase());

  return (
    <DashboardUserProvider user={user}>
      <DashboardShell userName={userName}>{children}</DashboardShell>
    </DashboardUserProvider>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent>{children}</DashboardContent>
    </Suspense>
  );
}
