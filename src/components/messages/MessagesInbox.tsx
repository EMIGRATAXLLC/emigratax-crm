// @ts-nocheck
"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { createClient as createSupabase } from "@/lib/supabase/client"
import { getInitials, formatDateTime } from "@/lib/utils"
import { Search, Send, Mail, MessageSquare, Plus, Loader2 } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const CHANNEL_ICONS: Record<string, any> = {
  email: Mail,
  whatsapp: MessageSquare,
  sms: MessageSquare,
}

const CHANNEL_COLORS: Record<string, string> = {
  email: "bg-blue-100 text-blue-700",
  whatsapp: "bg-green-100 text-green-700",
  sms: "bg-purple-100 text-purple-700",
}

interface Props {
  initialMessages: any[]
  clients: { id: string; first_name: string; last_name: string; email: string | null }[]
}

export function MessagesInbox({ initialMessages, clients }: Props) {
  const [messages, setMessages] = useState(initialMessages)
  const [search, setSearch] = useState("")
  const [filterChannel, setFilterChannel] = useState("all")
  const [selectedClient, setSelectedClient] = useState<string | null>(null)
  const [composeOpen, setComposeOpen] = useState(false)
  const [replyBody, setReplyBody] = useState("")
  const [sending, setSending] = useState(false)
  const [composeForm, setComposeForm] = useState({ client_id: "", channel: "email", subject: "", body: "" })

  const supabase = createSupabase()

  // Group messages by client
  const clientMap = new Map<string, any>()
  messages.forEach(m => {
    if (!clientMap.has(m.client_id)) {
      clientMap.set(m.client_id, { client: m.clients, messages: [], unread: 0 })
    }
    const entry = clientMap.get(m.client_id)!
    entry.messages.push(m)
    if (!m.read && m.direction === "inbound") entry.unread++
  })

  const clientThreads = Array.from(clientMap.entries()).map(([id, data]) => ({
    clientId: id,
    ...data,
    lastMessage: data.messages[0],
  }))

  const filteredThreads = clientThreads.filter(t => {
    const name = `${t.client?.first_name} ${t.client?.last_name}`.toLowerCase()
    const matchSearch = !search || name.includes(search.toLowerCase())
    const matchChannel = filterChannel === "all" || t.messages.some((m: any) => m.channel === filterChannel)
    return matchSearch && matchChannel
  })

  const selectedThread = selectedClient ? clientMap.get(selectedClient) : null
  const threadMessages = selectedThread?.messages.slice().reverse() ?? []

  async function markAsRead(clientId: string) {
    await supabase.from("messages").update({ read: true }).eq("client_id", clientId).eq("direction", "inbound")
    setMessages(prev => prev.map(m => m.client_id === clientId ? { ...m, read: true } : m))
  }

  async function selectThread(clientId: string) {
    setSelectedClient(clientId)
    await markAsRead(clientId)
  }

  async function sendReply() {
    if (!replyBody.trim() || !selectedClient) return
    setSending(true)

    const thread = selectedThread
    const lastMsg = thread?.messages[0]

    const { data, error } = await supabase.from("messages").insert({
      client_id: selectedClient,
      direction: "outbound",
      channel: lastMsg?.channel ?? "email",
      subject: lastMsg?.subject ? `Re: ${lastMsg.subject}` : null,
      body: replyBody,
      to_email: thread?.client?.email,
      read: true,
    }).select("*, clients(first_name, last_name, email)").single()

    setSending(false)
    if (!error && data) {
      setMessages([data, ...messages])
      setReplyBody("")
    }
  }

  async function sendCompose(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)

    const client = clients.find(c => c.id === composeForm.client_id)
    const { data, error } = await supabase.from("messages").insert({
      client_id: composeForm.client_id,
      direction: "outbound",
      channel: composeForm.channel,
      subject: composeForm.subject || null,
      body: composeForm.body,
      to_email: client?.email,
      read: true,
    }).select("*, clients(first_name, last_name, email)").single()

    setSending(false)
    if (!error && data) {
      setMessages([data, ...messages])
      setComposeOpen(false)
      setComposeForm({ client_id: "", channel: "email", subject: "", body: "" })
    }
  }

  return (
    <div className="flex flex-1 overflow-hidden border-t border-gray-200">
      {/* Thread list */}
      <div className="w-80 flex-shrink-0 border-r border-gray-200 bg-white flex flex-col">
        <div className="p-3 border-b border-gray-100 space-y-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
            <Input className="pl-8 h-8 text-sm" placeholder="Buscar clientes..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex gap-1">
            {[["all","Todos"],["email","Email"],["whatsapp","WhatsApp"],["sms","SMS"]].map(([v,l]) => (
              <button key={v} onClick={() => setFilterChannel(v)}
                className={`flex-1 px-2 py-1 text-xs font-medium rounded-md transition-colors ${filterChannel === v ? "bg-blue-100 text-blue-700" : "text-gray-500 hover:bg-gray-100"}`}>
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredThreads.length === 0 ? (
            <p className="text-center py-8 text-sm text-gray-400">No hay conversaciones</p>
          ) : filteredThreads.map(({ clientId, client, lastMessage, unread }) => {
            const ChannelIcon = CHANNEL_ICONS[lastMessage?.channel] ?? Mail
            return (
              <button
                key={clientId}
                onClick={() => selectThread(clientId)}
                className={`w-full flex items-start gap-3 p-3.5 hover:bg-gray-50 border-b border-gray-50 text-left transition-colors ${selectedClient === clientId ? "bg-blue-50" : ""}`}
              >
                <div className="relative">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="text-xs">
                      {getInitials(`${client?.first_name} ${client?.last_name}`)}
                    </AvatarFallback>
                  </Avatar>
                  {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-white text-xs flex items-center justify-center">
                      {unread}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-medium truncate ${unread > 0 ? "text-gray-900" : "text-gray-700"}`}>
                      {client?.first_name} {client?.last_name}
                    </span>
                    <span className="text-xs text-gray-400 ml-1 flex-shrink-0">
                      {lastMessage ? new Date(lastMessage.created_at).toLocaleDateString("es", { month: "short", day: "numeric" }) : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`text-xs px-1.5 py-0.5 rounded ${CHANNEL_COLORS[lastMessage?.channel]}`}>
                      {lastMessage?.channel}
                    </span>
                    <p className="text-xs text-gray-400 truncate">{lastMessage?.body}</p>
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        <div className="p-3 border-t border-gray-100">
          <Button className="w-full" size="sm" onClick={() => setComposeOpen(true)}>
            <Plus className="w-4 h-4" />Nuevo mensaje
          </Button>
        </div>
      </div>

      {/* Conversation pane */}
      <div className="flex-1 flex flex-col bg-gray-50">
        {!selectedClient ? (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Selecciona una conversación</p>
            </div>
          </div>
        ) : (
          <>
            {/* Thread header */}
            <div className="px-5 py-3.5 bg-white border-b border-gray-200 flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="text-xs">
                  {getInitials(`${selectedThread?.client?.first_name} ${selectedThread?.client?.last_name}`)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold text-gray-900 text-sm">
                  {selectedThread?.client?.first_name} {selectedThread?.client?.last_name}
                </p>
                <p className="text-xs text-gray-400">{selectedThread?.client?.email}</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {threadMessages.map((msg: any) => (
                <div key={msg.id} className={`flex ${msg.direction === "outbound" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-md rounded-2xl px-4 py-3 ${
                    msg.direction === "outbound"
                      ? "bg-blue-600 text-white"
                      : "bg-white border border-gray-200 text-gray-900"
                  }`}>
                    {msg.subject && (
                      <p className={`text-xs font-semibold mb-1 ${msg.direction === "outbound" ? "text-blue-100" : "text-gray-500"}`}>
                        {msg.subject}
                      </p>
                    )}
                    <p className="text-sm whitespace-pre-wrap">{msg.body}</p>
                    <p className={`text-xs mt-2 ${msg.direction === "outbound" ? "text-blue-200" : "text-gray-400"}`}>
                      {formatDateTime(msg.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Reply box */}
            <div className="px-5 py-4 bg-white border-t border-gray-200">
              <div className="flex gap-3">
                <textarea
                  value={replyBody}
                  onChange={e => setReplyBody(e.target.value)}
                  placeholder="Escribe tu respuesta..."
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply() } }}
                  className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm resize-none h-16 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <Button onClick={sendReply} disabled={sending || !replyBody.trim()} className="self-end">
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
              <p className="text-xs text-gray-400 mt-1">Enter para enviar · Shift+Enter para nueva línea</p>
            </div>
          </>
        )}
      </div>

      {/* Compose Dialog */}
      <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Nuevo mensaje</DialogTitle></DialogHeader>
          <form onSubmit={sendCompose} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Cliente *</label>
              <Select value={composeForm.client_id} onValueChange={v => setComposeForm(f => ({ ...f, client_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Seleccionar cliente..." /></SelectTrigger>
                <SelectContent>
                  {clients.map(c => <SelectItem key={c.id} value={c.id}>{c.first_name} {c.last_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Canal</label>
              <Select value={composeForm.channel} onValueChange={v => setComposeForm(f => ({ ...f, channel: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">📧 Email</SelectItem>
                  <SelectItem value="whatsapp">💬 WhatsApp</SelectItem>
                  <SelectItem value="sms">📱 SMS</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {composeForm.channel === "email" && (
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">Asunto</label>
                <Input value={composeForm.subject} onChange={e => setComposeForm(f => ({ ...f, subject: e.target.value }))} placeholder="Asunto del correo..." />
              </div>
            )}
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Mensaje *</label>
              <textarea
                value={composeForm.body}
                onChange={e => setComposeForm(f => ({ ...f, body: e.target.value }))}
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm h-28 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Escribe tu mensaje..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setComposeOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={sending}>
                {sending ? <><Loader2 className="w-4 h-4 animate-spin" />Enviando...</> : <><Send className="w-4 h-4" />Enviar</>}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
