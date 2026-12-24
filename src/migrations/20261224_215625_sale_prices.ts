import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "starlight"."products" ADD COLUMN "old_price_iqd" numeric;
  ALTER TABLE "starlight"."_products_v" ADD COLUMN "version_old_price_iqd" numeric;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "starlight"."products" DROP COLUMN "old_price_iqd";
  ALTER TABLE "starlight"."_products_v" DROP COLUMN "version_old_price_iqd";`)
}
