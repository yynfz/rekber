import { config as loadEnv } from "dotenv"
import { PrismaPg } from "@prisma/adapter-pg"

import { MVP_FEE_TIERS } from "../lib/fee-core"
import { PrismaClient } from "./generated/client/client"

loadEnv({ path: ".env" })
loadEnv({ path: ".env.local", override: false })

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/rekber_mufakat"

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
})

async function main() {
  for (const rule of MVP_FEE_TIERS) {
    await prisma.feeRule.upsert({
      where: { code: rule.code },
      create: {
        ...rule,
        isActive: true,
      },
      update: {
        minAmount: rule.minAmount,
        maxAmount: rule.maxAmount,
        feeAmount: rule.feeAmount,
        isActive: true,
      },
    })
  }
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
