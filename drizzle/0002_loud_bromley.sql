CREATE TABLE "research_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"research_project_id" uuid NOT NULL,
	"generated_plan" jsonb NOT NULL,
	"plan_data" jsonb NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"approved_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "research_plans_status_check" CHECK ("research_plans"."status" IN ('draft', 'approved'))
);
--> statement-breakpoint
ALTER TABLE "research_plans" ADD CONSTRAINT "research_plans_research_project_id_research_projects_id_fk" FOREIGN KEY ("research_project_id") REFERENCES "public"."research_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "research_plans_research_project_id_unique" ON "research_plans" USING btree ("research_project_id");--> statement-breakpoint
CREATE INDEX "research_plans_status_idx" ON "research_plans" USING btree ("status");