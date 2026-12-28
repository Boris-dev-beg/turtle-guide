-- CreateTable
CREATE TABLE "personalized_documents" (
    "id" TEXT NOT NULL,
    "imageKitFileId" TEXT NOT NULL,
    "imageKitUrl" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "folderId" TEXT NOT NULL,

    CONSTRAINT "personalized_documents_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "document_purchases" ADD COLUMN "personalizedDocumentId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "personalized_documents_imageKitFileId_key" ON "personalized_documents"("imageKitFileId");
CREATE UNIQUE INDEX "document_purchases_personalizedDocumentId_key" ON "document_purchases"("personalizedDocumentId");
CREATE INDEX "personalized_documents_userId_documentId_createdAt_idx" ON "personalized_documents"("userId", "documentId", "createdAt");
CREATE INDEX "personalized_documents_folderId_idx" ON "personalized_documents"("folderId");

-- AddForeignKey
ALTER TABLE "personalized_documents" ADD CONSTRAINT "personalized_documents_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "personalized_documents" ADD CONSTRAINT "personalized_documents_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "document_purchases" ADD CONSTRAINT "document_purchases_personalizedDocumentId_fkey" FOREIGN KEY ("personalizedDocumentId") REFERENCES "personalized_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
