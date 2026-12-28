-- Blank document copies can be generated without an existing user folder.
ALTER TABLE "personalized_documents" ALTER COLUMN "folderId" DROP NOT NULL;

-- Distinguish a blank purchase template from a user-filled personalization.
ALTER TABLE "personalized_documents"
ADD COLUMN "isBlank" BOOLEAN NOT NULL DEFAULT false;
