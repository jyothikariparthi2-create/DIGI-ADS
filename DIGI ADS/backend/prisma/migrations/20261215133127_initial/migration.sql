-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('published', 'draft', 'expired', 'archived');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('super_admin', 'editor');

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'editor',
    "avatarUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteSettings" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "siteName" TEXT NOT NULL,
    "contactEmail" TEXT NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "enableExternalRedirects" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logo" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "website" TEXT NOT NULL,
    "headquarters" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "foundedYear" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobAdvertisement" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "responsibilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "requiredSkills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "qualifications" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "experienceRange" TEXT NOT NULL,
    "salaryRange" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "employmentType" TEXT NOT NULL,
    "workMode" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "postedDate" DATE NOT NULL,
    "applicationDeadline" DATE NOT NULL,
    "officialApplicationUrl" TEXT NOT NULL,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "status" "PublicationStatus" NOT NULL DEFAULT 'draft',
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JobAdvertisement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Internship" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "stipend" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "workMode" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "requiredSkills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "postedDate" DATE NOT NULL,
    "applicationDeadline" DATE NOT NULL,
    "officialApplicationUrl" TEXT NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'draft',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Internship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WalkInInterview" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "interviewDate" DATE NOT NULL,
    "interviewTime" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "experienceRange" TEXT NOT NULL,
    "requiredSkills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "contactPerson" TEXT,
    "officialNotificationUrl" TEXT NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'draft',
    "salaryRange" TEXT,
    "description" TEXT,
    "postedDate" DATE,
    "lastDateToAttend" DATE,
    "category" TEXT,
    "documentsRequired" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "interviewProcess" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WalkInInterview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentCampaign" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "bannerImage" TEXT,
    "description" TEXT NOT NULL,
    "fullDescription" TEXT,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "locations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "recruitmentMode" TEXT NOT NULL,
    "jobRoles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "numberOfOpenings" INTEGER,
    "experienceRange" TEXT NOT NULL,
    "eligibilityCriteria" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "requiredSkills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "recruitmentProcess" TEXT,
    "officialApplicationUrl" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "status" "PublicationStatus" NOT NULL DEFAULT 'draft',
    "campaignStatus" TEXT,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "postedDate" DATE NOT NULL,
    "category" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecruitmentCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentDrive" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "bannerImage" TEXT,
    "driveDate" DATE NOT NULL,
    "locations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "eligibleBatches" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "rolesCount" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "officialRegistrationUrl" TEXT NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'draft',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecruitmentDrive_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromotionalAdvertisement" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "organizationName" TEXT NOT NULL,
    "bannerImage" TEXT NOT NULL,
    "thumbnailImage" TEXT,
    "description" TEXT NOT NULL,
    "fullDescription" TEXT,
    "category" TEXT NOT NULL,
    "benefits" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "startDate" DATE NOT NULL,
    "expiryDate" DATE NOT NULL,
    "externalUrl" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "status" "PublicationStatus" NOT NULL DEFAULT 'draft',
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "postedDate" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromotionalAdvertisement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromotionalAd" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL,
    "advertiserName" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "targetUrl" TEXT NOT NULL,
    "placement" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromotionalAd_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClickEvent" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "targetUrl" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClickEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "JobCategory_name_key" ON "JobCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Company_slug_key" ON "Company"("slug");

-- CreateIndex
CREATE INDEX "Company_industry_idx" ON "Company"("industry");

-- CreateIndex
CREATE INDEX "Company_headquarters_idx" ON "Company"("headquarters");

-- CreateIndex
CREATE UNIQUE INDEX "JobAdvertisement_slug_key" ON "JobAdvertisement"("slug");

-- CreateIndex
CREATE INDEX "JobAdvertisement_status_postedDate_idx" ON "JobAdvertisement"("status", "postedDate");

-- CreateIndex
CREATE INDEX "JobAdvertisement_companyId_status_idx" ON "JobAdvertisement"("companyId", "status");

-- CreateIndex
CREATE INDEX "JobAdvertisement_category_status_idx" ON "JobAdvertisement"("category", "status");

-- CreateIndex
CREATE INDEX "JobAdvertisement_applicationDeadline_idx" ON "JobAdvertisement"("applicationDeadline");

-- CreateIndex
CREATE INDEX "JobAdvertisement_location_idx" ON "JobAdvertisement"("location");

-- CreateIndex
CREATE UNIQUE INDEX "Internship_slug_key" ON "Internship"("slug");

