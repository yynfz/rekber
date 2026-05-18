## Goal
Make the transaction flow usable after creation: transaction detail, seller acceptance, and buyer payment proof upload.

## Tasks

### Transaction detail page
- [x] Create `/transactions/[id]` page.
- [x] Show transaction title, code, amount, fee, total, buyer, seller, status, and deadline.
- [x] Show transaction timeline from `transaction_events`.
- [x] Show role-specific actions based on current user.
- [x] Prevent unauthorized access.

### Seller acceptance flow
- [x] Allow invited seller to view transaction.
- [x] Allow seller to accept transaction.
- [x] Allow seller to reject transaction with optional reason.
- [x] On accept, move status to `pending_payment`.
- [x] On reject, move status to `cancelled` or dedicated rejected status if added later.
- [x] Write audit events:
  - `seller_accepted`
  - `seller_rejected`

### Payment proof upload
- [x] Create Supabase Storage bucket for payment proofs.
- [x] Add secure upload helper.
- [x] Allow buyer to upload payment proof when status is `pending_payment`.
- [x] Create `payments` row with status `review`.
- [x] Move transaction status to `payment_review`.
- [x] Write audit event `payment_uploaded`.
- [x] Validate file type and size.

### UX states
- [x] Show clear status badge.
- [x] Show next required action for buyer/seller.
- [x] Show empty states for missing payment proof.
- [x] Show loading and error states.

## Acceptance criteria
- Buyer and seller can open the transaction detail page.
- Seller can accept a transaction.
- Buyer can upload payment proof after seller acceptance.
- Payment record and transaction event are created.
- Transaction status changes are controlled server-side.

## Suggested Codex prompt
```txt
Build Day 4 for Rekber Mufakat.

Implement transaction detail, seller acceptance, and payment proof upload.

Requirements:
- Create `/transactions/[id]` page.
- Fetch transaction with buyer, seller, payments, payouts, disputes, and events.
- Show role-specific actions.
- Add seller accept/reject server actions.
- Add buyer payment proof upload using Supabase Storage.
- Create payment record with status `review`.
- Update transaction status to `payment_review`.
- Add audit events for every state change.
- Use Prisma only on the server side.
```
