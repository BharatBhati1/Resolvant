CREATE TABLE "report_citations" (
	"report_id" uuid NOT NULL,
	"evidence_id" uuid NOT NULL,
	"section_index" integer NOT NULL,
	CONSTRAINT "report_citations_report_id_evidence_id_section_index_pk" PRIMARY KEY("report_id","evidence_id","section_index")
);
--> statement-breakpoint
CREATE TABLE "research_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"research_project_id" uuid NOT NULL,
	"title" text NOT NULL,
	"executive_summary" text NOT NULL,
	"sections" jsonb NOT NULL,
	"open_conflicts" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "research_reports_version_check" CHECK ("research_reports"."version" >= 1)
);
--> statement-breakpoint
ALTER TABLE "report_citations" ADD CONSTRAINT "report_citations_report_id_research_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."research_reports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_citations" ADD CONSTRAINT "report_citations_evidence_id_claim_evidence_id_fk" FOREIGN KEY ("evidence_id") REFERENCES "public"."claim_evidence"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_reports" ADD CONSTRAINT "research_reports_research_project_id_research_projects_id_fk" FOREIGN KEY ("research_project_id") REFERENCES "public"."research_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "report_citations_evidence_id_idx" ON "report_citations" USING btree ("evidence_id");--> statement-breakpoint
CREATE INDEX "research_reports_project_id_idx" ON "research_reports" USING btree ("research_project_id");