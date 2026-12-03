CREATE INDEX "clan_members_clan_status_idx" ON "clan_members" USING btree ("clan_id","status");--> statement-breakpoint
CREATE INDEX "comments_visible_problem_recent_idx" ON "comments" USING btree ("problem_id","created_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "comments"."hidden_at" is null;--> statement-breakpoint
CREATE INDEX "direct_messages_sender_recent_idx" ON "direct_messages" USING btree ("sender_id","created_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "direct_messages_recipient_recent_idx" ON "direct_messages" USING btree ("recipient_id","created_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "notifications_user_unread_idx" ON "notifications" USING btree ("user_id") WHERE "notifications"."read_at" is null;--> statement-breakpoint
CREATE INDEX "problems_visible_latest_idx" ON "problems" USING btree ("created_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "problems"."hidden_at" is null;--> statement-breakpoint
CREATE INDEX "problems_visible_country_idx" ON "problems" USING btree ("country","created_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "problems"."hidden_at" is null;--> statement-breakpoint
CREATE INDEX "problems_visible_place_idx" ON "problems" USING btree ("place","created_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "problems"."hidden_at" is null;--> statement-breakpoint
CREATE INDEX "solutions_visible_problem_idx" ON "solutions" USING btree ("problem_id") WHERE "solutions"."hidden_at" is null;