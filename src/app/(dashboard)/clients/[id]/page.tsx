// @ts-nocheck
import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { TopBar } from "@/components/layout/TopBar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getInitials, formatCurrency, formatDate, formatDateTime } from "@/lib/utils"
import { Phone, Mail, MapPin, Globe, FileText, CreditCard, Calendar } from "lucide-react"

const SERVICE_LABELS: Record<string, string> = {
  tax_preparation: "Impuestos",
  immigration: "Inmigración",
  accounting: "Contabilidad",
  payroll: "Nómina",
  business_formation: "Negocios",
  insurance: "Seguros",
}

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const [clientRes, invoicesRes, docsRes, apptsRes] = await Promise.all([
    supabase.from("clients").select("*").eq("id", id).single(),
    supabase.from("invoices").select("*").eq("client_id", id).order("created_at", { ascending: false }),
    supabase.from("documents").select("*").eq("client_id", id).order("created_at", { ascending: false }),
    supabase.from("appointments").select("*").eq("client_id", id).order("start_time", { ascending: false }),
  ])

  if (!clientRes.data) notFound()

  const client = clientRes.data
  const invoices = invoicesRes.data ?? []
  const docs = docsRes.data ?? []
  const appts = apptsRes.data ?? []

  const totalBilled = invoices.reduce((s, i) => s + (i.total ?? 0), 0)
  const totalPaid = invoices.filter(i => i.status === "paid").reduce((s, i) => s + (i.total ?? 0), 0)

  return (
    <div className="flex flex-col flex-1">
      <TopBar title={`${client.first_name} ${client.last_name}`} subtitle="Perfil del cliente" />

      <div className="p-6 space-y-6">
        {/* Header Card */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start gap-5 flex-wrap">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="text-xl">
                  {getInitials(`${client.first_name} ${client.last_name}`)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap mb-2">
                  <h2 className="text-xl font-bold text-gray-900">
                    {client.first_name} {client.last_name}
                  </h2>
                  <Badge variant={client.status === "active" ? "success" : client.status === "prospect" ? "warning" : "secondary"}>
                    {client.status === "active" ? "Activo" : client.status === "prospect" ? "Prospecto" : "Inactivo"}
                  </Badge>
                  <Badge variant="secondary">{client.language === "es" ? "🇪🇸 Español" : "🇺🇸 English"}</Badge>
                </div>
                <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                  {client.email && <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" />{client.email}</span>}
                  {client.phone && <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" />{client.phone}</span>}
                  {client.city && <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{client.city}, {client.state}</span>}
                </div>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {(client.services ?? []).map((s: string) => (
                    <Badge key={s} variant="default" className="text-xs">{SERVICE_LABELS[s] ?? s}</Badge>
                  ))}
                </div>
              </div>
              <div className="flex gap-6 text-center">
                <div>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalBilled)}</p>
                  <p className="text-xs text-gray-400">Total facturado</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(totalPaid)}</p>
                  <p className="text-xs text-gray-400">Total pagado</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="invoices">
          <TabsList>
            <TabsTrigger value="invoices">
              <CreditCard className="w-3.5 h-3.5 mr-1.5" />Facturas ({invoices.length})
            </TabsTrigger>
            <TabsTrigger value="documents">
              <FileText className="w-3.5 h-3.5 mr-1.5" />Documentos ({docs.length})
            </TabsTrigger>
            <TabsTrigger value="appointments">
              <Calendar className="w-3.5 h-3.5 mr-1.5" />Citas ({appts.length})
            </TabsTrigger>
            <TabsTrigger value="info">Información</TabsTrigger>
          </TabsList>

          {/* Invoices Tab */}
          <TabsContent value="invoices">
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left px-5 py-3 font-semibold text-gray-600">Descripción</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-600">Estado</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-600">Vence</th>
                      <th className="text-right px-5 py-3 font-semibold text-gray-600">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {invoices.length === 0 ? (
                      <tr><td colSpan={4} className="text-center py-8 text-gray-400">No hay facturas</td></tr>
                    ) : invoices.map(inv => (
                      <tr key={inv.id} className="hover:bg-gray-50">
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-gray-900">{inv.description}</p>
                          <p className="text-xs text-gray-400">{inv.invoice_number}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant={inv.status === "paid" ? "success" : inv.status === "overdue" ? "destructive" : "warning"}>
                            {inv.status === "paid" ? "Pagado" : inv.status === "sent" ? "Enviado" : inv.status === "overdue" ? "Vencido" : "Borrador"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-gray-500 text-xs">{inv.due_date ? formatDate(inv.due_date) : "—"}</td>
                        <td className="px-5 py-3.5 text-right font-semibold text-gray-900">{formatCurrency(inv.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Documents Tab */}
          <TabsContent value="documents">
            <Card>
              <CardContent className="p-0">
                <div className="divide-y divide-gray-100">
                  {docs.length === 0 ? (
                    <p className="text-center py-8 text-gray-400 text-sm">No hay documentos</p>
                  ) : docs.map(doc => (
                    <div key={doc.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50">
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-gray-400" />
                        <div>
                          <p className="text-sm font-medium text-gray-900">{doc.name}</p>
                          <p className="text-xs text-gray-400">{formatDate(doc.created_at)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {doc.requires_signature && (
                          <Badge variant={doc.status === "signed" ? "success" : "warning"}>
                            {doc.status === "signed" ? "Firmado" : "Firma pendiente"}
                          </Badge>
                        )}
                        {doc.file_url && (
                          <a href={doc.file_url} target="_blank" className="text-blue-600 text-xs hover:underline">Ver</a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Appointments Tab */}
          <TabsContent value="appointments">
            <Card>
              <CardContent className="p-0">
                <div className="divide-y divide-gray-100">
                  {appts.length === 0 ? (
                    <p className="text-center py-8 text-gray-400 text-sm">No hay citas</p>
                  ) : appts.map(appt => (
                    <div key={appt.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{appt.title}</p>
                        <p className="text-xs text-gray-400">{formatDateTime(appt.start_time)}</p>
                      </div>
                      <Badge variant={appt.status === "completed" ? "success" : appt.status === "cancelled" ? "destructive" : "default"}>
                        {appt.status === "completed" ? "Completada" : appt.status === "cancelled" ? "Cancelada" : "Programada"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Info Tab */}
          <TabsContent value="info">
            <Card>
              <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {[
                  { label: "Nombre completo", value: `${client.first_name} ${client.last_name}` },
                  { label: "Email", value: client.email ?? "—" },
                  { label: "Teléfono", value: client.phone ?? "—" },
                  { label: "Ciudad", value: client.city ?? "—" },
                  { label: "Estado", value: client.state ?? "—" },
                  { label: "ZIP", value: client.zip ?? "—" },
                  { label: "Idioma", value: client.language === "es" ? "Español" : "English" },
                  { label: "Fecha de registro", value: formatDate(client.created_at) },
                  { label: "Tax ID", value: client.tax_id ?? "—" },
                  { label: "Fecha de nacimiento", value: client.date_of_birth ? formatDate(client.date_of_birth) : "—" },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
                    <p className="text-gray-900 mt-0.5">{value}</p>
                  </div>
                ))}
                {client.notes && (
                  <div className="md:col-span-2">
                    <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Notas</p>
                    <p className="text-gray-900 mt-0.5 whitespace-pre-wrap">{client.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
