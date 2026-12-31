CREATE TABLE "research_chunks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"research_source_id" uuid NOT NULL,
	"chunk_index" integer NOT NULL,
	"content" text NOT NULL,
	"heading" text,
	"start_offset" integer NOT NULL,
	"end_offset" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "research_chunks_index_check" CHECK ("research_chunks"."chunk_index" >= 0),
	CONSTRAINT "research_chunks_start_offset_check" CHECK ("research_chunks"."start_offset" >= 0),
	CONSTRAINT "research_chunks_end_offset_check" CHECK ("research_chunks"."end_offset" > "research_chunks"."start_offset")
);
--> statement-breakpoint
ALTER TABLE "research_chunks" ADD CONSTRAINT "research_chunks_research_source_id_research_sources_id_fk" FOREIGN KEY ("research_source_id") REFERENCES "public"."research_sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "research_chunks_source_index_unique" ON "research_chunks" USING btree ("research_source_id","chunk_index");--> statement-breakpoint
CREATE INDEX "research_chunks_source_id_idx" ON "research_chunks" USING btree ("research_source_id");