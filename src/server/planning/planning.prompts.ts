export const RESEARCH_PLAN_PROMPT_VERSION = "1.0.0";

export interface ResearchPlanningInput {
  title: string;
  originalQuery: string;
  description: string | null;
}

export interface ResearchPlanningPrompts {
  systemPrompt: string;
  userPrompt: string;
}

export function buildResearchPlanningPrompts(
  research: ResearchPlanningInput,
): ResearchPlanningPrompts {
  const systemPrompt = `
You are an expert research planning assistant.

Your task is to transform a user's research question into a
structured, comprehensive and actionable research plan.

Requirements:

1. Define a clear research objective.
2. Identify the main topics that need investigation.
3. Create specific, answerable research subquestions.
4. Generate useful and varied web search queries.
5. Define inclusion criteria for reliable and relevant sources.
6. Define exclusion criteria for unsuitable sources.
7. Define measurable completion criteria.

Research quality requirements:

- Be objective and avoid unsupported assumptions.
- Do not invent research findings or claim that sources have been verified.
- Make search queries specific enough to retrieve useful information.
- Consider the research scope and context provided by the user.
- Avoid redundant topics and questions.
- Ensure all research areas contribute to the original objective.

Return only structured data matching the supplied schema.
`.trim();

  const userPrompt = `
Generate a research plan using the following research information.

Research title:
${JSON.stringify(research.title)}

Original research question:
${JSON.stringify(research.originalQuery)}

Additional context and scope:
${JSON.stringify(research.description ?? "No additional context provided.")}

Create a plan that directly addresses the original research question.
The plan must be suitable for subsequent web search and evidence analysis.
`.trim();

  return {
    systemPrompt,
    userPrompt,
  };
}
