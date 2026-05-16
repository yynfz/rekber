import Link from "next/link"
import { Info, UserPlus } from "lucide-react"

import { signUpWithPassword } from "@/app/actions/auth"
import { PasswordField } from "@/app/(auth)/password-field"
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

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daftar</CardTitle>
        <CardDescription>Buat profil pembeli (buyer) untuk mulai transaksi.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={signUpWithPassword} className="grid gap-4">
          {params.error ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {params.error}
            </p>
          ) : null}
          <div className="grid gap-2">
            <Label htmlFor="fullName">Nama lengkap</Label>
            <Input
              id="fullName"
              name="fullName"
              autoComplete="name"
              placeholder="Contoh: Sugeng Waluyo"
              minLength={2}
              required
            />
          </div>
          <div className="flex gap-3 rounded-md border bg-secondary/40 p-3 text-sm text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" />
            <p>
              Setelah masuk, Anda otomatis mendapatkan role akun pembeli (buyer) dan 
              perlu claim username (nama_toko) untuk mendapatkan role penjual (seller) melalui menu Pengaturan.
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Contoh: sugengwaluyo.id@gmail.com"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <PasswordField autoComplete="new-password" />
            <p className="text-xs text-muted-foreground">
              Gunakan kombinasi password angka dan simbol jika dibutuhkan.
            </p>
          </div>
          <Button type="submit">
            <UserPlus />
            Daftar
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Sudah punya akun?{" "}
          <Link className="font-medium text-primary" href="/login">
            Masuk
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
