import { ReceiptText } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">
          Detail transaksi
        </h1>
        <p className="text-sm text-muted-foreground">{id}</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
          <CardDescription>
            Status, pembayaran, payout, dan sengketa akan tersambung di sini.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
            <ReceiptText className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Transaksi berhasil dibuat.
            </p>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
