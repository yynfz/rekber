import Link from "next/link"
import { ArrowRight, BadgeCheck } from "lucide-react"

import { Button } from "@/components/ui/button"

const steps = [
  "Pembeli atau penjual (seller) dapat membuat transaksi dan menyepakati detail bersama.",
  "Dana dibayarkan dan diverifikasi sebelum barang dikirim.",
  "Penjual (seller) mengirim barang atau akses sesuai kesepakatan.",
  "Dana dirilis setelah pembeli menerima hasil transaksi.",
]

export default function HowItWorksPage() {
  return (
    <main className="min-h-svh bg-background">
      <section className="mx-auto grid max-w-4xl gap-8 px-4 py-16 lg:px-8">
        <Button asChild variant="ghost" className="w-fit">
          <Link href="/">Kembali</Link>
        </Button>
        <div>
          <h1 className="text-4xl font-semibold tracking-normal">
            Cara kerja Rekber Mufakat
          </h1>
          <p className="mt-4 text-muted-foreground">
            Rekber membantu kedua pihak tetap punya bukti, status, dan jalur
            penyelesaian saat transaksi berjalan.
          </p>
        </div>
        <div className="grid gap-3">
          {steps.map((step, index) => (
            <div key={step} className="flex gap-4 rounded-md border bg-card p-4">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">
                {index + 1}
              </div>
              <p className="pt-1 text-sm text-muted-foreground">{step}</p>
            </div>
          ))}
        </div>
        <div className="rounded-md border bg-card p-5">
          <div className="flex items-start gap-3">
            <BadgeCheck className="mt-0.5 size-5 text-primary" />
            <div>
              <h2 className="font-medium">Semua pihak melihat status yang sama</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Setiap transaksi punya status, pembayaran, payout, sengketa,
                dan event agar proses operasional mudah diaudit.
              </p>
            </div>
          </div>
        </div>
        <Button asChild className="w-fit">
          <Link href="/transactions/new">
            Buat transaksi
            <ArrowRight />
          </Link>
        </Button>
      </section>
    </main>
  )
}
