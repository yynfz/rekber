import { config as loadEnv } from "dotenv"
import { PrismaPg } from "@prisma/adapter-pg"

import { PrismaClient } from "./generated/client/client"

loadEnv({ path: ".env" })
loadEnv({ path: ".env.local", override: false })

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/rekber_mufakat"

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
})

const feeRules = [
  {
    code: "rekber_025k_100k",
    minAmount: 25_000n,
    maxAmount: 100_000n,
    feeAmount: 0n,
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
] as const

async function main() {
  for (const rule of feeRules) {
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
