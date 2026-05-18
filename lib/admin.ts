import "server-only"

import { redirect } from "next/navigation"

import { getCurrentUserClaims } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { UserRole } from "@/prisma/generated/client/client"

const adminRoles = new Set<UserRole>([UserRole.admin, UserRole.super_admin])

export async function requireAdmin() {
  const claims = await getCurrentUserClaims()

  if (!claims) {
    redirect("/login")
  }

  const profile = await prisma.profile.findUnique({
    where: {
      id: claims.sub,
    },
    select: {
      role: true,
    },
  })

  if (!profile || !adminRoles.has(profile.role)) {
    redirect("/dashboard")
  }

  return claims
}

