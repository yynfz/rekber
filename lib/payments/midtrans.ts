import { createHash } from "node:crypto"

import {
  PaymentStatus,
  TransactionStatus,
} from "@/prisma/generated/client/client"

const SNAP_TRANSACTION_URLS = {
  sandbox: "https://app.sandbox.midtrans.com/snap/v1/transactions",
  production: "https://app.midtrans.com/snap/v1/transactions",
} as const

const SNAP_JS_URLS = {
  sandbox: "https://app.sandbox.midtrans.com/snap/snap.js",
  production: "https://app.midtrans.com/snap/snap.js",
} as const

export type MidtransEnvironment = "sandbox" | "production"

export type MidtransConfig = {
  environment: MidtransEnvironment
  serverKey: string
  clientKey: string
  snapTransactionUrl: string
  snapJsUrl: string
}

export type CreateMidtransSnapTransactionInput = {
  orderId: string
  grossAmount: bigint
  transactionTitle: string
  customer?: {
    firstName?: string | null
    email?: string | null
    phone?: string | null
  }
}

export type MidtransSnapTransactionResult = {
  token: string
  redirectUrl: string
}

export type MidtransNotification = {
  order_id?: unknown
  status_code?: unknown
  gross_amount?: unknown
  signature_key?: unknown
  transaction_status?: unknown
  fraud_status?: unknown
  transaction_id?: unknown
  payment_type?: unknown
  settlement_time?: unknown
  transaction_time?: unknown
}

export type MidtransPaymentClassification = {
  paymentStatus: PaymentStatus
  transactionStatus: TransactionStatus
  eventType: string | null
  isPaid: boolean
  isTerminalFailure: boolean
}

function readRequiredEnv(name: string) {
  const value = process.env[name]?.trim()

  if (!value) {
    throw new Error(`${name} is required for Midtrans payments.`)
  }

  return value
}

export function getMidtransConfig(): MidtransConfig {
  const environment =
    process.env.MIDTRANS_IS_PRODUCTION === "true" ? "production" : "sandbox"

  return {
    environment,
    serverKey: readRequiredEnv("MIDTRANS_SERVER_KEY"),
    clientKey: readRequiredEnv("NEXT_PUBLIC_MIDTRANS_CLIENT_KEY"),
    snapTransactionUrl: SNAP_TRANSACTION_URLS[environment],
    snapJsUrl: SNAP_JS_URLS[environment],
  }
}

export function createMidtransAuthHeader(serverKey: string) {
  return `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`
}

function toSafeNumber(value: bigint) {
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Payment amount is too large.")
  }

  return Number(value)
}

function normalizeCustomerName(value: string | null | undefined) {
  const normalized = value?.trim()

  return normalized || "Pembeli Rekber Mufakat"
}

export async function createMidtransSnapTransaction(
  input: CreateMidtransSnapTransactionInput,
): Promise<MidtransSnapTransactionResult> {
  const config = getMidtransConfig()
  const payload = {
    transaction_details: {
      order_id: input.orderId,
      gross_amount: toSafeNumber(input.grossAmount),
    },
    item_details: [
      {
        id: input.orderId,
        price: toSafeNumber(input.grossAmount),
        quantity: 1,
        name: input.transactionTitle.slice(0, 50),
      },
    ],
    customer_details: {
      first_name: normalizeCustomerName(input.customer?.firstName),
      email: input.customer?.email ?? undefined,
      phone: input.customer?.phone ?? undefined,
    },
  }

  const response = await fetch(config.snapTransactionUrl, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: createMidtransAuthHeader(config.serverKey),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  })
  const data = (await response.json().catch(() => null)) as
    | { token?: unknown; redirect_url?: unknown; error_messages?: unknown }
    | null

  if (
    !response.ok ||
    typeof data?.token !== "string" ||
    typeof data.redirect_url !== "string"
  ) {
    const message = Array.isArray(data?.error_messages)
      ? data.error_messages.join(" ")
      : "Failed to create Midtrans Snap transaction."

    throw new Error(message)
  }

  return {
    token: data.token,
    redirectUrl: data.redirect_url,
  }
}

