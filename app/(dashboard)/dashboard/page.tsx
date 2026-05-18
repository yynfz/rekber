import { Banknote, HandCoins, LifeBuoy, ReceiptText } from "lucide-react"
import Link from "next/link"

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
import { PaymentStatus, PayoutStatus, DisputeStatus } from "@/prisma/generated/client/client"

export default async function DashboardPage() {
  const claims = await requireUser()
  const profile = await getCurrentProfile(claims)
  const effectiveRole = await getEffectiveRole(profile?.role)
  const participantWhere = {
    OR: [
      {
        buyerId: claims.sub,
      },
      {
        sellerId: claims.sub,
      },
    ],
  }
  const [
    activeTransactionCount,
    pendingPaymentCount,
    pendingPayoutCount,
    openDisputeCount,
    recentEvents,
  ] = await Promise.all([
    prisma.transaction.count({
      where: participantWhere,
    }),
    prisma.payment.count({
      where: {
        status: PaymentStatus.pending,
        transaction: participantWhere,
      },
    }),
    prisma.payout.count({
      where: {
        status: PayoutStatus.pending,
        sellerId: claims.sub,
      },
    }),
    prisma.dispute.count({
      where: {
        status: DisputeStatus.open,
        transaction: participantWhere,
      },
    }),
    prisma.transactionEvent.findMany({
      where: {
        transaction: participantWhere,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
      include: {
        transaction: {
          select: {
            id: true,
            code: true,
            title: true,
          },
        },
      },
    }),
  ])
  const summaries = [
    {
      title: "Transaksi aktif",
      value: activeTransactionCount.toString(),
      icon: ReceiptText,
    },
    {
      title: "Menunggu pembayaran",
      value: pendingPaymentCount.toString(),
      icon: Banknote,
    },
    {
      title: "Payout tertunda",
      value: pendingPayoutCount.toString(),
      icon: HandCoins,
    },
    {
      title: "Sengketa terbuka",
      value: openDisputeCount.toString(),
      icon: LifeBuoy,
    },
  ]

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Ringkasan operasional transaksi rekber
          </p>
        </div>
        <NewTransactionGuide role={effectiveRole} />
      </div>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summaries.map((summary) => {
          const Icon = summary.icon

          return (
            <Card key={summary.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {summary.title}
                </CardTitle>
                <Icon className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-semibold">{summary.value}</div>
              </CardContent>
            </Card>
          )
        })}
      </section>
      <Card>
        <CardHeader>
          <CardTitle>Aktivitas terbaru</CardTitle>
          <CardDescription>
            Event transaksi akan muncul setelah alur pembayaran dan payout aktif.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentEvents.length > 0 ? (
            <div className="grid gap-3">
              {recentEvents.map((event) => (
                <Link
                  key={event.id}
                  href={`/transactions/${event.transaction.id}`}
                  className="rounded-md border bg-background p-4 transition-colors hover:bg-secondary/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{event.eventType}</p>
                    <p className="text-xs text-muted-foreground">
                      {event.createdAt.toLocaleString("id-ID")}
                    </p>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {event.transaction.code} · {event.transaction.title}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
              Belum ada aktivitas.
            </div>
          )}
        </CardContent>
      </Card>
    </>
  )
}
