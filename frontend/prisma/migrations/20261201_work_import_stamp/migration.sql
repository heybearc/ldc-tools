ALTER TABLE "work_items" ADD COLUMN "importStamp" TEXT;

CREATE UNIQUE INDEX "work_items_constructionGroupId_importStamp_key" ON "work_items"("constructionGroupId", "importStamp");
