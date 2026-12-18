ALTER TABLE "Company"
ADD COLUMN "contactEmail" TEXT;

CREATE TYPE "JobApplicationStatus" AS ENUM (
    'Submitted',
    'UnderReview',
    'Shortlisted',
    'Rejected',
    'Hired'
);

CREATE TYPE "JobApplicationFileKind" AS ENUM (
    'Resume',
    'PaymentScreenshot'
);

CREATE TABLE "JobApplication" (
    "id" TEXT NOT NULL,
    "paymentTransactionId" TEXT NOT NULL,
    "candidateName" TEXT NOT NULL,
    "candidateEmail" TEXT NOT NULL,
    "candidateMobile" TEXT NOT NULL,
    "education" TEXT NOT NULL,
    "workExperience" TEXT NOT NULL,
    "coverLetter" TEXT,
    "status" "JobApplicationStatus" NOT NULL DEFAULT 'Submitted',
    "dataSharingConsentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobApplication_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "JobApplicationFile" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "kind" "JobApplicationFileKind" NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "content" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobApplicationFile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "JobApplication_paymentTransactionId_key"
ON "JobApplication"("paymentTransactionId");

CREATE INDEX "JobApplication_status_submittedAt_idx"
ON "JobApplication"("status", "submittedAt");

CREATE UNIQUE INDEX "JobApplicationFile_applicationId_kind_key"
ON "JobApplicationFile"("applicationId", "kind");

ALTER TABLE "JobApplication"
ADD CONSTRAINT "JobApplication_paymentTransactionId_fkey"
FOREIGN KEY ("paymentTransactionId") REFERENCES "PaymentTransaction"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "JobApplicationFile"
ADD CONSTRAINT "JobApplicationFile_applicationId_fkey"
FOREIGN KEY ("applicationId") REFERENCES "JobApplication"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
