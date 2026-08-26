"use client"

import { useState } from "react"
import Link from "next/link"
import { Client } from "@/types/database"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { NewClientDialog } from "./NewClientDialog"
import { getInitials, formatDate } from "@/lib/utils"
import { Search, Plus, Phone, Mail, ChevronRight } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect } from "react"

const SERVICE_LABELS: Record<string, string> = {
  tax_preparation: "Impuestos",
  immigration: "Inmigración",
  accounting: "Contabilidad",
  payroll: "Nómina",
  business_formation: "Negocios",
  insurance: "Seguros",
}

const STATUS_VARIANTS: Record<string, "success" | "warning" | "secondary"> = {
  active: "success",
  prospect: "warning",
  inactive: "secondary",
}
const STATUS_LABELS: Record<string, string> = {
  active: "Activo",
  prospect: "Prospecto",
  inactive: "Inactivo",
}

interface Props {
  initialClients: Client[]
}

export function ClientsTable({ initialClients }: Props) {
  const [clients, setClients] = useState(initialClients)
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [dialogOpen, setDialogOpen] = useState(false)
  const searchParams = useSearchParams()
  const router = useRouter()

  useEffect(() => {
    if (searchParams.get("new") === "1") setDialogOpen(true)
  }, [searchParams])

  const filtered = clients.filter((c) => {
    const q = search.toLowerCase()
    const matchSearch =
      !q ||
      c.first_name.toLowerCase().includes(q) ||
      c.last_name.toLowerCase().includes(q) ||
      (c.email ?? "").toLowerCase().includes(q) ||
      (c.phone ?? "").includes(q)
    const matchStatus = filterStatus === "all" || c.status === filterStatus
    return matchSearch && matchStatus
  })

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 flex-1 flex-wrap">
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
            <Input
              className="pl-8"
              placeholder="Buscar por nombre, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            {["all", "active", "prospect", "inactive"].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                  filterStatus === s ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                {s === "all" ? "Todos" : STATUS_LABELS[s]}
              </button>
            ))}
          </div>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="w-4 h-4" />
          Nuevo cliente
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-5 py-3 font-semibold text-gray-600">Cliente</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 hidden md:table-cell">Contacto</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 hidden lg:table-cell">Servicios</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Estado</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 hidden lg:table-cell">Registro</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-gray-400">
                  {search ? "No se encontraron clientes con esa búsqueda" : "Aún no hay clientes. ¡Crea el primero!"}
                </td>
              </tr>
            ) : filtered.map((client) => (
              <tr key={client.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs">
                        {getInitials(`${client.first_name} ${client.last_name}`)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-gray-900">
                        {client.first_name} {client.last_name}
                      </p>
                      <p className="text-xs text-gray-400">{client.city}, {client.state}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 hidden md:table-cell">
                  <div className="space-y-0.5">
                    {client.email && (
                      <div className="flex items-center gap-1.5 text-gray-600">
                        <Mail className="w-3 h-3" />
                        <span className="text-xs">{client.email}</span>
                      </div>
                    )}
                    {client.phone && (
                      <div className="flex items-center gap-1.5 text-gray-600">
                        <Phone className="w-3 h-3" />
                        <span className="text-xs">{client.phone}</span>
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3.5 hidden lg:table-cell">
                  <div className="flex flex-wrap gap-1">
                    {(client.services ?? []).slice(0, 2).map((s) => (
                      <Badge key={s} variant="secondary" className="text-xs">
                        {SERVICE_LABELS[s] ?? s}
                      </Badge>
                    ))}
                    {(client.services ?? []).length > 2 && (
                      <Badge variant="secondary" className="text-xs">
                        +{(client.services ?? []).length - 2}
                      </Badge>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <Badge variant={STATUS_VARIANTS[client.status]}>
                    {STATUS_LABELS[client.status]}
                  </Badge>
                </td>
                <td className="px-4 py-3.5 hidden lg:table-cell text-gray-400 text-xs">
                  {formatDate(client.created_at)}
                </td>
                <td className="px-4 py-3.5">
                  <Link href={`/clients/${client.id}`}>
                    <Button variant="ghost" size="icon">
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <NewClientDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={(c) => setClients([c, ...clients])}
      />
    </div>
  )
}
