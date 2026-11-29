CREATE TYPE "public"."star_kind" AS ENUM('faced', 'normal');--> statement-breakpoint
CREATE TABLE "solution_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"solution_id" uuid NOT NULL,
	"name" text NOT NULL,
	"content_type" text NOT NULL,
	"size" integer NOT NULL,
	"storage_key" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "solution_files_storage_key_unique" UNIQUE("storage_key")
);
--> statement-breakpoint
ALTER TABLE "solution_files" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "solution_stars" (
	"solution_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "star_kind" NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "solution_stars_solution_id_user_id_pk" PRIMARY KEY("solution_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "solution_stars" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "solutions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"problem_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"clan_id" uuid,
	"body" text NOT NULL,
	"links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "solutions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "solution_files" ADD CONSTRAINT "solution_files_solution_id_solutions_id_fk" FOREIGN KEY ("solution_id") REFERENCES "public"."solutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solution_stars" ADD CONSTRAINT "solution_stars_solution_id_solutions_id_fk" FOREIGN KEY ("solution_id") REFERENCES "public"."solutions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solution_stars" ADD CONSTRAINT "solution_stars_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solutions" ADD CONSTRAINT "solutions_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solutions" ADD CONSTRAINT "solutions_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solutions" ADD CONSTRAINT "solutions_clan_id_clans_id_fk" FOREIGN KEY ("clan_id") REFERENCES "public"."clans"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "solution_files_solution_idx" ON "solution_files" USING btree ("solution_id","created_at");--> statement-breakpoint
CREATE INDEX "solution_stars_user_idx" ON "solution_stars" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "solutions_problem_idx" ON "solutions" USING btree ("problem_id","created_at");--> statement-breakpoint
CREATE INDEX "solutions_author_idx" ON "solutions" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "solutions_clan_idx" ON "solutions" USING btree ("clan_id");--> statement-breakpoint
INSERT INTO "settings" ("key", "value") VALUES ('starred_min_faced', '3'), ('starred_min_normal', '15'), ('trending_weight_solution', '2') ON CONFLICT ("key") DO NOTHING;
