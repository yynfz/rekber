## Goal
Implement the first core rekber business flow: fee calculation and transaction creation.

## Tasks

### Fee rules
- [x] Confirm `prisma/seed.ts` contains all MVP fee tiers.
- [x] Add large-transaction fallback logic for amounts above Rp100.000.000:
  - 0.2%
  - capped at Rp500.000
- [x] Create `lib/fee.ts` or equivalent server-side fee helper.
- [x] Add tests or simple validation cases for fee calculation.
- [x] Make sure fee calculation uses `bigint` to avoid Rupiah precision issues.

### Transaction validation
- [x] Create Zod schema for transaction creation.
- [x] Validate:
  - title
  - description
  - amount
  - seller email or seller identifier
  - fee payer: buyer, seller, or split
  - optional deadline
- [x] Enforce minimum transaction amount of Rp10.000.
- [x] Return useful validation messages.

### Transaction creation UI
- [x] Create `/transactions/new` page.
- [x] Add transaction creation form.
- [x] Show real-time fee preview before submit.
- [x] Show total amount clearly.
- [x] Explain who pays the fee.
- [x] Add loading and error states.

### Server action
- [x] Create server action to create transaction using Prisma.
- [x] Read current user from Supabase server session.
- [x] Fetch current profile using Prisma.
- [x] Calculate fee on the server side.
- [x] Generate unique transaction code.
- [x] Create transaction with status `pending_seller_acceptance` or `draft`, depending on UX decision.
- [x] Create `transaction_events` row for `transaction_created`.

### Dashboard integration
- [x] Add link from dashboard to create transaction.
- [x] Add placeholder transaction list showing transactions for the current buyer/seller.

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
- Enforce minimum transaction amount of Rp10.000.
- Create Zod schema for transaction creation.
- Build `/transactions/new` page with a clean form and fee preview.
- Create transaction server action using Supabase session and Prisma.
- Create transaction event audit log.
- Use bigint for Rupiah amounts.
- Keep Prisma server-only.
```
