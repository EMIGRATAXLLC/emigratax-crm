// @ts-nocheck
"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createClient as createSupabase } from "@/lib/supabase/client"
import { formatDateTime, formatDate } from "@/lib/utils"
import { Plus, Calendar, Clock, MapPin, Video, Loader2, ChevronLeft, ChevronRight } from "lucide-react"

const STATUS_MAP: Record<string, { label: string; variant: any }> = {
  scheduled: { label: "Programada", variant: "default" },
  confirmed: { label: "Confirmada", variant: "success" },
  completed: { label: "Completada", variant: "success" },
  cancelled: { label: "Cancelada", variant: "destructive" },
  no_show: { label: "No asistió", variant: "secondary" },
}

const SERVICES = [
  { value: "tax_preparation", label: "Impuestos" },
  { value: "immigration", label: "Inmigración" },
  { value: "accounting", label: "Contabilidad" },
  { value: "payroll", label: "Nómina" },
  { value: "business_formation", label: "Formación de negocios" },
  { value: "insurance", label: "Seguros" },
]

interface Props {
  initialAppointments: any[]
  clients: { id: string; first_name: string; last_name: string }[]
}

export function AppointmentsCalendar({ initialAppointments, clients }: Props) {
  const [appointments, setAppointments] = useState(initialAppointments)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [form, setForm] = useState({
    client_id: "", title: "", service_type: "tax_preparation",
    start_time: "", end_time: "", location: "", meeting_url: "", notes: "",
  })

  const supabase = createSupabase()

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const { data, error } = await supabase
      .from("appointments")
      .insert({ ...form, status: "scheduled" })
      .select("*, clients(first_name, last_name)")
      .single()

    setLoading(false)
    if (!error && data) {
      setAppointments([...appointments, data])
      setDialogOpen(false)
      setForm({ client_id: "", title: "", service_type: "tax_preparation", start_time: "", end_time: "", location: "", meeting_url: "", notes: "" })
    }
  }

  async function updateStatus(id: string, status: string) {
    await supabase.from("appointments").update({ status }).eq("id", id)
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a))
  }

  // Calendar grid
  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const blanks = Array.from({ length: firstDay }, (_, i) => i)

  function getApptsForDay(day: number) {
    return appointments.filter(a => {
      const d = new Date(a.start_time)
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day
    })
  }

  const monthNames = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"]
  const dayNames = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"]

  // Upcoming appointments (next 7 days)
  const now = new Date()
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
  const upcoming = appointments
    .filter(a => new Date(a.start_time) >= now && new Date(a.start_time) <= nextWeek)
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div />
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="w-4 h-4" />Agendar cita
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">
                  {monthNames[month]} {year}
                </CardTitle>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon"
                    onClick={() => setCurrentMonth(new Date(year, month - 1))}>
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon"
                    onClick={() => setCurrentMonth(new Date(year, month + 1))}>
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-lg overflow-hidden border border-gray-200">
                {dayNames.map(d => (
                  <div key={d} className="bg-gray-50 text-center text-xs font-semibold text-gray-500 py-2">{d}</div>
                ))}
                {blanks.map(i => <div key={`b${i}`} className="bg-white h-20" />)}
                {days.map(day => {
                  const dayAppts = getApptsForDay(day)
                  const isToday = new Date().getDate() === day && new Date().getMonth() === month && new Date().getFullYear() === year
                  return (
                    <div key={day} className={`bg-white h-20 p-1.5 ${isToday ? "ring-2 ring-blue-500 ring-inset" : ""}`}>
                      <span className={`text-xs font-medium ${isToday ? "text-blue-600" : "text-gray-700"}`}>{day}</span>
                      <div className="space-y-0.5 mt-0.5">
                        {dayAppts.slice(0, 2).map(a => (
                          <div key={a.id} className="text-xs bg-blue-100 text-blue-700 rounded px-1 truncate">
                            {new Date(a.start_time).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })} {a.clients?.first_name}
                          </div>
                        ))}
                        {dayAppts.length > 2 && (
                          <div className="text-xs text-gray-400">+{dayAppts.length - 2} más</div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Upcoming sidebar */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Próximos 7 días</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-gray-100">
                {upcoming.length === 0 ? (
                  <p className="text-center py-8 text-sm text-gray-400">Sin citas próximas</p>
                ) : upcoming.map(appt => (
                  <div key={appt.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">{appt.title}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {appt.clients?.first_name} {appt.clients?.last_name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1 text-xs text-gray-400">
                          <Clock className="w-3 h-3" />
                          {formatDateTime(appt.start_time)}
                        </div>
                        {appt.location && (
                          <div className="flex items-center gap-1.5 mt-0.5 text-xs text-gray-400">
                            <MapPin className="w-3 h-3" />{appt.location}
                          </div>
                        )}
                        {appt.meeting_url && (
                          <a href={appt.meeting_url} target="_blank" className="flex items-center gap-1.5 mt-0.5 text-xs text-blue-500 hover:underline">
                            <Video className="w-3 h-3" />Unirse a la llamada
                          </a>
                        )}
                      </div>
                      <Badge variant={STATUS_MAP[appt.status]?.variant} className="shrink-0">
                        {STATUS_MAP[appt.status]?.label}
                      </Badge>
                    </div>
                    {appt.status === "scheduled" && (
                      <div className="flex gap-1 mt-2">
                        <Button variant="outline" size="sm" className="text-xs h-7 flex-1" onClick={() => updateStatus(appt.id, "confirmed")}>
                          Confirmar
                        </Button>
                        <Button variant="ghost" size="sm" className="text-xs h-7 text-red-500 hover:text-red-600 flex-1" onClick={() => updateStatus(appt.id, "cancelled")}>
                          Cancelar
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* New Appointment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Nueva cita</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Cliente *</label>
              <Select value={form.client_id} onValueChange={v => setForm(f => ({ ...f, client_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Seleccionar cliente..." /></SelectTrigger>
                <SelectContent>
                  {clients.map(c => <SelectItem key={c.id} value={c.id}>{c.first_name} {c.last_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Título *</label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required placeholder="Consulta de impuestos" />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Servicio</label>
              <Select value={form.service_type} onValueChange={v => setForm(f => ({ ...f, service_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SERVICES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">Inicio *</label>
                <Input type="datetime-local" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">Fin *</label>
                <Input type="datetime-local" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} required />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Lugar (opcional)</label>
              <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Oficina, dirección..." />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">URL de videollamada (opcional)</label>
              <Input value={form.meeting_url} onChange={e => setForm(f => ({ ...f, meeting_url: e.target.value }))} placeholder="https://zoom.us/..." />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={loading}>
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Guardando...</> : "Crear cita"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
