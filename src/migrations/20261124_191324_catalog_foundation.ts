import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_product_comments_status" AS ENUM('pending', 'published', 'rejected');
  CREATE TABLE "vehicle_model_families" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"make_id" integer,
  	"description" varchar,
  	"display_order" numeric DEFAULT 0,
  	"generate_slug" boolean DEFAULT false,
  	"slug" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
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
  
  CREATE TABLE "products_cross_reference_numbers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"number" varchar
  );
  
  CREATE TABLE "products_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar,
  	"answer" varchar
  );
  
  CREATE TABLE "_products_v_version_cross_reference_numbers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"number" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_products_v_version_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"question" varchar,
  	"answer" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "vehicle_models" ADD COLUMN "family_id" integer;
  ALTER TABLE "vehicle_models" ADD COLUMN "generation" varchar;
  ALTER TABLE "vehicle_models_rels" ADD COLUMN "engine_types_id" integer;
  ALTER TABLE "products" ADD COLUMN "shop_article" varchar;
  ALTER TABLE "products" ADD COLUMN "oem_number" varchar;
  ALTER TABLE "products" ADD COLUMN "manufacturer_part_number" varchar;
  ALTER TABLE "products" ADD COLUMN "compare_at_price_in_u_s_d" numeric;
  ALTER TABLE "_products_v" ADD COLUMN "version_shop_article" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_oem_number" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_manufacturer_part_number" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_compare_at_price_in_u_s_d" numeric;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "vehicle_model_families_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "product_comments_id" integer;
  ALTER TABLE "vehicle_model_families" ADD CONSTRAINT "vehicle_model_families_make_id_vehicle_makes_id_fk" FOREIGN KEY ("make_id") REFERENCES "public"."vehicle_makes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_comments" ADD CONSTRAINT "product_comments_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products_cross_reference_numbers" ADD CONSTRAINT "products_cross_reference_numbers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_faq" ADD CONSTRAINT "products_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_cross_reference_numbers" ADD CONSTRAINT "_products_v_version_cross_reference_numbers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_faq" ADD CONSTRAINT "_products_v_version_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "vehicle_model_families_make_idx" ON "vehicle_model_families" USING btree ("make_id");
  CREATE UNIQUE INDEX "vehicle_model_families_slug_idx" ON "vehicle_model_families" USING btree ("slug");
  CREATE INDEX "vehicle_model_families_updated_at_idx" ON "vehicle_model_families" USING btree ("updated_at");
  CREATE INDEX "vehicle_model_families_created_at_idx" ON "vehicle_model_families" USING btree ("created_at");
  CREATE INDEX "product_comments_product_idx" ON "product_comments" USING btree ("product_id");
  CREATE INDEX "product_comments_updated_at_idx" ON "product_comments" USING btree ("updated_at");
  CREATE INDEX "product_comments_created_at_idx" ON "product_comments" USING btree ("created_at");
  CREATE INDEX "products_cross_reference_numbers_order_idx" ON "products_cross_reference_numbers" USING btree ("_order");
  CREATE INDEX "products_cross_reference_numbers_parent_id_idx" ON "products_cross_reference_numbers" USING btree ("_parent_id");
  CREATE INDEX "products_faq_order_idx" ON "products_faq" USING btree ("_order");
  CREATE INDEX "products_faq_parent_id_idx" ON "products_faq" USING btree ("_parent_id");
  CREATE INDEX "_products_v_version_cross_reference_numbers_order_idx" ON "_products_v_version_cross_reference_numbers" USING btree ("_order");
  CREATE INDEX "_products_v_version_cross_reference_numbers_parent_id_idx" ON "_products_v_version_cross_reference_numbers" USING btree ("_parent_id");
  CREATE INDEX "_products_v_version_faq_order_idx" ON "_products_v_version_faq" USING btree ("_order");
  CREATE INDEX "_products_v_version_faq_parent_id_idx" ON "_products_v_version_faq" USING btree ("_parent_id");
  ALTER TABLE "vehicle_models" ADD CONSTRAINT "vehicle_models_family_id_vehicle_model_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."vehicle_model_families"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vehicle_models_rels" ADD CONSTRAINT "vehicle_models_rels_engine_types_fk" FOREIGN KEY ("engine_types_id") REFERENCES "public"."engine_types"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_vehicle_model_families_fk" FOREIGN KEY ("vehicle_model_families_id") REFERENCES "public"."vehicle_model_families"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_comments_fk" FOREIGN KEY ("product_comments_id") REFERENCES "public"."product_comments"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "vehicle_models_family_idx" ON "vehicle_models" USING btree ("family_id");
  CREATE INDEX "vehicle_models_rels_engine_types_id_idx" ON "vehicle_models_rels" USING btree ("engine_types_id");
  CREATE INDEX "products_shop_article_idx" ON "products" USING btree ("shop_article");
  CREATE INDEX "products_oem_number_idx" ON "products" USING btree ("oem_number");
  CREATE INDEX "products_manufacturer_part_number_idx" ON "products" USING btree ("manufacturer_part_number");
  CREATE INDEX "_products_v_version_version_shop_article_idx" ON "_products_v" USING btree ("version_shop_article");
  CREATE INDEX "_products_v_version_version_oem_number_idx" ON "_products_v" USING btree ("version_oem_number");
  CREATE INDEX "_products_v_version_version_manufacturer_part_number_idx" ON "_products_v" USING btree ("version_manufacturer_part_number");
  CREATE INDEX "payload_locked_documents_rels_vehicle_model_families_id_idx" ON "payload_locked_documents_rels" USING btree ("vehicle_model_families_id");
  CREATE INDEX "payload_locked_documents_rels_product_comments_id_idx" ON "payload_locked_documents_rels" USING btree ("product_comments_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "vehicle_model_families" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "product_comments" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "products_cross_reference_numbers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "products_faq" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_products_v_version_cross_reference_numbers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_products_v_version_faq" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "vehicle_model_families" CASCADE;
  DROP TABLE "product_comments" CASCADE;
  DROP TABLE "products_cross_reference_numbers" CASCADE;
  DROP TABLE "products_faq" CASCADE;
  DROP TABLE "_products_v_version_cross_reference_numbers" CASCADE;
  DROP TABLE "_products_v_version_faq" CASCADE;
  ALTER TABLE "vehicle_models" DROP CONSTRAINT "vehicle_models_family_id_vehicle_model_families_id_fk";
  
  ALTER TABLE "vehicle_models_rels" DROP CONSTRAINT "vehicle_models_rels_engine_types_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_vehicle_model_families_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_product_comments_fk";
  
  DROP INDEX "vehicle_models_family_idx";
  DROP INDEX "vehicle_models_rels_engine_types_id_idx";
  DROP INDEX "products_shop_article_idx";
  DROP INDEX "products_oem_number_idx";
  DROP INDEX "products_manufacturer_part_number_idx";
  DROP INDEX "_products_v_version_version_shop_article_idx";
  DROP INDEX "_products_v_version_version_oem_number_idx";
  DROP INDEX "_products_v_version_version_manufacturer_part_number_idx";
  DROP INDEX "payload_locked_documents_rels_vehicle_model_families_id_idx";
  DROP INDEX "payload_locked_documents_rels_product_comments_id_idx";
  ALTER TABLE "vehicle_models" DROP COLUMN "family_id";
  ALTER TABLE "vehicle_models" DROP COLUMN "generation";
  ALTER TABLE "vehicle_models_rels" DROP COLUMN "engine_types_id";
  ALTER TABLE "products" DROP COLUMN "shop_article";
  ALTER TABLE "products" DROP COLUMN "oem_number";
  ALTER TABLE "products" DROP COLUMN "manufacturer_part_number";
  ALTER TABLE "products" DROP COLUMN "compare_at_price_in_u_s_d";
  ALTER TABLE "_products_v" DROP COLUMN "version_shop_article";
  ALTER TABLE "_products_v" DROP COLUMN "version_oem_number";
  ALTER TABLE "_products_v" DROP COLUMN "version_manufacturer_part_number";
  ALTER TABLE "_products_v" DROP COLUMN "version_compare_at_price_in_u_s_d";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "vehicle_model_families_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "product_comments_id";
  DROP TYPE "public"."enum_product_comments_status";`)
}
