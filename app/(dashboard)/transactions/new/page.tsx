import { Plus } from "lucide-react"

import { createTransactionFormAction } from "@/app/actions/transactions"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">
          Buat transaksi
        </h1>
        <p className="text-sm text-muted-foreground">
          Catat detail deal, nominal, dan pembagian biaya rekber.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Detail transaksi</CardTitle>
          <CardDescription>
            Seller ID dapat dikosongkan untuk membuat draft.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createTransactionFormAction} className="grid gap-5">
            {params.error ? (
              <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {params.error}
              </p>
            ) : null}
            <div className="grid gap-2">
              <Label htmlFor="title">Judul</Label>
              <Input
                id="title"
                name="title"
                placeholder="iPhone 15 Pro 256GB"
                minLength={3}
                maxLength={160}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Deskripsi</Label>
              <Textarea
                id="description"
                name="description"
                placeholder="Kondisi barang, kelengkapan, dan kesepakatan pengiriman."
                maxLength={2000}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="amount">Nominal transaksi</Label>
                <Input
                  id="amount"
                  name="amount"
                  inputMode="numeric"
                  placeholder="250000"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="feePayer">Pembayar biaya</Label>
                <select
                  id="feePayer"
                  name="feePayer"
                  defaultValue="buyer"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="buyer">Pembeli</option>
                  <option value="seller">Penjual</option>
                  <option value="split">Split</option>
                </select>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="sellerId">Seller ID</Label>
                <Input
                  id="sellerId"
                  name="sellerId"
                  placeholder="UUID profil penjual"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="deadlineAt">Deadline</Label>
                <Input id="deadlineAt" name="deadlineAt" type="datetime-local" />
              </div>
            </div>
            <Button type="submit" className="w-full sm:w-fit">
              <Plus />
              Simpan transaksi
            </Button>
          </form>
        </CardContent>
      </Card>
    </>
  )
}
