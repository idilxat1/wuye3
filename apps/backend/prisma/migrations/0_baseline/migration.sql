-- CreateEnum
CREATE TYPE "PartyType" AS ENUM ('SINGLE', 'JOINT');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('SYS_ADMIN', 'PROPERTY_ADMIN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'DISABLED');

-- CreateEnum
CREATE TYPE "RectificationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REPORTED', 'PASSED', 'REJECTED');

-- CreateEnum
CREATE TYPE "IssueType" AS ENUM ('PERFORMANCE', 'SAFETY', 'FIRE', 'PROFIT', 'OTHER');

-- CreateEnum
CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'QUARTERLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "PropertyBillStatus" AS ENUM ('PENDING', 'PAID', 'OVERDUE');

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "legalPerson" TEXT NOT NULL,
    "legalPhone" TEXT NOT NULL,
    "leader" TEXT NOT NULL,
    "leaderPhone" TEXT NOT NULL,
    "unifiedCode" TEXT NOT NULL,
    "hasParty" BOOLEAN NOT NULL DEFAULT false,
    "partyType" "PartyType",
    "partyMemberCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "role" "UserRole" NOT NULL,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "companyId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Community" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "totalHouses" INTEGER NOT NULL DEFAULT 0,
    "actualHouses" INTEGER NOT NULL DEFAULT 0,
    "parkingSpots" INTEGER NOT NULL DEFAULT 0,
    "buildingCount" INTEGER NOT NULL DEFAULT 0,
    "elevators" INTEGER NOT NULL DEFAULT 0,
    "ebikeCharging" INTEGER NOT NULL DEFAULT 0,
    "carCharging" INTEGER NOT NULL DEFAULT 0,
    "ebikeCount" INTEGER NOT NULL DEFAULT 0,
    "landArea" DOUBLE PRECISION,
    "buildingArea" DOUBLE PRECISION,
    "residentialArea" DOUBLE PRECISION,
    "commercialArea" DOUBLE PRECISION,
    "hasSecondaryWaterSupply" BOOLEAN NOT NULL DEFAULT false,
    "isTransferElectricity" BOOLEAN NOT NULL DEFAULT false,
    "hasOwnersCommittee" BOOLEAN NOT NULL DEFAULT false,
    "ownersCommitteeMembers" INTEGER NOT NULL DEFAULT 0,
    "ownersCommitteeHasParty" BOOLEAN NOT NULL DEFAULT false,
    "ownersCommitteePartyMembers" INTEGER NOT NULL DEFAULT 0,
    "address" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Community_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RectificationNotice" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "communityId" TEXT NOT NULL,
    "issueDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadlineDays" INTEGER NOT NULL DEFAULT 7,
    "status" "RectificationStatus" NOT NULL DEFAULT 'PENDING',
    "rejectReason" TEXT,
    "acceptedAt" TIMESTAMP(3),
    "reportedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RectificationNotice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RectificationIssue" (
    "id" TEXT NOT NULL,
    "noticeId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "type" "IssueType" NOT NULL,
    "rectificationMeasure" TEXT,
    "attachments" JSONB,

    CONSTRAINT "RectificationIssue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ElectricityMerchant" (
    "id" TEXT NOT NULL,
    "communityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "contact" TEXT,
    "phone" TEXT,
    "billingCycle" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ElectricityMerchant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ElectricityRecord" (
    "id" TEXT NOT NULL,
    "merchantId" TEXT NOT NULL,
    "recordDate" TIMESTAMP(3) NOT NULL,
    "meterReading" DOUBLE PRECISION NOT NULL,
    "electricityUsed" DOUBLE PRECISION NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "evidenceFile" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ElectricityRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyFeeRule" (
    "id" TEXT NOT NULL,
    "communityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "cycle" "BillingCycle" NOT NULL,
    "graceDays" INTEGER NOT NULL DEFAULT 0,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyFeeRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PropertyBill" (
    "id" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "buildingNo" TEXT,
    "unitNo" TEXT,
    "roomNo" TEXT,
    "houseNumber" TEXT NOT NULL,
    "area" DOUBLE PRECISION NOT NULL,
    "cycle" "BillingCycle" NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "status" "PropertyBillStatus" NOT NULL DEFAULT 'PENDING',
    "remark" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyBill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OperationLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "username" TEXT,
    "role" "UserRole",
    "action" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OperationLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Company_unifiedCode_key" ON "Company"("unifiedCode");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_tokenId_key" ON "RefreshToken"("tokenId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Community" ADD CONSTRAINT "Community_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RectificationNotice" ADD CONSTRAINT "RectificationNotice_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RectificationNotice" ADD CONSTRAINT "RectificationNotice_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "Community"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RectificationIssue" ADD CONSTRAINT "RectificationIssue_noticeId_fkey" FOREIGN KEY ("noticeId") REFERENCES "RectificationNotice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ElectricityMerchant" ADD CONSTRAINT "ElectricityMerchant_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "Community"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ElectricityRecord" ADD CONSTRAINT "ElectricityRecord_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "ElectricityMerchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyFeeRule" ADD CONSTRAINT "PropertyFeeRule_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "Community"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyBill" ADD CONSTRAINT "PropertyBill_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "PropertyFeeRule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationLog" ADD CONSTRAINT "OperationLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

