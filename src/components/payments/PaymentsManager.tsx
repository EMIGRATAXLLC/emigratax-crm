// @ts-nocheck
"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createClient as createSupabase } from "@/lib/supabase/client"
import { formatCurrency, formatDate, getInitials } from "@/lib/utils"
import { Plus, Search, ExternalLink, DollarSign, Clock, CheckCircle2, AlertCircle, Loader2 } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

const STATUS_MAP: Record<string, { label: string; variant: any; icon: any }> = {
  draft: { label: "Borrador", variant: "secondary", icon: Clock },
  sent: { label: "Enviado", variant: "warning", icon: Clock },
  paid: { label: "Pagado", variant: "success", icon: CheckCircle2 },
  overdue: { label: "Vencido", variant: "destructive", icon: AlertCircle },
  cancelled: { label: "Cancelado", variant: "secondary", icon: AlertCircle },
}

const SERVICES = [
  { value: "tax_preparation", label: "Preparación de impuestos" },
  { value: "immigration", label: "Inmigración" },
  { value: "accounting", label: "Contabilidad" },
  { value: "payroll", label: "Nómina" },
  { value: "business_formation", label: "Formación de negocios" },
  { value: "insurance", label: "Seguros" },
]

interface Props {
  initialInvoices: any[]
  clients: { id: string; first_name: string; last_name: string; email: string | null }[]
}

