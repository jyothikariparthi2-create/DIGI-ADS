CREATE TYPE "PaymentMethod" AS ENUM ('PhonePeManual', 'Razorpay');

ALTER TABLE "PaymentTransaction"
ADD COLUMN "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'Razorpay',
ADD COLUMN "manualPaymentReference" TEXT,
ADD COLUMN "manualPaymentSubmittedAt" TIMESTAMP(3),
ADD COLUMN "manualPaymentReviewedAt" TIMESTAMP(3),
ADD COLUMN "manualPaymentReviewedById" TEXT,
ADD COLUMN "manualPaymentReviewNote" TEXT;

CREATE UNIQUE INDEX "PaymentTransaction_manualPaymentReference_key"
ON "PaymentTransaction"("manualPaymentReference");

CREATE INDEX "PaymentTransaction_paymentMethod_paymentStatus_idx"
ON "PaymentTransaction"("paymentMethod", "paymentStatus");

ALTER TABLE "PaymentTransaction"
ADD CONSTRAINT "PaymentTransaction_manualPaymentReviewedById_fkey"
FOREIGN KEY ("manualPaymentReviewedById") REFERENCES "AdminUser"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
