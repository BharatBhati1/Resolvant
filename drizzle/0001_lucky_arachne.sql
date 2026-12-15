CREATE TABLE "research_projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"original_query" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "research_projects_status_check" CHECK ("research_projects"."status" IN ('draft', 'queued', 'running', 'completed', 'failed', 'cancelled'))
);
--> statement-breakpoint
ALTER TABLE "research_projects" ADD CONSTRAINT "research_projects_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "research_projects_user_id_idx" ON "research_projects" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "research_projects_user_status_idx" ON "research_projects" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "research_projects_user_updated_at_idx" ON "research_projects" USING btree ("user_id","updated_at");