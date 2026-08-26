import { createClient } from "@/lib/supabase/server"
import { TopBar } from "@/components/layout/TopBar"
import { DocumentsManager } from "@/components/documents/DocumentsManager"

export default async function DocumentsPage() {
  const supabase = await createClient()

  const [docsRes, clientsRes] = await Promise.all([
    supabase.from("documents")
      .select("*, clients(first_name, last_name)")
      .order("created_at", { ascending: false }),
    supabase.from("clients")
      .select("id, first_name, last_name")
      .eq("status", "active")
      .order("first_name"),
  ])

  return (
    <div className="flex flex-col flex-1">
      <TopBar title="Documentos y Firmas" subtitle="Gestión de archivos y firma electrónica (DocuSeal)" />
      <div className="p-6">
        <DocumentsManager
          initialDocuments={docsRes.data ?? []}
          clients={clientsRes.data ?? []}
        />
      </div>
    </div>
  )
}
