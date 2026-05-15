import Link from "next/link"
import { Plus, ReceiptText } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function TransactionsPage() {
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal">Transaksi</h1>
          <p className="text-sm text-muted-foreground">
            Daftar transaksi pembeli dan penjual.
          </p>
        </div>
        <Button asChild>
          <Link href="/transactions/new">
            <Plus />
            Baru
          </Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Semua transaksi</CardTitle>
          <CardDescription>
            Data transaksi akan dibaca dari Prisma pada iterasi berikutnya.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
            <ReceiptText className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Belum ada transaksi.
            </p>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
