import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { TransactionForm } from "@/app/(dashboard)/transactions/new/transaction-form"

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">
          Buat transaksi
        </h1>
        <p className="text-sm text-muted-foreground">
          Catat detail deal, nominal, dan pembagian biaya rekber.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Detail transaksi</CardTitle>
          <CardDescription>
            Isi email atau username seller, atau kosongkan untuk membuat draft.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TransactionForm error={params.error} />
        </CardContent>
      </Card>
    </>
  )
}
