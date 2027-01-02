export interface ReportSectionContent {
  heading: string;
  subQuestion: string | null;
  summary: string;
  evidenceIds: string[];
  limitations: string[];
}

export interface ResearchReportItem {
  id: string;
  researchProjectId: string;
  title: string;
  executiveSummary: string;
  sections: ReportSectionContent[];
  openConflicts: string[];
  version: number;
  createdAt: string;
}

export interface ReportCitationItem {
  reportId: string;
  evidenceId: string;
  sectionIndex: number;
}

export interface ResearchReportResponse {
  report: ResearchReportItem;
  citations: ReportCitationItem[];
}
