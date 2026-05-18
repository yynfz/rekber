import Link from "next/link"
import { Banknote, ExternalLink, ReceiptText } from "lucide-react"

import {
  confirmPaymentReviewAction,
  rejectPaymentReviewAction,
} from "@/app/actions/admin"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { requireAdmin } from "@/lib/admin"
import { prisma } from "@/lib/prisma"
import { createAdminClient } from "@/lib/supabase/admin"
import { PaymentStatus } from "@/prisma/generated/client/client"

function formatRupiah(value: bigint) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value)
}

function splitProofPath(value: string | null) {
  if (!value) {
    return null
  }

  const [bucket, ...pathParts] = value.split("/")
  const path = pathParts.join("/")

  return bucket && path ? { bucket, path } : null
}

async function createProofSignedUrl(value: string | null) {
  const proofPath = splitProofPath(value)

  if (!proofPath) {
    return null
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase.storage
    .from(proofPath.bucket)
    .createSignedUrl(proofPath.path, 10 * 60)

  if (error) {
    return null
  }

  return data.signedUrl
}

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>
}) {
  await requireAdmin()
  const params = await searchParams
  const payments = await prisma.payment.findMany({
    where: {
      status: PaymentStatus.review,
    },
    orderBy: {
      createdAt: "asc",
    },
    include: {
      transaction: {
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
        },
      },
      payer: {
        select: {
          fullName: true,
          username: true,
          email: true,
        },
      },
    },
  })
  const signedUrls = new Map(
    await Promise.all(
      payments.map(async (payment): Promise<[string, string | null]> => [
          payment.id,
          await createProofSignedUrl(payment.paymentProofUrl),
        ],
      ),
    ),
  )

  return (
    <main className="mx-auto grid min-h-svh w-full max-w-6xl gap-6 px-4 py-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">
          Review pembayaran
        </h1>
        <p className="text-sm text-muted-foreground">
          Konfirmasi bukti transfer sebelum dana dianggap tertahan.
        </p>
      </div>
      {params.error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {params.error}
        </p>
      ) : null}
      {params.success ? (
        <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">
          Aksi pembayaran berhasil diproses.
        </p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Pembayaran menunggu review</CardTitle>
          <CardDescription>
            Bukti pembayaran dibuka lewat signed URL privat yang berlaku
            sementara.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {payments.length > 0 ? (
            <div className="grid gap-4">
              {payments.map((payment) => {
                const transaction = payment.transaction
                const proofUrl = signedUrls.get(payment.id)
                const buyer =
                  transaction.buyer?.fullName ??
                  transaction.buyer?.username ??
                  transaction.buyer?.email ??
                  "Pembeli"
                const seller =
                  transaction.seller?.fullName ??
                  transaction.seller?.username ??
                  transaction.seller?.email ??
                  "Seller"

                return (
                  <div key={payment.id} className="rounded-md border p-4">
                    <div className="grid gap-4 md:grid-cols-[1fr_auto]">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Banknote className="size-4 text-primary" />
                          <h2 className="font-medium">{transaction.title}</h2>
                          <span className="rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                            {formatRupiah(payment.amount)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {transaction.code} · {buyer} - {seller}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Diunggah {payment.createdAt.toLocaleString("id-ID")}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 md:justify-end">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/transactions/${transaction.id}`}>
                            Detail transaksi
                          </Link>
                        </Button>
                        {proofUrl ? (
                          <Button asChild size="sm">
                            <a
                              href={proofUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Lihat bukti
                              <ExternalLink />
                            </a>
                          </Button>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-4 grid gap-4 md:grid-cols-2">
                      <form action={confirmPaymentReviewAction}>
                        <input
                          type="hidden"
                          name="paymentId"
                          value={payment.id}
                        />
                        <Button type="submit" className="w-full sm:w-fit">
                          Konfirmasi pembayaran
                        </Button>
                      </form>
                      <form action={rejectPaymentReviewAction} className="grid gap-3">
                        <input
                          type="hidden"
                          name="paymentId"
                          value={payment.id}
                        />
                        <div className="grid gap-2">
                          <Label htmlFor={`reason-${payment.id}`}>
                            Alasan penolakan
                          </Label>
                          <Textarea
                            id={`reason-${payment.id}`}
                            name="reason"
                            placeholder="Contoh: nominal tidak sesuai atau bukti tidak terbaca."
                            minLength={3}
                            maxLength={500}
                            required
                          />
                        </div>
                        <Button
                          type="submit"
                          variant="destructive"
                          className="w-full sm:w-fit"
                        >
                          Tolak pembayaran
                        </Button>
                      </form>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
              <ReceiptText className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Belum ada pembayaran yang menunggu review.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
