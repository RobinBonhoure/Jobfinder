DROP INDEX "llm_scores_key_uq";--> statement-breakpoint
ALTER TABLE "applications" ADD COLUMN "tailored_cv" jsonb;--> statement-breakpoint
ALTER TABLE "llm_scores" ADD COLUMN "profile_hash" char(64) DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "llm_scores_key_uq" ON "llm_scores" USING btree ("content_hash","prompt_version","model","profile_hash");