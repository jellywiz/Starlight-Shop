import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "starlight"."enquiry_taps" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"product_id" integer,
  	"day" varchar NOT NULL,
  	"count" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "starlight"."enquiry_taps" ADD CONSTRAINT "enquiry_taps_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "starlight"."products"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "enquiry_taps_key_idx" ON "starlight"."enquiry_taps" USING btree ("key");
  CREATE INDEX "enquiry_taps_product_idx" ON "starlight"."enquiry_taps" USING btree ("product_id");
  CREATE INDEX "enquiry_taps_day_idx" ON "starlight"."enquiry_taps" USING btree ("day");
  CREATE INDEX "enquiry_taps_updated_at_idx" ON "starlight"."enquiry_taps" USING btree ("updated_at");
  CREATE INDEX "enquiry_taps_created_at_idx" ON "starlight"."enquiry_taps" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "starlight"."enquiry_taps" CASCADE;`)
}