export function PaymentsManager({ initialInvoices, clients }: Props) {
  const [invoices, setInvoices] = useState(initialInvoices)
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    client_id: "", service_type: "tax_preparation",
    description: "", amount: "", tax_amount: "0", due_date: "", notes: "",
  })

  const supabase = createSupabase()

  const filtered = invoices.filter(inv => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      inv.description?.toLowerCase().includes(q) ||
      `${inv.clients?.first_name} ${inv.clients?.last_name}`.toLowerCase().includes(q) ||
      inv.invoice_number?.includes(q)
    const matchStatus = filterStatus === "all" || inv.status === filterStatus
    return matchSearch && matchStatus
  })

  const totalPaid = invoices.filter(i => i.status === "paid").reduce((s, i) => s + (i.total ?? 0), 0)
  const totalPending = invoices.filter(i => ["sent", "overdue"].includes(i.status)).reduce((s, i) => s + (i.total ?? 0), 0)
  const totalOverdue = invoices.filter(i => i.status === "overdue").reduce((s, i) => s + (i.total ?? 0), 0)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const invoiceNumber = `ET-${Date.now().toString().slice(-6)}`

    const { data, error } = await supabase
      .from("invoices")
      .insert({
        ...form,
        invoice_number: invoiceNumber,
        amount: parseFloat(form.amount),
        tax_amount: parseFloat(form.tax_amount || "0"),
        status: "draft",
      })
      .select("*, clients(first_name, last_name, email)")
      .single()

    setLoading(false)
    if (!error && data) {
      setInvoices([data, ...invoices])
      setDialogOpen(false)
      setForm({ client_id: "", service_type: "tax_preparation", description: "", amount: "", tax_amount: "0", due_date: "", notes: "" })
    }
  }

  async function markAsPaid(id: string) {
    await supabase.from("invoices").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", id)
    setInvoices(prev => prev.map(inv => inv.id === id ? { ...inv, status: "paid" } : inv))
  }

  async function sendInvoice(id: string) {
    await supabase.from("invoices").update({ status: "sent" }).eq("id", id)
    setInvoices(prev => prev.map(inv => inv.id === id ? { ...inv, status: "sent" } : inv))
  }

  return (
    <div className="space-y-5">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Cobrado", value: totalPaid, icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50" },
          { label: "Pendiente de cobro", value: totalPending, icon: Clock, color: "text-yellow-600", bg: "bg-yellow-50" },
          { label: "Vencido", value: totalOverdue, icon: AlertCircle, color: "text-red-600", bg: "bg-red-50" },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}>
                <Icon className={`w-5 h-5 ${color}`} />
              </div>
              <div>
                <p className="text-xs text-gray-500">{label}</p>
                <p className={`text-xl font-bold ${color}`}>{formatCurrency(value)}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 flex-1 flex-wrap">
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
            <Input className="pl-8" placeholder="Buscar facturas..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            {[["all", "Todas"], ["draft", "Borradores"], ["sent", "Enviadas"], ["paid", "Pagadas"], ["overdue", "Vencidas"]].map(([v, l]) => (
              <button key={v} onClick={() => setFilterStatus(v)}
                className={`px-3 py-1.5 text-sm font-medium transition-colors ${filterStatus === v ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="w-4 h-4" />Nueva factura
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-5 py-3 font-semibold text-gray-600">Factura</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 hidden md:table-cell">Cliente</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Estado</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 hidden lg:table-cell">Vence</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-600">Total</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-12 text-gray-400">No hay facturas</td></tr>
            ) : filtered.map(inv => (
              <tr key={inv.id} className="hover:bg-gray-50">
                <td className="px-5 py-3.5">
                  <p className="font-medium text-gray-900">{inv.description}</p>
                  <p className="text-xs text-gray-400">{inv.invoice_number}</p>
                </td>
                <td className="px-4 py-3.5 hidden md:table-cell">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="text-xs">
                        {getInitials(`${inv.clients?.first_name} ${inv.clients?.last_name}`)}
                      </AvatarFallback>
                    </Avatar>
                    <span>{inv.clients?.first_name} {inv.clients?.last_name}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <Badge variant={STATUS_MAP[inv.status]?.variant ?? "secondary"}>
                    {STATUS_MAP[inv.status]?.label ?? inv.status}
                  </Badge>
                </td>
                <td className="px-4 py-3.5 hidden lg:table-cell text-gray-400 text-xs">
                  {inv.due_date ? formatDate(inv.due_date) : "—"}
                </td>
                <td className="px-4 py-3.5 text-right font-semibold text-gray-900">
                  {formatCurrency(inv.total)}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex gap-1 justify-end">
                    {inv.status === "draft" && (
                      <Button variant="outline" size="sm" onClick={() => sendInvoice(inv.id)}>Enviar</Button>
                    )}
                    {inv.status === "sent" && (
                      <Button variant="success" size="sm" onClick={() => markAsPaid(inv.id)}>
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />Marcar pagado
                      </Button>
                    )}
                    {inv.stripe_payment_link && (
                      <a href={inv.stripe_payment_link} target="_blank">
                        <Button variant="ghost" size="icon">
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </a>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Invoice Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Nueva factura</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Cliente *</label>
              <Select value={form.client_id} onValueChange={v => setForm(f => ({ ...f, client_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Seleccionar cliente..." /></SelectTrigger>
                <SelectContent>
                  {clients.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.first_name} {c.last_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Servicio *</label>
              <Select value={form.service_type} onValueChange={v => setForm(f => ({ ...f, service_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SERVICES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Descripción *</label>
              <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} required placeholder="Preparación de impuestos 2023 (Form 1040)" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">Monto ($) *</label>
                <Input type="number" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required placeholder="350.00" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">Impuesto ($)</label>
                <Input type="number" step="0.01" value={form.tax_amount} onChange={e => setForm(f => ({ ...f, tax_amount: e.target.value }))} placeholder="0.00" />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Fecha de vencimiento</label>
              <Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Notas</label>
              <textarea
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm h-16 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {form.amount && (
              <div className="bg-blue-50 rounded-lg p-3 text-sm">
                <span className="text-gray-500">Total a cobrar: </span>
                <span className="font-bold text-blue-700">
                  {formatCurrency((parseFloat(form.amount) || 0) + (parseFloat(form.tax_amount) || 0))}
                </span>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={loading}>
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Creando...</> : "Crear factura"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
