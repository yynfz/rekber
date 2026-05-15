import "server-only"

import {
  calculateLargeTransactionFee,
  calculatePayableAmounts,
  LARGE_TRANSACTION_THRESHOLD,
  MIN_TRANSACTION_AMOUNT,
  type FeePayerValue,
  type FeeQuote,
} from "@/lib/fee-core"
import { prisma } from "@/lib/prisma"

export async function calculateTransactionFee(
  amount: bigint,
  feePayer: FeePayerValue = "buyer",
): Promise<FeeQuote> {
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
