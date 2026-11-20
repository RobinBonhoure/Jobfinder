CREATE TYPE "public"."cv_language" AS ENUM('fr', 'en');--> statement-breakpoint
CREATE TABLE "general_cvs" (
	"language" "cv_language" PRIMARY KEY NOT NULL,
	"content" jsonb NOT NULL,
	"profile_hash" char(64) NOT NULL,
	"prompt_version" text NOT NULL,
	"model" text NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL
);
