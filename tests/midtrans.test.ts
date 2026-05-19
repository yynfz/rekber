import assert from "node:assert/strict"
import test from "node:test"

import {
  classifyMidtransPayment,
  createMidtransSignature,
  hasMidtransStateChanged,
  isMidtransAmountMatched,
  mapMidtransStatusToPaymentStatus,
  parseMidtransGrossAmount,
  verifyMidtransSignature,
} from "../lib/payments/midtrans"
import {
  PaymentStatus,
  TransactionStatus,
} from "../prisma/generated/client/client"

test("verifies Midtrans signature key", () => {
  const serverKey = "SB-Mid-server-secret"
  const signature = createMidtransSignature({
    orderId: "RM-260519-ABCD",
    statusCode: "200",
    grossAmount: "150000.00",
    serverKey,
  })

  assert.equal(
    verifyMidtransSignature(
      {
        order_id: "RM-260519-ABCD",
        status_code: "200",
        gross_amount: "150000.00",
        signature_key: signature,
      },
      serverKey,
    ),
    true,
  )
  assert.equal(
    verifyMidtransSignature(
      {
        order_id: "RM-260519-ABCD",
        status_code: "200",
        gross_amount: "150001.00",
        signature_key: signature,
      },
      serverKey,
    ),
    false,
  )
})

test("maps Midtrans statuses to payment statuses", () => {
  assert.equal(
    mapMidtransStatusToPaymentStatus({ transactionStatus: "pending" }),
    PaymentStatus.pending,
  )
  assert.equal(
    mapMidtransStatusToPaymentStatus({ transactionStatus: "settlement" }),
    PaymentStatus.confirmed,
  )
  assert.equal(
    mapMidtransStatusToPaymentStatus({
      transactionStatus: "capture",
      fraudStatus: "accept",
    }),
    PaymentStatus.confirmed,
  )
  assert.equal(
    mapMidtransStatusToPaymentStatus({
      transactionStatus: "capture",
      fraudStatus: "challenge",
    }),
    PaymentStatus.pending,
  )

  for (const transactionStatus of ["deny", "cancel", "expire", "failure"]) {
    assert.equal(
      mapMidtransStatusToPaymentStatus({ transactionStatus }),
      PaymentStatus.rejected,
    )
  }
})

test("classifies Midtrans statuses into transaction transitions", () => {
  assert.deepEqual(
    classifyMidtransPayment({ transactionStatus: "settlement" }),
    {
      paymentStatus: PaymentStatus.confirmed,
      transactionStatus: TransactionStatus.funded,
      eventType: "midtrans_payment_confirmed",
      isPaid: true,
      isTerminalFailure: false,
    },
  )
  assert.deepEqual(
    classifyMidtransPayment({ transactionStatus: "expire" }),
    {
      paymentStatus: PaymentStatus.rejected,
      transactionStatus: TransactionStatus.pending_payment,
      eventType: "midtrans_payment_rejected",
      isPaid: false,
      isTerminalFailure: true,
    },
  )
})

test("parses Midtrans gross amount and detects mismatches", () => {
  assert.equal(parseMidtransGrossAmount("150000.00"), 150_000n)
  assert.equal(parseMidtransGrossAmount("150000"), 150_000n)
  assert.equal(parseMidtransGrossAmount(150_000), 150_000n)
  assert.equal(parseMidtransGrossAmount("150000.50"), null)

  assert.equal(
    isMidtransAmountMatched({
      grossAmount: "150000.00",
      expectedAmount: 150_000n,
    }),
    true,
  )
  assert.equal(
    isMidtransAmountMatched({
      grossAmount: "149000.00",
      expectedAmount: 150_000n,
    }),
    false,
  )
})

test("detects duplicate webhook state without a new status-change event", () => {
  assert.equal(
    hasMidtransStateChanged({
      previousPaymentStatus: PaymentStatus.confirmed,
      previousTransactionStatus: TransactionStatus.funded,
      nextPaymentStatus: PaymentStatus.confirmed,
      nextTransactionStatus: TransactionStatus.funded,
    }),
    false,
  )
  assert.equal(
    hasMidtransStateChanged({
      previousPaymentStatus: PaymentStatus.pending,
      previousTransactionStatus: TransactionStatus.payment_review,
      nextPaymentStatus: PaymentStatus.confirmed,
      nextTransactionStatus: TransactionStatus.funded,
    }),
    true,
  )
})
