-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "postgis";

-- CreateEnum
CREATE TYPE "LandStatus" AS ENUM ('owned', 'looking', 'evaluating');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('CLIENT', 'ADMIN');

-- CreateEnum
CREATE TYPE "LeadSubmissionType" AS ENUM ('QUIZ', 'CONTACT', 'NEWSLETTER');

-- CreateEnum
CREATE TYPE "LandReportKind" AS ENUM ('LAND_REPORT', 'TOWN_GUIDE');

-- CreateTable
CREATE TABLE "housing_solutions" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "svg_icon_url" TEXT NOT NULL,
    "buyer_persona" TEXT NOT NULL DEFAULT '',
    "hero_image_url" TEXT NOT NULL DEFAULT '',
    "accent_color" TEXT,
    "metadata_json" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "housing_solutions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "standard_plans" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "code" TEXT NOT NULL DEFAULT '',
    "tagline" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "bedrooms" DOUBLE PRECISION NOT NULL,
    "bathrooms" DOUBLE PRECISION NOT NULL,
    "sqft_area" INTEGER NOT NULL,
    "module_count" INTEGER NOT NULL DEFAULT 1,
    "base_cost_per_sqft" DECIMAL(10,2) NOT NULL,
    "base_hard_cost" INTEGER NOT NULL DEFAULT 0,
    "base_timeline_weeks" INTEGER NOT NULL DEFAULT 16,
    "exterior_image_url" TEXT NOT NULL,
    "axon_3d_image_url" TEXT NOT NULL,
    "floorplan_2d_url" TEXT NOT NULL,
    "specs_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "standard_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solution_standard_plans" (
    "id" TEXT NOT NULL,
    "housing_solution_id" TEXT NOT NULL,
    "standard_plan_id" TEXT NOT NULL,

    CONSTRAINT "solution_standard_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "portfolio_projects" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "status" TEXT,
    "actual_sqft" INTEGER NOT NULL DEFAULT 0,
    "bedrooms" DOUBLE PRECISION,
    "bathrooms" DOUBLE PRECISION,
    "standard_plan_id" TEXT,
    "housing_solution_id" TEXT,
    "client_name" TEXT NOT NULL DEFAULT '',
    "client_quote" TEXT NOT NULL DEFAULT '',
    "hero_image_url" TEXT NOT NULL,
    "mobile_image_url" TEXT,
    "hide_page" BOOLEAN NOT NULL DEFAULT false,
    "order_rank" TEXT,
    "gallery_urls" JSONB NOT NULL DEFAULT '[]',
    "categories_json" JSONB NOT NULL DEFAULT '[]',
    "page_modules_json" JSONB,
    "metadata_json" JSONB NOT NULL DEFAULT '{}',
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "geom" geometry(Point, 4326),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "portfolio_projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "development_opportunities" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "readable_location" TEXT NOT NULL,
    "summary" TEXT NOT NULL DEFAULT '',
    "image_url" TEXT NOT NULL,
    "is_custom_html" BOOLEAN NOT NULL DEFAULT false,
    "custom_html" TEXT,
    "categories_json" JSONB NOT NULL DEFAULT '[]',
    "tabbed_nav_json" JSONB,
    "page_modules_json" JSONB,
    "seo_json" JSONB,
    "standard_plan_id" TEXT,
    "housing_solution_id" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "geom" geometry(Point, 4326),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "development_opportunities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guide_categories" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "guide_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guide_articles" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "published_date" TEXT NOT NULL DEFAULT '',
    "published_at" TIMESTAMP(3),
    "author" TEXT NOT NULL DEFAULT '',
    "hero_image_url" TEXT NOT NULL DEFAULT '',
    "excerpt" TEXT NOT NULL DEFAULT '',
    "content_blocks" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "guide_articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guide_article_categories" (
    "id" TEXT NOT NULL,
    "guide_article_id" TEXT NOT NULL,
    "guide_category_id" TEXT NOT NULL,

    CONSTRAINT "guide_article_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "land_report_articles" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "kind" "LandReportKind" NOT NULL,
    "category_label" TEXT NOT NULL,
    "town_guide_number" TEXT,
    "area_name" TEXT,
    "region" TEXT,
    "date_label" TEXT NOT NULL,
    "month_group" TEXT NOT NULL,
    "sort_order_latest" INTEGER NOT NULL DEFAULT 0,
    "top_score" INTEGER NOT NULL DEFAULT 0,
    "read_time" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL,
    "cover_image_url" TEXT NOT NULL,
    "key_takeaways" JSONB NOT NULL DEFAULT '[]',
    "sections" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "land_report_articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "land_report_notes" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "article_id" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "date_label" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "land_report_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'CLIENT',
    "refresh_token_hash" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "space_plans" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "standard_plan_id" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Untitled Plan',
    "preview_mode" TEXT NOT NULL DEFAULT 'axon',
    "selected_bedrooms" TEXT NOT NULL DEFAULT '2 Beds',
    "selected_addons" JSONB NOT NULL DEFAULT '[]',
    "change_notes" TEXT NOT NULL DEFAULT '',
    "computed_sqft" INTEGER NOT NULL,
    "estimated_cost_low" INTEGER NOT NULL,
    "estimated_cost_high" INTEGER NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "geom" geometry(Point, 4326),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "space_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_submissions" (
    "id" TEXT NOT NULL,
    "type" "LeadSubmissionType" NOT NULL,
    "email" TEXT NOT NULL,
    "full_name" TEXT,
    "phone" TEXT,
    "location_text" TEXT,
    "partnership_type" TEXT,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lead_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "land_parcels" (
    "id" TEXT NOT NULL,
    "parcel_code" TEXT NOT NULL,
    "title" TEXT,
    "region_code" TEXT NOT NULL,
    "address_text" TEXT,
    "area_m2" DOUBLE PRECISION NOT NULL,
    "elevation_m" DOUBLE PRECISION NOT NULL,
    "slope_deg" DOUBLE PRECISION NOT NULL,
    "aspect_deg" DOUBLE PRECISION,
    "ndvi" DOUBLE PRECISION NOT NULL,
    "mndwi" DOUBLE PRECISION NOT NULL,
    "dist_road_m" DOUBLE PRECISION NOT NULL,
    "dist_power_m" DOUBLE PRECISION NOT NULL,
    "dist_water_m" DOUBLE PRECISION,
    "flood_risk_index" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "geom" geometry(Point, 4326),
    "boundary" geometry(Polygon, 4326),
    "source_meta_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "land_parcels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "land_suitability_evaluations" (
    "id" TEXT NOT NULL,
    "reference_code" TEXT NOT NULL,
    "land_parcel_id" TEXT NOT NULL,
    "user_id" TEXT,
    "recommended_plan_id" TEXT NOT NULL,
    "suitability_score" DOUBLE PRECISION NOT NULL,
    "grade" TEXT NOT NULL DEFAULT 'B_GOOD',
    "sub_scores_json" JSONB NOT NULL DEFAULT '{}',
    "ranked_plans_json" JSONB NOT NULL DEFAULT '[]',
    "cost_estimate_json" JSONB NOT NULL DEFAULT '{}',
    "model_version" TEXT NOT NULL DEFAULT 'v1.0.0',
    "engine_mode" TEXT NOT NULL DEFAULT 'deterministic-fallback',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "land_suitability_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_estimates" (
    "id" TEXT NOT NULL,
    "reference_code" TEXT NOT NULL,
    "client_name" TEXT NOT NULL,
    "client_email" TEXT NOT NULL,
    "client_phone" TEXT,
    "housing_solution_id" TEXT NOT NULL,
    "standard_plan_id" TEXT NOT NULL,
    "user_id" TEXT,
    "land_evaluation_id" TEXT,
    "land_status" "LandStatus" NOT NULL,
    "custom_config" JSONB NOT NULL,
    "cost_breakdown" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_estimates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "field_reports" (
    "id" TEXT NOT NULL,
    "project_code" TEXT NOT NULL,
    "client_email" TEXT NOT NULL,
    "current_stage" INTEGER NOT NULL,
    "stage_history" JSONB NOT NULL,
    "report_payload" JSONB,
    "estimated_budget" DECIMAL(12,2) NOT NULL,
    "actual_spent" DECIMAL(12,2) NOT NULL,
    "variance_percentage" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "field_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "housing_solutions_slug_key" ON "housing_solutions"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "standard_plans_slug_key" ON "standard_plans"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "solution_standard_plans_housing_solution_id_standard_plan_i_key" ON "solution_standard_plans"("housing_solution_id", "standard_plan_id");

-- CreateIndex
CREATE UNIQUE INDEX "portfolio_projects_slug_key" ON "portfolio_projects"("slug");

-- CreateIndex
CREATE INDEX "idx_portfolio_projects_geom_gist" ON "portfolio_projects" USING GIST ("geom");

-- CreateIndex
CREATE INDEX "portfolio_projects_status_idx" ON "portfolio_projects"("status");

-- CreateIndex
CREATE UNIQUE INDEX "development_opportunities_slug_key" ON "development_opportunities"("slug");

-- CreateIndex
CREATE INDEX "idx_development_opportunities_geom_gist" ON "development_opportunities" USING GIST ("geom");

-- CreateIndex
CREATE UNIQUE INDEX "guide_categories_slug_key" ON "guide_categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "guide_articles_slug_key" ON "guide_articles"("slug");

-- CreateIndex
CREATE INDEX "guide_articles_published_date_idx" ON "guide_articles"("published_date");

-- CreateIndex
CREATE UNIQUE INDEX "guide_article_categories_guide_article_id_guide_category_id_key" ON "guide_article_categories"("guide_article_id", "guide_category_id");

-- CreateIndex
CREATE UNIQUE INDEX "land_report_articles_slug_key" ON "land_report_articles"("slug");

-- CreateIndex
CREATE INDEX "land_report_articles_kind_sort_order_latest_idx" ON "land_report_articles"("kind", "sort_order_latest");

-- CreateIndex
CREATE UNIQUE INDEX "land_report_notes_code_key" ON "land_report_notes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "space_plans_user_id_idx" ON "space_plans"("user_id");

-- CreateIndex
CREATE INDEX "idx_space_plans_geom_gist" ON "space_plans" USING GIST ("geom");

-- CreateIndex
CREATE INDEX "lead_submissions_type_email_idx" ON "lead_submissions"("type", "email");

-- CreateIndex
CREATE UNIQUE INDEX "land_parcels_parcel_code_key" ON "land_parcels"("parcel_code");

-- CreateIndex
CREATE INDEX "idx_land_parcels_geom_gist" ON "land_parcels" USING GIST ("geom");

-- CreateIndex
CREATE INDEX "idx_land_parcels_boundary_gist" ON "land_parcels" USING GIST ("boundary");

-- CreateIndex
CREATE INDEX "land_parcels_region_code_idx" ON "land_parcels"("region_code");

-- CreateIndex
CREATE UNIQUE INDEX "land_suitability_evaluations_reference_code_key" ON "land_suitability_evaluations"("reference_code");

-- CreateIndex
CREATE UNIQUE INDEX "project_estimates_reference_code_key" ON "project_estimates"("reference_code");

-- CreateIndex
CREATE UNIQUE INDEX "field_reports_project_code_key" ON "field_reports"("project_code");

-- AddForeignKey
ALTER TABLE "solution_standard_plans" ADD CONSTRAINT "solution_standard_plans_housing_solution_id_fkey" FOREIGN KEY ("housing_solution_id") REFERENCES "housing_solutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solution_standard_plans" ADD CONSTRAINT "solution_standard_plans_standard_plan_id_fkey" FOREIGN KEY ("standard_plan_id") REFERENCES "standard_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_projects" ADD CONSTRAINT "portfolio_projects_standard_plan_id_fkey" FOREIGN KEY ("standard_plan_id") REFERENCES "standard_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portfolio_projects" ADD CONSTRAINT "portfolio_projects_housing_solution_id_fkey" FOREIGN KEY ("housing_solution_id") REFERENCES "housing_solutions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "development_opportunities" ADD CONSTRAINT "development_opportunities_standard_plan_id_fkey" FOREIGN KEY ("standard_plan_id") REFERENCES "standard_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "development_opportunities" ADD CONSTRAINT "development_opportunities_housing_solution_id_fkey" FOREIGN KEY ("housing_solution_id") REFERENCES "housing_solutions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guide_article_categories" ADD CONSTRAINT "guide_article_categories_guide_article_id_fkey" FOREIGN KEY ("guide_article_id") REFERENCES "guide_articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guide_article_categories" ADD CONSTRAINT "guide_article_categories_guide_category_id_fkey" FOREIGN KEY ("guide_category_id") REFERENCES "guide_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "land_report_notes" ADD CONSTRAINT "land_report_notes_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "land_report_articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "space_plans" ADD CONSTRAINT "space_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "space_plans" ADD CONSTRAINT "space_plans_standard_plan_id_fkey" FOREIGN KEY ("standard_plan_id") REFERENCES "standard_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_submissions" ADD CONSTRAINT "lead_submissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "land_suitability_evaluations" ADD CONSTRAINT "land_suitability_evaluations_land_parcel_id_fkey" FOREIGN KEY ("land_parcel_id") REFERENCES "land_parcels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "land_suitability_evaluations" ADD CONSTRAINT "land_suitability_evaluations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "land_suitability_evaluations" ADD CONSTRAINT "land_suitability_evaluations_recommended_plan_id_fkey" FOREIGN KEY ("recommended_plan_id") REFERENCES "standard_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_estimates" ADD CONSTRAINT "project_estimates_housing_solution_id_fkey" FOREIGN KEY ("housing_solution_id") REFERENCES "housing_solutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_estimates" ADD CONSTRAINT "project_estimates_standard_plan_id_fkey" FOREIGN KEY ("standard_plan_id") REFERENCES "standard_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_estimates" ADD CONSTRAINT "project_estimates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_estimates" ADD CONSTRAINT "project_estimates_land_evaluation_id_fkey" FOREIGN KEY ("land_evaluation_id") REFERENCES "land_suitability_evaluations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

