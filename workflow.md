# Rekber Mufakat — Development Workflow

This document defines the recommended development workflow and architecture for the `rekber-mufakat` web application.

The project uses:

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- Supabase Auth
- Supabase Storage
- Supabase Postgres
- Prisma ORM for schema, migrations, seed data, and type-safe database access
- MCP Server for faster shipping and development automation

---

## 1. Recommended Architecture

```txt
Next.js App Router
  |
  |-- Supabase Auth
  |-- Supabase Storage
  |-- Supabase Realtime
  |-- Prisma Client
  |
Supabase Postgres
  |
Prisma Migrations
```

### Main responsibility split

```txt
Supabase:
- Authentication
- Storage
- Realtime
- PostgreSQL hosting
- Edge Functions if needed

Prisma:
- Database schema
- Database migrations
- Type-safe database queries
- Seed data
- Server-side database access
```

### Runtime architecture

```txt
User Browser
   |
   v
Next.js Web App
   |
   |-- Client Components
   |     |-- Supabase browser client
   |     |-- Auth session reading
   |     |-- Storage upload when needed
   |
   |-- Server Components
   |-- Server Actions
   |-- Route Handlers
         |
         |-- Prisma Client
         |-- Supabase server client
         |
         v
   Supabase Postgres
```

---

## 2. Key Adjustment

Use **Prisma as the migration and schema management layer on top of Supabase Postgres**.

Supabase is still the managed backend platform, but Prisma becomes the source of truth for application database schema and migrations.

### Important rule

```txt
Do not use Prisma with Supabase anon key.
Use Prisma only on trusted server-side code.
```

Prisma should only run in:

```txt
- Server Actions
- Route Handlers
- Server Components
- Background jobs
- Admin-only operations
- MCP tools
```

Never use Prisma directly in:

```txt
- Client Components
- Browser-side code
- Public API routes without authorization checks
```

### Recommended data-access rule

```txt
Client Components:
- Use Supabase client for auth/session.
- Use Supabase Storage client only when direct upload is needed.
- Do not query application tables directly unless intentionally using RLS.

Server-side code:
- Use Prisma for application data reads/writes.
- Use Supabase server client for auth session validation.
```

---

## 3. Updated Packages

Install Prisma:

```bash
npm install prisma @prisma/client
npx prisma init
```

Install Supabase packages:

```bash
npm install @supabase/supabase-js @supabase/ssr
```

Recommended UI and validation packages:

```bash
npm install zod react-hook-form @hookform/resolvers
npm install lucide-react date-fns clsx tailwind-merge
npx shadcn@latest init
```

---

## 4. Updated Environment Variables

Create or update `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

SUPABASE_SERVICE_ROLE_KEY=

DATABASE_URL=
DIRECT_URL=

NEXT_PUBLIC_APP_URL=

PAYMENT_WEBHOOK_SECRET=
ADMIN_EMAIL=

MCP_SERVER_URL=
MCP_API_KEY=
```

For Supabase + Prisma, usually:

```env
DATABASE_URL=postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-xxx.pooler.supabase.com:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-xxx.pooler.supabase.com:5432/postgres
```

Use:

```txt
DATABASE_URL:
- Used by Prisma Client at runtime.
- Usually uses the Supabase pooled connection.
- Good for serverless environments.

DIRECT_URL:
- Used by Prisma migrations.
- Uses direct database connection.
- Required because migrations should not run through PgBouncer.
```

Never expose these to the browser:

```txt
SUPABASE_SERVICE_ROLE_KEY
DATABASE_URL
DIRECT_URL
PAYMENT_WEBHOOK_SECRET
MCP_API_KEY
```

Only variables prefixed with `NEXT_PUBLIC_` are safe for browser-side usage.

---

## 5. Prisma Schema Starter

Create or update:

```txt
prisma/schema.prisma
```

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

enum UserRole {
  buyer
  seller
  admin
  super_admin
}

enum TransactionStatus {
  draft
  pending_seller_acceptance
  pending_payment
  payment_review
  funded
  in_delivery
  delivered
  completed
  disputed
  cancelled
  refunded
  released
}

enum FeePayer {
  buyer
  seller
  split
}

enum PaymentStatus {
  pending
  review
  confirmed
  rejected
}

