## Goal
Build the minimum admin operations needed to safely verify payments and handle early disputes.

## Tasks

### Admin access
- [x] Add admin route group or `/admin` pages.
- [x] Restrict admin pages to `admin` and `super_admin` profiles.
- [x] Add admin dashboard overview.
- [x] Show counts by transaction status:
  - payment review
  - funded
  - disputed
  - pending payout

### Payment verification
- [x] Create admin payment review list.
- [x] Show uploaded payment proof.
- [x] Allow admin to confirm payment.
- [x] Allow admin to reject payment with reason.
- [x] On confirm:
  - payment status becomes `confirmed`
  - transaction status becomes `funded`
  - audit event `payment_confirmed` is created
- [x] On reject:
  - payment status becomes `rejected`
  - transaction status returns to `pending_payment`
  - audit event `payment_rejected` is created

### Audit log discipline
- [x] Make sure every important server action writes to `transaction_events`.
- [x] Add reusable helper for audit events.
- [x] Include metadata such as previous status, next status, and reason.
- [x] Show audit timeline on transaction detail page.

### Basic dispute creation
- [x] Allow buyer or seller to open a dispute from transaction detail page.
- [x] Create dispute form with reason.
- [x] Move transaction status to `disputed`.
- [x] Create `disputes` row.
- [x] Create audit event `dispute_opened`.
- [x] Show dispute status on transaction page.

### Admin dispute view
- [x] Add admin dispute list.
- [x] Add dispute detail placeholder.
- [x] Allow admin to add resolution note placeholder or mark as under review.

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
