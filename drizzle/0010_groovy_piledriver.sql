CREATE TABLE "claim_evidence" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"claim_id" uuid NOT NULL,
	"research_source_id" uuid NOT NULL,
	"research_chunk_id" uuid NOT NULL,
	"excerpt" text NOT NULL,
	"relationship" text NOT NULL,
	"start_offset" integer NOT NULL,
	"end_offset" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "claim_evidence_relationship_check" CHECK ("claim_evidence"."relationship" IN ('SUPPORTING', 'CONTRADICTING', 'PARTIAL', 'CONTEXTUAL', 'INSUFFICIENT')),
	CONSTRAINT "claim_evidence_start_offset_check" CHECK ("claim_evidence"."start_offset" >= 0),
	CONSTRAINT "claim_evidence_end_offset_check" CHECK ("claim_evidence"."end_offset" > "claim_evidence"."start_offset")
);
--> statement-breakpoint
CREATE TABLE "research_claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"research_project_id" uuid NOT NULL,
	"sub_question" text NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "claim_evidence" ADD CONSTRAINT "claim_evidence_claim_id_research_claims_id_fk" FOREIGN KEY ("claim_id") REFERENCES "public"."research_claims"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_evidence" ADD CONSTRAINT "claim_evidence_research_source_id_research_sources_id_fk" FOREIGN KEY ("research_source_id") REFERENCES "public"."research_sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_evidence" ADD CONSTRAINT "claim_evidence_research_chunk_id_research_chunks_id_fk" FOREIGN KEY ("research_chunk_id") REFERENCES "public"."research_chunks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_claims" ADD CONSTRAINT "research_claims_research_project_id_research_projects_id_fk" FOREIGN KEY ("research_project_id") REFERENCES "public"."research_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "claim_evidence_claim_id_idx" ON "claim_evidence" USING btree ("claim_id");--> statement-breakpoint
CREATE INDEX "claim_evidence_source_id_idx" ON "claim_evidence" USING btree ("research_source_id");--> statement-breakpoint
CREATE INDEX "claim_evidence_chunk_id_idx" ON "claim_evidence" USING btree ("research_chunk_id");--> statement-breakpoint
CREATE INDEX "research_claims_project_id_idx" ON "research_claims" USING btree ("research_project_id");