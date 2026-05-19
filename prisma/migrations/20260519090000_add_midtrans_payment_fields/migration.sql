ALTER TABLE "payments"
ADD COLUMN "midtrans_order_id" TEXT,
ADD COLUMN "midtrans_snap_token" TEXT,
ADD COLUMN "midtrans_redirect_url" TEXT,
ADD COLUMN "midtrans_status" TEXT,
ADD COLUMN "midtrans_fraud_status" TEXT,
ADD COLUMN "paid_at" TIMESTAMP(3),
ADD COLUMN "raw_notification" JSONB;

CREATE UNIQUE INDEX "payments_midtrans_order_id_key" ON "payments"("midtrans_order_id");
CREATE INDEX "payments_midtrans_order_id_idx" ON "payments"("midtrans_order_id");
