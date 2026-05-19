import { NewTransactionGuide } from "@/app/(dashboard)/transactions/new-transaction-guide"
import { TransactionRoleTabs } from "@/app/(dashboard)/transactions/transaction-role-tabs"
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
  const buyerTransactions = transactions.filter(
    (transaction) => transaction.buyerId === claims.sub,
  )
  const sellerTransactions = transactions.filter(
    (transaction) => transaction.sellerId === claims.sub,
  )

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
          <CardTitle>Transaksi berdasarkan peran</CardTitle>
          <CardDescription>
            Pantau transaksi saat Anda berperan sebagai pembeli atau seller.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TransactionRoleTabs
            buyerTransactions={buyerTransactions}
            sellerTransactions={sellerTransactions}
          />
        </CardContent>
      </Card>
    </>
  )
}
