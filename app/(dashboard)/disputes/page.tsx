import { LifeBuoy } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function DisputesPage() {
  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Sengketa</h1>
        <p className="text-sm text-muted-foreground">
          Kelola komplain transaksi dan keputusan resolusi sengketa
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Daftar sengketa</CardTitle>
          <CardDescription>
            Setiap perubahan status sengketa akan masuk audit event.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-md border border-dashed text-center">
            <LifeBuoy className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Belum ada sengketa.
            </p>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
