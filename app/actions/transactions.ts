"use server"

import { randomBytes } from "node:crypto"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { getCurrentUserClaims } from "@/lib/auth"
import { FEE_PAYERS, parseRupiahAmount } from "@/lib/fee-core"
import { calculateTransactionFee } from "@/lib/fee"
import { prisma } from "@/lib/prisma"
import { isValidUsername, normalizeUsername } from "@/lib/username"
import {
  type Prisma,
  TransactionStatus,
  UserRole,
} from "@/prisma/generated/client/client"

const sellerIdentifierSchema = z
  .string()
  .trim()
  .transform((value) => {
    if (!value) {
      return undefined
    }

    return z.string().email().safeParse(value).success
      ? value.toLowerCase()
      : normalizeUsername(value)
  })
  .optional()
  .or(z.literal("").transform(() => undefined))
  .refine(
    (value) => {
      if (!value) {
        return true
      }

      return (
        z.string().email().safeParse(value).success || isValidUsername(value)
      )
    },
    {
      message: "Penjual (seller) harus berupa email atau username valid.",
    },
  )

const rupiahAmountSchema = z.preprocess(
  (value) => parseRupiahAmount(value) ?? undefined,
  z.bigint({
    error: "Nominal transaksi wajib diisi.",
  }),
)

const createTransactionSchema = z.object({
  mode: z.enum(["buyer", "seller"]).default("buyer"),
  title: z
    .string()
    .trim()
    .min(3, "Item Barang/Jasa minimal 3 karakter.")
    .max(160, "Item Barang/Jasa maksimal 160 karakter."),
  description: z
    .string()
    .trim()
    .max(2000, "Deskripsi maksimal 2000 karakter.")
    .optional(),
  amount: rupiahAmountSchema,
  sellerIdentifier: sellerIdentifierSchema,
  feePayer: z.enum(FEE_PAYERS).default("buyer"),
  deadlineAt: z
    .string()
    .trim()
    .optional()
    .or(z.literal("").transform(() => undefined)),
})

const transactionIdSchema = z.string().uuid()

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

function formatValidationError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Data transaksi tidak valid."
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

async function resolveSellerId(
  tx: Prisma.TransactionClient,
  sellerIdentifier: string | undefined,
) {
  if (!sellerIdentifier) {
    return undefined
  }

  const seller = z.string().email().safeParse(sellerIdentifier).success
    ? await tx.profile.findFirst({
        where: {
          email: {
            equals: sellerIdentifier,
            mode: "insensitive",
          },
        },
        select: {
          id: true,
        },
      })
    : await tx.profile.findUnique({
        where: {
          username: sellerIdentifier,
        },
        select: {
          id: true,
        },
      })

  if (!seller) {
    throw new Error("Profil penjual (seller) tidak ditemukan.")
  }

  return seller.id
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
      error: formatValidationError(parsed.error),
    }
  }

  try {
    const buyerId = claims.sub

    const feeQuote = await calculateTransactionFee(
      parsed.data.amount,
      parsed.data.feePayer,
    )
    const email = typeof claims.email === "string" ? claims.email : undefined

    const transaction = await prisma.$transaction(async (tx) => {
      const currentProfile = await tx.profile.upsert({
        where: {
          id: buyerId,
        },
        create: {
          id: buyerId,
          email,
          role: UserRole.buyer,
        },
        update: {
          email,
        },
        select: {
          id: true,
          role: true,
        },
      })

      const isSellerInvoice = parsed.data.mode === "seller"

      if (
        isSellerInvoice &&
        currentProfile.role !== UserRole.buyer_seller &&
        currentProfile.role !== UserRole.admin &&
        currentProfile.role !== UserRole.super_admin
      ) {
        throw new Error(
          "Ajukan role buyer & seller terlebih dahulu melalui Pengaturan.",
        )
      }

      const sellerId = isSellerInvoice
        ? currentProfile.id
        : await resolveSellerId(tx, parsed.data.sellerIdentifier)

      if (!isSellerInvoice && sellerId && sellerId === buyerId) {
        throw new Error("Pembeli (buyer) dan penjual (seller) tidak boleh sama.")
      }

      const code = await generateUniqueTransactionCode(tx)
      const status = sellerId && !isSellerInvoice
        ? TransactionStatus.pending_seller_acceptance
        : TransactionStatus.draft

      const created = await tx.transaction.create({
        data: {
          code,
          buyerId: isSellerInvoice ? undefined : buyerId,
          sellerId,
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
              eventType: "transaction_created",
              metadata: {
                code,
                amount: feeQuote.amount.toString(),
                feeAmount: feeQuote.feeAmount.toString(),
                buyerFeeAmount: feeQuote.buyerFeeAmount.toString(),
                sellerFeeAmount: feeQuote.sellerFeeAmount.toString(),
                totalAmount: feeQuote.totalAmount.toString(),
                sellerReceivableAmount:
                  feeQuote.sellerReceivableAmount.toString(),
                feePayer: feeQuote.feePayer,
                mode: parsed.data.mode,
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
  const mode = formData.get("mode") ?? "buyer"
  const result = await createTransaction({
    mode,
    title: formData.get("title"),
    description: formData.get("description"),
    amount: formData.get("amount"),
    sellerIdentifier: formData.get("sellerIdentifier"),
    feePayer: formData.get("feePayer") ?? "buyer",
    deadlineAt: formData.get("deadlineAt"),
  })

  if (!result.ok) {
    redirect(
      `/transactions/new?mode=${encodeURIComponent(String(mode))}&error=${encodeURIComponent(result.error)}`,
    )
  }

  redirect(`/transactions/${result.transactionId}`)
}

export async function acceptSellerTransactionFormAction(formData: FormData) {
  const claims = await getCurrentUserClaims()
  const parsedTransactionId = transactionIdSchema.safeParse(
    formData.get("transactionId"),
  )

  if (!claims) {
    redirect("/login")
  }

  if (!parsedTransactionId.success) {
    redirect("/transactions")
  }

  const transactionId = parsedTransactionId.data

  const updated = await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.findFirst({
      where: {
        id: transactionId,
        sellerId: claims.sub,
        status: TransactionStatus.pending_seller_acceptance,
      },
      select: {
        id: true,
      },
    })

    if (!transaction) {
      return null
    }

    return tx.transaction.update({
      where: {
        id: transaction.id,
      },
      data: {
        status: TransactionStatus.pending_payment,
        events: {
          create: {
            actorId: claims.sub,
            eventType: "seller_accepted_transaction",
            metadata: {
              previousStatus: TransactionStatus.pending_seller_acceptance,
              status: TransactionStatus.pending_payment,
            },
          },
        },
      },
      select: {
        id: true,
      },
    })
  })

  revalidatePath("/transactions")
  revalidatePath(`/transactions/${transactionId}`)
  revalidatePath("/dashboard")

  if (!updated) {
    redirect(`/transactions/${transactionId}`)
  }

  redirect(`/transactions/${transactionId}`)
}