enum PayoutStatus {
  pending
  approved
  paid
  rejected
}

enum DisputeStatus {
  open
  under_review
  resolved_buyer
  resolved_seller
  cancelled
}

model Profile {
  id         String   @id @db.Uuid
  fullName   String?  @map("full_name")
  username   String?  @unique
  phone      String?
  role       UserRole @default(buyer)
  isVerified Boolean  @default(false) @map("is_verified")
  createdAt  DateTime @default(now()) @map("created_at")

  buyerTransactions  Transaction[] @relation("BuyerTransactions")
  sellerTransactions Transaction[] @relation("SellerTransactions")

  @@map("profiles")
}

model Transaction {
  id          String            @id @default(uuid()) @db.Uuid
  code        String            @unique
  buyerId     String            @map("buyer_id") @db.Uuid
  sellerId    String?           @map("seller_id") @db.Uuid
  title       String
  description String?
  amount      BigInt
  feeAmount   BigInt            @map("fee_amount")
  totalAmount BigInt            @map("total_amount")
  feePayer    FeePayer          @map("fee_payer")
  status      TransactionStatus @default(draft)
  deadlineAt  DateTime?         @map("deadline_at")
  createdAt   DateTime          @default(now()) @map("created_at")
  updatedAt   DateTime          @updatedAt @map("updated_at")

  buyer  Profile  @relation("BuyerTransactions", fields: [buyerId], references: [id])
  seller Profile? @relation("SellerTransactions", fields: [sellerId], references: [id])

  payments Payment[]
  payouts  Payout[]
  disputes Dispute[]
  events   TransactionEvent[]

  @@map("transactions")
}

model FeeRule {
  id        String   @id @default(uuid()) @db.Uuid
  minAmount BigInt   @map("min_amount")
  maxAmount BigInt?  @map("max_amount")
  feeAmount BigInt   @map("fee_amount")
  isActive  Boolean  @default(true) @map("is_active")
  createdAt DateTime @default(now()) @map("created_at")

  @@map("fee_rules")
}

model Payment {
  id                String        @id @default(uuid()) @db.Uuid
  transactionId     String        @map("transaction_id") @db.Uuid
  payerId           String        @map("payer_id") @db.Uuid
  amount            BigInt
  method            String?
  provider          String?
  providerReference String?       @map("provider_reference")
  paymentProofUrl   String?       @map("payment_proof_url")
  status            PaymentStatus @default(pending)
  confirmedBy       String?       @map("confirmed_by") @db.Uuid
  confirmedAt       DateTime?     @map("confirmed_at")
  createdAt         DateTime      @default(now()) @map("created_at")

  transaction Transaction @relation(fields: [transactionId], references: [id])

  @@map("payments")
}

model Payout {
  id                String       @id @default(uuid()) @db.Uuid
  transactionId     String       @map("transaction_id") @db.Uuid
  sellerId          String       @map("seller_id") @db.Uuid
  amount            BigInt
  bankName          String?      @map("bank_name")
  bankAccountNumber String?      @map("bank_account_number")
  bankAccountName   String?      @map("bank_account_name")
  status            PayoutStatus @default(pending)
  approvedBy        String?      @map("approved_by") @db.Uuid
  paidAt            DateTime?    @map("paid_at")
  createdAt         DateTime     @default(now()) @map("created_at")

  transaction Transaction @relation(fields: [transactionId], references: [id])

  @@map("payouts")
}

model Dispute {
  id             String        @id @default(uuid()) @db.Uuid
  transactionId  String        @map("transaction_id") @db.Uuid
  openedBy       String        @map("opened_by") @db.Uuid
  reason         String
  status         DisputeStatus @default(open)
  resolutionNote String?       @map("resolution_note")
  resolvedBy     String?       @map("resolved_by") @db.Uuid
  resolvedAt     DateTime?     @map("resolved_at")
  createdAt      DateTime      @default(now()) @map("created_at")

  transaction Transaction @relation(fields: [transactionId], references: [id])

  @@map("disputes")
}

