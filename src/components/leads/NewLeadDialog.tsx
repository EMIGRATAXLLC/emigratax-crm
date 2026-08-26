// @ts-nocheck
"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createClient as createSupabase } from "@/lib/supabase/client"
import { Lead } from "@/types/database"
import { Loader2 } from "lucide-react"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  onCreated: (lead: Lead) => void
}

export function NewLeadDialog({ open, onOpenChange, onCreated }: Props) {
  const supabase = createSupabase()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    first_name: "", last_name: "", email: "", phone: "",
    service_interest: "tax_preparation", stage: "new",
    source: "", estimated_value: "", notes: "",
  })

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const { data, error } = await supabase
      .from("leads")
      .insert({
        ...form,
        estimated_value: form.estimated_value ? parseFloat(form.estimated_value) : null,
      })
      .select()
      .single()

    setLoading(false)
    if (!error && data) {
      onCreated(data as Lead)
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Nuevo lead</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Nombre *</label>
              <Input value={form.first_name} onChange={set("first_name")} required />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Apellido *</label>
              <Input value={form.last_name} onChange={set("last_name")} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Email</label>
              <Input type="email" value={form.email} onChange={set("email")} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Teléfono</label>
              <Input value={form.phone} onChange={set("phone")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Servicio de interés</label>
              <Select value={form.service_interest} onValueChange={v => setForm(f => ({ ...f, service_interest: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="tax_preparation">Impuestos</SelectItem>
                  <SelectItem value="immigration">Inmigración</SelectItem>
                  <SelectItem value="accounting">Contabilidad</SelectItem>
                  <SelectItem value="payroll">Nómina</SelectItem>
                  <SelectItem value="business_formation">Formación de negocios</SelectItem>
                  <SelectItem value="insurance">Seguros</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Fuente</label>
              <Input value={form.source} onChange={set("source")} placeholder="Referido, Facebook, etc." />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">Valor estimado ($)</label>
            <Input type="number" value={form.estimated_value} onChange={set("estimated_value")} placeholder="350" />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">Notas</label>
            <textarea
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm h-16 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={loading}>
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Guardando...</> : "Crear lead"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
