import { createClient } from "@/lib/supabase/server"
import { TopBar } from "@/components/layout/TopBar"
import { ClientsTable } from "@/components/clients/ClientsTable"

export default async function ClientsPage() {
  const supabase = await createClient()

  const { data: clients } = await supabase
    .from("clients")
    .select("*")
    .order("created_at", { ascending: false })

  return (
    <div className="flex flex-col flex-1">
      <TopBar title="Clientes" subtitle={`${clients?.length ?? 0} clientes en total`} />
      <div className="p-6">
        <ClientsTable initialClients={clients ?? []} />
      </div>
    </div>
  )
}
