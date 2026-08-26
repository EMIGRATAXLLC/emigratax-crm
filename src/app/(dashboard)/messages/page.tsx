import { createClient } from "@/lib/supabase/server"
import { TopBar } from "@/components/layout/TopBar"
import { MessagesInbox } from "@/components/messages/MessagesInbox"

export default async function MessagesPage() {
  const supabase = await createClient()

  const [msgsRes, clientsRes] = await Promise.all([
    supabase.from("messages")
      .select("*, clients(first_name, last_name, email)")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("clients")
      .select("id, first_name, last_name, email")
      .order("first_name"),
  ])

  return (
    <div className="flex flex-col flex-1">
      <TopBar title="Bandeja de Mensajes" subtitle="Comunicación unificada con clientes" />
      <div className="flex-1 flex overflow-hidden" style={{ height: "calc(100vh - 64px)" }}>
        <MessagesInbox
          initialMessages={msgsRes.data ?? []}
          clients={clientsRes.data ?? []}
        />
      </div>
    </div>
  )
}
