CREATE TYPE "PaymentStatus" AS ENUM (
    'Created',
    'Pending',
    'Successful',
    'Failed',
    'Cancelled',
    'Refunded'
);

CREATE TYPE "RefundStatus" AS ENUM (
    'Requested',
    'Pending',
    'Processed',
    'Failed'
);

CREATE TABLE "PaymentTransaction" (
    "id" TEXT NOT NULL,
    "candidateReference" TEXT NOT NULL,
    "candidateName" TEXT NOT NULL,
    "candidateEmail" TEXT NOT NULL,
    "candidateMobile" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "jobTitle" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "applicationFee" INTEGER NOT NULL DEFAULT 20000,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "termsAcceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "refundPolicyAcceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "refundPolicySnapshot" TEXT NOT NULL,
    "gatewayOrderId" TEXT,
    "gatewayPaymentId" TEXT,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'Created',
    "paymentTimestamp" TIMESTAMP(3),
    "externalApplicationUrl" TEXT NOT NULL,
    "receiptReference" TEXT NOT NULL,
    "lookupTokenHash" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "refundStatus" "RefundStatus",
    "gatewayRefundId" TEXT,
    "refundRequestedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentTransaction_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PaymentTransaction_gatewayOrderId_key" ON "PaymentTransaction"("gatewayOrderId");
CREATE UNIQUE INDEX "PaymentTransaction_gatewayPaymentId_key" ON "PaymentTransaction"("gatewayPaymentId");
CREATE UNIQUE INDEX "PaymentTransaction_receiptReference_key" ON "PaymentTransaction"("receiptReference");
CREATE UNIQUE INDEX "PaymentTransaction_lookupTokenHash_key" ON "PaymentTransaction"("lookupTokenHash");
CREATE UNIQUE INDEX "PaymentTransaction_idempotencyKey_key" ON "PaymentTransaction"("idempotencyKey");
CREATE UNIQUE INDEX "PaymentTransaction_candidateReference_jobId_key" ON "PaymentTransaction"("candidateReference", "jobId");
CREATE UNIQUE INDEX "PaymentTransaction_gatewayRefundId_key" ON "PaymentTransaction"("gatewayRefundId");
CREATE INDEX "PaymentTransaction_paymentStatus_createdAt_idx" ON "PaymentTransaction"("paymentStatus", "createdAt");
CREATE INDEX "PaymentTransaction_jobId_paymentStatus_idx" ON "PaymentTransaction"("jobId", "paymentStatus");
