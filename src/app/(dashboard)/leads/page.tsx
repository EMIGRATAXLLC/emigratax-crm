import { createClient } from "@/lib/supabase/server"
import { TopBar } from "@/components/layout/TopBar"
import { LeadsKanban } from "@/components/leads/LeadsKanban"

export default async function LeadsPage() {
  const supabase = await createClient()

  const { data: leads } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false })

  return (
    <div className="flex flex-col flex-1">
      <TopBar title="Pipeline de Leads" subtitle="Gestiona tus prospectos por etapa" />
      <div className="p-6 flex-1">
        <LeadsKanban initialLeads={leads ?? []} />
      </div>
    </div>
  )
}
