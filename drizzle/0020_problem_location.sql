CREATE TYPE "public"."problem_reach" AS ENUM('everywhere', 'country', 'place');--> statement-breakpoint
ALTER TABLE "problems" ADD COLUMN "reach" "problem_reach" DEFAULT 'everywhere' NOT NULL;--> statement-breakpoint
ALTER TABLE "problems" ADD COLUMN "country" text;--> statement-breakpoint
ALTER TABLE "problems" ADD COLUMN "place" text;