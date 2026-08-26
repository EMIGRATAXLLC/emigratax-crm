import { Sidebar } from "@/components/layout/Sidebar"

export const dynamic = "force-dynamic"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 ml-64 flex flex-col min-h-screen overflow-x-hidden">
        {children}
      </main>
    </div>
  )
}
