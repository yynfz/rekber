## Goal
Implement the first core rekber business flow: fee calculation and transaction creation.

## Tasks

### Fee rules
- [ ] Confirm `prisma/seed.ts` contains all MVP fee tiers.
- [ ] Add large-transaction fallback logic for amounts above Rp100.000.000:
  - 0.2%
  - capped at Rp500.000
- [ ] Create `lib/fee.ts` or equivalent server-side fee helper.
- [ ] Add tests or simple validation cases for fee calculation.
- [ ] Make sure fee calculation uses `bigint` to avoid Rupiah precision issues.

### Transaction validation
- [ ] Create Zod schema for transaction creation.
- [ ] Validate:
  - title
  - description
  - amount
  - seller email or seller identifier
  - fee payer: buyer, seller, or split
  - optional deadline
- [ ] Enforce minimum transaction amount of Rp25.000.
- [ ] Return useful validation messages.

### Transaction creation UI
- [ ] Create `/transactions/new` page.
- [ ] Add transaction creation form.
- [ ] Show real-time fee preview before submit.
- [ ] Show total amount clearly.
- [ ] Explain who pays the fee.
- [ ] Add loading and error states.

### Server action
- [ ] Create server action to create transaction using Prisma.
- [ ] Read current user from Supabase server session.
- [ ] Fetch current profile using Prisma.
- [ ] Calculate fee on the server side.
- [ ] Generate unique transaction code.
- [ ] Create transaction with status `pending_seller_acceptance` or `draft`, depending on UX decision.
- [ ] Create `transaction_events` row for `transaction_created`.

### Dashboard integration
- [ ] Add link from dashboard to create transaction.
- [ ] Add placeholder transaction list showing transactions for the current buyer/seller.

## Acceptance criteria
- Authenticated user can create a transaction.
- Fee is calculated server-side, not trusted from client input.
- Transaction is saved in Supabase Postgres through Prisma.
- Transaction event audit log is created.
- User can see fee preview and final total before submission.

## Suggested Codex prompt
```txt
Build Day 3 for Rekber Mufakat.

Implement fee calculation and transaction creation.

Requirements:
- Create server-side fee helper using Prisma fee rules.
- Add fallback for transactions above Rp100.000.000: 0.2% capped at Rp500.000.
- Create Zod schema for transaction creation.
- Build `/transactions/new` page with a clean form and fee preview.
- Create transaction server action using Supabase session and Prisma.
- Create transaction event audit log.
- Use bigint for Rupiah amounts.
- Keep Prisma server-only.
```
