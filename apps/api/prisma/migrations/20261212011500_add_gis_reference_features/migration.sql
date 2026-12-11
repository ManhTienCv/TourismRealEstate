-- CreateEnum
CREATE TYPE "GisLayerType" AS ENUM ('ROAD', 'WATER', 'TOURISM', 'AMENITY', 'TERRAIN_ZONE');

-- CreateTable
CREATE TABLE "gis_reference_features" (
    "id" TEXT NOT NULL,
    "feature_code" TEXT NOT NULL,
    "layer_type" "GisLayerType" NOT NULL,
    "region_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "metadata_json" JSONB NOT NULL DEFAULT '{}',
    "geom" geometry(Geometry, 4326),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gis_reference_features_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "gis_reference_features_feature_code_key" ON "gis_reference_features"("feature_code");

-- CreateIndex
CREATE INDEX "idx_gis_ref_geom_gist" ON "gis_reference_features" USING GIST ("geom");

-- CreateIndex
CREATE INDEX "idx_gis_ref_layer_region" ON "gis_reference_features"("layer_type", "region_code");
