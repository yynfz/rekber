import "server-only"

import { FeePayer } from "@/prisma/generated/client/client"

import { prisma } from "@/lib/prisma"

export const MIN_TRANSACTION_AMOUNT = 25_000n
export const LARGE_TRANSACTION_THRESHOLD = 100_000_000n
export const LARGE_TRANSACTION_FEE_CAP = 500_000n

export type FeeQuote = {
  amount: bigint
  feeAmount: bigint
  buyerFeeAmount: bigint
  sellerFeeAmount: bigint
  totalAmount: bigint
  sellerReceivableAmount: bigint
  feePayer: FeePayer
}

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
  feePayer: FeePayer,
): FeeQuote {
  if (feePayer === FeePayer.seller) {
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

  if (feePayer === FeePayer.split) {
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

export async function calculateTransactionFee(
  amount: bigint,
  feePayer: FeePayer = FeePayer.buyer,
) {
  if (amount < MIN_TRANSACTION_AMOUNT) {
    throw new Error("Minimum transaction amount is Rp25.000")
  }

  const rule = await prisma.feeRule.findFirst({
    where: {
      isActive: true,
      minAmount: {
        lte: amount,
      },
      OR: [
        {
          maxAmount: null,
        },
        {
          maxAmount: {
            gte: amount,
          },
        },
      ],
    },
    orderBy: {
      minAmount: "desc",
    },
  })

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
