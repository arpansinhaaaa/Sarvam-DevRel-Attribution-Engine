ALTER TABLE "canonical_events" ADD COLUMN "campaign_source_id" uuid;--> statement-breakpoint
ALTER TABLE "integrations" ADD COLUMN "encrypted_secret" text;--> statement-breakpoint
ALTER TABLE "canonical_events" ADD CONSTRAINT "canonical_events_campaign_source_id_campaign_sources_id_fk" FOREIGN KEY ("campaign_source_id") REFERENCES "public"."campaign_sources"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "canonical_events_org_source_idx" ON "canonical_events" USING btree ("organisation_id","campaign_source_id","occurred_at");