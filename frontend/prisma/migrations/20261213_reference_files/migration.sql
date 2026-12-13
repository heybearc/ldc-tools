CREATE TABLE "reference_files" (
    "id" TEXT NOT NULL,
    "constructionGroupId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileData" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reference_files_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "reference_files_constructionGroupId_idx" ON "reference_files"("constructionGroupId");

ALTER TABLE "reference_files" ADD CONSTRAINT "reference_files_constructionGroupId_fkey" FOREIGN KEY ("constructionGroupId") REFERENCES "construction_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "reference_files" ADD CONSTRAINT "reference_files_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
