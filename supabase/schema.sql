-- ============================================
-- EMIGRA TAX LLC CRM - Supabase Schema
-- Run this in your Supabase SQL Editor
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- PROFILES (linked to Supabase Auth)
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ============================================
-- CLIENTS
-- ============================================
CREATE TABLE IF NOT EXISTS clients (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  zip TEXT,
  language TEXT DEFAULT 'es' CHECK (language IN ('en', 'es')),
  services TEXT[] DEFAULT '{}',
  notes TEXT,
  portal_access BOOLEAN DEFAULT FALSE,
  tax_id TEXT,
  date_of_birth DATE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'prospect'))
);

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can manage clients" ON clients FOR ALL USING (auth.role() = 'authenticated');

-- ============================================
-- LEADS
-- ============================================
CREATE TABLE IF NOT EXISTS leads (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  service_interest TEXT NOT NULL CHECK (service_interest IN (
    'tax_preparation','immigration','accounting','payroll','business_formation','insurance'
  )),
  stage TEXT NOT NULL DEFAULT 'new' CHECK (stage IN (
    'new','contacted','proposal','negotiation','won','lost'
  )),
  notes TEXT,
  source TEXT,
  assigned_to UUID REFERENCES profiles(id),
  estimated_value NUMERIC(10,2),
  converted_client_id UUID REFERENCES clients(id)
);

ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can manage leads" ON leads FOR ALL USING (auth.role() = 'authenticated');

-- ============================================
-- INVOICES
-- ============================================
CREATE TABLE IF NOT EXISTS invoices (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  invoice_number TEXT NOT NULL UNIQUE,
  service_type TEXT NOT NULL CHECK (service_type IN (
    'tax_preparation','immigration','accounting','payroll','business_formation','insurance'
  )),
  description TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(10,2) DEFAULT 0,
  total NUMERIC(10,2) GENERATED ALWAYS AS (amount + tax_amount) STORED,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','sent','paid','overdue','cancelled')),
  due_date DATE,
  paid_at TIMESTAMPTZ,
  stripe_invoice_id TEXT,
  stripe_payment_link TEXT,
  notes TEXT
);

-- Auto invoice number sequence
CREATE SEQUENCE IF NOT EXISTS invoice_seq START 1001;

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can manage invoices" ON invoices FOR ALL USING (auth.role() = 'authenticated');

-- ============================================
-- DOCUMENTS
-- ============================================
CREATE TABLE IF NOT EXISTS documents (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  file_path TEXT,
  file_url TEXT,
  file_size BIGINT,
  mime_type TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','sent','signed','completed','rejected')),
  docuseal_submission_id TEXT,
  docuseal_template_id TEXT,
  requires_signature BOOLEAN DEFAULT FALSE,
  signed_at TIMESTAMPTZ,
  notes TEXT,
  uploaded_by UUID REFERENCES profiles(id)
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can manage documents" ON documents FOR ALL USING (auth.role() = 'authenticated');

-- Storage bucket for documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', FALSE)
ON CONFLICT DO NOTHING;

CREATE POLICY "Authenticated users can manage documents storage"
ON storage.objects FOR ALL
USING (bucket_id = 'documents' AND auth.role() = 'authenticated');

-- ============================================
-- APPOINTMENTS
-- ============================================
CREATE TABLE IF NOT EXISTS appointments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  service_type TEXT NOT NULL CHECK (service_type IN (
    'tax_preparation','immigration','accounting','payroll','business_formation','insurance'
  )),
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  location TEXT,
  meeting_url TEXT,
  status TEXT DEFAULT 'scheduled' CHECK (status IN (
    'scheduled','confirmed','completed','cancelled','no_show'
  )),
  notes TEXT,
  reminder_sent BOOLEAN DEFAULT FALSE
);

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can manage appointments" ON appointments FOR ALL USING (auth.role() = 'authenticated');

-- ============================================
-- MESSAGES
-- ============================================
CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('inbound','outbound')),
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email','whatsapp','sms')),
  subject TEXT,
  body TEXT NOT NULL,
  from_email TEXT,
  to_email TEXT,
  read BOOLEAN DEFAULT FALSE,
  thread_id TEXT
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff can manage messages" ON messages FOR ALL USING (auth.role() = 'authenticated');

-- ============================================
-- UPDATED_AT TRIGGER
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['clients','leads','invoices','documents','appointments'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON %I', t);
    EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_updated_at()', t);
  END LOOP;
END $$;

-- ============================================
-- SAMPLE DATA (remove in production)
-- ============================================
INSERT INTO clients (first_name, last_name, email, phone, city, state, language, services, status) VALUES
  ('Maria', 'González', 'maria.gonzalez@email.com', '(312) 555-0101', 'Chicago', 'IL', 'es', ARRAY['tax_preparation','immigration'], 'active'),
  ('Carlos', 'Rodríguez', 'carlos.rod@email.com', '(312) 555-0102', 'Chicago', 'IL', 'es', ARRAY['tax_preparation'], 'active'),
  ('Ana', 'Martínez', 'ana.m@email.com', '(312) 555-0103', 'Cicero', 'IL', 'es', ARRAY['immigration','accounting'], 'active'),
  ('José', 'López', 'jose.lopez@email.com', '(312) 555-0104', 'Berwyn', 'IL', 'es', ARRAY['business_formation'], 'prospect'),
  ('Linda', 'Chen', 'linda.chen@email.com', '(312) 555-0105', 'Chicago', 'IL', 'en', ARRAY['tax_preparation','payroll'], 'active')
ON CONFLICT DO NOTHING;

INSERT INTO leads (first_name, last_name, email, phone, service_interest, stage, source, estimated_value) VALUES
  ('Roberto', 'Flores', 'roberto@email.com', '(312) 555-0201', 'tax_preparation', 'new', 'referral', 350),
  ('Sandra', 'Vega', 'sandra@email.com', '(312) 555-0202', 'immigration', 'contacted', 'website', 1200),
  ('Miguel', 'Torres', 'miguel@email.com', '(312) 555-0203', 'business_formation', 'proposal', 'facebook', 800),
  ('Elena', 'Ruiz', 'elena@email.com', '(312) 555-0204', 'accounting', 'negotiation', 'google', 2400)
ON CONFLICT DO NOTHING;
