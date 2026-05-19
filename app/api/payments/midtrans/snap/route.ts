import { randomBytes } from "node:crypto"

import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { createTransactionEvent } from "@/lib/audit"
import { getCurrentUserClaims } from "@/lib/auth"
import {
  createMidtransSnapTransaction,
  getMidtransConfig,
} from "@/lib/payments/midtrans"
import { prisma } from "@/lib/prisma"
import {
  PaymentStatus,
  TransactionStatus,
} from "@/prisma/generated/client/client"

export const runtime = "nodejs"

const snapRequestSchema = z.object({
  transactionId: z.string().uuid(),
})

function generateMidtransOrderId(transactionCode: string) {
  return `${transactionCode}-${Date.now()}-${randomBytes(4).toString("hex")}`
}

export async function POST(request: NextRequest) {
  const claims = await getCurrentUserClaims()

  if (!claims) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const parsed = snapRequestSchema.safeParse(await request.json().catch(() => null))

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid transaction." }, { status: 400 })
  }

  const transaction = await prisma.transaction.findFirst({
    where: {
      id: parsed.data.transactionId,
      buyerId: claims.sub,
      status: {
        in: [
          TransactionStatus.pending_payment,
          TransactionStatus.payment_review,
        ],
      },
    },
    include: {
      buyer: {
        select: {
          fullName: true,
          email: true,
          phone: true,
        },
      },
      payments: {
        where: {
          provider: "midtrans",
          status: PaymentStatus.pending,
          midtransSnapToken: {
            not: null,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
      },
    },
  })

  if (!transaction) {
    return NextResponse.json(
      { error: "Transaction is not payable." },
      { status: 404 },
    )
  }

  const config = getMidtransConfig()
  const reusablePayment = transaction.payments[0]

  if (
    transaction.status === TransactionStatus.payment_review &&
    reusablePayment?.midtransSnapToken
  ) {
    return NextResponse.json({
      snapToken: reusablePayment.midtransSnapToken,
      redirectUrl: reusablePayment.midtransRedirectUrl,
      snapJsUrl: config.snapJsUrl,
    })
  }

  if (transaction.status !== TransactionStatus.pending_payment) {
    return NextResponse.json(
      { error: "Payment is already being reviewed." },
      { status: 409 },
    )
  }

  const orderId = generateMidtransOrderId(transaction.code)
  const snap = await createMidtransSnapTransaction({
    orderId,
    grossAmount: transaction.totalAmount,
    transactionTitle: transaction.title,
    customer: {
      firstName: transaction.buyer?.fullName,
      email: transaction.buyer?.email ?? (claims.email as string | undefined),
      phone: transaction.buyer?.phone,
    },
  })

  await prisma.$transaction(async (tx) => {
    const payableTransaction = await tx.transaction.findFirst({
      where: {
        id: transaction.id,
        buyerId: claims.sub,
        status: TransactionStatus.pending_payment,
      },
      select: {
        id: true,
        status: true,
        totalAmount: true,
      },
    })

    if (!payableTransaction) {
      throw new Error("Transaction is no longer payable.")
    }

    const payment = await tx.payment.create({
      data: {
        transactionId: payableTransaction.id,
        payerId: claims.sub,
        amount: payableTransaction.totalAmount,
        method: "snap",
        provider: "midtrans",
        status: PaymentStatus.pending,
        midtransOrderId: orderId,
        midtransSnapToken: snap.token,
        midtransRedirectUrl: snap.redirectUrl,
      },
      select: {
        id: true,
      },
    })

    await tx.transaction.update({
      where: {
        id: payableTransaction.id,
      },
      data: {
        status: TransactionStatus.payment_review,
      },
    })

    await createTransactionEvent(tx, {
      transactionId: payableTransaction.id,
      actorId: claims.sub,
      eventType: "midtrans_snap_created",
      metadata: {
        paymentId: payment.id,
        midtransOrderId: orderId,
        amount: payableTransaction.totalAmount.toString(),
        previousStatus: payableTransaction.status,
        status: TransactionStatus.payment_review,
      },
    })
  })

  return NextResponse.json({
    snapToken: snap.token,
    redirectUrl: snap.redirectUrl,
    snapJsUrl: config.snapJsUrl,
  })
}
