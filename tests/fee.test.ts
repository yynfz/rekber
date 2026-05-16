import assert from "node:assert/strict"
import test from "node:test"

import {
  calculateLargeTransactionFee,
  calculatePayableAmounts,
  parseRupiahAmount,
  quoteFeeFromTiers,
} from "../lib/fee-core"

test("parses formatted Rupiah amount into bigint", () => {
  assert.equal(parseRupiahAmount("Rp250.000"), 250_000n)
})

test("calculates buyer-paid MVP fee tier", () => {
  const quote = quoteFeeFromTiers(250_000n, "buyer")

  assert.equal(quote.feeAmount, 5_000n)
  assert.equal(quote.totalAmount, 255_000n)
  assert.equal(quote.sellerReceivableAmount, 250_000n)
})

test("calculates the first two low-value paid fee tiers", () => {
  const firstTier = quoteFeeFromTiers(30_000n, "buyer")
  const secondTier = quoteFeeFromTiers(30_001n, "buyer")

  assert.equal(firstTier.feeAmount, 1_000n)
  assert.equal(firstTier.totalAmount, 31_000n)
  assert.equal(secondTier.feeAmount, 2_000n)
  assert.equal(secondTier.totalAmount, 32_001n)
})

test("splits odd fees in favor of buyer payable rounding", () => {
  const quote = calculatePayableAmounts(500_000n, 7_501n, "split")

  assert.equal(quote.buyerFeeAmount, 3_751n)
  assert.equal(quote.sellerFeeAmount, 3_750n)
  assert.equal(quote.totalAmount, 503_751n)
  assert.equal(quote.sellerReceivableAmount, 496_250n)
})

test("uses large transaction fallback at 0.2 percent capped at Rp500.000", () => {
  assert.equal(calculateLargeTransactionFee(120_000_000n), 240_000n)
  assert.equal(calculateLargeTransactionFee(300_000_000n), 500_000n)

  const quote = quoteFeeFromTiers(300_000_000n, "seller")

  assert.equal(quote.feeAmount, 500_000n)
  assert.equal(quote.totalAmount, 300_000_000n)
  assert.equal(quote.sellerReceivableAmount, 299_500_000n)
})

test("rejects amounts below the minimum", () => {
  assert.throws(
    () => quoteFeeFromTiers(9_999n, "buyer"),
    /Minimum transaction amount/,
  )
})
