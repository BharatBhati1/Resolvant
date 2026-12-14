"use client";

import { ProfileForm } from "@/components/auth/settings/profile-form";
import { useDashboardUser } from "@/components/dashboard/authenticated-dashboard";

export default function SettingsPage() {
  const user = useDashboardUser();

  return (
    <section className="mx-auto w-full max-w-3xl">
      <div className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Account settings</h1>

        <p className="text-muted-foreground">Manage your Relevant account.</p>
      </div>

      <ProfileForm initialName={user.name} email={user.email} />
    </section>
  );
}
