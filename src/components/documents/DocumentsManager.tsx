// @ts-nocheck
"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createClient as createSupabase } from "@/lib/supabase/client"
import { formatDate, getInitials } from "@/lib/utils"
import { FileText, Upload, Search, Plus, ExternalLink, Pen, Loader2 } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

const STATUS_MAP: Record<string, { label: string; variant: any }> = {
  pending: { label: "Pendiente", variant: "secondary" },
  sent: { label: "Enviado", variant: "warning" },
  signed: { label: "Firmado ✓", variant: "success" },
  completed: { label: "Completado", variant: "success" },
  rejected: { label: "Rechazado", variant: "destructive" },
}

interface Props {
  initialDocuments: any[]
  clients: { id: string; first_name: string; last_name: string }[]
}

export function DocumentsManager({ initialDocuments, clients }: Props) {
  const [documents, setDocuments] = useState(initialDocuments)
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [docuSealUrl, setDocuSealUrl] = useState<string | null>(null)
  const [form, setForm] = useState({
    client_id: "", name: "", requires_signature: false,
    notes: "", file: null as File | null,
  })

  const supabase = createSupabase()

  const filtered = documents.filter(d => {
    const q = search.toLowerCase()
    const matchSearch = !q || d.name.toLowerCase().includes(q) ||
      `${d.clients?.first_name} ${d.clients?.last_name}`.toLowerCase().includes(q)
    const matchStatus = filterStatus === "all" || d.status === filterStatus
    return matchSearch && matchStatus
  })

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!form.client_id || !form.name) return
    setUploading(true)

    let file_url = null
    let file_path = null

    if (form.file) {
      const ext = form.file.name.split(".").pop()
      const path = `${form.client_id}/${Date.now()}.${ext}`
      const { data: uploadData, error: uploadErr } = await supabase.storage
        .from("documents")
        .upload(path, form.file)

      if (!uploadErr) {
        file_path = uploadData.path
        const { data: urlData } = supabase.storage.from("documents").getPublicUrl(path)
        file_url = urlData.publicUrl
      }
    }

    const { data, error } = await supabase.from("documents").insert({
      client_id: form.client_id,
      name: form.name,
      notes: form.notes,
      requires_signature: form.requires_signature,
      status: "pending",
      file_path,
      file_url,
      file_size: form.file?.size ?? null,
      mime_type: form.file?.type ?? null,
    }).select("*, clients(first_name, last_name)").single()

    setUploading(false)
    if (!error && data) {
      setDocuments([data, ...documents])
      setDialogOpen(false)
      setForm({ client_id: "", name: "", requires_signature: false, notes: "", file: null })
    }
  }

  async function sendForSignature(doc: any) {
    // Opens DocuSeal in a modal — the actual URL would be generated via DocuSeal API
    const docuSealApiUrl = process.env.NEXT_PUBLIC_DOCUSEAL_URL ?? "https://docuseal.co"
    setDocuSealUrl(`${docuSealApiUrl}/sign/${doc.id}`)
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 flex-1 flex-wrap">
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
            <Input className="pl-8" placeholder="Buscar documentos..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            {[["all", "Todos"], ["pending", "Pendientes"], ["signed", "Firmados"]].map(([v, l]) => (
              <button key={v} onClick={() => setFilterStatus(v)}
                className={`px-3 py-1.5 text-sm font-medium transition-colors ${filterStatus === v ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Upload className="w-4 h-4" />Subir documento
        </Button>
      </div>

      {/* DocuSeal iframe modal */}
      {docuSealUrl && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl h-[80vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold text-gray-900">Firma electrónica — DocuSeal</h3>
              <Button variant="ghost" size="sm" onClick={() => setDocuSealUrl(null)}>✕ Cerrar</Button>
            </div>
            <iframe src={docuSealUrl} className="flex-1 rounded-b-2xl" />
          </div>
        </div>
      )}

      {/* Documents Grid */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-5 py-3 font-semibold text-gray-600">Documento</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 hidden md:table-cell">Cliente</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Estado</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600 hidden lg:table-cell">Fecha</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <tr><td colSpan={5} className="text-center py-12 text-gray-400">No hay documentos</td></tr>
            ) : filtered.map(doc => (
              <tr key={doc.id} className="hover:bg-gray-50">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{doc.name}</p>
                      {doc.requires_signature && (
                        <p className="text-xs text-orange-500">Requiere firma</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 hidden md:table-cell">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="text-xs">
                        {getInitials(`${doc.clients?.first_name} ${doc.clients?.last_name}`)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-gray-700">{doc.clients?.first_name} {doc.clients?.last_name}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <Badge variant={STATUS_MAP[doc.status]?.variant ?? "secondary"}>
                    {STATUS_MAP[doc.status]?.label ?? doc.status}
                  </Badge>
                </td>
                <td className="px-4 py-3.5 hidden lg:table-cell text-gray-400 text-xs">
                  {formatDate(doc.created_at)}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex gap-1">
                    {doc.file_url && (
                      <a href={doc.file_url} target="_blank">
                        <Button variant="ghost" size="icon" title="Ver archivo">
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </a>
                    )}
                    {doc.requires_signature && doc.status !== "signed" && (
                      <Button variant="ghost" size="icon" title="Enviar a firmar" onClick={() => sendForSignature(doc)}>
                        <Pen className="w-4 h-4 text-orange-500" />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Upload Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Subir documento</DialogTitle></DialogHeader>
          <form onSubmit={handleUpload} className="space-y-4">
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
              <label className="text-sm font-medium text-gray-700">Nombre del documento *</label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="Ej: W-2 2023, Pasaporte, Contrato..." />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Archivo</label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                onChange={e => setForm(f => ({ ...f, file: e.target.files?.[0] ?? null }))}
                className="w-full text-sm text-gray-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:text-sm file:font-medium hover:file:bg-blue-100 cursor-pointer"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.requires_signature}
                onChange={e => setForm(f => ({ ...f, requires_signature: e.target.checked }))}
                className="rounded text-blue-600"
              />
              <span className="text-sm text-gray-700">Requiere firma electrónica (DocuSeal)</span>
            </label>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Notas</label>
              <textarea
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm h-16 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={uploading}>
                {uploading ? <><Loader2 className="w-4 h-4 animate-spin" />Subiendo...</> : "Subir"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
