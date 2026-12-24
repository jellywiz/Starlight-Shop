import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "starlight"."customers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"photo_id" integer,
  	"comment_ckb" varchar,
  	"comment_ar" varchar,
  	"comment_en" varchar,
  	"name" varchar,
  	"product_id" integer,
  	"is_active" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"updated_by_id" integer,
  	"admin_title" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "starlight"."payload_locked_documents_rels" ADD COLUMN "customers_id" integer;
  ALTER TABLE "starlight"."shop_settings" ADD COLUMN "show_customers" boolean DEFAULT true;
  ALTER TABLE "starlight"."customers" ADD CONSTRAINT "customers_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "starlight"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "starlight"."customers" ADD CONSTRAINT "customers_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "starlight"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "starlight"."customers" ADD CONSTRAINT "customers_updated_by_id_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "starlight"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "customers_photo_idx" ON "starlight"."customers" USING btree ("photo_id");
  CREATE INDEX "customers_product_idx" ON "starlight"."customers" USING btree ("product_id");
  CREATE INDEX "customers_is_active_idx" ON "starlight"."customers" USING btree ("is_active");
  CREATE INDEX "customers_updated_by_idx" ON "starlight"."customers" USING btree ("updated_by_id");
  CREATE INDEX "customers_admin_title_idx" ON "starlight"."customers" USING btree ("admin_title");
  CREATE INDEX "customers_updated_at_idx" ON "starlight"."customers" USING btree ("updated_at");
  CREATE INDEX "customers_created_at_idx" ON "starlight"."customers" USING btree ("created_at");
  ALTER TABLE "starlight"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_customers_fk" FOREIGN KEY ("customers_id") REFERENCES "starlight"."customers"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_customers_id_idx" ON "starlight"."payload_locked_documents_rels" USING btree ("customers_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "starlight"."customers" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "starlight"."customers" CASCADE;
  ALTER TABLE "starlight"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_customers_fk";
  
  DROP INDEX "starlight"."payload_locked_documents_rels_customers_id_idx";
  ALTER TABLE "starlight"."payload_locked_documents_rels" DROP COLUMN "customers_id";
  ALTER TABLE "starlight"."shop_settings" DROP COLUMN "show_customers";`)
}
