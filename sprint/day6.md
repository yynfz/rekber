Act as a senior full-stack engineer.

We already have a Next.js App Router app called Rekber Mufakat using:
- TypeScript
- Supabase Auth
- Supabase Storage
- Supabase Postgres
- Prisma ORM
- Prisma migrations
- Server Actions and Route Handlers

Sprint Day 1-5 are complete. Now integrate Midtrans Payment Gateway using Midtrans Snap.

Existing environment variables:
PAYMENT_PROVIDER=midtrans
MIDTRANS_IS_PRODUCTION=false
MIDTRANS_MERCHANT_ID=aaa
MIDTRANS_SERVER_KEY=bbb
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=ccc

Architecture rules:
- Prisma is server-only.
- Supabase Auth is used for user identity.
- Midtrans server key must never be exposed to the browser.
- Frontend Snap callback is only for UX.
- Midtrans webhook is the source of truth for payment confirmation.
- Every important transaction status change must create a transaction_events row.

Implement the Midtrans integration.

Tasks:

1. Update Prisma schema:
   - Add Midtrans-specific fields to Payment:
     - midtransOrderId String? @unique @map("midtrans_order_id")
     - midtransSnapToken String? @map("midtrans_snap_token")
     - midtransRedirectUrl String? @map("midtrans_redirect_url")
     - midtransStatus String? @map("midtrans_status")
     - midtransFraudStatus String? @map("midtrans_fraud_status")
     - paidAt DateTime? @map("paid_at")
     - rawNotification Json? @map("raw_notification")
   - Add indexes where useful.
   - Generate a Prisma migration named add_midtrans_payment_fields.

2. Create `lib/payments/midtrans.ts`:
   - Read Midtrans env variables safely.
   - Support sandbox and production base URLs.
   - Create Basic Auth header using MIDTRANS_SERVER_KEY.
   - Implement `createMidtransSnapTransaction`.
   - Implement `verifyMidtransSignature`.
   - Implement `mapMidtransStatusToPaymentStatus`.

3. Create `app/api/payments/midtrans/snap/route.ts`:
   - Require authenticated user using Supabase server client.
   - Receive transactionId.
   - Load transaction using Prisma.
   - Confirm current user is the buyer.
   - Confirm transaction status is `pending_payment`.
   - Calculate expected total amount from transaction.totalAmount.
   - Create or reuse a Payment row.
   - Generate unique Midtrans order ID.
   - Call Midtrans Snap API.
   - Save snap token and redirect URL to Payment.
   - Update transaction status to `payment_review`.
   - Create transaction event `midtrans_snap_created`.
   - Return snap token and redirect URL.

4. Create `app/api/webhooks/midtrans/route.ts`:
   - Receive Midtrans notification JSON.
   - Verify signature using:
     SHA512(order_id + status_code + gross_amount + MIDTRANS_SERVER_KEY)
   - Find Payment by midtransOrderId.
   - Verify gross_amount matches payment.amount.
   - Normalize Midtrans transaction_status and fraud_status.
   - Use Prisma transaction to update:
     - Payment status
     - Payment confirmedAt / paidAt if successful
     - Midtrans status fields
     - Raw notification JSON
     - Transaction status
     - Transaction event
   - Make webhook idempotent.
   - Return 200 OK for valid duplicate notifications.

5. Create `components/payment/midtrans-pay-button.tsx`:
   - Client component.
   - Dynamically load Midtrans Snap.js.
   - Use NEXT_PUBLIC_MIDTRANS_CLIENT_KEY.
   - Call `/api/payments/midtrans/snap`.
   - Open `window.snap.pay(snapToken)`.
   - Show pending/success/error UI messages.
   - Refresh router after callback.

6. Update transaction detail page:
   - If transaction status is `pending_payment`, show Midtrans Pay button to buyer.
   - If status is `payment_review`, show waiting-for-payment-verification state.
   - If status is `funded`, show seller delivery action.
   - Show payment status card.

7. Add basic tests or test helpers:
   - Test Midtrans signature verification.
   - Test status mapping.
   - Test amount mismatch handling.
   - Test duplicate webhook handling.

Security requirements:
- Do not expose MIDTRANS_SERVER_KEY.
- Do not trust client payment result.
- Verify webhook signature.
- Verify amount.
- Verify user ownership.
- Use server-side Prisma only.
- Store raw webhook payload for debugging.
- Create audit events for all payment status changes.

Keep code production-ready, typed, and easy to extend.