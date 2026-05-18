import { notFound } from "next/navigation"
import { ReceiptText } from "lucide-react"

import {
  acceptSellerTransactionFormAction,
  openDisputeFormAction,
  rejectSellerTransactionFormAction,
  uploadPaymentProofFormAction,
} from "@/app/actions/transactions"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { requireUser } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import {
  PaymentStatus,
  TransactionStatus,
  type TransactionStatus as TransactionStatusValue,
} from "@/prisma/generated/client/client"
import { InvoiceShareActions } from "@/app/(dashboard)/transactions/[id]/invoice-share-actions"
import { TransactionSubmitButton } from "@/app/(dashboard)/transactions/[id]/transaction-submit-button"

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

const statusLabels: Record<TransactionStatusValue, string> = {
  draft: "Draft",
  pending_seller_acceptance: "Menunggu seller",
  pending_payment: "Menunggu pembayaran",
  payment_review: "Review pembayaran",
  funded: "Dana tertahan",
  in_delivery: "Dalam pengiriman",
  delivered: "Diterima pembeli",
  completed: "Selesai",
  disputed: "Sengketa",
  cancelled: "Dibatalkan",
  refunded: "Refund",
  released: "Dana dirilis",
}
const disputableStatuses = new Set<TransactionStatusValue>([
  TransactionStatus.payment_review,
  TransactionStatus.funded,
  TransactionStatus.in_delivery,
  TransactionStatus.delivered,
])

function getNextAction({
  isBuyer,
  isSeller,
  status,
  hasBuyer,
}: {
  isBuyer: boolean
  isSeller: boolean
  status: TransactionStatusValue
  hasBuyer: boolean
}) {
  if (status === TransactionStatus.draft && !hasBuyer && isSeller) {
    return "Bagikan link invoice agar pembeli dapat melanjutkan transaksi."
  }

  if (status === TransactionStatus.pending_seller_acceptance) {
    return isSeller
      ? "Tinjau transaksi, lalu terima atau tolak permintaan dari pembeli."
      : "Menunggu seller menerima transaksi sebelum pembayaran dapat dilanjutkan."
  }

  if (status === TransactionStatus.pending_payment) {
    return isBuyer
      ? "Unggah bukti pembayaran agar admin dapat meninjau transaksi."
      : "Menunggu pembeli mengunggah bukti pembayaran."
  }

  if (status === TransactionStatus.payment_review) {
    return "Bukti pembayaran sedang menunggu review admin."
  }

  if (status === TransactionStatus.cancelled) {
    return "Transaksi ini sudah dibatalkan."
  }

  return "Pantau timeline untuk melihat perubahan status berikutnya."
}

