"use server"

import { randomBytes } from "node:crypto"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { getCurrentUserClaims } from "@/lib/auth"
import { calculateTransactionFee } from "@/lib/fee"
import { prisma } from "@/lib/prisma"
import {
  FeePayer,
  type Prisma,
  TransactionStatus,
  UserRole,
} from "@/prisma/generated/client/client"

const feePayerSchema = z.nativeEnum(FeePayer).default(FeePayer.buyer)

const rupiahAmountSchema = z.preprocess((value) => {
  if (typeof value === "string") {
    const normalized = value.replace(/[^\d]/g, "")
    return normalized.length > 0 ? normalized : undefined
  }

  return value
}, z.coerce.bigint())

const createTransactionSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(2000).optional(),
  amount: rupiahAmountSchema,
  sellerId: z
    .string()
    .trim()
    .uuid()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  feePayer: feePayerSchema,
  deadlineAt: z
    .string()
    .trim()
    .optional()
    .or(z.literal("").transform(() => undefined)),
})

export type CreateTransactionInput = z.input<typeof createTransactionSchema>

export type CreateTransactionResult =
  | {
      ok: true
      transactionId: string
      code: string
    }
  | {
      ok: false
      error: string
    }

function normalizeDescription(value: string | undefined) {
  return value && value.length > 0 ? value : undefined
}

function normalizeDeadline(value: string | undefined) {
  if (!value) {
    return undefined
  }

  const deadline = new Date(value)

  if (Number.isNaN(deadline.getTime())) {
    throw new Error("Deadline transaksi tidak valid.")
  }

  return deadline
}

function generateCodeCandidate() {
  const date = new Date()
    .toISOString()
    .slice(2, 10)
    .replaceAll("-", "")
  const random = randomBytes(4).toString("hex").toUpperCase()

  return `RM-${date}-${random}`
}

async function generateUniqueTransactionCode(
  tx: Prisma.TransactionClient,
): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateCodeCandidate()
    const existing = await tx.transaction.findUnique({
      where: {
        code,
      },
      select: {
        id: true,
      },
    })

    if (!existing) {
      return code
    }
  }

  throw new Error("Gagal membuat kode transaksi unik.")
}

export async function createTransaction(
  input: unknown,
): Promise<CreateTransactionResult> {
  const claims = await getCurrentUserClaims()

  if (!claims) {
    return {
      ok: false,
      error: "Silakan masuk terlebih dahulu.",
    }
  }

  const parsed = createTransactionSchema.safeParse(input)

  if (!parsed.success) {
    return {
      ok: false,
      error: "Data transaksi tidak valid.",
    }
  }

  try {
    const buyerId = claims.sub

    if (parsed.data.sellerId && parsed.data.sellerId === buyerId) {
      return {
        ok: false,
        error: "Pembeli dan penjual tidak boleh sama.",
      }
    }

    const feeQuote = await calculateTransactionFee(
      parsed.data.amount,
      parsed.data.feePayer,
    )

    const transaction = await prisma.$transaction(async (tx) => {
      await tx.profile.upsert({
        where: {
          id: buyerId,
        },
        create: {
          id: buyerId,
          email:
            typeof claims.email === "string" ? claims.email : undefined,
          role: UserRole.buyer,
        },
        update: {
          email:
            typeof claims.email === "string" ? claims.email : undefined,
        },
      })

      if (parsed.data.sellerId) {
        const seller = await tx.profile.findUnique({
          where: {
            id: parsed.data.sellerId,
          },
          select: {
            id: true,
          },
        })

        if (!seller) {
          throw new Error("Profil penjual tidak ditemukan.")
        }
      }

      const code = await generateUniqueTransactionCode(tx)
      const status = parsed.data.sellerId
        ? TransactionStatus.pending_seller_acceptance
        : TransactionStatus.draft

      const created = await tx.transaction.create({
        data: {
          code,
          buyerId,
          sellerId: parsed.data.sellerId,
          title: parsed.data.title,
          description: normalizeDescription(parsed.data.description),
          amount: feeQuote.amount,
          feeAmount: feeQuote.feeAmount,
          totalAmount: feeQuote.totalAmount,
          feePayer: feeQuote.feePayer,
          status,
          deadlineAt: normalizeDeadline(parsed.data.deadlineAt),
          events: {
            create: {
              actorId: buyerId,
              eventType: "transaction.created",
              metadata: {
                amount: feeQuote.amount.toString(),
                feeAmount: feeQuote.feeAmount.toString(),
                buyerFeeAmount: feeQuote.buyerFeeAmount.toString(),
                sellerFeeAmount: feeQuote.sellerFeeAmount.toString(),
                totalAmount: feeQuote.totalAmount.toString(),
                sellerReceivableAmount:
                  feeQuote.sellerReceivableAmount.toString(),
                feePayer: feeQuote.feePayer,
                status,
              },
            },
          },
        },
        select: {
          id: true,
          code: true,
        },
      })

      return created
    })

    revalidatePath("/transactions")
    revalidatePath("/dashboard")

    return {
      ok: true,
      transactionId: transaction.id,
      code: transaction.code,
    }
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Gagal membuat transaksi.",
    }
  }
}

export async function createTransactionFormAction(formData: FormData) {
  const result = await createTransaction({
    title: formData.get("title"),
    description: formData.get("description"),
    amount: formData.get("amount"),
    sellerId: formData.get("sellerId"),
    feePayer: formData.get("feePayer") ?? FeePayer.buyer,
    deadlineAt: formData.get("deadlineAt"),
  })

  if (!result.ok) {
    redirect(`/transactions/new?error=${encodeURIComponent(result.error)}`)
  }

  redirect(`/transactions/${result.transactionId}`)
}
