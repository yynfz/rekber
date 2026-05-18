import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { TransactionForm } from "@/app/(dashboard)/transactions/new/transaction-form"
import { requireUser } from "@/lib/auth"
import { getCurrentProfile } from "@/lib/profile"
import { getEffectiveRole } from "@/lib/role-view"

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; mode?: string }>
}) {
  const params = await searchParams
  const claims = await requireUser()
  const profile = await getCurrentProfile(claims)
  const effectiveRole = await getEffectiveRole(profile?.role)
  const mode = params.mode === "seller" ? "seller" : "buyer"
  const canCreateSellerInvoice =
    effectiveRole === "buyer_seller" ||
    effectiveRole === "admin" ||
    effectiveRole === "super_admin"

  if (mode === "seller" && !canCreateSellerInvoice) {
    return (
      <>
        <div>
          <h1 className="text-2xl font-semibold tracking-normal">
            Buat invoice sebagai seller
          </h1>
          <p className="text-sm text-muted-foreground">
            Fitur ini tersedia setelah akun Anda menjadi buyer & seller.
          </p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Ajukan buyer & seller</CardTitle>
            <CardDescription>
              Anda tetap bisa membuat transaksi sebagai pembeli. Untuk membuat
              invoice yang dapat dibagikan ke pembeli, ajukan buyer & seller
              terlebih dahulu.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/settings">Buka Pengaturan</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/transactions/new?mode=buyer">
                Lanjut sebagai pembeli
              </Link>
            </Button>
          </CardContent>
        </Card>
      </>
    )
  }

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">
          {mode === "seller" ? "Buat invoice" : "Buat transaksi"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {mode === "seller"
            ? "Catat detail invoice untuk dibagikan kepada pembeli."
            : "Catat detail deal, nominal, dan pembagian biaya rekber."}
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Detail transaksi</CardTitle>
          <CardDescription>
            {mode === "seller"
              ? "Pembeli dapat menerima link invoice setelah transaksi dibuat."
              : "Isi email atau username seller, atau kosongkan untuk membuat draft."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TransactionForm error={params.error} mode={mode} />
        </CardContent>
      </Card>
    </>
  )
}
