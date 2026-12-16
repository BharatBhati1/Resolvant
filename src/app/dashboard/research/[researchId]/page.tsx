import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/lib/auth/auth";
import { getResearchById } from "@/server/services/research.service";
import { ResearchWorkspace } from "@/components/research/research-workspace";

export const instant = false;

interface ResearchDetailsPageProps {
  params: Promise<{
    researchId: string;
  }>;
}

export default async function ResearchDetailsPage({
  params,
}: ResearchDetailsPageProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/sign-in");
  }

  const { researchId } = await params;

  const research = await getResearchById(researchId, session.user.id);

  if (!research) {
    notFound();
  }

  return (
    <section>
      <ResearchWorkspace research={research} />
    </section>
  );
}
