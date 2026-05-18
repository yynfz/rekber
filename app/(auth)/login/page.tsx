import Link from "next/link"
import { LogIn } from "lucide-react"

import { signInWithPassword } from "@/app/actions/auth"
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

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams

  return (
    <Card>
      <CardHeader>
        <CardTitle>Masuk</CardTitle>
        <CardDescription>Gunakan akun Rekber Mufakat Anda.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={signInWithPassword} className="grid gap-4">
          {params.error ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {params.error}
            </p>
          ) : null}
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
            <PasswordField
              autoComplete="current-password"
              placeholder="Inputkan password Anda"
            />
          </div>
          <Button type="submit">
            <LogIn />
            Masuk
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Belum punya akun?{" "}
          <Link className="font-medium text-primary" href="/register">
            Daftar
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
