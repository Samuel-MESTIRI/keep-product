CREATE TABLE "projects" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"icon" text DEFAULT 'maison' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "projects_user_idx" ON "projects" USING btree ("user_id");--> statement-breakpoint
-- Listes existantes : un projet « Maison » par compte, qui les reçoit toutes
INSERT INTO "projects" ("user_id", "name", "icon", "position") SELECT "id", 'Maison', 'maison', 0 FROM "users";--> statement-breakpoint
ALTER TABLE "boards" ADD COLUMN "project_id" integer;--> statement-breakpoint
UPDATE "boards" SET "project_id" = "projects"."id" FROM "projects" WHERE "projects"."user_id" = "boards"."user_id";--> statement-breakpoint
ALTER TABLE "boards" ALTER COLUMN "project_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "boards" ADD CONSTRAINT "boards_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "boards_project_idx" ON "boards" USING btree ("project_id");
