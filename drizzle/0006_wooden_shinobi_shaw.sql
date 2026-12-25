CREATE TABLE "organisation_ai_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"primary_chat_model" text DEFAULT 'sarvam-105b' NOT NULL,
	"fallback_chat_model" text DEFAULT 'glm5.3-flash' NOT NULL,
	"updated_by_user_id" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "organisation_ai_settings" ADD CONSTRAINT "organisation_ai_settings_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organisation_ai_settings" ADD CONSTRAINT "organisation_ai_settings_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "organisation_ai_settings_org_unique" ON "organisation_ai_settings" USING btree ("organisation_id");