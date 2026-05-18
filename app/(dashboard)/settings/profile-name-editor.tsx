"use client"

import { useState } from "react"
import { Pencil, Save, X } from "lucide-react"

import { updateProfile } from "@/app/actions/profile"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type ProfileNameEditorProps = {
  fullName: string | null | undefined
}

export function ProfileNameEditor({ fullName }: ProfileNameEditorProps) {
  const [isEditing, setIsEditing] = useState(false)

  if (!isEditing) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Edit nama lengkap"
        title="Edit nama lengkap"
        onClick={() => setIsEditing(true)}
      >
        <Pencil />
      </Button>
    )
  }

  return (
    <form action={updateProfile} className="mt-4 grid gap-4 rounded-md border bg-background p-4">
      <div className="grid gap-2">
        <Label htmlFor="fullName">Nama lengkap</Label>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          defaultValue={fullName ?? ""}
          placeholder="Nama lengkap"
          minLength={2}
          maxLength={120}
          required
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="w-fit">
          <Save />
          Simpan
        </Button>
        <Button
          type="button"
          variant="outline"
          className="w-fit"
          onClick={() => setIsEditing(false)}
        >
          <X />
          Batal
        </Button>
      </div>
    </form>
  )
}
