import "server-only"

import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"

export type AuthClaims = {
  sub: string
  email?: string
  [key: string]: unknown
}

export async function getCurrentUserClaims() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()

  if (error || typeof data?.claims?.sub !== "string") {
    return null
  }

  return data.claims as AuthClaims
}

export async function requireUser() {
  const claims = await getCurrentUserClaims()

  if (!claims) {
    redirect("/login")
  }

  return claims
}
