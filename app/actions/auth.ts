"use server"

import { redirect } from "next/navigation"
import { z } from "zod"

import { prisma } from "@/lib/prisma"
import { createClient } from "@/lib/supabase/server"
import { normalizeUsername, USERNAME_HELP, USERNAME_PATTERN } from "@/lib/username"
import { UserRole } from "@/prisma/generated/client/client"

const authSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
})

const signUpSchema = authSchema.extend({
  fullName: z.string().trim().min(2).max(120),
  username: z
    .string()
    .transform(normalizeUsername)
    .refine((value) => USERNAME_PATTERN.test(value), USERNAME_HELP),
})

function redirectWithAuthError(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`)
}

export async function signInWithPassword(formData: FormData) {
  const parsed = authSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })

  if (!parsed.success) {
    redirectWithAuthError("/login", "Email atau password tidak valid.")
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)

  if (error) {
    redirectWithAuthError("/login", error.message)
  }

  redirect("/dashboard")
}

export async function signUpWithPassword(formData: FormData) {
  const parsed = signUpSchema.safeParse({
    fullName: formData.get("fullName"),
    username: formData.get("username"),
    email: formData.get("email"),
    password: formData.get("password"),
  })

  if (!parsed.success) {
    redirectWithAuthError(
      "/register",
      parsed.error.issues[0]?.message ?? "Data registrasi tidak valid.",
    )
  }

  const existingUsername = await prisma.profile.findUnique({
    where: {
      username: parsed.data.username,
    },
    select: {
      id: true,
    },
  })

  if (existingUsername) {
    redirectWithAuthError("/register", "Username sudah digunakan.")
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
  })

  if (error) {
    redirectWithAuthError("/register", error.message)
  }

  if (data.user) {
    await prisma.profile.upsert({
      where: {
        id: data.user.id,
      },
      create: {
        id: data.user.id,
        email: parsed.data.email,
        fullName: parsed.data.fullName,
        username: parsed.data.username,
        role: UserRole.buyer,
      },
      update: {
        email: parsed.data.email,
        fullName: parsed.data.fullName,
      },
    })

    await prisma.profile.updateMany({
      where: {
        id: data.user.id,
        username: null,
      },
      data: {
        username: parsed.data.username,
      },
    })
  }

  redirect("/dashboard")
}

export async function signOut() {
  const supabase = await createClient()

  await supabase.auth.signOut()
  redirect("/login")
}
