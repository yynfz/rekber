import { ArrowRight, Banknote, HandCoins, LifeBuoy, ReceiptText } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const summaries = [
  {
    title: "Transaksi aktif",
    value: "0",
    icon: ReceiptText,
  },
  {
    title: "Menunggu pembayaran",
    value: "0",
    icon: Banknote,
  },
  {
    title: "Payout tertunda",
    value: "0",
    icon: HandCoins,
  },
  {
    title: "Sengketa terbuka",
    value: "0",
    icon: LifeBuoy,
  },
]

export default function DashboardPage() {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Ringkasan operasional transaksi rekber.
          </p>
        </div>
        <Button asChild>
          <Link href="/transactions/new">
            Buat transaksi
            <ArrowRight />
          </Link>
        </Button>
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
          <div className="rounded-md border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
            Belum ada aktivitas.
          </div>
        </CardContent>
      </Card>
    </>
  )
}
