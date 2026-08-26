// @ts-nocheck
"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Building2, Eye, EyeOff, Loader2, FileText, CreditCard, Calendar, Download, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils"

export default function ClientPortalPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [clientData, setClientData] = useState<any>(null)
  const supabase = createClient()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    // Clients log in via Supabase auth (they get a portal account created by staff)
    const { error: authErr } = await supabase.auth.signInWithPassword({ email, password })
    if (authErr) {
      setError("Email o contraseña incorrectos.")
      setLoading(false)
      return
    }

    // Fetch client data by email
    const { data: client } = await supabase
      .from("clients")
      .select("*")
      .eq("email", email)
      .eq("portal_access", true)
      .single()

    if (!client) {
      setError("No tienes acceso al portal. Contacta a tu asesor.")
      await supabase.auth.signOut()
      setLoading(false)
      return
    }

    const [invoicesRes, docsRes, apptsRes] = await Promise.all([
      supabase.from("invoices").select("*").eq("client_id", client.id).order("created_at", { ascending: false }),
      supabase.from("documents").select("*").eq("client_id", client.id).order("created_at", { ascending: false }),
      supabase.from("appointments").select("*").eq("client_id", client.id).order("start_time", { ascending: false }),
    ])

    setClientData({ client, invoices: invoicesRes.data ?? [], documents: docsRes.data ?? [], appointments: apptsRes.data ?? [] })
    setLoading(false)
  }

  if (clientData) {
    const { client, invoices, documents, appointments } = clientData
    const totalPending = invoices.filter((i: any) => ["sent","overdue"].includes(i.status)).reduce((s: number, i: any) => s + (i.total ?? 0), 0)

    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-500 flex items-center justify-center">
                <Building2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-bold text-gray-900 text-sm">Emigra Tax LLC</p>
                <p className="text-xs text-gray-400">Portal del Cliente</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-600">Hola, {client.first_name} 👋</span>
              <Button variant="outline" size="sm" onClick={async () => { await supabase.auth.signOut(); setClientData(null) }}>
                Cerrar sesión
              </Button>
            </div>
          </div>
        </header>

        <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
          {/* Welcome + Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="sm:col-span-2">
              <CardContent className="p-5">
                <h2 className="text-xl font-bold text-gray-900 mb-1">
                  Bienvenido, {client.first_name} {client.last_name}
                </h2>
                <p className="text-sm text-gray-500">
                  Aquí puedes ver tus documentos, facturas y citas con Emigra Tax LLC.
                </p>
                {totalPending > 0 && (
                  <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-700">
                    💳 Tienes <strong>{formatCurrency(totalPending)}</strong> pendiente de pago.
                  </div>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5 space-y-2">
                {[
                  { label: "Documentos", value: documents.length, icon: FileText },
                  { label: "Facturas", value: invoices.length, icon: CreditCard },
                  { label: "Citas", value: appointments.length, icon: Calendar },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Icon className="w-4 h-4 text-gray-400" />
                      {label}
                    </div>
                    <span className="font-semibold text-gray-900">{value}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="documents">
            <TabsList>
              <TabsTrigger value="documents">📄 Documentos</TabsTrigger>
              <TabsTrigger value="invoices">💳 Facturas</TabsTrigger>
              <TabsTrigger value="appointments">📅 Citas</TabsTrigger>
            </TabsList>

            <TabsContent value="documents">
              <Card>
                <CardContent className="p-0">
                  <div className="divide-y divide-gray-100">
                    {documents.length === 0 ? (
                      <p className="text-center py-8 text-sm text-gray-400">No hay documentos</p>
                    ) : documents.map((doc: any) => (
                      <div key={doc.id} className="flex items-center justify-between px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
                            <FileText className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{doc.name}</p>
                            <p className="text-xs text-gray-400">{formatDate(doc.created_at)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {doc.requires_signature && doc.status !== "signed" && (
                            <Badge variant="warning">Firma pendiente</Badge>
                          )}
                          {doc.status === "signed" && <Badge variant="success">Firmado ✓</Badge>}
                          {doc.file_url && (
                            <a href={doc.file_url} target="_blank">
                              <Button variant="outline" size="sm">
                                <Download className="w-3.5 h-3.5 mr-1" />Ver
                              </Button>
                            </a>
                          )}
                          {doc.requires_signature && doc.docuseal_submission_id && doc.status !== "signed" && (
                            <a href={`${process.env.NEXT_PUBLIC_DOCUSEAL_URL}/sign/${doc.docuseal_submission_id}`} target="_blank">
                              <Button size="sm">
                                ✍️ Firmar
                              </Button>
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="invoices">
              <Card>
                <CardContent className="p-0">
                  <div className="divide-y divide-gray-100">
                    {invoices.length === 0 ? (
                      <p className="text-center py-8 text-sm text-gray-400">No hay facturas</p>
                    ) : invoices.map((inv: any) => (
                      <div key={inv.id} className="flex items-center justify-between px-5 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{inv.description}</p>
                          <p className="text-xs text-gray-400">{inv.invoice_number} · {inv.due_date ? formatDate(inv.due_date) : "Sin vencimiento"}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant={inv.status === "paid" ? "success" : inv.status === "overdue" ? "destructive" : "warning"}>
                            {inv.status === "paid" ? "Pagado ✓" : inv.status === "overdue" ? "Vencido" : "Pendiente"}
                          </Badge>
                          <span className="font-bold text-gray-900">{formatCurrency(inv.total)}</span>
                          {inv.stripe_payment_link && inv.status !== "paid" && (
                            <a href={inv.stripe_payment_link} target="_blank">
                              <Button size="sm" variant="success">💳 Pagar</Button>
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="appointments">
              <Card>
                <CardContent className="p-0">
                  <div className="divide-y divide-gray-100">
                    {appointments.length === 0 ? (
                      <p className="text-center py-8 text-sm text-gray-400">No hay citas</p>
                    ) : appointments.map((appt: any) => (
                      <div key={appt.id} className="flex items-center justify-between px-5 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{appt.title}</p>
                          <p className="text-xs text-gray-400">{formatDateTime(appt.start_time)}</p>
                          {appt.location && <p className="text-xs text-gray-400">📍 {appt.location}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={appt.status === "completed" ? "success" : "default"}>
                            {appt.status === "completed" ? "Completada" : appt.status === "cancelled" ? "Cancelada" : "Programada"}
                          </Badge>
                          {appt.meeting_url && (
                            <a href={appt.meeting_url} target="_blank">
                              <Button size="sm" variant="outline">🎥 Unirse</Button>
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <p className="text-center text-xs text-gray-400">
            ¿Necesitas ayuda? Escríbenos a{" "}
            <a href="mailto:info@emigrataxllc.com" className="text-blue-600 hover:underline">
              info@emigrataxllc.com
            </a>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-blue-500 flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Portal del Cliente</h1>
          <p className="text-gray-500 text-sm mt-1">Emigra Tax LLC — Chicago, IL</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Acceder a mi portal</h2>
            <p className="text-sm text-gray-500 mt-0.5">Ve tus documentos, facturas y citas</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Email</label>
              <Input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="tu@email.com" />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Contraseña</label>
              <div className="relative">
                <Input type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} required className="pr-10" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-gray-400">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">{error}</div>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Entrando...</> : "Entrar a mi portal"}
            </Button>
          </form>

          <p className="text-center text-xs text-gray-400">
            ¿No tienes acceso? Contacta a tu asesor de Emigra Tax.
          </p>
        </div>
      </div>
    </div>
  )
}