export function createMidtransSignature({
  orderId,
  statusCode,
  grossAmount,
  serverKey,
}: {
  orderId: string
  statusCode: string
  grossAmount: string
  serverKey: string
}) {
  return createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex")
}

export function verifyMidtransSignature(
  notification: MidtransNotification,
  serverKey = getMidtransConfig().serverKey,
) {
  if (
    typeof notification.order_id !== "string" ||
    typeof notification.status_code !== "string" ||
    typeof notification.gross_amount !== "string" ||
    typeof notification.signature_key !== "string"
  ) {
    return false
  }

  const expected = createMidtransSignature({
    orderId: notification.order_id,
    statusCode: notification.status_code,
    grossAmount: notification.gross_amount,
    serverKey,
  })

  return expected === notification.signature_key
}

export function parseMidtransGrossAmount(value: unknown): bigint | null {
  if (typeof value === "number") {
    return Number.isInteger(value) && value >= 0 ? BigInt(value) : null
  }

  if (typeof value !== "string") {
    return null
  }

  const trimmed = value.trim()
  const [whole, fraction = ""] = trimmed.split(".")

  if (!/^\d+$/.test(whole) || !/^\d*$/.test(fraction)) {
    return null
  }

  if (fraction.length > 0 && !/^0+$/.test(fraction)) {
    return null
  }

  return BigInt(whole)
}

export function isMidtransAmountMatched({
  grossAmount,
  expectedAmount,
}: {
  grossAmount: unknown
  expectedAmount: bigint
}) {
  return parseMidtransGrossAmount(grossAmount) === expectedAmount
}

function normalizeStatus(value: unknown) {
  return typeof value === "string" ? value.toLowerCase() : ""
}

function hasAcceptedFraudStatus(fraudStatus: string) {
  return fraudStatus === "" || fraudStatus === "accept"
}

export function mapMidtransStatusToPaymentStatus({
  transactionStatus,
  fraudStatus,
}: {
  transactionStatus: unknown
  fraudStatus?: unknown
}) {
  const status = normalizeStatus(transactionStatus)
  const fraud = normalizeStatus(fraudStatus)

  if (
    (status === "settlement" || status === "capture") &&
    hasAcceptedFraudStatus(fraud)
  ) {
    return PaymentStatus.confirmed
  }

  if (
    status === "deny" ||
    status === "cancel" ||
    status === "expire" ||
    status === "failure" ||
    fraud === "deny"
  ) {
    return PaymentStatus.rejected
  }

  return PaymentStatus.pending
}

export function classifyMidtransPayment({
  transactionStatus,
  fraudStatus,
}: {
  transactionStatus: unknown
  fraudStatus?: unknown
}): MidtransPaymentClassification {
  const paymentStatus = mapMidtransStatusToPaymentStatus({
    transactionStatus,
    fraudStatus,
  })

  if (paymentStatus === PaymentStatus.confirmed) {
    return {
      paymentStatus,
      transactionStatus: TransactionStatus.funded,
      eventType: "midtrans_payment_confirmed",
      isPaid: true,
      isTerminalFailure: false,
    }
  }

  if (paymentStatus === PaymentStatus.rejected) {
    return {
      paymentStatus,
      transactionStatus: TransactionStatus.pending_payment,
      eventType: "midtrans_payment_rejected",
      isPaid: false,
      isTerminalFailure: true,
    }
  }

  return {
    paymentStatus,
    transactionStatus: TransactionStatus.payment_review,
    eventType: null,
    isPaid: false,
    isTerminalFailure: false,
  }
}

export function hasMidtransStateChanged({
  previousPaymentStatus,
  previousTransactionStatus,
  nextPaymentStatus,
  nextTransactionStatus,
}: {
  previousPaymentStatus: PaymentStatus
  previousTransactionStatus: TransactionStatus
  nextPaymentStatus: PaymentStatus
  nextTransactionStatus: TransactionStatus
}) {
  return (
    previousPaymentStatus !== nextPaymentStatus ||
    previousTransactionStatus !== nextTransactionStatus
  )
}
