"use server"

import { randomBytes } from "node:crypto"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { createTransactionEvent } from "@/lib/audit"
import { getCurrentUserClaims } from "@/lib/auth"
import { FEE_PAYERS, parseRupiahAmount } from "@/lib/fee-core"
import { calculateTransactionFee } from "@/lib/fee"
import { prisma } from "@/lib/prisma"
import { createAdminClient } from "@/lib/supabase/admin"
import { isValidUsername, normalizeUsername } from "@/lib/username"
import {
  DisputeStatus,
  PaymentStatus,
  type Prisma,
  TransactionStatus,
  UserRole,
} from "@/prisma/generated/client/client"

const sellerIdentifierSchema = z
  .preprocess(
    (value) => (value === null ? undefined : value),
    z.string().trim().optional().or(z.literal("")),
  )
  .transform((value) => {
    if (!value) {
      return undefined
    }

    return z.string().email().safeParse(value).success
      ? value.toLowerCase()
      : normalizeUsername(value)
  })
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
const rejectReasonSchema = z
  .string()
  .trim()
  .max(500, "Alasan penolakan maksimal 500 karakter.")
  .optional()
const disputeReasonSchema = z
  .string()
  .trim()
  .min(10, "Alasan sengketa minimal 10 karakter.")
  .max(1000, "Alasan sengketa maksimal 1000 karakter.")
const DISPUTABLE_STATUSES = [
  TransactionStatus.payment_review,
  TransactionStatus.funded,
  TransactionStatus.in_delivery,
  TransactionStatus.delivered,
] as const
const PAYMENT_PROOFS_BUCKET = "payment-proofs"
const MAX_PAYMENT_PROOF_SIZE = 5 * 1024 * 1024
const PAYMENT_PROOF_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
} as const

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

function redirectWithTransactionError(
  transactionId: string,
  message: string,
): never {
  redirect(
    `/transactions/${transactionId}?error=${encodeURIComponent(message)}`,
  )
}

function assertPaymentProofFile(value: FormDataEntryValue | null) {
  if (!(value instanceof File)) {
    throw new Error("Bukti pembayaran wajib diunggah.")
  }

  if (value.size <= 0) {
    throw new Error("File bukti pembayaran kosong.")
  }

  if (value.size > MAX_PAYMENT_PROOF_SIZE) {
    throw new Error("Ukuran bukti pembayaran maksimal 5 MB.")
  }

  if (!(value.type in PAYMENT_PROOF_TYPES)) {
    throw new Error("Format bukti harus JPG, PNG, WEBP, atau PDF.")
  }

  return value
}

