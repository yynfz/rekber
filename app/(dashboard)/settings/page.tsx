import { UserRound } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { requireUser } from "@/lib/auth"
import { getCurrentProfile } from "@/lib/profile"

export default async function SettingsPage() {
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
              <p className="capitalize text-muted-foreground">
                Role: {profile?.role.replace("_", " ") ?? "buyer"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
