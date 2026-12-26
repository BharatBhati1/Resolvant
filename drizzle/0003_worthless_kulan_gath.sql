CREATE TABLE "research_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"research_project_id" uuid NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"description" text,
	"domain" text NOT NULL,
	"published_at" timestamp,
	"provider" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "research_sources_title_check" CHECK (length(trim("research_sources"."title")) > 0),
	CONSTRAINT "research_sources_url_check" CHECK (length(trim("research_sources"."url")) > 0),
	CONSTRAINT "research_sources_domain_check" CHECK (length(trim("research_sources"."domain")) > 0)
);
--> statement-breakpoint
ALTER TABLE "research_sources" ADD CONSTRAINT "research_sources_research_project_id_research_projects_id_fk" FOREIGN KEY ("research_project_id") REFERENCES "public"."research_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "research_sources_project_url_unique" ON "research_sources" USING btree ("research_project_id","url");--> statement-breakpoint
CREATE INDEX "research_sources_project_id_idx" ON "research_sources" USING btree ("research_project_id");--> statement-breakpoint
CREATE INDEX "research_sources_domain_idx" ON "research_sources" USING btree ("domain");