// @ts-nocheck
"use client"

import { useState } from "react"
import { Lead, LeadStage } from "@/types/database"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { NewLeadDialog } from "./NewLeadDialog"
import { createClient } from "@/lib/supabase/client"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Plus, Phone, Mail, DollarSign } from "lucide-react"

const STAGES: { id: LeadStage; label: string; color: string; headerColor: string }[] = [
  { id: "new", label: "Nuevo", color: "bg-gray-50 border-gray-200", headerColor: "bg-gray-100 text-gray-700" },
  { id: "contacted", label: "Contactado", color: "bg-blue-50 border-blue-200", headerColor: "bg-blue-100 text-blue-700" },
  { id: "proposal", label: "Propuesta", color: "bg-yellow-50 border-yellow-200", headerColor: "bg-yellow-100 text-yellow-700" },
  { id: "negotiation", label: "Negociación", color: "bg-orange-50 border-orange-200", headerColor: "bg-orange-100 text-orange-700" },
  { id: "won", label: "Ganado ✓", color: "bg-green-50 border-green-200", headerColor: "bg-green-100 text-green-700" },
  { id: "lost", label: "Perdido", color: "bg-red-50 border-red-200", headerColor: "bg-red-100 text-red-700" },
]

const SERVICE_LABELS: Record<string, string> = {
  tax_preparation: "Impuestos",
  immigration: "Inmigración",
  accounting: "Contabilidad",
  payroll: "Nómina",
  business_formation: "Negocios",
  insurance: "Seguros",
}

interface Props {
  initialLeads: Lead[]
}

export function LeadsKanban({ initialLeads }: Props) {
  const [leads, setLeads] = useState(initialLeads)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dragging, setDragging] = useState<string | null>(null)
  const supabase = createClient()

  function getLeadsForStage(stage: LeadStage) {
    return leads.filter(l => l.stage === stage)
  }

  function handleDragStart(id: string) {
    setDragging(id)
  }

  async function handleDrop(newStage: LeadStage) {
    if (!dragging) return

    setLeads(prev => prev.map(l => l.id === dragging ? { ...l, stage: newStage } : l))
    await supabase.from("leads").update({ stage: newStage }).eq("id", dragging)
    setDragging(null)
  }

  return (
    <div className="space-y-4 h-full">
      <div className="flex justify-between items-center">
        <div className="flex gap-2 flex-wrap">
          {STAGES.filter(s => !["won","lost"].includes(s.id)).map(s => (
            <span key={s.id} className={`px-2.5 py-1 rounded-full text-xs font-medium ${s.headerColor}`}>
              {s.label}: {getLeadsForStage(s.id).length}
            </span>
          ))}
        </div>
        <Button onClick={() => setDialogOpen(true)} size="sm">
          <Plus className="w-4 h-4" />
          Nuevo lead
        </Button>
      </div>

      {/* Kanban Board */}
      <div className="flex gap-4 overflow-x-auto pb-4" style={{ minHeight: "calc(100vh - 220px)" }}>
        {STAGES.map(({ id: stage, label, color, headerColor }) => {
          const stageLeads = getLeadsForStage(stage)
          const stageValue = stageLeads.reduce((s, l) => s + (l.estimated_value ?? 0), 0)

          return (
            <div
              key={stage}
              className={`flex-shrink-0 w-64 rounded-xl border ${color} flex flex-col`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(stage)}
            >
              {/* Column Header */}
              <div className={`px-3 py-2.5 rounded-t-xl ${headerColor} flex items-center justify-between`}>
                <span className="text-sm font-semibold">{label}</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs opacity-70">{stageLeads.length}</span>
                  {stageValue > 0 && (
                    <span className="text-xs font-medium">{formatCurrency(stageValue)}</span>
                  )}
                </div>
              </div>

              {/* Cards */}
              <div className="flex-1 p-2 space-y-2 overflow-y-auto">
                {stageLeads.map(lead => (
                  <div
                    key={lead.id}
                    draggable
                    onDragStart={() => handleDragStart(lead.id)}
                    className="bg-white rounded-lg p-3 shadow-sm border border-gray-100 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow"
                  >
                    <p className="font-semibold text-gray-900 text-sm mb-1">
                      {lead.first_name} {lead.last_name}
                    </p>
                    <Badge variant="secondary" className="text-xs mb-2">
                      {SERVICE_LABELS[lead.service_interest] ?? lead.service_interest}
                    </Badge>
                    <div className="space-y-1 text-xs text-gray-500">
                      {lead.phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3 h-3" />{lead.phone}
                        </div>
                      )}
                      {lead.email && (
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3 h-3" />{lead.email}
                        </div>
                      )}
                      {lead.estimated_value && (
                        <div className="flex items-center gap-1.5 text-green-600 font-medium">
                          <DollarSign className="w-3 h-3" />{formatCurrency(lead.estimated_value)}
                        </div>
                      )}
                      {lead.source && (
                        <div className="text-gray-400">Fuente: {lead.source}</div>
                      )}
                    </div>
                    <div className="mt-2 pt-2 border-t border-gray-50 text-xs text-gray-400">
                      {formatDate(lead.created_at)}
                    </div>
                  </div>
                ))}

                {stageLeads.length === 0 && (
                  <div className="text-center py-6 text-xs text-gray-400">
                    Arrastra leads aquí
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <NewLeadDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={(lead) => setLeads([lead, ...leads])}
      />
    </div>
  )
}
