CREATE TYPE "public"."hunt_decision" AS ENUM('pending', 'accepted', 'sent_back');--> statement-breakpoint
CREATE TYPE "public"."hunt_status" AS ENUM('open', 'assigned', 'submitted', 'completed');--> statement-breakpoint
CREATE TABLE "hunt_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"precious_id" uuid NOT NULL,
	"applicant_id" uuid NOT NULL,
	"clan_id" uuid,
	"pitch" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "hunt_applications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "hunt_submission_stars" (
	"submission_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "hunt_submission_stars_submission_id_user_id_pk" PRIMARY KEY("submission_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "hunt_submission_stars" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "hunt_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"precious_id" uuid NOT NULL,
	"application_id" uuid NOT NULL,
	"body" text NOT NULL,
	"links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"decision" "hunt_decision" DEFAULT 'pending' NOT NULL,
	"note" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "hunt_submissions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "precious_problems" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"poster_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"reward_amount" integer NOT NULL,
	"reward_currency" text NOT NULL,
	"links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" "hunt_status" DEFAULT 'open' NOT NULL,
	"assigned_application_id" uuid,
	"deadline" timestamp (3) with time zone,
	"completed_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "precious_problems" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "hunt_applications" ADD CONSTRAINT "hunt_applications_precious_id_precious_problems_id_fk" FOREIGN KEY ("precious_id") REFERENCES "public"."precious_problems"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hunt_applications" ADD CONSTRAINT "hunt_applications_applicant_id_users_id_fk" FOREIGN KEY ("applicant_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hunt_applications" ADD CONSTRAINT "hunt_applications_clan_id_clans_id_fk" FOREIGN KEY ("clan_id") REFERENCES "public"."clans"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hunt_submission_stars" ADD CONSTRAINT "hunt_submission_stars_submission_id_hunt_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."hunt_submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hunt_submission_stars" ADD CONSTRAINT "hunt_submission_stars_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hunt_submissions" ADD CONSTRAINT "hunt_submissions_precious_id_precious_problems_id_fk" FOREIGN KEY ("precious_id") REFERENCES "public"."precious_problems"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hunt_submissions" ADD CONSTRAINT "hunt_submissions_application_id_hunt_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."hunt_applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "precious_problems" ADD CONSTRAINT "precious_problems_poster_id_users_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "hunt_applications_one_each_idx" ON "hunt_applications" USING btree ("precious_id","applicant_id");--> statement-breakpoint
CREATE INDEX "hunt_submissions_precious_idx" ON "hunt_submissions" USING btree ("precious_id","created_at");--> statement-breakpoint
CREATE INDEX "precious_problems_status_idx" ON "precious_problems" USING btree ("status","created_at" DESC NULLS LAST);