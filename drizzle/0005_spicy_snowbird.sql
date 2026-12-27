CREATE TABLE "research_executions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"research_project_id" uuid NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"total_queries" integer DEFAULT 0 NOT NULL,
	"completed_queries" integer DEFAULT 0 NOT NULL,
	"failed_queries" integer DEFAULT 0 NOT NULL,
	"total_sources" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp,
	"completed_at" timestamp,
	"error_message" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "research_executions_status_check" CHECK ("research_executions"."status" IN ('queued', 'running', 'completed', 'failed', 'cancelled')),
	CONSTRAINT "research_executions_counts_check" CHECK (
        "research_executions"."total_queries" >= 0
        AND "research_executions"."completed_queries" >= 0
        AND "research_executions"."failed_queries" >= 0
        AND "research_executions"."total_sources" >= 0
        AND "research_executions"."completed_queries" + "research_executions"."failed_queries"
          <= "research_executions"."total_queries"
      )
);
--> statement-breakpoint
CREATE TABLE "research_queries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"execution_id" uuid NOT NULL,
	"query" text NOT NULL,
	"position" integer NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"results_count" integer DEFAULT 0 NOT NULL,
	"error_message" text,
	"started_at" timestamp,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "research_queries_status_check" CHECK ("research_queries"."status" IN ('queued', 'running', 'completed', 'failed')),
	CONSTRAINT "research_queries_counts_check" CHECK (
        "research_queries"."position" >= 0
        AND "research_queries"."attempts" >= 0
        AND "research_queries"."results_count" >= 0
      )
);
--> statement-breakpoint
CREATE TABLE "research_sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"execution_id" uuid NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"canonical_url" text NOT NULL,
	"domain" text NOT NULL,
	"snippet" text,
	"published_at" timestamp,
	"discovered_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "research_sources_url_check" CHECK ("research_sources"."url" <> '' AND "research_sources"."canonical_url" <> '')
);
--> statement-breakpoint
CREATE TABLE "research_source_queries" (
	"source_id" uuid NOT NULL,
	"query_id" uuid NOT NULL,
	"discovered_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "research_source_queries_source_id_query_id_pk" PRIMARY KEY("source_id","query_id")
);
--> statement-breakpoint
DROP TABLE "sources" CASCADE;--> statement-breakpoint
ALTER TABLE "research_executions" ADD CONSTRAINT "research_executions_research_project_id_research_projects_id_fk" FOREIGN KEY ("research_project_id") REFERENCES "public"."research_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_queries" ADD CONSTRAINT "research_queries_execution_id_research_executions_id_fk" FOREIGN KEY ("execution_id") REFERENCES "public"."research_executions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_sources" ADD CONSTRAINT "research_sources_execution_id_research_executions_id_fk" FOREIGN KEY ("execution_id") REFERENCES "public"."research_executions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_source_queries" ADD CONSTRAINT "research_source_queries_source_id_research_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."research_sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_source_queries" ADD CONSTRAINT "research_source_queries_query_id_research_queries_id_fk" FOREIGN KEY ("query_id") REFERENCES "public"."research_queries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "research_executions_project_id_idx" ON "research_executions" USING btree ("research_project_id");--> statement-breakpoint
CREATE INDEX "research_executions_project_created_idx" ON "research_executions" USING btree ("research_project_id","created_at");--> statement-breakpoint
CREATE INDEX "research_executions_status_idx" ON "research_executions" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "research_queries_execution_position_unique" ON "research_queries" USING btree ("execution_id","position");--> statement-breakpoint
CREATE INDEX "research_queries_execution_id_idx" ON "research_queries" USING btree ("execution_id");--> statement-breakpoint
CREATE INDEX "research_queries_execution_status_idx" ON "research_queries" USING btree ("execution_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "research_sources_execution_canonical_url_unique" ON "research_sources" USING btree ("execution_id","canonical_url");--> statement-breakpoint
CREATE INDEX "research_sources_execution_id_idx" ON "research_sources" USING btree ("execution_id");--> statement-breakpoint
CREATE INDEX "research_sources_domain_idx" ON "research_sources" USING btree ("domain");--> statement-breakpoint
CREATE INDEX "research_source_queries_query_id_idx" ON "research_source_queries" USING btree ("query_id");--> statement-breakpoint
DROP TYPE "public"."source_status";