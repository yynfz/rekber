## Goal
Build the minimum admin operations needed to safely verify payments and handle early disputes.

## Tasks

### Admin access
- [ ] Add admin route group or `/admin` pages.
- [ ] Restrict admin pages to `admin` and `super_admin` profiles.
- [ ] Add admin dashboard overview.
- [ ] Show counts by transaction status:
  - payment review
  - funded
  - disputed
  - pending payout

### Payment verification
- [ ] Create admin payment review list.
- [ ] Show uploaded payment proof.
- [ ] Allow admin to confirm payment.
- [ ] Allow admin to reject payment with reason.
- [ ] On confirm:
  - payment status becomes `confirmed`
  - transaction status becomes `funded`
  - audit event `payment_confirmed` is created
- [ ] On reject:
  - payment status becomes `rejected`
  - transaction status returns to `pending_payment`
  - audit event `payment_rejected` is created

### Audit log discipline
- [ ] Make sure every important server action writes to `transaction_events`.
- [ ] Add reusable helper for audit events.
- [ ] Include metadata such as previous status, next status, and reason.
- [ ] Show audit timeline on transaction detail page.

### Basic dispute creation
- [ ] Allow buyer or seller to open a dispute from transaction detail page.
- [ ] Create dispute form with reason.
- [ ] Move transaction status to `disputed`.
- [ ] Create `disputes` row.
- [ ] Create audit event `dispute_opened`.
- [ ] Show dispute status on transaction page.

### Admin dispute view
- [ ] Add admin dispute list.
- [ ] Add dispute detail placeholder.
- [ ] Allow admin to add resolution note placeholder or mark as under review.

## Acceptance criteria
- Admin can view payment proofs waiting for review.
- Admin can confirm or reject payment.
- Confirmed payment moves transaction to `funded`.
- Rejected payment moves transaction back to `pending_payment`.
- Buyer or seller can open a basic dispute.
- All payment and dispute actions create audit events.

## Suggested Codex prompt
```txt
Build Day 5 for Rekber Mufakat.

Implement admin payment verification, audit logs, and basic disputes.

Requirements:
- Create `/admin` dashboard restricted to admin and super_admin roles.
- Create admin payment review page.
- Allow admin to confirm or reject payment proof.
- Update transaction and payment statuses in a Prisma transaction.
- Create audit event helper and use it for all important actions.
- Allow buyer/seller to open a dispute from transaction detail page.
- Add admin dispute list and basic dispute detail placeholder.
- Keep all sensitive writes server-side.
```
