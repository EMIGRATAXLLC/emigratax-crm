export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type ServiceType =
  | "tax_preparation"
  | "immigration"
  | "accounting"
  | "payroll"
  | "business_formation"
  | "insurance"

export type LeadStage = "new" | "contacted" | "proposal" | "negotiation" | "won" | "lost"

export type PaymentStatus = "draft" | "sent" | "paid" | "overdue" | "cancelled"

export type DocumentStatus = "pending" | "sent" | "signed" | "completed" | "rejected"

export type AppointmentStatus = "scheduled" | "confirmed" | "completed" | "cancelled" | "no_show"

export interface Client {
  id: string
  created_at: string
  updated_at: string
  first_name: string
  last_name: string
  email: string
  phone: string | null
  address: string | null
  city: string | null
  state: string | null
  zip: string | null
  language: "en" | "es"
  services: ServiceType[]
  notes: string | null
  portal_access: boolean
  portal_password_hash: string | null
  tax_id: string | null
  date_of_birth: string | null
  status: "active" | "inactive" | "prospect"
}

export interface Lead {
  id: string
  created_at: string
  updated_at: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  service_interest: ServiceType
  stage: LeadStage
  notes: string | null
  source: string | null
  assigned_to: string | null
  estimated_value: number | null
  converted_client_id: string | null
}

export interface Invoice {
  id: string
  created_at: string
  updated_at: string
  client_id: string
  invoice_number: string
  service_type: ServiceType
  description: string
  amount: number
  tax_amount: number
  total: number
  status: PaymentStatus
  due_date: string
  paid_at: string | null
  stripe_invoice_id: string | null
  stripe_payment_link: string | null
  notes: string | null
  client?: Client
}

export interface Document {
  id: string
  created_at: string
  updated_at: string
  client_id: string
  name: string
  file_path: string | null
  file_url: string | null
  file_size: number | null
  mime_type: string | null
  status: DocumentStatus
  docuseal_submission_id: string | null
  docuseal_template_id: string | null
  requires_signature: boolean
  signed_at: string | null
  notes: string | null
  uploaded_by: string | null
  client?: Client
}

export interface Appointment {
  id: string
  created_at: string
  updated_at: string
  client_id: string
  title: string
  service_type: ServiceType
  start_time: string
  end_time: string
  location: string | null
  meeting_url: string | null
  status: AppointmentStatus
  notes: string | null
  reminder_sent: boolean
  client?: Client
}

export interface Message {
  id: string
  created_at: string
  client_id: string
  direction: "inbound" | "outbound"
  channel: "email" | "whatsapp" | "sms"
  subject: string | null
  body: string
  from_email: string | null
  to_email: string | null
  read: boolean
  thread_id: string | null
  client?: Client
}

export interface Profile {
  id: string
  email: string
  full_name: string
  role: "admin" | "staff"
  avatar_url: string | null
}

export interface Database {
  public: {
    Tables: {
      clients: { Row: Client; Insert: Partial<Client>; Update: Partial<Client> }
      leads: { Row: Lead; Insert: Partial<Lead>; Update: Partial<Lead> }
      invoices: { Row: Invoice; Insert: Partial<Invoice>; Update: Partial<Invoice> }
      documents: { Row: Document; Insert: Partial<Document>; Update: Partial<Document> }
      appointments: { Row: Appointment; Insert: Partial<Appointment>; Update: Partial<Appointment> }
      messages: { Row: Message; Insert: Partial<Message>; Update: Partial<Message> }
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> }
    }
  }
}
