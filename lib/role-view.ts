import "server-only"

import { cookies } from "next/headers"

import { UserRole } from "@/prisma/generated/client/client"

export const ROLE_VIEW_COOKIE = "rekber_role_view"

export const roleViewValues = [
  UserRole.buyer,
  UserRole.buyer_seller,
  UserRole.admin,
] as const

export type RoleViewValue = (typeof roleViewValues)[number]

export function isAdminRole(role: UserRole | undefined) {
  return role === UserRole.admin || role === UserRole.super_admin
}

export async function getEffectiveRole(actualRole: UserRole | undefined) {
  const role = actualRole ?? UserRole.buyer

  if (!isAdminRole(role)) {
    return role
  }

  const cookieStore = await cookies()
  const roleView = cookieStore.get(ROLE_VIEW_COOKIE)?.value

  if (roleViewValues.includes(roleView as RoleViewValue)) {
    return roleView as RoleViewValue
  }

  return role
}
