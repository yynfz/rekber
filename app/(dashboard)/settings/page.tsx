import { AtSign, Clock3, Store, UserRound } from "lucide-react"

import { claimSellerRole, setUsername } from "@/app/actions/profile"
import { ProfileNameEditor } from "@/app/(dashboard)/settings/profile-name-editor"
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

function formatRole(role: string | undefined) {
  if (role === "buyer_seller") {
    return "buyer & seller"
  }

  return role?.replace("_", " ") ?? "buyer"
}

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
            Informasi ini membantu pembeli dan penjual mengenali akun Anda.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          {params.success === "profile" ? (
            <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">
              Profil berhasil diperbarui.
            </p>
          ) : null}
          {params.success === "buyer_seller_claim" ? (
            <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">
              Pengajuan seller berhasil dikirim dan menunggu persetujuan admin.
            </p>
          ) : null}
          {params.success === "buyer_seller_verified" ? (
            <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-primary">
              Akun Anda sudah berstatus buyer & seller terverifikasi.
            </p>
          ) : null}
          <div className="rounded-md border bg-background p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <UserRound className="size-5" />
                </div>
                <div className="grid min-w-0 gap-1 text-sm">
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
                  <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                    <span className="capitalize">
                      Role: {formatRole(profile?.role)}
                    </span>
                    {profile?.role === "buyer_seller" ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                        <Clock3 className="size-3" />
                        {profile.isVerified
                          ? "Seller terverifikasi"
                          : "Menunggu persetujuan admin"}
                      </span>
                    ) : null}
                    {(!profile || profile.role === "buyer") ? (
                      <form action={claimSellerRole}>
                        <Button type="submit" variant="outline" size="sm">
                          <Store />
                          Ajukan seller
                        </Button>
                      </form>
                    ) : null}
                  </div>
                </div>
              </div>
              <ProfileNameEditor fullName={profile?.fullName} />
            </div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Username seller</CardTitle>
          <CardDescription>
            Username dipakai agar pembeli bisa memilih seller dengan mudah.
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
