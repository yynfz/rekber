import Link from "next/link"
import { ReceiptText } from "lucide-react"

import { NewTransactionGuide } from "@/app/(dashboard)/transactions/new-transaction-guide"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { requireUser } from "@/lib/auth"
import { getCurrentProfile } from "@/lib/profile"
import { prisma } from "@/lib/prisma"
import { getEffectiveRole } from "@/lib/role-view"

function formatRupiah(value: bigint) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value)
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ")
}

export default async function TransactionsPage() {
  const claims = await requireUser()
  const profile = await getCurrentProfile(claims)
  const effectiveRole = await getEffectiveRole(profile?.role)
  const transactions = await prisma.transaction.findMany({
    where: {
      OR: [
        {
          buyerId: claims.sub,
        },
        {
          sellerId: claims.sub,
        },
      ],
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      code: true,
      title: true,
      amount: true,
      feeAmount: true,
      totalAmount: true,
      status: true,
      createdAt: true,
      buyerId: true,
      sellerId: true,
    },
  })

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal">Transaksi</h1>
          <p className="text-sm text-muted-foreground">
            Daftar transaksi pembeli dan penjual
          </p>
        </div>
        <NewTransactionGuide role={effectiveRole} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Semua transaksi</CardTitle>
          <CardDescription>
            Pantau transaksi yang Anda buat baik sebagai pembeli (buyer) maupun sebagai penjual (seller)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length > 0 ? (
            <div className="overflow-hidden rounded-md border">
              {transactions.map((transaction) => (
                <Link
                  key={transaction.id}
                  href={`/transactions/${transaction.id}`}
                  className="grid gap-3 border-b p-4 transition-colors last:border-b-0 hover:bg-secondary/50 md:grid-cols-[1fr_auto]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-medium">
                        {transaction.title}
                      </h3>
                      <span className="rounded-md bg-secondary px-2 py-0.5 text-xs capitalize text-secondary-foreground">
                        {formatStatus(transaction.status)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {transaction.code} ·{" "}
                      {transaction.buyerId === claims.sub
                        ? "Pembeli (buyer)"
                        : "Penjual (seller)"}
                    </p>
                  </div>
                  <div className="grid gap-1 text-sm md:text-right">
                    <span className="font-medium">
                      {formatRupiah(transaction.totalAmount)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Fee {formatRupiah(transaction.feeAmount)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
              <ReceiptText className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Belum ada transaksi.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  )
}
