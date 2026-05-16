import Link from "next/link"
import { UserPlus } from "lucide-react"

import { signUpWithPassword } from "@/app/actions/auth"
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
        <CardDescription>Buat profil pembeli untuk mulai transaksi.</CardDescription>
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
              minLength={2}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              name="username"
              autoComplete="username"
              pattern="[a-z0-9_]{3,30}"
              placeholder="nama_toko"
              minLength={3}
              maxLength={30}
              required
            />
            <p className="text-xs text-muted-foreground">
              Sekali dibuat tidak bisa diubah. Gunakan huruf kecil, angka, atau
              underscore.
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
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
