import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "starlight"."products" ADD COLUMN "material_ckb" varchar;
  ALTER TABLE "starlight"."products" ADD COLUMN "material_ar" varchar;
  ALTER TABLE "starlight"."products" ADD COLUMN "material_en" varchar;
  ALTER TABLE "starlight"."products" ADD COLUMN "colour_ckb" varchar;
  ALTER TABLE "starlight"."products" ADD COLUMN "colour_ar" varchar;
  ALTER TABLE "starlight"."products" ADD COLUMN "colour_en" varchar;
  ALTER TABLE "starlight"."products" ADD COLUMN "size_ckb" varchar;
  ALTER TABLE "starlight"."products" ADD COLUMN "size_ar" varchar;
  ALTER TABLE "starlight"."products" ADD COLUMN "size_en" varchar;
  ALTER TABLE "starlight"."products" ADD COLUMN "made_to_order" boolean DEFAULT false;
  ALTER TABLE "starlight"."_products_v" ADD COLUMN "version_material_ckb" varchar;
  ALTER TABLE "starlight"."_products_v" ADD COLUMN "version_material_ar" varchar;
  ALTER TABLE "starlight"."_products_v" ADD COLUMN "version_material_en" varchar;
  ALTER TABLE "starlight"."_products_v" ADD COLUMN "version_colour_ckb" varchar;
  ALTER TABLE "starlight"."_products_v" ADD COLUMN "version_colour_ar" varchar;
  ALTER TABLE "starlight"."_products_v" ADD COLUMN "version_colour_en" varchar;
  ALTER TABLE "starlight"."_products_v" ADD COLUMN "version_size_ckb" varchar;
  ALTER TABLE "starlight"."_products_v" ADD COLUMN "version_size_ar" varchar;
  ALTER TABLE "starlight"."_products_v" ADD COLUMN "version_size_en" varchar;
  ALTER TABLE "starlight"."_products_v" ADD COLUMN "version_made_to_order" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "starlight"."products" DROP COLUMN "material_ckb";
  ALTER TABLE "starlight"."products" DROP COLUMN "material_ar";
  ALTER TABLE "starlight"."products" DROP COLUMN "material_en";
  ALTER TABLE "starlight"."products" DROP COLUMN "colour_ckb";
  ALTER TABLE "starlight"."products" DROP COLUMN "colour_ar";
  ALTER TABLE "starlight"."products" DROP COLUMN "colour_en";
  ALTER TABLE "starlight"."products" DROP COLUMN "size_ckb";
  ALTER TABLE "starlight"."products" DROP COLUMN "size_ar";
  ALTER TABLE "starlight"."products" DROP COLUMN "size_en";
  ALTER TABLE "starlight"."products" DROP COLUMN "made_to_order";
  ALTER TABLE "starlight"."_products_v" DROP COLUMN "version_material_ckb";
  ALTER TABLE "starlight"."_products_v" DROP COLUMN "version_material_ar";
  ALTER TABLE "starlight"."_products_v" DROP COLUMN "version_material_en";
  ALTER TABLE "starlight"."_products_v" DROP COLUMN "version_colour_ckb";
  ALTER TABLE "starlight"."_products_v" DROP COLUMN "version_colour_ar";
  ALTER TABLE "starlight"."_products_v" DROP COLUMN "version_colour_en";
  ALTER TABLE "starlight"."_products_v" DROP COLUMN "version_size_ckb";
  ALTER TABLE "starlight"."_products_v" DROP COLUMN "version_size_ar";
  ALTER TABLE "starlight"."_products_v" DROP COLUMN "version_size_en";
  ALTER TABLE "starlight"."_products_v" DROP COLUMN "version_made_to_order";`)
}
