CREATE TABLE "deletion_audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"organisation_name" text,
	"actor_user_id" text,
	"action" text NOT NULL,
	"resource_type" text NOT NULL,
	"resource_id" text,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "deletion_audit_logs_org_created_idx" ON "deletion_audit_logs" USING btree ("organisation_id","created_at");--> statement-breakpoint
CREATE INDEX "deletion_audit_logs_action_idx" ON "deletion_audit_logs" USING btree ("action");