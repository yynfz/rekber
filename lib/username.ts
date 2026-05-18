export const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/

export function normalizeUsername(value: unknown) {
  if (typeof value !== "string") {
    return ""
  }

  return value.trim().replace(/^@+/, "").toLowerCase()
}

export function isValidUsername(value: string) {
  return USERNAME_PATTERN.test(value)
}

export const USERNAME_HELP =
  "Gunakan 3-30 karakter: huruf kecil, angka, dan underscore."
