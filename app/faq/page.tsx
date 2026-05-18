import Link from "next/link"

import { Button } from "@/components/ui/button"

const faqs = [
  [
    "Apakah Rekber Mufakat menyimpan dana?",
    "Ya, alur produk dirancang agar dana ditahan sampai syarat transaksi terpenuhi dan status dapat diverifikasi.",
  ],
  [
    "Apa yang terjadi jika barang tidak sesuai?",
    "Pembeli (buyer) atau penjual (seller) dapat membuka sengketa. Admin meninjau bukti, riwayat event, pembayaran, dan status transaksi.",
  ],
  [
    "Apakah penjual (seller) bisa melihat transaksi?",
    "Ya. Penjual (seller) dapat melihat transaksi yang dibuat pembeli saat profilnya dipilih sebagai penjual, serta invoice transaksi yang dibuat sendiri untuk dibagikan ke pembeli.",
  ],
  [
    "Apakah data aman dari akses publik?",
    "Ya, data transaksi hanya dapat diakses oleh pihak yang terlibat dan tim yang berwenang untuk membantu proses verifikasi atau penyelesaian sengketa.",
  ],
]

export default function FaqPage() {
  return (
    <main className="min-h-svh bg-background">
      <section className="mx-auto grid max-w-4xl gap-8 px-4 py-16 lg:px-8">
        <Button asChild variant="ghost" className="w-fit">
          <Link href="/">Kembali</Link>
        </Button>
        <div>
          <h1 className="text-4xl font-semibold tracking-normal">FAQ</h1>
          <p className="mt-4 text-muted-foreground">
            Jawaban singkat untuk alur rekber (escrow), biaya, keamanan, dan sengketa.
          </p>
        </div>
        <div className="grid gap-3">
          {faqs.map(([question, answer]) => (
            <div key={question} className="rounded-md border bg-card p-4">
              <h2 className="font-medium">{question}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
