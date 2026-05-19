import { NextResponse, type NextRequest } from "next/server"

import { createTransactionEvent } from "@/lib/audit"
import {
  classifyMidtransPayment,
  getMidtransConfig,
  hasMidtransStateChanged,
  parseMidtransGrossAmount,
  verifyMidtransSignature,
  type MidtransNotification,
} from "@/lib/payments/midtrans"
import { prisma } from "@/lib/prisma"
import {
  PaymentStatus,
  type Prisma,
  TransactionStatus,
} from "@/prisma/generated/client/client"

export const runtime = "nodejs"

function getString(value: unknown) {
  return typeof value === "string" ? value : null
}

function parseMidtransDate(value: unknown) {
  if (typeof value !== "string" || value.trim().length === 0) {
    return null
  }

  const isoCandidate = value.includes("T")
    ? value
    : `${value.replace(" ", "T")}+07:00`
  const date = new Date(isoCandidate)

  return Number.isNaN(date.getTime()) ? null : date
}

function toJsonObject(value: MidtransNotification) {
  return value as Prisma.InputJsonValue
}

async function readNotification(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as unknown

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return null
  }

  return body as MidtransNotification
}

export async function POST(request: NextRequest) {
  const notification = await readNotification(request)

  if (!notification) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 })
  }

  const config = getMidtransConfig()

  if (!verifyMidtransSignature(notification, config.serverKey)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 })
  }

  const orderId = getString(notification.order_id)
  const grossAmount = parseMidtransGrossAmount(notification.gross_amount)

  if (!orderId || grossAmount === null) {
    return NextResponse.json(
      { error: "Invalid Midtrans notification." },
      { status: 400 },
    )
  }

  const payment = await prisma.payment.findUnique({
    where: {
      midtransOrderId: orderId,
    },
    include: {
      transaction: {
        select: {
          id: true,
          status: true,
        },
      },
    },
  })

  if (!payment) {
    return NextResponse.json({ error: "Payment not found." }, { status: 404 })
  }

  const midtransStatus = getString(notification.transaction_status)
  const midtransFraudStatus = getString(notification.fraud_status)
  const paidAt =
    parseMidtransDate(notification.settlement_time) ??
    parseMidtransDate(notification.transaction_time) ??
    new Date()
  const commonPaymentData = {
    providerReference:
      getString(notification.transaction_id) ?? payment.providerReference,
    method: getString(notification.payment_type) ?? payment.method,
    midtransStatus,
    midtransFraudStatus,
    rawNotification: toJsonObject(notification),
  }

  if (grossAmount !== payment.amount) {
    await prisma.$transaction(async (tx) => {
      const nextPaymentStatus =
        payment.status === PaymentStatus.confirmed
          ? payment.status
          : PaymentStatus.rejected
      const nextTransactionStatus =
        payment.status === PaymentStatus.confirmed
          ? payment.transaction.status
          : TransactionStatus.pending_payment
      const changed = hasMidtransStateChanged({
        previousPaymentStatus: payment.status,
        previousTransactionStatus: payment.transaction.status,
        nextPaymentStatus,
        nextTransactionStatus,
      })

      await tx.payment.update({
        where: {
          id: payment.id,
        },
        data: {
          ...commonPaymentData,
          status: nextPaymentStatus,
        },
      })

      if (payment.transaction.status !== nextTransactionStatus) {
        await tx.transaction.update({
          where: {
            id: payment.transactionId,
          },
          data: {
            status: nextTransactionStatus,
          },
        })
      }

      if (changed) {
        await createTransactionEvent(tx, {
          transactionId: payment.transactionId,
          eventType: "midtrans_amount_mismatch",
          metadata: {
            paymentId: payment.id,
            midtransOrderId: orderId,
            expectedAmount: payment.amount.toString(),
            receivedAmount: grossAmount.toString(),
            previousPaymentStatus: payment.status,
            paymentStatus: nextPaymentStatus,
            previousStatus: payment.transaction.status,
            status: nextTransactionStatus,
          },
        })
      }
    })

    return NextResponse.json({ ok: true })
  }

  const classification = classifyMidtransPayment({
    transactionStatus: notification.transaction_status,
    fraudStatus: notification.fraud_status,
  })
  const nextClassification =
    payment.status === PaymentStatus.confirmed &&
    classification.paymentStatus !== PaymentStatus.confirmed
      ? {
          ...classification,
          paymentStatus: PaymentStatus.confirmed,
          transactionStatus: payment.transaction.status,
          eventType: null,
          isPaid: true,
          isTerminalFailure: false,
        }
      : classification
  const changed = hasMidtransStateChanged({
    previousPaymentStatus: payment.status,
    previousTransactionStatus: payment.transaction.status,
    nextPaymentStatus: nextClassification.paymentStatus,
    nextTransactionStatus: nextClassification.transactionStatus,
  })

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: {
        id: payment.id,
      },
      data: {
        ...commonPaymentData,
        status: nextClassification.paymentStatus,
        confirmedAt: nextClassification.isPaid
          ? (payment.confirmedAt ?? paidAt)
          : payment.confirmedAt,
        paidAt: nextClassification.isPaid
          ? (payment.paidAt ?? paidAt)
          : payment.paidAt,
      },
    })

    if (payment.transaction.status !== nextClassification.transactionStatus) {
      await tx.transaction.update({
        where: {
          id: payment.transactionId,
        },
        data: {
          status: nextClassification.transactionStatus,
        },
      })
    }

    if (changed && nextClassification.eventType) {
      await createTransactionEvent(tx, {
        transactionId: payment.transactionId,
        eventType: nextClassification.eventType,
        metadata: {
          paymentId: payment.id,
          midtransOrderId: orderId,
          midtransStatus,
          midtransFraudStatus,
          previousPaymentStatus: payment.status,
          paymentStatus: nextClassification.paymentStatus,
          previousStatus: payment.transaction.status,
          status: nextClassification.transactionStatus,
        },
      })
    }
  })

  return NextResponse.json({ ok: true })
}
