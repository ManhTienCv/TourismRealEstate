-- CreateTable
CREATE TABLE "content_translations" (
    "id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_slug" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "source_locale" TEXT NOT NULL,
    "source_hash" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'manual',
    "model_name" TEXT,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "payload_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "content_translations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_content_translations_type_locale" ON "content_translations"("entity_type", "locale");

-- CreateIndex
CREATE INDEX "idx_content_translations_verified" ON "content_translations"("is_verified");

-- CreateIndex
CREATE UNIQUE INDEX "uq_content_translations_entity_locale" ON "content_translations"("entity_type", "entity_slug", "locale");
