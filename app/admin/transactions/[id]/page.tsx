import Link from "next/link"
import { notFound } from "next/navigation"
import { ReceiptText } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/prisma"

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

function formatDateTime(value: Date | null) {
  return value ? value.toLocaleString("id-ID") : "Belum ditentukan"
}

export default async function AdminTransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdmin()
  const { id } = await params
  const transaction = await prisma.transaction.findUnique({
    where: {
      id,
    },
    include: {
      buyer: {
        select: {
          fullName: true,
          username: true,
          email: true,
        },
      },
      seller: {
        select: {
          fullName: true,
          username: true,
          email: true,
        },
      },
      payments: {
        orderBy: {
          createdAt: "desc",
        },
      },
      payouts: {
        orderBy: {
          createdAt: "desc",
        },
      },
      disputes: {
        orderBy: {
          createdAt: "desc",
        },
      },
      events: {
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  })

  if (!transaction) {
    notFound()
  }

  const latestPayment = transaction.payments[0]
  const latestPayout = transaction.payouts[0]
  const latestDispute = transaction.disputes[0]

  return (
    <main className="mx-auto grid min-h-svh w-full max-w-6xl gap-6 px-4 py-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal">
            {transaction.title}
          </h1>
          <p className="text-sm text-muted-foreground">{transaction.code}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/admin/payments">Kembali ke review pembayaran</Link>
        </Button>
      </div>
      <section className="grid gap-4 md:grid-cols-4">
        {[
          ["Status", formatStatus(transaction.status)],
          ["Nominal", formatRupiah(transaction.amount)],
          ["Dibayar pembeli", formatRupiah(transaction.totalAmount)],
          ["Deadline", formatDateTime(transaction.deadlineAt)],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-semibold capitalize">{value}</div>
            </CardContent>
          </Card>
        ))}
      </section>
      <Card>
        <CardHeader>
          <CardTitle>Para pihak</CardTitle>
          <CardDescription>
            Informasi pembeli dan seller yang terkait transaksi.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <div className="rounded-md border bg-background p-4">
            <p className="text-xs uppercase text-muted-foreground">Pembeli</p>
            {transaction.buyer ? (
              <div className="mt-3 grid gap-2 text-sm">
                <p className="font-medium">
                  {transaction.buyer.fullName ?? "Nama belum diisi"}
                </p>
                <p className="text-muted-foreground">
                  {transaction.buyer.username
                    ? `@${transaction.buyer.username}`
                    : "Username belum dibuat"}
                </p>
                <p className="break-all text-muted-foreground">
                  {transaction.buyer.email ?? "Email belum tersedia"}
                </p>
              </div>
            ) : (
              <p className="mt-2 font-medium">Belum ditentukan</p>
            )}
          </div>
          <div className="rounded-md border bg-background p-4">
            <p className="text-xs uppercase text-muted-foreground">Seller</p>
            {transaction.seller ? (
              <div className="mt-3 grid gap-2 text-sm">
                <p className="font-medium">
                  {transaction.seller.fullName ?? "Nama belum diisi"}
                </p>
                <p className="text-muted-foreground">
                  {transaction.seller.username
                    ? `@${transaction.seller.username}`
                    : "Username belum dibuat"}
                </p>
                <p className="break-all text-muted-foreground">
                  {transaction.seller.email ?? "Email belum tersedia"}
                </p>
              </div>
            ) : (
              <p className="mt-2 font-medium">Belum ditentukan</p>
            )}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Status operasional</CardTitle>
          <CardDescription>
            Ringkasan payment, payout, dan sengketa terbaru.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <div className="rounded-md border bg-background p-4">
            <p className="text-xs uppercase text-muted-foreground">Payment</p>
            <p className="mt-2 font-medium">
              {latestPayment ? formatStatus(latestPayment.status) : "Belum ada"}
            </p>
          </div>
          <div className="rounded-md border bg-background p-4">
            <p className="text-xs uppercase text-muted-foreground">Payout</p>
            <p className="mt-2 font-medium">
              {latestPayout ? formatStatus(latestPayout.status) : "Belum ada"}
            </p>
          </div>
          <div className="rounded-md border bg-background p-4">
            <p className="text-xs uppercase text-muted-foreground">Sengketa</p>
            <p className="mt-2 font-medium">
              {latestDispute ? formatStatus(latestDispute.status) : "Belum ada"}
            </p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
          <CardDescription>Status dan audit event transaksi.</CardDescription>
        </CardHeader>
        <CardContent>
          {transaction.events.length > 0 ? (
            <div className="grid gap-3">
              {transaction.events.map((event) => (
                <div key={event.id} className="rounded-md border bg-background p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">{event.eventType}</p>
                    <p className="text-xs text-muted-foreground">
                      {event.createdAt.toLocaleString("id-ID")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
              <ReceiptText className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Belum ada event transaksi.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
