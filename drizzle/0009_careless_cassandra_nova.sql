CREATE INDEX "ambassador_status_history_org_created_idx" ON "ambassador_status_history" USING btree ("organisation_id","created_at");--> statement-breakpoint
CREATE INDEX "event_organisers_org_role_event_idx" ON "event_organisers" USING btree ("organisation_id","organiser_role","event_id");--> statement-breakpoint
CREATE INDEX "event_reports_org_status_event_idx" ON "event_reports" USING btree ("organisation_id","status","event_id");--> statement-breakpoint
CREATE INDEX "project_submissions_org_campaign_idx" ON "project_submissions" USING btree ("organisation_id","campaign_id","status");--> statement-breakpoint
CREATE INDEX "referral_relationships_org_created_idx" ON "referral_relationships" USING btree ("organisation_id","created_at");