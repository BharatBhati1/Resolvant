CREATE TYPE "public"."source_status" AS ENUM('DISCOVERED', 'FETCHED', 'EXTRACTED', 'FAILED');--> statement-breakpoint
CREATE TABLE "sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"research_project_id" uuid NOT NULL,
	"url" varchar(4096) NOT NULL,
	"canonical_url" varchar(4096) NOT NULL,
	"title" varchar(1000) NOT NULL,
	"domain" varchar(255) NOT NULL,
	"description" text,
	"provider" varchar(100) NOT NULL,
	"extracted_content" text,
	"published_at" timestamp with time zone,
	"fetched_at" timestamp with time zone,
	"content_hash" varchar(128),
	"status" "source_status" DEFAULT 'DISCOVERED' NOT NULL,
	"error_message" varchar(2000),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP TABLE "research_sources" CASCADE;--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_research_project_id_research_projects_id_fk" FOREIGN KEY ("research_project_id") REFERENCES "public"."research_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "sources_project_canonical_url_unique" ON "sources" USING btree ("research_project_id","canonical_url");--> statement-breakpoint
CREATE INDEX "sources_project_id_idx" ON "sources" USING btree ("research_project_id");--> statement-breakpoint
CREATE INDEX "sources_project_status_idx" ON "sources" USING btree ("research_project_id","status");--> statement-breakpoint
CREATE INDEX "sources_domain_idx" ON "sources" USING btree ("domain");