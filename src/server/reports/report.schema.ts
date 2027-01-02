import { z } from "zod";

export const reportSectionDraftSchema = z.object({
  heading: z.string().trim().min(1),
  subQuestion: z.string().trim().min(1).nullable(),
  summary: z.string().trim().min(1),
  evidenceIds: z.array(z.string().uuid()),
  limitations: z.array(z.string().trim().min(1)).default([]),
});

export const generatedReportDraftSchema = z.object({
  title: z.string().trim().min(1),
  executiveSummary: z.string().trim().min(1),
  sections: z.array(reportSectionDraftSchema).min(1),
  openConflicts: z.array(z.string().trim().min(1)).default([]),
});

export type GeneratedReportDraft = z.infer<typeof generatedReportDraftSchema>;