model TransactionEvent {
  id            String   @id @default(uuid()) @db.Uuid
  transactionId String   @map("transaction_id") @db.Uuid
  actorId       String?  @map("actor_id") @db.Uuid
  eventType     String   @map("event_type")
  metadata      Json     @default("{}")
  createdAt     DateTime @default(now()) @map("created_at")

  transaction Transaction @relation(fields: [transactionId], references: [id])

  @@map("transaction_events")
}
```

---

## 6. Migration Workflow

Use Prisma for local development migrations:

```bash
npx prisma migrate dev --name init
npx prisma generate
```

Use this after changing `schema.prisma`:

```bash
npx prisma migrate dev --name describe_your_change
npx prisma generate
```

For production deployment:

```bash
npx prisma migrate deploy
```

For quick database inspection:

```bash
npx prisma studio
```

For resetting local database during early development:

```bash
npx prisma migrate reset
```

Use reset carefully because it drops data.

---

## 7. Important Supabase Auth Mapping

Supabase Auth users live in:

```txt
auth.users
```

Application users live in:

```txt
public.profiles
```

The `profiles.id` value should match `auth.users.id`.

```txt
auth.users.id = public.profiles.id
```

This allows the app to connect Supabase Auth identity with application-level profile data.

### Recommended MVP approach

Use Supabase Auth for login/register, then create a profile row in a Next.js Server Action after signup.

Example:

```ts
await prisma.profile.create({
  data: {
    id: user.id,
    fullName: fullName,
    role: "buyer",
  },
})
```

### Alternative approach

Use a Supabase database trigger to automatically create a profile after signup.

For MVP, prefer the server-action approach because it is easier to debug and easier to customize.

---

## 8. Prisma Client Setup

Create:

```txt
lib/prisma.ts
```

```ts
import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  })

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma
}
```

Use this in server-only files:

```ts
import { prisma } from "@/lib/prisma"
```

---

## 9. Supabase Client Setup

Recommended files:

```txt
lib/supabase/client.ts
lib/supabase/server.ts
lib/supabase/middleware.ts
```

Use Supabase primarily for:

```txt
- Auth session
- Login/register/logout
- Storage uploads
- Realtime subscriptions
```

Use Prisma primarily for:

```txt
- Transactions
- Payments
- Payouts
- Disputes
- Fee rules
- Audit logs
```

---

## 10. Fee Rules Seed Data

Recommended Indonesian rekber fee tiers:

| Transaction Amount | Fee |
|---:|---:|
| Rp 25.000 – Rp 100.000 | Free |
| Rp 100.001 – Rp 250.000 | Rp 5.000 |
| Rp 250.001 – Rp 500.000 | Rp 7.500 |
| Rp 500.001 – Rp 1.500.000 | Rp 10.000 |
| Rp 1.500.001 – Rp 2.500.000 | Rp 15.000 |
| Rp 2.500.001 – Rp 5.000.000 | Rp 25.000 |
| Rp 5.000.001 – Rp 7.500.000 | Rp 35.000 |
| Rp 7.500.001 – Rp 10.000.000 | Rp 50.000 |
| Rp 10.000.001 – Rp 25.000.000 | Rp 100.000 |
| Rp 25.000.001 – Rp 50.000.000 | Rp 125.000 |
| Rp 50.000.001 – Rp 75.000.000 | Rp 150.000 |
| Rp 75.000.001 – Rp 100.000.000 | Rp 200.000 |
| Above Rp 100.000.000 | 0.2% capped at Rp 500.000 |

Create:

```txt
prisma/seed.ts
```

The seed should insert these fee rules into the `fee_rules` table.

For the final tier above Rp100.000.000, the app can either:

1. Store a special max amount as `null` and calculate percentage in code.
2. Add extra fields later, such as `fee_type`, `fee_percentage`, and `fee_cap`.

For MVP, use fixed tiers in the database and handle the percentage fallback in the fee helper.

---

## 11. Server-Side Fee Calculation Helper

Create:

```txt
lib/fee.ts
```

Recommended behavior:

```txt
1. Receive transaction amount.
2. Query active fee rules from Prisma.
3. Find matching fee rule.
4. If no rule matches and amount is above Rp100.000.000:
   - Calculate 0.2%
   - Cap at Rp500.000
