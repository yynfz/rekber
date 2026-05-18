import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, ShieldCheck } from "lucide-react"

import { claimSellerInvoiceFormAction } from "@/app/actions/transactions"
import { TransactionSubmitButton } from "@/app/(dashboard)/transactions/[id]/transaction-submit-button"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getCurrentUserClaims } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

function formatRupiah(value: bigint) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value)
}

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code } = await params
  const claims = await getCurrentUserClaims()
  const transaction = await prisma.transaction.findUnique({
    where: {
      code,
    },
    include: {
      seller: {
        select: {
          fullName: true,
          username: true,
          email: true,
          isVerified: true,
        },
      },
    },
  })

  if (!transaction || !transaction.sellerId) {
    notFound()
  }

  const canOpenTransaction =
    claims &&
    (transaction.buyerId === claims.sub || transaction.sellerId === claims.sub)
  const canClaimInvoice =
    claims &&
    transaction.buyerId === null &&
    transaction.sellerId !== claims.sub

  return (
    <main className="min-h-svh bg-background">
      <section className="mx-auto grid max-w-3xl gap-6 px-4 py-12 lg:px-8">
        <Link href="/" className="flex w-fit items-center gap-2 font-semibold">
          <ShieldCheck className="size-5 text-primary" />
          Rekber Mufakat
        </Link>
        <Card>
          <CardHeader>
            <CardTitle>Invoice transaksi</CardTitle>
            <CardDescription>
              Periksa detail transaksi sebelum melanjutkan pembayaran.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            <div>
              <p className="text-xs uppercase text-muted-foreground">Kode</p>
              <p className="mt-1 font-medium">{transaction.code}</p>
            </div>
            <div>
              <p className="text-xs uppercase text-muted-foreground">
                Item Barang/Jasa
              </p>
              <p className="mt-1 text-lg font-semibold">{transaction.title}</p>
              {transaction.description ? (
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {transaction.description}
                </p>
              ) : null}
            </div>
            <div className="grid gap-3 rounded-md border bg-secondary/40 p-4">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-muted-foreground">Nominal</span>
                <span className="font-medium">
                  {formatRupiah(transaction.amount)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-muted-foreground">
                  Biaya layanan
                </span>
                <span className="font-medium">
                  {formatRupiah(transaction.feeAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t pt-3">
                <span className="text-sm text-muted-foreground">
                  Total dibayar pembeli
                </span>
                <span className="font-semibold">
                  {formatRupiah(transaction.totalAmount)}
                </span>
              </div>
            </div>
            <div className="rounded-md border bg-background p-4">
              <p className="text-xs uppercase text-muted-foreground">Seller</p>
              <p className="mt-1 font-medium">
                {transaction.seller?.fullName ??
                  transaction.seller?.username ??
                  transaction.seller?.email ??
                  "Seller"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {transaction.seller?.isVerified
                  ? "Seller terverifikasi"
                  : "Seller menunggu verifikasi admin"}
              </p>
            </div>
            {canOpenTransaction ? (
              <Button asChild>
                <Link href={`/transactions/${transaction.id}`}>
                  Buka transaksi
                  <ArrowRight />
                </Link>
              </Button>
            ) : canClaimInvoice ? (
              <form action={claimSellerInvoiceFormAction}>
                <input type="hidden" name="transactionId" value={transaction.id} />
                <TransactionSubmitButton
                  label="Lanjutkan sebagai pembeli"
                  pendingLabel="Melanjutkan..."
                  className="w-full sm:w-fit"
                />
              </form>
            ) : claims ? (
              <p className="rounded-md border bg-secondary/40 px-3 py-2 text-sm text-muted-foreground">
                Invoice ini sudah terhubung dengan pembeli lain.
              </p>
            ) : (
              <Button asChild>
                <Link href="/login">
                  Masuk untuk melanjutkan
                  <ArrowRight />
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </section>
    </main>
  )
}
