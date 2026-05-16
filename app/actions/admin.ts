"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { getCurrentUserClaims } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { UserRole } from "@/prisma/generated/client/client"

const adminRoles = new Set<UserRole>([UserRole.admin, UserRole.super_admin])

async function requireAdmin() {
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

const approveSellerSchema = z.object({
  profileId: z.string().uuid(),
})

export async function approveBuyerSellerClaim(formData: FormData) {
  await requireAdmin()

  const parsed = approveSellerSchema.safeParse({
    profileId: formData.get("profileId"),
  })

  if (!parsed.success) {
    redirect("/admin?error=invalid-profile")
  }

  await prisma.profile.updateMany({
    where: {
      id: parsed.data.profileId,
      role: UserRole.buyer_seller,
      isVerified: false,
    },
    data: {
      isVerified: true,
    },
  })

  revalidatePath("/admin")
  revalidatePath("/settings")
  redirect("/admin?success=buyer_seller_approved")
}
