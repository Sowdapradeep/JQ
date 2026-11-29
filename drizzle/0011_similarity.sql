CREATE EXTENSION IF NOT EXISTS vector;--> statement-breakpoint
CREATE TABLE "problem_embeddings" (
	"problem_id" uuid PRIMARY KEY NOT NULL,
	"model" text NOT NULL,
	"embedding" vector(1024) NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "problem_embeddings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "problem_embeddings" ADD CONSTRAINT "problem_embeddings_problem_id_problems_id_fk" FOREIGN KEY ("problem_id") REFERENCES "public"."problems"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "problem_embeddings_hnsw_idx" ON "problem_embeddings" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
INSERT INTO "settings" ("key", "value") VALUES ('related_min_score', '18') ON CONFLICT ("key") DO NOTHING;
