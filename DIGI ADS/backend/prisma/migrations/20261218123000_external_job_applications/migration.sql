CREATE TABLE "ExternalJobApplication" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "trackingTokenHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMP(3),

    CONSTRAINT "ExternalJobApplication_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ExternalJobApplication_trackingTokenHash_key"
ON "ExternalJobApplication"("trackingTokenHash");

CREATE INDEX "ExternalJobApplication_jobId_submittedAt_idx"
ON "ExternalJobApplication"("jobId", "submittedAt");

ALTER TABLE "ExternalJobApplication"
ADD CONSTRAINT "ExternalJobApplication_jobId_fkey"
FOREIGN KEY ("jobId") REFERENCES "JobAdvertisement"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
