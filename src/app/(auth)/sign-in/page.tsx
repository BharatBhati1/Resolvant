import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth/auth";
import { SignInForm } from "@/components/auth/sign-in-form";

function SignInSkeleton() {
  return (
    <div className="w-full max-w-md animate-pulse space-y-6">
      <div className="space-y-3 text-center">
        <div className="mx-auto h-9 w-40 rounded bg-muted" />
        <div className="mx-auto h-4 w-64 rounded bg-muted" />
      </div>

      <div className="h-80 rounded-xl bg-muted" />

      <div className="mx-auto h-4 w-56 rounded bg-muted" />
    </div>
  );
}

async function SignInContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link href="/" className="text-3xl font-bold tracking-tight">
            Relevant
          </Link>

          <p className="mt-2 text-sm text-muted-foreground">
            AI-powered research and evidence analysis.
          </p>
        </div>

        <SignInForm />

        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            href="/sign-up"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Sign up
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<SignInSkeleton />}>
      <SignInContent />
    </Suspense>
  );
}
