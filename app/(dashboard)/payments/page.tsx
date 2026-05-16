import { Banknote } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function PaymentsPage() {
  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Pembayaran</h1>
        <p className="text-sm text-muted-foreground">
          Verifikasi dana masuk dan bukti transfer
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Daftar pembayaran</CardTitle>
          <CardDescription>
            {/* TODO: Payment gateway dan upload bukti akan ditambahkan setelah fondasi siap. */}
            Payment gateway dan upload bukti akan ditambahkan setelah fondasi siap.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
            <Banknote className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Belum ada pembayaran.
            </p>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
