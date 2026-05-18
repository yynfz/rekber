"use server"

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"

import { getCurrentUserClaims } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import {
  isAdminRole,
  ROLE_VIEW_COOKIE,
  roleViewValues,
} from "@/lib/role-view"
import { normalizeUsername, USERNAME_HELP, USERNAME_PATTERN } from "@/lib/username"
import { UserRole } from "@/prisma/generated/client/client"

const usernameSchema = z.object({
  username: z
    .string()
    .transform(normalizeUsername)
    .refine((value) => USERNAME_PATTERN.test(value), USERNAME_HELP),
})

const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter.")
    .max(120, "Nama maksimal 120 karakter."),
})
const roleViewSchema = z.object({
  roleView: z.enum(roleViewValues),
})

function redirectWithSettingsError(error: string): never {
  redirect(`/settings?error=${encodeURIComponent(error)}`)
}

export async function updateProfile(formData: FormData) {
  const claims = await getCurrentUserClaims()

  if (!claims) {
    redirect("/login")
  }

  const parsed = profileSchema.safeParse({
    fullName: formData.get("fullName"),
  })

  if (!parsed.success) {
    redirectWithSettingsError(
      parsed.error.issues[0]?.message ?? "Profil tidak valid.",
    )
  }

  await prisma.profile.upsert({
    where: {
      id: claims.sub,
    },
    create: {
      id: claims.sub,
      email: typeof claims.email === "string" ? claims.email : undefined,
      fullName: parsed.data.fullName,
      role: UserRole.buyer,
    },
    update: {
      fullName: parsed.data.fullName,
    },
  })

  revalidatePath("/settings")
  revalidatePath("/dashboard")
  redirect("/settings?success=profile")
}

export async function claimSellerRole() {
  const claims = await getCurrentUserClaims()

  if (!claims) {
    redirect("/login")
  }

  const profile = await prisma.profile.findUnique({
    where: {
      id: claims.sub,
    },
    select: {
      isVerified: true,
      role: true,
    },
  })

  if (
    profile?.role === UserRole.admin ||
    profile?.role === UserRole.super_admin
  ) {
    redirectWithSettingsError("Akun admin tidak perlu mengajukan role penjual (seller).")
  }

  if (profile?.role === UserRole.buyer_seller) {
    redirect(
      profile.isVerified
        ? "/settings?success=buyer_seller_verified"
        : "/settings?success=buyer_seller_claim",
    )
  }

  await prisma.profile.upsert({
    where: {
      id: claims.sub,
    },
    create: {
      id: claims.sub,
      email: typeof claims.email === "string" ? claims.email : undefined,
      role: UserRole.buyer_seller,
      isVerified: false,
    },
    update: {
      role: UserRole.buyer_seller,
      isVerified: false,
    },
  })

  revalidatePath("/settings")
  revalidatePath("/dashboard")
  redirect("/settings?success=buyer_seller_claim")
}

export async function setUsername(formData: FormData) {
  const claims = await getCurrentUserClaims()

  if (!claims) {
    redirect("/login")
  }

  const parsed = usernameSchema.safeParse({
    username: formData.get("username"),
  })

  if (!parsed.success) {
    redirectWithSettingsError(
      parsed.error.issues[0]?.message ?? "Username tidak valid.",
    )
  }

  const profile = await prisma.profile.findUnique({
    where: {
      id: claims.sub,
    },
    select: {
      username: true,
    },
  })

  if (profile?.username) {
    redirectWithSettingsError("Username sudah pernah dibuat dan tidak bisa diubah.")
  }

  const existingUsername = await prisma.profile.findUnique({
    where: {
      username: parsed.data.username,
    },
    select: {
      id: true,
    },
  })

  if (existingUsername && existingUsername.id !== claims.sub) {
    redirectWithSettingsError("Username sudah digunakan.")
  }

  await prisma.profile.upsert({
    where: {
      id: claims.sub,
    },
    create: {
      id: claims.sub,
      email: typeof claims.email === "string" ? claims.email : undefined,
      username: parsed.data.username,
      role: UserRole.buyer,
    },
    update: {
      username: parsed.data.username,
    },
  })

  revalidatePath("/settings")
  revalidatePath("/transactions/new")
  redirect("/settings?success=username")
}

export async function setRoleView(formData: FormData) {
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

  if (!isAdminRole(profile?.role)) {
    redirect("/dashboard")
  }

  const parsed = roleViewSchema.safeParse({
    roleView: formData.get("roleView"),
  })

  if (!parsed.success) {
    redirect("/dashboard")
  }

  const cookieStore = await cookies()

  if (parsed.data.roleView === UserRole.admin) {
    cookieStore.delete(ROLE_VIEW_COOKIE)
  } else {
    cookieStore.set(ROLE_VIEW_COOKIE, parsed.data.roleView, {
      path: "/",
      sameSite: "lax",
      httpOnly: true,
    })
  }

  revalidatePath("/dashboard")
  revalidatePath("/transactions")
  revalidatePath("/transactions/new")
  redirect("/dashboard")
}
