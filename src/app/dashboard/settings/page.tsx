import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth/auth";
import { ProfileForm } from "@/components/auth/settings/profile-form";

function SettingsSkeleton() {
  return (
    <main className="min-h-screen bg-background">
      <header className="flex h-16 items-center justify-between border-b px-6">
        <span className="text-xl font-bold">Relevant</span>

        <div className="h-4 w-32 animate-pulse rounded bg-muted" />
      </header>

      <section className="mx-auto max-w-3xl px-6 py-12">
        <div className="mb-8 space-y-3">
          <div className="h-9 w-56 animate-pulse rounded bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        </div>

        <div className="space-y-6 rounded-xl border p-6">
          <div className="h-6 w-40 animate-pulse rounded bg-muted" />
          <div className="h-10 w-full animate-pulse rounded bg-muted" />
          <div className="h-10 w-full animate-pulse rounded bg-muted" />
          <div className="h-10 w-32 animate-pulse rounded bg-muted" />
        </div>
      </section>
    </main>
  );
}

async function SettingsContent() {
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

        <Link
          href="/dashboard"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          Back to dashboard
        </Link>
      </header>

      <section className="mx-auto max-w-3xl px-6 py-12">
        <div className="mb-8 space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Account settings
          </h1>

          <p className="text-muted-foreground">Manage your Relevant account.</p>
        </div>

        <ProfileForm
          initialName={session.user.name}
          email={session.user.email}
        />
      </section>
    </main>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
