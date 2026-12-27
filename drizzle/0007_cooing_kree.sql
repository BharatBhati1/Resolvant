ALTER TABLE "research_sources" ADD COLUMN "extracted_content" text;--> statement-breakpoint
ALTER TABLE "research_sources" ADD COLUMN "content_hash" text;--> statement-breakpoint
ALTER TABLE "research_sources" ADD COLUMN "fetched_at" timestamp;--> statement-breakpoint
ALTER TABLE "research_sources" ADD COLUMN "extraction_version" text;--> statement-breakpoint
ALTER TABLE "research_sources" ADD COLUMN "error_message" text;