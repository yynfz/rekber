"use client"

import { useState } from "react"
import { LogOut, X } from "lucide-react"
import { useFormStatus } from "react-dom"

import { signOut } from "@/app/actions/auth"
import { setRoleView } from "@/app/actions/profile"
import { Button } from "@/components/ui/button"

type ProfileMenuProps = {
  displayName: string
  actualRole: string
  effectiveRole: string
  canSwitchRole: boolean
}

const roleOptions = [
  ["buyer", "Pembeli"],
  ["buyer_seller", "Buyer & seller"],
  ["admin", "Admin"],
] as const

function formatRole(role: string) {
  if (role === "buyer_seller") {
    return "buyer & seller"
  }

  return role.replace("_", " ")
}

function RoleButton({ label }: { label: string }) {
  const { pending } = useFormStatus()

  return (
    <Button type="submit" variant="outline" size="sm" disabled={pending}>
      {pending ? "Mengganti..." : label}
    </Button>
  )
}

function SignOutButton() {
  const { pending } = useFormStatus()

  return (
    <Button type="submit" variant="outline" size="sm" disabled={pending}>
      <LogOut />
      {pending ? "Keluar..." : "Keluar"}
    </Button>
  )
}

export function ProfileMenu({
  displayName,
  actualRole,
  effectiveRole,
  canSwitchRole,
}: ProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const initial = displayName.trim().charAt(0).toUpperCase() || "U"

  return (
    <div className="relative">
      <Button
        type="button"
        variant="ghost"
        className="h-auto w-full justify-start gap-3 px-2 py-2"
        onClick={() => setIsOpen(true)}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
          {initial}
        </span>
        <span className="min-w-0 text-left">
          <span className="block truncate text-sm font-semibold">
            {displayName}
          </span>
          <span className="block text-xs capitalize text-muted-foreground">
            View as {formatRole(effectiveRole)}
          </span>
        </span>
      </Button>
      {isOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-foreground/20 px-4 backdrop-blur-sm lg:absolute lg:inset-auto lg:bottom-full lg:left-0 lg:mb-2 lg:block lg:bg-transparent lg:px-0 lg:backdrop-blur-0"
          role="presentation"
        >
          <div
            aria-labelledby="profile-menu-title"
            aria-modal="true"
            className="w-full max-w-sm rounded-md border bg-card p-4 shadow-lg lg:w-60"
            role="dialog"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id="profile-menu-title" className="truncate font-semibold">
                  {displayName}
                </h2>
                <p className="text-xs capitalize text-muted-foreground">
                  Actual role: {formatRole(actualRole)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Tutup menu profil"
                onClick={() => setIsOpen(false)}
              >
                <X />
              </Button>
            </div>
            {canSwitchRole ? (
              <div className="mt-4 grid gap-2">
                <p className="text-xs font-medium uppercase text-muted-foreground">
                  View as
                </p>
                {roleOptions.map(([value, label]) => (
                  <form key={value} action={setRoleView}>
                    <input type="hidden" name="roleView" value={value} />
                    <RoleButton
                      label={effectiveRole === value ? `${label} aktif` : label}
                    />
                  </form>
                ))}
              </div>
            ) : null}
            <form action={signOut} className="mt-4">
              <SignOutButton />
            </form>
          </div>
        </div>
      ) : null}
    </div>
  )
}
