import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Button } from "@/components/ui/button"

const tiers = [
  ["Rp25.000 - Rp100.000", "Gratis"],
  ["Rp100.001 - Rp250.000", "Rp5.000"],
  ["Rp250.001 - Rp500.000", "Rp7.500"],
  ["Rp500.001 - Rp1.500.000", "Rp10.000"],
  ["Rp1.500.001 - Rp2.500.000", "Rp15.000"],
  ["Rp2.500.001 - Rp5.000.000", "Rp25.000"],
  ["Rp5.000.001 - Rp7.500.000", "Rp35.000"],
  ["Rp7.500.001 - Rp10.000.000", "Rp50.000"],
  ["Rp10.000.001 - Rp25.000.000", "Rp100.000"],
  ["Rp25.000.001 - Rp50.000.000", "Rp125.000"],
  ["Rp50.000.001 - Rp75.000.000", "Rp150.000"],
  ["Rp75.000.001 - Rp100.000.000", "Rp200.000"],
]

export default function PricingPage() {
  return (
    <main className="min-h-svh bg-background">
      <section className="mx-auto grid max-w-4xl gap-8 px-4 py-16 lg:px-8">
        <Button asChild variant="ghost" className="w-fit">
          <Link href="/">Kembali</Link>
        </Button>
        <div>
          <h1 className="text-4xl font-semibold tracking-normal">
            Biaya rekber
          </h1>
          <p className="mt-4 text-muted-foreground">
            Tabel ini mengikuti seed fee aktif di database. Untuk transaksi di
            atas Rp100.000.000, fee dihitung 0,2% dengan batas Rp500.000.
          </p>
        </div>
        <div className="overflow-hidden rounded-md border bg-card">
          {tiers.map(([range, fee]) => (
            <div
              key={range}
              className="flex items-center justify-between gap-4 border-b px-4 py-3 last:border-b-0"
            >
              <span className="text-sm text-muted-foreground">{range}</span>
              <span className="text-sm font-medium">{fee}</span>
            </div>
          ))}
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
