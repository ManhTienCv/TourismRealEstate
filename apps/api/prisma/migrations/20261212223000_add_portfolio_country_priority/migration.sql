-- AlterTable
ALTER TABLE "portfolio_projects"
ADD COLUMN "country" TEXT NOT NULL DEFAULT 'US',
ADD COLUMN "region_code" TEXT,
ADD COLUMN "is_featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "sort_order" INTEGER NOT NULL DEFAULT 999;

-- CreateIndex
CREATE INDEX "portfolio_projects_country_sort_order_idx" ON "portfolio_projects"("country", "sort_order");

-- CreateIndex
CREATE INDEX "portfolio_projects_region_code_idx" ON "portfolio_projects"("region_code");
