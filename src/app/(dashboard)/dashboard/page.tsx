// @ts-nocheck
import { createClient } from "@/lib/supabase/server"
import { TopBar } from "@/components/layout/TopBar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { formatCurrency, formatDateTime, getInitials } from "@/lib/utils"
import {
  Users, DollarSign, FileText, Calendar,
  TrendingUp, Clock, CheckCircle2, AlertCircle
} from "lucide-react"
import Link from "next/link"

const SERVICE_LABELS: Record<string, string> = {
  tax_preparation: "Impuestos",
  immigration: "Inmigración",
  accounting: "Contabilidad",
  payroll: "Nómina",
  business_formation: "Negocios",
  insurance: "Seguros",
}

export default async function DashboardPage() {
  const supabase = await createClient()

  // Parallel data fetch
  const [clientsRes, invoicesRes, appointmentsRes, docsRes, leadsRes] = await Promise.all([
    supabase.from("clients").select("id, status").eq("status", "active"),
    supabase.from("invoices").select("id, total, status, created_at, client_id, description, clients(first_name, last_name)"),
    supabase.from("appointments").select("id, title, start_time, status, client_id, clients(first_name, last_name)").gte("start_time", new Date().toISOString()).order("start_time").limit(5),
    supabase.from("documents").select("id, status").eq("requires_signature", true).neq("status", "signed"),
    supabase.from("leads").select("id, stage").neq("stage", "won").neq("stage", "lost"),
  ])

  const activeClients = clientsRes.data?.length ?? 0
  const allInvoices = invoicesRes.data ?? []
  const totalRevenue = allInvoices.filter(i => i.status === "paid").reduce((sum, i) => sum + (i.total ?? 0), 0)
  const pendingRevenue = allInvoices.filter(i => ["sent", "overdue"].includes(i.status)).reduce((sum, i) => sum + (i.total ?? 0), 0)
  const upcomingAppts = appointmentsRes.data ?? []
  const pendingSignatures = docsRes.data?.length ?? 0
  const activeLeads = leadsRes.data?.length ?? 0
  const recentInvoices = allInvoices.slice(0, 5)

  const kpis = [
    { label: "Clientes activos", value: activeClients, icon: Users, color: "text-blue-600", bg: "bg-blue-50", change: "+3 este mes" },
    { label: "Ingresos cobrados", value: formatCurrency(totalRevenue), icon: DollarSign, color: "text-green-600", bg: "bg-green-50", change: formatCurrency(pendingRevenue) + " pendiente" },
    { label: "Docs. por firmar", value: pendingSignatures, icon: FileText, color: "text-orange-600", bg: "bg-orange-50", change: "requieren acción" },
    { label: "Leads activos", value: activeLeads, icon: TrendingUp, color: "text-purple-600", bg: "bg-purple-50", change: "en pipeline" },
  ]

  const statusBadge = (status: string) => {
    const map: Record<string, { label: string; variant: "success" | "warning" | "destructive" | "secondary" | "default" }> = {
      paid: { label: "Pagado", variant: "success" },
      sent: { label: "Enviado", variant: "warning" },
      overdue: { label: "Vencido", variant: "destructive" },
      draft: { label: "Borrador", variant: "secondary" },
    }
    const s = map[status] ?? { label: status, variant: "secondary" as const }
    return <Badge variant={s.variant}>{s.label}</Badge>
  }

  return (
    <div className="flex flex-col flex-1">
      <TopBar title="Dashboard" subtitle={`Buenos días — ${new Date().toLocaleDateString("es", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}`} />

      <div className="p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map(({ label, value, icon: Icon, color, bg, change }) => (
            <Card key={label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-500">{label}</span>
                  <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center`}>
                    <Icon className={`w-5 h-5 ${color}`} />
                  </div>
                </div>
                <div className="text-2xl font-bold text-gray-900">{value}</div>
                <p className="text-xs text-gray-400 mt-1">{change}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Invoices */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Facturas recientes</CardTitle>
                <Link href="/payments" className="text-sm text-blue-600 hover:underline">Ver todas →</Link>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-gray-100">
                  {recentInvoices.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-8">No hay facturas aún</p>
                  ) : recentInvoices.map((inv: any) => (
                    <div key={inv.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-semibold text-gray-600">
                          {getInitials(`${inv.clients?.first_name} ${inv.clients?.last_name}`)}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {inv.clients?.first_name} {inv.clients?.last_name}
                          </p>
                          <p className="text-xs text-gray-400">{inv.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {statusBadge(inv.status)}
                        <span className="text-sm font-semibold text-gray-900">{formatCurrency(inv.total)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Upcoming Appointments */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Próximas citas</CardTitle>
              <Link href="/appointments" className="text-sm text-blue-600 hover:underline">Ver →</Link>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-gray-100">
                {upcomingAppts.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-8">Sin citas próximas</p>
                ) : upcomingAppts.map((appt: any) => (
                  <div key={appt.id} className="px-5 py-3.5 hover:bg-gray-50">
                    <div className="flex items-center gap-2 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                      <span className="text-xs text-blue-600 font-medium">
                        {formatDateTime(appt.start_time)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-gray-900">{appt.title}</p>
                    <p className="text-xs text-gray-500">
                      {appt.clients?.first_name} {appt.clients?.last_name}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Acciones rápidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {[
                { href: "/clients?new=1", label: "➕ Nuevo cliente", color: "bg-blue-600 text-white hover:bg-blue-700" },
                { href: "/leads?new=1", label: "🎯 Nuevo lead", color: "bg-purple-600 text-white hover:bg-purple-700" },
                { href: "/payments?new=1", label: "💳 Crear factura", color: "bg-green-600 text-white hover:bg-green-700" },
                { href: "/appointments?new=1", label: "📅 Agendar cita", color: "bg-orange-600 text-white hover:bg-orange-700" },
                { href: "/documents?new=1", label: "📄 Subir documento", color: "bg-gray-700 text-white hover:bg-gray-800" },
              ].map(({ href, label, color }) => (
                <Link key={href} href={href} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${color}`}>
                  {label}
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
