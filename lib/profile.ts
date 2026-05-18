import "server-only"

import { prisma } from "@/lib/prisma"
import type { AuthClaims } from "@/lib/auth"

export async function getCurrentProfile(claims: AuthClaims) {
  return prisma.profile.findUnique({
    where: {
      id: claims.sub,
    },
  })
}