export default async function TransactionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const claims = await requireUser()
  const { id } = await params
  const query = await searchParams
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
      },
      payments: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          amount: true,
          method: true,
          provider: true,
          paymentProofUrl: true,
          status: true,
          createdAt: true,
        },
      },
      payouts: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          amount: true,
          status: true,
          createdAt: true,
        },
      },
      disputes: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          reason: true,
          status: true,
          createdAt: true,
        },
      },
    },
  })

  if (!transaction) {
    notFound()
  }
  const isSellerInvoice =
    transaction.sellerId === claims.sub && transaction.buyerId === null
  const isBuyer = transaction.buyerId === claims.sub
  const isSeller = transaction.sellerId === claims.sub
  const canAcceptAsSeller =
    isSeller &&
    transaction.status === TransactionStatus.pending_seller_acceptance
  const canUploadPaymentProof =
    isBuyer && transaction.status === TransactionStatus.pending_payment
  const latestPayment = transaction.payments[0]
  const latestPayout = transaction.payouts[0]
  const latestDispute = transaction.disputes[0]
  const activeDispute = transaction.disputes.find(
    (dispute) =>
      dispute.status === "open" || dispute.status === "under_review",
  )
  const canOpenDispute =
    (isBuyer || isSeller) &&
    disputableStatuses.has(transaction.status) &&
    !activeDispute
  const nextAction = getNextAction({
    isBuyer,
    isSeller,
    status: transaction.status,
    hasBuyer: transaction.buyerId !== null,
  })

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal">
            {transaction.title}
          </h1>
          <p className="text-sm text-muted-foreground">{transaction.code}</p>
        </div>
        <span className="w-fit rounded-md bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
          {statusLabels[transaction.status] ?? formatStatus(transaction.status)}
        </span>
      </div>
      {query.error ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {query.error}
        </p>
      ) : null}
      <section className="grid gap-4 md:grid-cols-4">
        {[
          ["Nominal", formatRupiah(transaction.amount)],
          ["Biaya", formatRupiah(transaction.feeAmount)],
          ["Dibayar pembeli", formatRupiah(transaction.totalAmount)],
          ["Deadline", formatDateTime(transaction.deadlineAt)],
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
      <Card>
        <CardHeader>
          <CardTitle>Aksi berikutnya</CardTitle>
          <CardDescription>{nextAction}</CardDescription>
        </CardHeader>
      </Card>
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
              Pembeli sudah membuat transaksi ini. Terima agar pembeli dapat
              membayar, atau tolak jika detail transaksi tidak sesuai.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <form action={acceptSellerTransactionFormAction}>
              <input type="hidden" name="transactionId" value={transaction.id} />
              <TransactionSubmitButton
                label="Terima transaksi"
                pendingLabel="Menerima..."
                className="w-full sm:w-fit"
              />
            </form>
            <form action={rejectSellerTransactionFormAction} className="grid gap-3">
              <input type="hidden" name="transactionId" value={transaction.id} />
              <div className="grid gap-2">
                <Label htmlFor="reason">Alasan penolakan</Label>
                <Textarea
                  id="reason"
                  name="reason"
                  placeholder="Opsional: jelaskan alasan transaksi ditolak."
                  maxLength={500}
                />
              </div>
              <TransactionSubmitButton
                label="Tolak transaksi"
                pendingLabel="Menolak..."
                variant="destructive"
                className="w-full sm:w-fit"
              />
            </form>
          </CardContent>
        </Card>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Bukti pembayaran</CardTitle>
          <CardDescription>
            Bukti pembayaran hanya dapat diunggah oleh pembeli saat status
            menunggu pembayaran.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            {latestPayment ? (
              <div className="grid gap-3 rounded-md border bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">
                    {formatRupiah(latestPayment.amount)}
                  </p>
                  <span className="rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                    {latestPayment.status === PaymentStatus.review
                      ? "Menunggu review"
                      : formatStatus(latestPayment.status)}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Diunggah {latestPayment.createdAt.toLocaleString("id-ID")}
                </p>
                {latestPayment.status === PaymentStatus.rejected ? (
                  <p className="text-sm text-destructive">
                    Bukti terakhir ditolak. Unggah bukti baru untuk melanjutkan.
                  </p>
                ) : null}
                {latestPayment.paymentProofUrl ? (
                  <p className="text-xs text-muted-foreground">
                    Bukti tersimpan privat di storage.
                  </p>
                ) : null}
              </div>
            ) : null}
            {canUploadPaymentProof ? (
            <form
              action={uploadPaymentProofFormAction}
              className="grid max-w-xl gap-4"
            >
              <input type="hidden" name="transactionId" value={transaction.id} />
              <div className="grid gap-2">
                <Label htmlFor="paymentProof">File bukti pembayaran</Label>
                <Input
                  id="paymentProof"
                  name="paymentProof"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Format JPG, PNG, WEBP, atau PDF. Maksimal 5 MB.
                </p>
              </div>
              <TransactionSubmitButton
                label="Unggah bukti pembayaran"
                pendingLabel="Mengunggah..."
                className="w-full sm:w-fit"
              />
            </form>
            ) : !latestPayment ? (
            <div className="flex min-h-32 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
              <ReceiptText className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Belum ada bukti pembayaran.
              </p>
            </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Sengketa</CardTitle>
          <CardDescription>
            Pembeli atau seller dapat membuka sengketa pada status transaksi
            aktif tertentu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activeDispute ? (
            <div className="rounded-md border bg-background p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">Sengketa aktif</p>
                <span className="rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                  {formatStatus(activeDispute.status)}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {activeDispute.reason}
              </p>
            </div>
          ) : canOpenDispute ? (
            <form action={openDisputeFormAction} className="grid max-w-xl gap-4">
              <input type="hidden" name="transactionId" value={transaction.id} />
              <div className="grid gap-2">
                <Label htmlFor="disputeReason">Alasan sengketa</Label>
                <Textarea
                  id="disputeReason"
                  name="reason"
                  placeholder="Jelaskan masalah transaksi dan bukti awal yang perlu ditinjau admin."
                  minLength={10}
                  maxLength={1000}
                  required
                />
              </div>
              <TransactionSubmitButton
                label="Buka sengketa"
                pendingLabel="Membuka..."
                variant="destructive"
                className="w-full sm:w-fit"
              />
            </form>
          ) : (
            <div className="flex min-h-32 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
              <ReceiptText className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Belum ada sengketa aktif.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Status operasional</CardTitle>
          <CardDescription>
            Ringkasan pembayaran, payout, dan sengketa yang terkait transaksi.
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
