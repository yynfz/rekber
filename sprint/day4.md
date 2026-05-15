## Goal
Make the transaction flow usable after creation: transaction detail, seller acceptance, and buyer payment proof upload.

## Tasks

### Transaction detail page
- [ ] Create `/transactions/[id]` page.
- [ ] Show transaction title, code, amount, fee, total, buyer, seller, status, and deadline.
- [ ] Show transaction timeline from `transaction_events`.
- [ ] Show role-specific actions based on current user.
- [ ] Prevent unauthorized access.

### Seller acceptance flow
- [ ] Allow invited seller to view transaction.
- [ ] Allow seller to accept transaction.
- [ ] Allow seller to reject transaction with optional reason.
- [ ] On accept, move status to `pending_payment`.
- [ ] On reject, move status to `cancelled` or dedicated rejected status if added later.
- [ ] Write audit events:
  - `seller_accepted`
  - `seller_rejected`

### Payment proof upload
- [ ] Create Supabase Storage bucket for payment proofs.
- [ ] Add secure upload helper.
- [ ] Allow buyer to upload payment proof when status is `pending_payment`.
- [ ] Create `payments` row with status `review`.
- [ ] Move transaction status to `payment_review`.
- [ ] Write audit event `payment_uploaded`.
- [ ] Validate file type and size.

### UX states
- [ ] Show clear status badge.
- [ ] Show next required action for buyer/seller.
- [ ] Show empty states for missing payment proof.
- [ ] Show loading and error states.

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
