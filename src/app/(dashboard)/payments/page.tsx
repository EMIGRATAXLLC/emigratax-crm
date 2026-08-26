import { createClient } from "@/lib/supabase/server"
import { TopBar } from "@/components/layout/TopBar"
import { PaymentsManager } from "@/components/payments/PaymentsManager"

export default async function PaymentsPage() {
  const supabase = await createClient()

  const [invoicesRes, clientsRes] = await Promise.all([
    supabase.from("invoices")
      .select("*, clients(first_name, last_name, email)")
      .order("created_at", { ascending: false }),
    supabase.from("clients")
      .select("id, first_name, last_name, email")
      .eq("status", "active")
      .order("first_name"),
  ])

  return (
    <div className="flex flex-col flex-1">
      <TopBar title="Pagos y Facturación" subtitle="Gestión de facturas y cobros" />
      <div className="p-6">
        <PaymentsManager
          initialInvoices={invoicesRes.data ?? []}
          clients={clientsRes.data ?? []}
        />
      </div>
    </div>
  )
}
