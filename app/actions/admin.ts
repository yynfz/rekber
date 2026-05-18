"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { requireAdmin } from "@/lib/admin"
import { createTransactionEvent } from "@/lib/audit"
import { prisma } from "@/lib/prisma"
import {
  DisputeStatus,
  PaymentStatus,
  TransactionStatus,
  UserRole,
} from "@/prisma/generated/client/client"

const approveSellerSchema = z.object({
  profileId: z.string().uuid(),
})
const paymentReviewSchema = z.object({
  paymentId: z.string().uuid(),
})
const rejectPaymentSchema = paymentReviewSchema.extend({
  reason: z
    .string()
    .trim()
    .min(3, "Alasan penolakan minimal 3 karakter.")
    .max(500, "Alasan penolakan maksimal 500 karakter."),
})
const disputeSchema = z.object({
  disputeId: z.string().uuid(),
})

export async function approveBuyerSellerClaim(formData: FormData) {
  await requireAdmin()

  const parsed = approveSellerSchema.safeParse({
    profileId: formData.get("profileId"),
  })

  if (!parsed.success) {
    redirect("/admin?error=invalid-profile")
  }

  await prisma.profile.updateMany({
    where: {
      id: parsed.data.profileId,
      role: UserRole.buyer_seller,
      isVerified: false,
    },
    data: {
      isVerified: true,
    },
  })

  revalidatePath("/admin")
  revalidatePath("/settings")
  redirect("/admin?success=buyer_seller_approved")
}

export async function confirmPaymentReviewAction(formData: FormData) {
  const claims = await requireAdmin()
  const parsed = paymentReviewSchema.safeParse({
    paymentId: formData.get("paymentId"),
  })

  if (!parsed.success) {
    redirect("/admin/payments?error=invalid-payment")
  }

  const updated = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findFirst({
      where: {
        id: parsed.data.paymentId,
        status: PaymentStatus.review,
        transaction: {
          status: TransactionStatus.payment_review,
        },
      },
      select: {
        id: true,
        transactionId: true,
        status: true,
        transaction: {
          select: {
            status: true,
          },
        },
      },
    })

    if (!payment) {
      return null
    }

    await tx.payment.update({
      where: {
        id: payment.id,
      },
      data: {
        status: PaymentStatus.confirmed,
        confirmedBy: claims.sub,
        confirmedAt: new Date(),
      },
    })

    await tx.transaction.update({
      where: {
        id: payment.transactionId,
      },
      data: {
        status: TransactionStatus.funded,
      },
    })

    await createTransactionEvent(tx, {
      transactionId: payment.transactionId,
      actorId: claims.sub,
      eventType: "payment_confirmed",
      metadata: {
        paymentId: payment.id,
        previousPaymentStatus: payment.status,
        paymentStatus: PaymentStatus.confirmed,
        previousStatus: payment.transaction.status,
        status: TransactionStatus.funded,
      },
    })

    return payment.transactionId
  })

  revalidatePath("/admin")
  revalidatePath("/admin/payments")
  revalidatePath("/dashboard")

  if (!updated) {
    redirect("/admin/payments?error=payment-not-reviewable")
  }

  revalidatePath(`/transactions/${updated}`)
  redirect("/admin/payments?success=payment_confirmed")
}

export async function rejectPaymentReviewAction(formData: FormData) {
  const claims = await requireAdmin()
  const parsed = rejectPaymentSchema.safeParse({
    paymentId: formData.get("paymentId"),
    reason: formData.get("reason"),
  })

  if (!parsed.success) {
    redirect("/admin/payments?error=invalid-rejection")
  }

  const updated = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findFirst({
      where: {
        id: parsed.data.paymentId,
        status: PaymentStatus.review,
        transaction: {
          status: TransactionStatus.payment_review,
        },
      },
      select: {
        id: true,
        transactionId: true,
        status: true,
        transaction: {
          select: {
            status: true,
          },
        },
      },
    })

    if (!payment) {
      return null
    }

    await tx.payment.update({
      where: {
        id: payment.id,
      },
      data: {
        status: PaymentStatus.rejected,
      },
    })

    await tx.transaction.update({
      where: {
        id: payment.transactionId,
      },
      data: {
        status: TransactionStatus.pending_payment,
      },
    })

    await createTransactionEvent(tx, {
      transactionId: payment.transactionId,
      actorId: claims.sub,
      eventType: "payment_rejected",
      metadata: {
        paymentId: payment.id,
        previousPaymentStatus: payment.status,
        paymentStatus: PaymentStatus.rejected,
        previousStatus: payment.transaction.status,
        status: TransactionStatus.pending_payment,
        reason: parsed.data.reason,
      },
    })

    return payment.transactionId
  })

  revalidatePath("/admin")
  revalidatePath("/admin/payments")
  revalidatePath("/dashboard")

  if (!updated) {
    redirect("/admin/payments?error=payment-not-reviewable")
  }

  revalidatePath(`/transactions/${updated}`)
  redirect("/admin/payments?success=payment_rejected")
}

export async function markDisputeUnderReviewAction(formData: FormData) {
  const claims = await requireAdmin()
  const parsed = disputeSchema.safeParse({
    disputeId: formData.get("disputeId"),
  })

  if (!parsed.success) {
    redirect("/admin/disputes?error=invalid-dispute")
  }

  const updated = await prisma.$transaction(async (tx) => {
    const dispute = await tx.dispute.findFirst({
      where: {
        id: parsed.data.disputeId,
        status: DisputeStatus.open,
      },
      select: {
        id: true,
        transactionId: true,
        status: true,
      },
    })

    if (!dispute) {
      return null
    }

    await tx.dispute.update({
      where: {
        id: dispute.id,
      },
      data: {
        status: DisputeStatus.under_review,
      },
    })

    await createTransactionEvent(tx, {
      transactionId: dispute.transactionId,
      actorId: claims.sub,
      eventType: "dispute_under_review",
      metadata: {
        disputeId: dispute.id,
        previousDisputeStatus: dispute.status,
        disputeStatus: DisputeStatus.under_review,
      },
    })

    return dispute
  })

  revalidatePath("/admin")
  revalidatePath("/admin/disputes")
  revalidatePath("/dashboard")

  if (!updated) {
    redirect("/admin/disputes?error=dispute-not-open")
  }

  revalidatePath(`/admin/disputes/${updated.id}`)
  revalidatePath(`/transactions/${updated.transactionId}`)
  redirect(`/admin/disputes/${updated.id}?success=dispute_under_review`)
}
