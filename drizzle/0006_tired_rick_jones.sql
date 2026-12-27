ALTER TABLE "research_sources" DROP CONSTRAINT "research_sources_url_check";--> statement-breakpoint
ALTER TABLE "research_sources" DROP CONSTRAINT "research_sources_execution_id_research_executions_id_fk";
--> statement-breakpoint
DROP INDEX "research_sources_execution_canonical_url_unique";--> statement-breakpoint
DROP INDEX "research_sources_execution_id_idx";--> statement-breakpoint
DROP INDEX "research_sources_domain_idx";--> statement-breakpoint
ALTER TABLE "research_sources" ADD COLUMN "research_project_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "research_sources" ADD COLUMN "status" text DEFAULT 'discovered' NOT NULL;--> statement-breakpoint
ALTER TABLE "research_sources" ADD CONSTRAINT "research_sources_research_project_id_research_projects_id_fk" FOREIGN KEY ("research_project_id") REFERENCES "public"."research_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "research_sources_project_canonical_unique" ON "research_sources" USING btree ("research_project_id","canonical_url");--> statement-breakpoint
CREATE INDEX "research_sources_project_id_idx" ON "research_sources" USING btree ("research_project_id");--> statement-breakpoint
CREATE INDEX "research_sources_status_idx" ON "research_sources" USING btree ("status");--> statement-breakpoint
ALTER TABLE "research_sources" DROP COLUMN "execution_id";--> statement-breakpoint
ALTER TABLE "research_sources" DROP COLUMN "discovered_at";--> statement-breakpoint
ALTER TABLE "research_sources" ADD CONSTRAINT "research_sources_status_check" CHECK ("research_sources"."status" IN ('discovered', 'fetching', 'extracted', 'failed'));