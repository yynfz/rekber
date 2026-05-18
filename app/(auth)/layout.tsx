import { redirect } from "next/navigation"

import { getCurrentUserClaims } from "@/lib/auth"

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const claims = await getCurrentUserClaims()

  if (claims) {
    redirect("/dashboard")
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">{children}</div>
    </main>
  )
}
