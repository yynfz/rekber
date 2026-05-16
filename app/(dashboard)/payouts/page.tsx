import { HandCoins } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function PayoutsPage() {
  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Payout</h1>
        <p className="text-sm text-muted-foreground">
          Rilis dana kepada penjual setelah transaksi selesai dan terverifikasi
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Daftar payout</CardTitle>
          <CardDescription>
            Approval dan audit payout akan dipisah dari konfirmasi pembayaran.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
            <HandCoins className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Belum ada payout.
            </p>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
