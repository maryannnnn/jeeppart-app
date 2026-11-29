import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE IF EXISTS "product_comments" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_product_comments_fk";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_product_comments_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "product_comments_id";
  DROP TYPE IF EXISTS "public"."enum_product_comments_status";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_product_comments_status" AS ENUM('pending', 'published', 'rejected');
  CREATE TABLE "product_comments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"product_id" integer NOT NULL,
  	"author_name" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"admin_reply" varchar,
  	"status" "enum_product_comments_status" DEFAULT 'pending' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "product_comments_id" integer;
  ALTER TABLE "product_comments" ADD CONSTRAINT "product_comments_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "product_comments_product_idx" ON "product_comments" USING btree ("product_id");
  CREATE INDEX "product_comments_updated_at_idx" ON "product_comments" USING btree ("updated_at");
  CREATE INDEX "product_comments_created_at_idx" ON "product_comments" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_comments_fk" FOREIGN KEY ("product_comments_id") REFERENCES "public"."product_comments"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_product_comments_id_idx" ON "payload_locked_documents_rels" USING btree ("product_comments_id");`)
}
