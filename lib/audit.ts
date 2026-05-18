import "server-only"

import type { Prisma } from "@/prisma/generated/client/client"

export function createTransactionEvent(
  tx: Prisma.TransactionClient,
  {
    transactionId,
    actorId,
    eventType,
    metadata,
  }: {
    transactionId: string
    actorId?: string | null
    eventType: string
    metadata?: Prisma.InputJsonValue
  },
) {
  return tx.transactionEvent.create({
    data: {
      transactionId,
      actorId,
      eventType,
      metadata: metadata ?? {},
    },
  })
}