5. Return fee amount and total amount.
```

Example logic:

```ts
export function calculateLargeTransactionFee(amount: bigint) {
  const fee = amount * BigInt(2) / BigInt(1000) // 0.2%
  const cap = BigInt(500_000)

  return fee > cap ? cap : fee
}
```

---

## 12. MCP Server Usage

Use MCP Server to speed up shipping and reduce repetitive engineering work.

Recommended MCP tools:

```txt
get_database_schema
generate_supabase_migration
generate_prisma_model
generate_rls_policy
inspect_transaction_status_flow
calculate_fee_preview
create_github_issue
search_codebase
generate_test_case
```

### MCP responsibilities

```txt
- Help Codex understand project context.
- Generate repetitive boilerplate.
- Inspect schema and migrations.
- Generate safe admin workflows.
- Create task breakdowns.
- Validate status transitions.
```

Do not use MCP Server to bypass application authorization or expose secrets.

---

## 13. Updated Codex Prompt

Use this prompt in VS Code / Codex:

```txt
Act as a senior full-stack engineer.

We are building a Rekber / escrow-style web app for Indonesia using:

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- Supabase Auth
- Supabase Storage
- Supabase Postgres
- Prisma ORM for schema, migrations, and type-safe database access
- MCP Server for development acceleration

Important architecture:
- Supabase handles Auth, Storage, Realtime, and Postgres hosting.
- Prisma handles database schema, migrations, seed data, and server-side queries.
- Prisma must only be used in server-side code.
- Client components must use Supabase client only for auth/session and storage uploads when needed.
- App data access should go through server actions, route handlers, or server components using Prisma.

Create the initial project architecture.

Requirements:
1. Create folder structure for auth, dashboard, transactions, payments, payouts, disputes, and admin.
2. Add Supabase client/server helpers using @supabase/ssr.
3. Add Prisma setup with schema.prisma.
4. Create models:
   - Profile
   - Transaction
   - FeeRule
   - Payment
   - Payout
   - Dispute
   - TransactionEvent
5. Add enums:
   - UserRole
   - TransactionStatus
   - FeePayer
   - PaymentStatus
   - PayoutStatus
   - DisputeStatus
6. Create a Prisma seed file for Indonesian rekber fee tiers.
7. Create server-side fee calculation helper.
8. Create dashboard layout and placeholder pages.
9. Add transaction creation server action.
10. Keep code clean, production-ready, and easy to extend.
```

---

## 14. Recommended First Sprint

```txt
Day 1:
- Next.js setup
- Supabase Auth setup
- Prisma setup
- Initial schema migration

Day 2:
- Profile creation after signup
- Dashboard layout
- Role-based routing

Day 3:
- FeeRule seed
- Fee calculation helper
- Create transaction form

Day 4:
- Transaction detail page
- Seller acceptance flow
- Payment proof upload

Day 5:
- Admin payment verification
- Audit log events
- Basic dispute creation
```

---

## 15. Development Rules

### Database

```txt
- Update Prisma schema first.
- Generate migration with Prisma.
- Do not manually change Supabase tables unless necessary.
- Keep seed data versioned.
```

### Auth

```txt
- Supabase Auth is the identity provider.
- public.profiles stores app-specific user data.
- profiles.id must match auth.users.id.
```

### Backend

```txt
- Use Prisma only on the server side.
- Validate all inputs with Zod.
- Use transactions for critical state changes.
- Write transaction_events for every important action.
```

### Frontend

```txt
- Keep forms typed.
- Use server actions for writes.
- Use optimistic UI only where safe.
- Show transaction status clearly.
```

### Admin

```txt
- Every admin action must be audited.
- Never allow silent transaction status changes.
- Payment confirmation and payout approval must be separate actions.
```

---

## 16. Recommended Next Files to Create

```txt
.env.example
prisma/schema.prisma
prisma/seed.ts
lib/prisma.ts
lib/fee.ts
lib/supabase/client.ts
lib/supabase/server.ts
lib/supabase/middleware.ts
app/(auth)/login/page.tsx
app/(auth)/register/page.tsx
app/(dashboard)/dashboard/page.tsx
app/(dashboard)/transactions/new/page.tsx
app/admin/page.tsx
```

---

## 17. Summary

The biggest architecture decision:

```txt
Supabase remains the backend platform.
Prisma becomes the schema, migration, and server-side query layer.
```

This gives the project:

```txt
- Faster development
- Safer migrations
- Type-safe database access
- Easy Supabase Auth integration
- Flexible path to payment gateway integration later
```
