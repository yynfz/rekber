import { notFound } from "next/navigation"
import { CheckCircle2, ReceiptText } from "lucide-react"

import { acceptSellerTransactionFormAction } from "@/app/actions/transactions"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { TransactionStatus } from "@/prisma/generated/client/client"
import { InvoiceShareActions } from "@/app/(dashboard)/transactions/[id]/invoice-share-actions"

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

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const claims = await requireUser()
  const { id } = await params
  const transaction = await prisma.transaction.findFirst({
    where: {
      id,
      OR: [
        {
          buyerId: claims.sub,
        },
        {
          sellerId: claims.sub,
        },
      ],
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
      events: {
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
      },
    },
  })

  if (!transaction) {
    notFound()
  }
  const isSellerInvoice =
    transaction.sellerId === claims.sub && transaction.buyerId === null
  const canAcceptAsSeller =
    transaction.sellerId === claims.sub &&
    transaction.status === TransactionStatus.pending_seller_acceptance

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">
          {transaction.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          {transaction.code} · {formatStatus(transaction.status)}
        </p>
      </div>
      <section className="grid gap-4 md:grid-cols-3">
        {[
          ["Nominal", formatRupiah(transaction.amount)],
          ["Biaya", formatRupiah(transaction.feeAmount)],
          ["Dibayar pembeli", formatRupiah(transaction.totalAmount)],
        ].map(([label, value]) => (
          <Card key={label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">{label}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-semibold">{value}</div>
            </CardContent>
          </Card>
        ))}
      </section>
      {isSellerInvoice ? (
        <Card>
          <CardHeader>
            <CardTitle>Link invoice</CardTitle>
            <CardDescription>
              Bagikan link ini kepada pembeli agar mereka dapat melihat detail
              invoice dan melanjutkan pembayaran saat fitur pembayaran siap.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InvoiceShareActions code={transaction.code} title={transaction.title} />
          </CardContent>
        </Card>
      ) : null}
      {canAcceptAsSeller ? (
        <Card>
          <CardHeader>
            <CardTitle>Persetujuan seller</CardTitle>
            <CardDescription>
              Pembeli sudah membuat transaksi ini. Terima transaksi agar pembeli
              dapat melanjutkan ke pembayaran.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={acceptSellerTransactionFormAction}>
              <input type="hidden" name="transactionId" value={transaction.id} />
              <Button type="submit" className="w-full sm:w-fit">
                <CheckCircle2 />
                Terima transaksi
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Para pihak</CardTitle>
          <CardDescription>
            Pembeli dan seller yang terhubung dengan transaksi ini.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <div className="rounded-md border bg-background p-4">
            <p className="text-xs uppercase text-muted-foreground">Pembeli</p>
            {transaction.buyer ? (
              <div className="mt-3 grid gap-2 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Nama</p>
                  <p className="font-medium">
                    {transaction.buyer.fullName ?? "Belum diisi"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Username</p>
                  <p className="font-medium">
                    {transaction.buyer.username
                      ? `@${transaction.buyer.username}`
                      : "Belum dibuat"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="break-all font-medium">
                    {transaction.buyer.email ?? "Belum tersedia"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-2 font-medium">Belum ditentukan</p>
            )}
          </div>
          <div className="rounded-md border bg-background p-4">
            <p className="text-xs uppercase text-muted-foreground">Seller</p>
            {transaction.seller ? (
              <div className="mt-3 grid gap-2 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Nama</p>
                  <p className="font-medium">
                    {transaction.seller.fullName ?? "Belum diisi"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Username</p>
                  <p className="font-medium">
                    {transaction.seller.username
                      ? `@${transaction.seller.username}`
                      : "Belum dibuat"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="break-all font-medium">
                    {transaction.seller.email ?? "Belum tersedia"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-2 font-medium">Belum ditentukan</p>
            )}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
          <CardDescription>
            Status dan audit event transaksi.
          </CardDescription>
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
    </>
  )
}
