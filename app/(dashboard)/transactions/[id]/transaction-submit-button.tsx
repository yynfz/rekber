"use client"

import { useFormStatus } from "react-dom"

import { Button } from "@/components/ui/button"

type TransactionSubmitButtonProps = {
  label: string
  pendingLabel: string
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
  className?: string
}

export function TransactionSubmitButton({
  label,
  pendingLabel,
  variant,
  className,
}: TransactionSubmitButtonProps) {
  const { pending } = useFormStatus()

  return (
    <Button
      type="submit"
      variant={variant}
      className={className}
      disabled={pending}
    >
      {pending ? pendingLabel : label}
    </Button>
  )
}
