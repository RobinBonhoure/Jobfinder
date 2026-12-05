DROP TABLE "general_cvs" CASCADE;--> statement-breakpoint
ALTER TABLE "applications" DROP COLUMN "tailored_cv";--> statement-breakpoint
DROP TYPE "public"."cv_language";