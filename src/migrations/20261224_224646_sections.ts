import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "starlight"."sections" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name_ckb" varchar,
  	"name_ar" varchar,
  	"name_en" varchar,
  	"is_active" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"updated_by_id" integer,
  	"admin_title" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "starlight"."sections_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"products_id" integer
  );
  
  ALTER TABLE "starlight"."payload_locked_documents_rels" ADD COLUMN "sections_id" integer;
  ALTER TABLE "starlight"."sections" ADD CONSTRAINT "sections_updated_by_id_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "starlight"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "starlight"."sections_rels" ADD CONSTRAINT "sections_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "starlight"."sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "starlight"."sections_rels" ADD CONSTRAINT "sections_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "starlight"."products"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "sections_is_active_idx" ON "starlight"."sections" USING btree ("is_active");
  CREATE INDEX "sections_updated_by_idx" ON "starlight"."sections" USING btree ("updated_by_id");
  CREATE INDEX "sections_admin_title_idx" ON "starlight"."sections" USING btree ("admin_title");
  CREATE INDEX "sections_updated_at_idx" ON "starlight"."sections" USING btree ("updated_at");
  CREATE INDEX "sections_created_at_idx" ON "starlight"."sections" USING btree ("created_at");
  CREATE INDEX "sections_rels_order_idx" ON "starlight"."sections_rels" USING btree ("order");
  CREATE INDEX "sections_rels_parent_idx" ON "starlight"."sections_rels" USING btree ("parent_id");
  CREATE INDEX "sections_rels_path_idx" ON "starlight"."sections_rels" USING btree ("path");
  CREATE INDEX "sections_rels_products_id_idx" ON "starlight"."sections_rels" USING btree ("products_id");
  ALTER TABLE "starlight"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sections_fk" FOREIGN KEY ("sections_id") REFERENCES "starlight"."sections"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_sections_id_idx" ON "starlight"."payload_locked_documents_rels" USING btree ("sections_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "starlight"."sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "starlight"."sections_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "starlight"."sections" CASCADE;
  DROP TABLE "starlight"."sections_rels" CASCADE;
  ALTER TABLE "starlight"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_sections_fk";
  
  DROP INDEX "starlight"."payload_locked_documents_rels_sections_id_idx";
  ALTER TABLE "starlight"."payload_locked_documents_rels" DROP COLUMN "sections_id";`)
}