-- CreateIndex
CREATE INDEX "Internship_status_postedDate_idx" ON "Internship"("status", "postedDate");

-- CreateIndex
CREATE INDEX "Internship_companyId_status_idx" ON "Internship"("companyId", "status");

-- CreateIndex
CREATE INDEX "Internship_category_status_idx" ON "Internship"("category", "status");

-- CreateIndex
CREATE INDEX "Internship_applicationDeadline_idx" ON "Internship"("applicationDeadline");

-- CreateIndex
CREATE INDEX "Internship_location_idx" ON "Internship"("location");

-- CreateIndex
CREATE UNIQUE INDEX "WalkInInterview_slug_key" ON "WalkInInterview"("slug");

-- CreateIndex
CREATE INDEX "WalkInInterview_status_interviewDate_idx" ON "WalkInInterview"("status", "interviewDate");

-- CreateIndex
CREATE INDEX "WalkInInterview_companyId_status_idx" ON "WalkInInterview"("companyId", "status");

-- CreateIndex
CREATE INDEX "WalkInInterview_category_status_idx" ON "WalkInInterview"("category", "status");

-- CreateIndex
CREATE INDEX "WalkInInterview_city_idx" ON "WalkInInterview"("city");

-- CreateIndex
CREATE UNIQUE INDEX "RecruitmentCampaign_slug_key" ON "RecruitmentCampaign"("slug");

-- CreateIndex
CREATE INDEX "RecruitmentCampaign_status_postedDate_idx" ON "RecruitmentCampaign"("status", "postedDate");

-- CreateIndex
CREATE INDEX "RecruitmentCampaign_companyId_status_idx" ON "RecruitmentCampaign"("companyId", "status");

-- CreateIndex
CREATE INDEX "RecruitmentCampaign_startDate_endDate_idx" ON "RecruitmentCampaign"("startDate", "endDate");

-- CreateIndex
CREATE INDEX "RecruitmentCampaign_category_status_idx" ON "RecruitmentCampaign"("category", "status");

-- CreateIndex
CREATE UNIQUE INDEX "RecruitmentDrive_slug_key" ON "RecruitmentDrive"("slug");

-- CreateIndex
CREATE INDEX "RecruitmentDrive_companyId_status_idx" ON "RecruitmentDrive"("companyId", "status");

-- CreateIndex
CREATE INDEX "RecruitmentDrive_status_driveDate_idx" ON "RecruitmentDrive"("status", "driveDate");

-- CreateIndex
CREATE UNIQUE INDEX "PromotionalAdvertisement_slug_key" ON "PromotionalAdvertisement"("slug");

-- CreateIndex
CREATE INDEX "PromotionalAdvertisement_status_postedDate_idx" ON "PromotionalAdvertisement"("status", "postedDate");

-- CreateIndex
CREATE INDEX "PromotionalAdvertisement_category_status_idx" ON "PromotionalAdvertisement"("category", "status");

-- CreateIndex
CREATE INDEX "PromotionalAdvertisement_expiryDate_idx" ON "PromotionalAdvertisement"("expiryDate");

-- CreateIndex
CREATE INDEX "PromotionalAd_placement_isActive_idx" ON "PromotionalAd"("placement", "isActive");

-- CreateIndex
CREATE INDEX "ClickEvent_entityType_entityId_timestamp_idx" ON "ClickEvent"("entityType", "entityId", "timestamp");

-- CreateIndex
CREATE INDEX "ClickEvent_timestamp_idx" ON "ClickEvent"("timestamp");

-- AddForeignKey
ALTER TABLE "JobAdvertisement" ADD CONSTRAINT "JobAdvertisement_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobAdvertisement" ADD CONSTRAINT "JobAdvertisement_category_fkey" FOREIGN KEY ("category") REFERENCES "JobCategory"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Internship" ADD CONSTRAINT "Internship_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Internship" ADD CONSTRAINT "Internship_category_fkey" FOREIGN KEY ("category") REFERENCES "JobCategory"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WalkInInterview" ADD CONSTRAINT "WalkInInterview_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WalkInInterview" ADD CONSTRAINT "WalkInInterview_category_fkey" FOREIGN KEY ("category") REFERENCES "JobCategory"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentCampaign" ADD CONSTRAINT "RecruitmentCampaign_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentCampaign" ADD CONSTRAINT "RecruitmentCampaign_category_fkey" FOREIGN KEY ("category") REFERENCES "JobCategory"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentDrive" ADD CONSTRAINT "RecruitmentDrive_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
