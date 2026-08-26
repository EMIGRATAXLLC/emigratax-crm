import { createClient } from "@/lib/supabase/server"
import { TopBar } from "@/components/layout/TopBar"
import { AppointmentsCalendar } from "@/components/appointments/AppointmentsCalendar"

export default async function AppointmentsPage() {
  const supabase = await createClient()

  const [apptsRes, clientsRes] = await Promise.all([
    supabase.from("appointments")
      .select("*, clients(first_name, last_name)")
      .order("start_time"),
    supabase.from("clients")
      .select("id, first_name, last_name")
      .eq("status", "active")
      .order("first_name"),
  ])

  return (
    <div className="flex flex-col flex-1">
      <TopBar title="Citas y Agenda" subtitle="Calendario de citas con clientes" />
      <div className="p-6">
        <AppointmentsCalendar
          initialAppointments={apptsRes.data ?? []}
          clients={clientsRes.data ?? []}
        />
      </div>
    </div>
  )
}
