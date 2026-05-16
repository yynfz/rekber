import Link from "next/link"
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Clock3,
  HandCoins,
  LifeBuoy,
  LockKeyhole,
  ReceiptText,
  RefreshCcw,
  ShieldCheck,
  WalletCards,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const steps = [
  {
    title: "Buat kesepakatan",
    text: "Pembeli mencatat barang, nominal, penjual (seller), deadline, dan pembagian biaya.",
  },
  {
    title: "Dana ditahan",
    text: "Pembayaran diverifikasi sebelum penjual (seller) mengirim barang atau menyerahkan akses (jasa/produk digital).",
  },
  {
    title: "Rilis setelah aman",
    text: "Dana dicairkan ke penjual (seller) setelah pembeli (buyer) menerima barang sesuai kesepakatan.",
  },
]

const benefits = [
  {
    title: "Untuk pembeli",
    icon: WalletCards,
    items: ["Dana tidak langsung masuk ke penjual (seller)", "Riwayat transaksi jelas", "Ada jalur sengketa"],
  },
  {
    title: "Untuk penjual",
    icon: HandCoins,
    items: ["Pembeli sudah komit dana", "Status transaksi transparan", "Payout tercatat rapi"],
  },
]

export default function HomePage() {
  return (
    <main className="min-h-svh bg-background">
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 lg:px-8">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="size-5 text-primary" />
            Rekber Mufakat
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <Link href="/how-it-works" className="hover:text-foreground">
              Cara kerja
            </Link>
            <Link href="/pricing" className="hover:text-foreground">
              Biaya
            </Link>
            <Link href="/faq" className="hover:text-foreground">
              FAQ
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Masuk</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/transactions/new">
                Mulai
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="border-b">
        <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-[1fr_0.9fr] lg:px-8">
          <div className="max-w-2xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-md border bg-card px-3 py-1 text-sm text-muted-foreground">
              <LockKeyhole className="size-4 text-primary" />
              Rekber (Escrow) transaksi online untuk Indonesia
            </p>
            <h1 className="text-4xl font-semibold tracking-normal text-foreground sm:text-5xl">
              Rekber Mufakat
            </h1>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              Bantu pembeli dan penjual bertransaksi dengan dana tertahan,
              bukti pembayaran, audit event, payout, dan proses sengketa yang
              jelas sejak awal.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/transactions/new">
                  Buat transaksi
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/pricing">Lihat biaya</Link>
              </Button>
              <Button asChild variant="ghost" size="lg">
                <Link href="/login">Masuk</Link>
              </Button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-md border bg-card shadow-sm">
            <div className="border-b px-5 py-4">
              <p className="text-sm font-medium">Transaksi RM-260516-A91F02</p>
              <p className="text-xs text-muted-foreground">
                iPhone 15 Pro 256GB / Jasa edit video / dll
              </p>
            </div>
            <div className="grid gap-4 p-5">
              {[
                ["Nominal", "Rp12.500.000", Banknote],
                ["Biaya layanan", "Rp100.000", ReceiptText],
                ["Status", "Dana ditahan", Clock3],
                ["Proteksi", "Sengketa aktif", LifeBuoy],
              ].map(([label, value, Icon]) => (
                <div
                  key={label as string}
                  className="flex items-center justify-between rounded-md border bg-background px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="size-5 text-primary" />
                    <span className="text-sm text-muted-foreground">
                      {label as string}
                    </span>
                  </div>
                  <span className="text-sm font-medium">{value as string}</span>
                </div>
              ))}
              <div className="rounded-md bg-primary px-4 py-3 text-primary-foreground">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <BadgeCheck className="size-4" />
                  Pembayaran siap diverifikasi
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-b py-16">
        <div className="mx-auto max-w-6xl px-4 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-normal">
              Cara rekber bekerja
            </h2>
            <p className="mt-3 text-muted-foreground">
              Alurnya dibuat pendek supaya deal tetap cepat, tapi setiap status
              penting tetap tercatat.
            </p>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <Card key={step.title}>
                <CardHeader>
                  <div className="mb-3 flex size-9 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">
                    {index + 1}
                  </div>
                  <CardTitle>{step.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm leading-6 text-muted-foreground">
                  {step.text}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="border-b bg-secondary/40 py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-[0.8fr_1fr] lg:px-8">
          <div>
            <h2 className="text-3xl font-semibold tracking-normal">
              Estimasi biaya sejak awal
            </h2>
            <p className="mt-3 text-muted-foreground">
              Pembeli dan penjual melihat estimasi biaya sebelum transaksi
              dibuat, termasuk siapa yang menanggung biaya layanan.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["Rp10rb - Rp30rb", "Rp1rb"],
              ["Rp30rb - Rp100rb", "Rp2rb"],
              ["Rp100rb - Rp250rb", "Rp5rb"],
              ["> Rp100jt", "0,2%, maksimal Rp500rb"],
            ].map(([range, fee]) => (
              <div
                key={range}
                className="flex items-center justify-between rounded-md border bg-card px-4 py-3"
              >
                <span className="text-sm text-muted-foreground">{range}</span>
                <span className="font-medium">{fee}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b py-16">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 md:grid-cols-2 lg:px-8">
          {benefits.map((benefit) => {
            const Icon = benefit.icon

            return (
              <Card key={benefit.title}>
                <CardHeader>
                  <Icon className="size-6 text-primary" />
                  <CardTitle>{benefit.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="grid gap-3 text-sm text-muted-foreground">
                    {benefit.items.map((item) => (
                      <li key={item} className="flex gap-2">
                        <BadgeCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>

      <section className="border-b bg-secondary/40 py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-[0.8fr_1fr] lg:px-8">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-md border bg-card px-3 py-1 text-sm text-muted-foreground">
              <RefreshCcw className="size-4 text-primary" />
              Pengembalian dana
            </p>
            <h2 className="text-3xl font-semibold tracking-normal">
              Perlindungan untuk kedua pihak
            </h2>
            <p className="mt-3 text-muted-foreground">
              Dana tidak dilepas begitu saja. Jika penjual terbukti mengirim
              barang atau jasa yang tidak sesuai kesepakatan, dana pembeli dapat
              dikembalikan sesuai hasil verifikasi sengketa.
            </p>
          </div>
          <div className="grid gap-3">
            {[
              [
                "Pembeli terlindungi",
                "Dana tertahan sampai transaksi memenuhi syarat yang disepakati.",
              ],
              [
                "Penjual tetap aman",
                "Barang atau jasa tidak perlu dikirim berdasarkan bukti transfer palsu karena pembayaran harus diverifikasi lebih dulu.",
              ],
              [
                "Keputusan berbasis bukti",
                "Riwayat transaksi, bukti pembayaran, dan audit event membantu admin meninjau masalah secara lebih objektif.",
              ],
            ].map(([title, text]) => (
              <div key={title} className="rounded-md border bg-card p-4">
                <div className="flex gap-3">
                  <BadgeCheck className="mt-0.5 size-5 shrink-0 text-primary" />
                  <div>
                    <h3 className="font-medium">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {text}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="py-16">
        <div className="mx-auto max-w-6xl px-4 lg:px-8">
          <div className="grid gap-8 md:grid-cols-[0.8fr_1fr]">
            <div>
              <h2 className="text-3xl font-semibold tracking-normal">
                Keamanan dan sengketa
              </h2>
              <p className="mt-3 text-muted-foreground">
                Jika transaksi tidak sesuai, sengketa dapat dibuka dan setiap
                tindakan penting masuk ke audit event.
              </p>
            </div>
            <div className="grid gap-3">
              {[
                ["Apakah dana langsung cair?", "Tidak. Dana dirilis setelah syarat transaksi terpenuhi."],
                ["Siapa yang membayar fee?", "Bisa pembeli, penjual, atau split sesuai kesepakatan."],
                ["Bagaimana kalau ada masalah?", "Buka sengketa agar admin dapat meninjau bukti dan status transaksi."],
              ].map(([question, answer]) => (
                <div key={question} className="rounded-md border bg-card p-4">
                  <h3 className="font-medium">{question}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
