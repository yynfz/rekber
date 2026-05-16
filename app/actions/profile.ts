"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { getCurrentUserClaims } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { normalizeUsername, USERNAME_HELP, USERNAME_PATTERN } from "@/lib/username"
import { UserRole } from "@/prisma/generated/client/client"

const usernameSchema = z.object({
  username: z
    .string()
    .transform(normalizeUsername)
    .refine((value) => USERNAME_PATTERN.test(value), USERNAME_HELP),
})

function redirectWithSettingsError(error: string): never {
  redirect(`/settings?error=${encodeURIComponent(error)}`)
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