async function ensurePaymentProofBucket() {
  const supabase = createAdminClient()
  const { data: buckets, error } = await supabase.storage.listBuckets()

  if (error) {
    throw new Error("Gagal memeriksa bucket bukti pembayaran.")
  }

  if (!buckets.some((bucket) => bucket.name === PAYMENT_PROOFS_BUCKET)) {
    const { error: createError } = await supabase.storage.createBucket(
      PAYMENT_PROOFS_BUCKET,
      {
        public: false,
        fileSizeLimit: MAX_PAYMENT_PROOF_SIZE,
        allowedMimeTypes: Object.keys(PAYMENT_PROOF_TYPES),
      },
    )

    if (createError) {
      throw new Error("Gagal membuat bucket bukti pembayaran.")
    }
  }

  return supabase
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
    sellerIdentifier: formData.get("sellerIdentifier") ?? undefined,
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
            eventType: "seller_accepted",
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

export async function rejectSellerTransactionFormAction(formData: FormData) {
  const claims = await getCurrentUserClaims()
  const parsedTransactionId = transactionIdSchema.safeParse(
    formData.get("transactionId"),
  )
  const parsedReason = rejectReasonSchema.safeParse(
    formData.get("reason")?.toString(),
  )

  if (!claims) {
    redirect("/login")
  }

  if (!parsedTransactionId.success) {
    redirect("/transactions")
  }

  const transactionId = parsedTransactionId.data

  if (!parsedReason.success) {
    redirectWithTransactionError(transactionId, formatValidationError(parsedReason.error))
  }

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
        status: TransactionStatus.cancelled,
        events: {
          create: {
            actorId: claims.sub,
            eventType: "seller_rejected",
            metadata: {
              previousStatus: TransactionStatus.pending_seller_acceptance,
              status: TransactionStatus.cancelled,
              reason: parsedReason.data ?? null,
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
    redirectWithTransactionError(
      transactionId,
      "Transaksi tidak dapat ditolak pada status saat ini.",
    )
  }

  redirect(`/transactions/${transactionId}`)
}

export async function claimSellerInvoiceFormAction(formData: FormData) {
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
  const email = typeof claims.email === "string" ? claims.email : undefined

  const updated = await prisma.$transaction(async (tx) => {
    await tx.profile.upsert({
      where: {
        id: claims.sub,
      },
      create: {
        id: claims.sub,
        email,
        role: UserRole.buyer,
      },
      update: {
        email,
      },
    })

    const transaction = await tx.transaction.findFirst({
      where: {
        id: transactionId,
        buyerId: null,
        status: TransactionStatus.draft,
        NOT: {
          sellerId: claims.sub,
        },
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
        buyerId: claims.sub,
        status: TransactionStatus.pending_payment,
        events: {
          create: {
            actorId: claims.sub,
            eventType: "invoice_claimed_by_buyer",
            metadata: {
              previousStatus: TransactionStatus.draft,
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

export async function uploadPaymentProofFormAction(formData: FormData) {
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

  try {
    const file = assertPaymentProofFile(formData.get("paymentProof"))
    const extension = PAYMENT_PROOF_TYPES[file.type as keyof typeof PAYMENT_PROOF_TYPES]
    const objectPath = `${transactionId}/${Date.now()}-${randomBytes(8).toString("hex")}.${extension}`
    const supabase = await ensurePaymentProofBucket()
    const { error: uploadError } = await supabase.storage
      .from(PAYMENT_PROOFS_BUCKET)
      .upload(objectPath, Buffer.from(await file.arrayBuffer()), {
        contentType: file.type,
        upsert: false,
      })

    if (uploadError) {
      throw new Error("Gagal mengunggah bukti pembayaran.")
    }

    const updated = await prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.findFirst({
        where: {
          id: transactionId,
          buyerId: claims.sub,
          status: TransactionStatus.pending_payment,
        },
        select: {
          id: true,
          totalAmount: true,
        },
      })

      if (!transaction) {
        return null
      }

      await tx.payment.create({
        data: {
          transactionId: transaction.id,
          payerId: claims.sub,
          amount: transaction.totalAmount,
          method: "manual_transfer",
          provider: "manual_proof",
          paymentProofUrl: `${PAYMENT_PROOFS_BUCKET}/${objectPath}`,
          status: PaymentStatus.review,
        },
      })

      return tx.transaction.update({
        where: {
          id: transaction.id,
        },
        data: {
          status: TransactionStatus.payment_review,
          events: {
            create: {
              actorId: claims.sub,
              eventType: "payment_uploaded",
              metadata: {
                previousStatus: TransactionStatus.pending_payment,
                status: TransactionStatus.payment_review,
                amount: transaction.totalAmount.toString(),
                paymentProofPath: `${PAYMENT_PROOFS_BUCKET}/${objectPath}`,
              },
            },
          },
        },
        select: {
          id: true,
        },
      })
    })

    if (!updated) {
      await supabase.storage.from(PAYMENT_PROOFS_BUCKET).remove([objectPath])
      redirectWithTransactionError(
        transactionId,
        "Bukti pembayaran hanya dapat diunggah oleh pembeli saat status menunggu pembayaran.",
      )
    }

    revalidatePath("/transactions")
    revalidatePath(`/transactions/${transactionId}`)
    revalidatePath("/dashboard")
  } catch (error) {
    redirectWithTransactionError(
      transactionId,
      error instanceof Error ? error.message : "Gagal mengunggah bukti pembayaran.",
    )
  }

  redirect(`/transactions/${transactionId}`)
}

export async function startDeliveryFormAction(formData: FormData) {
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
        status: TransactionStatus.funded,
      },
      select: {
        id: true,
        status: true,
      },
    })

    if (!transaction) {
      return null
    }

    await tx.transaction.update({
      where: {
        id: transaction.id,
      },
      data: {
        status: TransactionStatus.in_delivery,
      },
    })

    await createTransactionEvent(tx, {
      transactionId: transaction.id,
      actorId: claims.sub,
      eventType: "delivery_started",
      metadata: {
        previousStatus: transaction.status,
        status: TransactionStatus.in_delivery,
      },
    })

    return transaction.id
  })

  revalidatePath("/transactions")
  revalidatePath(`/transactions/${transactionId}`)
  revalidatePath("/dashboard")

  if (!updated) {
    redirectWithTransactionError(
      transactionId,
      "Pengiriman hanya dapat dimulai oleh seller setelah dana tertahan.",
    )
  }

  redirect(`/transactions/${transactionId}`)
}

export async function openDisputeFormAction(formData: FormData) {
  const claims = await getCurrentUserClaims()
  const parsedTransactionId = transactionIdSchema.safeParse(
    formData.get("transactionId"),
  )
  const parsedReason = disputeReasonSchema.safeParse(formData.get("reason"))

  if (!claims) {
    redirect("/login")
  }

  if (!parsedTransactionId.success) {
    redirect("/transactions")
  }

  const transactionId = parsedTransactionId.data

  if (!parsedReason.success) {
    redirectWithTransactionError(
      transactionId,
      formatValidationError(parsedReason.error),
    )
  }
  const reason = parsedReason.data

  const updated = await prisma.$transaction(async (tx) => {
    const transaction = await tx.transaction.findFirst({
      where: {
        id: transactionId,
        status: {
          in: [...DISPUTABLE_STATUSES],
        },
        OR: [
          {
            buyerId: claims.sub,
          },
          {
            sellerId: claims.sub,
          },
        ],
        disputes: {
          none: {
            status: {
              in: [DisputeStatus.open, DisputeStatus.under_review],
            },
          },
        },
      },
      select: {
        id: true,
        status: true,
      },
    })

    if (!transaction) {
      return null
    }

    const dispute = await tx.dispute.create({
      data: {
        transactionId: transaction.id,
        openedBy: claims.sub,
        reason,
        status: DisputeStatus.open,
      },
      select: {
        id: true,
      },
    })

    await tx.transaction.update({
      where: {
        id: transaction.id,
      },
      data: {
        status: TransactionStatus.disputed,
      },
    })

    await createTransactionEvent(tx, {
      transactionId: transaction.id,
      actorId: claims.sub,
      eventType: "dispute_opened",
      metadata: {
        disputeId: dispute.id,
        previousStatus: transaction.status,
        status: TransactionStatus.disputed,
        reason,
      },
    })

    return dispute
  })

  revalidatePath("/transactions")
  revalidatePath(`/transactions/${transactionId}`)
  revalidatePath("/dashboard")

  if (!updated) {
    redirectWithTransactionError(
      transactionId,
      "Sengketa tidak dapat dibuka pada status transaksi saat ini.",
    )
  }

  redirect(`/transactions/${transactionId}`)
}
