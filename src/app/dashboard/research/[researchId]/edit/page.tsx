import { notFound } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { ArrowLeft } from "lucide-react";

import { headers } from "next/headers";
import { auth } from "@/lib/auth/auth";

import { getResearchById } from "@/server/services/research.service";
import { ResearchEditForm } from "@/components/research/research-edit-form";
import { buttonVariants } from "@/components/ui/button";

interface ResearchEditPageProps {
  params: Promise<{
    researchId: string;
  }>;
}

export const instant = false;

export default async function ResearchEditPage({
  params,
}: ResearchEditPageProps) {
  const { researchId } = await params;

  if (!z.string().uuid().safeParse(researchId).success) {
    notFound();
  }

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    notFound();
  }

  const research = await getResearchById(researchId, session.user.id);

  if (!research) {
    notFound();
  }

  return (
    <section className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-4">
        <Link
          href={`/dashboard/research/${research.id}`}
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
          })}
        >
          <ArrowLeft />
          Back to research
        </Link>

        <div>
          <h1 className="text-3xl font-bold tracking-tight">Edit research</h1>

          <p className="mt-2 text-muted-foreground">
            Update your research project information.
          </p>
        </div>
      </div>

      <div className="rounded-xl border p-6">
        <ResearchEditForm research={research} />
      </div>
    </section>
  );
}
