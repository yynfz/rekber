import { AtSign, UserRound } from "lucide-react"

import { setUsername } from "@/app/actions/profile"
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
import { requireUser } from "@/lib/auth"
import { getCurrentProfile } from "@/lib/profile"

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>
}) {
  const params = await searchParams
  const claims = await requireUser()
  const profile = await getCurrentProfile(claims)

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Pengaturan</h1>
        <p className="text-sm text-muted-foreground">
          Profil akun dan preferensi dasar.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Profil</CardTitle>
          <CardDescription>
            Data ini dibuat dari Supabase Auth dan profil aplikasi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-4 rounded-md border bg-background p-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <UserRound className="size-5" />
            </div>
            <div className="grid gap-1 text-sm">
              <p className="font-medium">
                {profile?.fullName ?? "Nama belum diisi"}
              </p>
              <p className="text-muted-foreground">
                {profile?.email ?? claims.email ?? "Email belum tersedia"}
              </p>
              <p className="text-muted-foreground">
                Username:{" "}
                {profile?.username ? `@${profile.username}` : "Belum dibuat"}
              </p>
              <p className="capitalize text-muted-foreground">
                Role: {profile?.role.replace("_", " ") ?? "buyer"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Username seller</CardTitle>
          <CardDescription>
            Username dipakai agar pembeli bisa memilih seller tanpa UUID profil.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {params.error ? (
            <p className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {params.error}
            </p>
          ) : null}
          {params.success === "username" ? (
            <p className="mb-4 rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">
              Username berhasil dibuat.
            </p>
          ) : null}
          {profile?.username ? (
            <div className="flex items-start gap-4 rounded-md border bg-background p-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <AtSign className="size-5" />
              </div>
              <div>
                <p className="font-medium">@{profile.username}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Username sudah dibuat dan tidak bisa diubah.
                </p>
              </div>
            </div>
          ) : (
            <form action={setUsername} className="grid max-w-md gap-4">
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
                  Sekali dibuat tidak bisa diubah. Gunakan 3-30 karakter:
                  huruf kecil, angka, dan underscore.
                </p>
              </div>
              <Button type="submit" className="w-fit">
                <AtSign />
                Buat username
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </>
  )
}
