export const MIN_TRANSACTION_AMOUNT = 10_000n
export const LARGE_TRANSACTION_THRESHOLD = 100_000_000n
export const LARGE_TRANSACTION_FEE_CAP = 500_000n

export const FEE_PAYERS = ["buyer", "seller", "split"] as const

export type FeePayerValue = (typeof FEE_PAYERS)[number]

export type FeeTier = {
  code: string
  minAmount: bigint
  maxAmount: bigint | null
  feeAmount: bigint
}

export type FeeQuote = {
  amount: bigint
  feeAmount: bigint
  buyerFeeAmount: bigint
  sellerFeeAmount: bigint
  totalAmount: bigint
  sellerReceivableAmount: bigint
  feePayer: FeePayerValue
}

export const MVP_FEE_TIERS = [
  {
    code: "rekber_010k_030k",
    minAmount: 10_000n,
    maxAmount: 30_000n,
    feeAmount: 1_000n,
  },
  {
    code: "rekber_030k_100k",
    minAmount: 30_001n,
    maxAmount: 100_000n,
    feeAmount: 2_000n,
  },
  {
    code: "rekber_100k_250k",
    minAmount: 100_001n,
    maxAmount: 250_000n,
    feeAmount: 5_000n,
  },
  {
    code: "rekber_250k_500k",
    minAmount: 250_001n,
    maxAmount: 500_000n,
    feeAmount: 7_500n,
  },
  {
    code: "rekber_500k_1500k",
    minAmount: 500_001n,
    maxAmount: 1_500_000n,
    feeAmount: 10_000n,
  },
  {
    code: "rekber_1500k_2500k",
    minAmount: 1_500_001n,
    maxAmount: 2_500_000n,
    feeAmount: 15_000n,
  },
  {
    code: "rekber_2500k_5000k",
    minAmount: 2_500_001n,
    maxAmount: 5_000_000n,
    feeAmount: 25_000n,
  },
  {
    code: "rekber_5000k_7500k",
    minAmount: 5_000_001n,
    maxAmount: 7_500_000n,
    feeAmount: 35_000n,
  },
  {
    code: "rekber_7500k_10000k",
    minAmount: 7_500_001n,
    maxAmount: 10_000_000n,
    feeAmount: 50_000n,
  },
  {
    code: "rekber_10000k_25000k",
    minAmount: 10_000_001n,
    maxAmount: 25_000_000n,
    feeAmount: 100_000n,
  },
  {
    code: "rekber_25000k_50000k",
    minAmount: 25_000_001n,
    maxAmount: 50_000_000n,
    feeAmount: 125_000n,
  },
  {
    code: "rekber_50000k_75000k",
    minAmount: 50_000_001n,
    maxAmount: 75_000_000n,
    feeAmount: 150_000n,
  },
  {
    code: "rekber_75000k_100000k",
    minAmount: 75_000_001n,
    maxAmount: 100_000_000n,
    feeAmount: 200_000n,
  },
] as const satisfies readonly FeeTier[]

export function calculateLargeTransactionFee(amount: bigint) {
  const fee = (amount * 2n) / 1000n

  return fee > LARGE_TRANSACTION_FEE_CAP ? LARGE_TRANSACTION_FEE_CAP : fee
}

function splitFee(feeAmount: bigint) {
  const buyerFeeAmount = (feeAmount + 1n) / 2n

  return {
    buyerFeeAmount,
    sellerFeeAmount: feeAmount - buyerFeeAmount,
  }
}

export function calculatePayableAmounts(
  amount: bigint,
  feeAmount: bigint,
  feePayer: FeePayerValue,
): FeeQuote {
  if (feePayer === "seller") {
    return {
      amount,
      feeAmount,
      buyerFeeAmount: 0n,
      sellerFeeAmount: feeAmount,
      totalAmount: amount,
      sellerReceivableAmount: amount - feeAmount,
      feePayer,
    }
  }

  if (feePayer === "split") {
    const { buyerFeeAmount, sellerFeeAmount } = splitFee(feeAmount)

    return {
      amount,
      feeAmount,
      buyerFeeAmount,
      sellerFeeAmount,
      totalAmount: amount + buyerFeeAmount,
      sellerReceivableAmount: amount - sellerFeeAmount,
      feePayer,
    }
  }

  return {
    amount,
    feeAmount,
    buyerFeeAmount: feeAmount,
    sellerFeeAmount: 0n,
    totalAmount: amount + feeAmount,
    sellerReceivableAmount: amount,
    feePayer,
  }
}

export function findFeeTier(
  amount: bigint,
  tiers: readonly FeeTier[] = MVP_FEE_TIERS,
) {
  return tiers.find(
    (tier) =>
      tier.minAmount <= amount &&
      (tier.maxAmount === null || tier.maxAmount >= amount),
  )
}

export function quoteFeeFromTiers(
  amount: bigint,
  feePayer: FeePayerValue = "buyer",
  tiers: readonly FeeTier[] = MVP_FEE_TIERS,
) {
  if (amount < MIN_TRANSACTION_AMOUNT) {
    throw new Error("Minimum transaction amount is Rp10.000")
  }

  const rule = findFeeTier(amount, tiers)

  if (rule) {
    return calculatePayableAmounts(amount, rule.feeAmount, feePayer)
  }

  if (amount > LARGE_TRANSACTION_THRESHOLD) {
    return calculatePayableAmounts(
      amount,
      calculateLargeTransactionFee(amount),
      feePayer,
    )
  }

  throw new Error("No active fee rule matches this transaction amount")
}

export function parseRupiahAmount(value: unknown) {
  if (typeof value === "bigint") {
    return value
  }

  if (typeof value === "number" && Number.isSafeInteger(value)) {
    return BigInt(value)
  }

  if (typeof value !== "string") {
    return null
  }

  const normalized = value.replace(/[^\d]/g, "")

  return normalized.length > 0 ? BigInt(normalized) : null
}
