-- Metrik Lab Database Schema
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Profiles (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  notification_pref TEXT DEFAULT 'popup' CHECK (notification_pref IN ('popup', 'email', 'both', 'none')),
  language TEXT DEFAULT 'es' CHECK (language IN ('es', 'en')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Clientes
CREATE TABLE IF NOT EXISTS clientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  slug TEXT,
  pago_mensual NUMERIC(12,2) DEFAULT 0,
  servicios TEXT[] DEFAULT '{}',
  notas TEXT,
  color TEXT DEFAULT '#e0603a',
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(owner_id, slug)
);

-- 3. Colaboradores
CREATE TABLE IF NOT EXISTS colaboradores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  rol TEXT,
  tarifa NUMERIC(12,2),
  tipo_tarifa TEXT CHECK (tipo_tarifa IN ('por_video', 'por_sesion', 'fijo')),
  email TEXT,
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Proyectos
CREATE TABLE IF NOT EXISTS proyectos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  cliente_id UUID REFERENCES clientes(id) ON DELETE SET NULL,
  titulo TEXT NOT NULL,
  descripcion TEXT,
  estado TEXT DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'en_progreso', 'revision', 'completado')),
  prioridad TEXT DEFAULT 'media' CHECK (prioridad IN ('baja', 'media', 'alta', 'urgente')),
  fecha_inicio DATE,
  fecha_fin DATE,
  horas_estimadas NUMERIC(5,2),
  horas_reales NUMERIC(5,2),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Tareas
CREATE TABLE IF NOT EXISTS tareas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proyecto_id UUID NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  completada BOOLEAN DEFAULT false,
  colaborador_id UUID REFERENCES colaboradores(id) ON DELETE SET NULL,
  fecha_limite DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Gastos
CREATE TABLE IF NOT EXISTS gastos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  cliente_id UUID REFERENCES clientes(id) ON DELETE SET NULL,
  colaborador_id UUID REFERENCES colaboradores(id) ON DELETE SET NULL,
  concepto TEXT NOT NULL,
  monto NUMERIC(12,2) NOT NULL,
  categoria TEXT CHECK (categoria IN ('produccion', 'pauta', 'herramientas', 'viaticos', 'otro')),
  fecha DATE DEFAULT (now() AT TIME ZONE 'America/Bogota')::date,
  comprobante_url TEXT,
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Calendario Eventos
CREATE TABLE IF NOT EXISTS calendario_eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  cliente_id UUID REFERENCES clientes(id) ON DELETE SET NULL,
  titulo TEXT NOT NULL,
  descripcion TEXT,
  fecha_inicio TIMESTAMPTZ NOT NULL,
  fecha_fin TIMESTAMPTZ NOT NULL,
  todo_dia BOOLEAN DEFAULT false,
  google_event_id TEXT,
  color TEXT,
  recordatorio_minutos INTEGER DEFAULT 30,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 8. Notificaciones
CREATE TABLE IF NOT EXISTS notificaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,
  titulo TEXT,
  mensaje TEXT,
  leida BOOLEAN DEFAULT false,
  link TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 9. Invitaciones
CREATE TABLE IF NOT EXISTS invitaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  rol TEXT DEFAULT 'colaborador',
  token TEXT UNIQUE DEFAULT gen_random_uuid()::text,
  aceptada BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ DEFAULT now() + INTERVAL '7 days',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_clientes_owner ON clientes(owner_id);
CREATE INDEX IF NOT EXISTS idx_proyectos_owner ON proyectos(owner_id);
CREATE INDEX IF NOT EXISTS idx_proyectos_cliente ON proyectos(cliente_id);
CREATE INDEX IF NOT EXISTS idx_gastos_owner ON gastos(owner_id);
CREATE INDEX IF NOT EXISTS idx_gastos_cliente ON gastos(cliente_id);
CREATE INDEX IF NOT EXISTS idx_calendario_owner ON calendario_eventos(owner_id);
CREATE INDEX IF NOT EXISTS idx_notificaciones_user ON notificaciones(user_id);
CREATE INDEX IF NOT EXISTS idx_tareas_proyecto ON tareas(proyecto_id);

-- RLS (Row Level Security)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE colaboradores ENABLE ROW LEVEL SECURITY;
ALTER TABLE proyectos ENABLE ROW LEVEL SECURITY;
ALTER TABLE tareas ENABLE ROW LEVEL SECURITY;
ALTER TABLE gastos ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendario_eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitaciones ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Profiles: users can only see/edit their own profile
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Clientes: users can only see/edit their own clients
CREATE POLICY "Users can view own clientes" ON clientes FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Users can insert own clientes" ON clientes FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users can update own clientes" ON clientes FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Users can delete own clientes" ON clientes FOR DELETE USING (auth.uid() = owner_id);

-- Colaboradores: users can only see/edit their own collaborators
CREATE POLICY "Users can view own colaboradores" ON colaboradores FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Users can insert own colaboradores" ON colaboradores FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users can update own colaboradores" ON colaboradores FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Users can delete own colaboradores" ON colaboradores FOR DELETE USING (auth.uid() = owner_id);

-- Proyectos: users can only see/edit their own projects
CREATE POLICY "Users can view own proyectos" ON proyectos FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Users can insert own proyectos" ON proyectos FOR INSERT WITH CHECK (
  auth.uid() = owner_id
  AND (
    cliente_id IS NULL
    OR EXISTS (SELECT 1 FROM clientes WHERE clientes.id = cliente_id AND clientes.owner_id = auth.uid())
  )
);
CREATE POLICY "Users can update own proyectos" ON proyectos FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Users can delete own proyectos" ON proyectos FOR DELETE USING (auth.uid() = owner_id);

-- Tareas: users can see/edit tasks from their own projects
CREATE POLICY "Users can view own tareas" ON tareas FOR SELECT USING (
  EXISTS (SELECT 1 FROM proyectos WHERE proyectos.id = tareas.proyecto_id AND proyectos.owner_id = auth.uid())
);
CREATE POLICY "Users can insert own tareas" ON tareas FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM proyectos WHERE proyectos.id = tareas.proyecto_id AND proyectos.owner_id = auth.uid())
);
CREATE POLICY "Users can update own tareas" ON tareas FOR UPDATE USING (
  EXISTS (SELECT 1 FROM proyectos WHERE proyectos.id = tareas.proyecto_id AND proyectos.owner_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM proyectos WHERE proyectos.id = tareas.proyecto_id AND proyectos.owner_id = auth.uid())
);
CREATE POLICY "Users can delete own tareas" ON tareas FOR DELETE USING (
  EXISTS (SELECT 1 FROM proyectos WHERE proyectos.id = tareas.proyecto_id AND proyectos.owner_id = auth.uid())
);

-- Gastos: users can only see/edit their own expenses
CREATE POLICY "Users can view own gastos" ON gastos FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Users can insert own gastos" ON gastos FOR INSERT WITH CHECK (
  auth.uid() = owner_id
  AND (
    cliente_id IS NULL
    OR EXISTS (SELECT 1 FROM clientes WHERE clientes.id = cliente_id AND clientes.owner_id = auth.uid())
  )
  AND (
    colaborador_id IS NULL
    OR EXISTS (SELECT 1 FROM colaboradores WHERE colaboradores.id = colaborador_id AND colaboradores.owner_id = auth.uid())
  )
);
CREATE POLICY "Users can update own gastos" ON gastos FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Users can delete own gastos" ON gastos FOR DELETE USING (auth.uid() = owner_id);

-- Calendario Eventos: users can only see/edit their own events
CREATE POLICY "Users can view own eventos" ON calendario_eventos FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Users can insert own eventos" ON calendario_eventos FOR INSERT WITH CHECK (
  auth.uid() = owner_id
  AND (
    cliente_id IS NULL
    OR EXISTS (SELECT 1 FROM clientes WHERE clientes.id = cliente_id AND clientes.owner_id = auth.uid())
  )
);
CREATE POLICY "Users can update own eventos" ON calendario_eventos FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Users can delete own eventos" ON calendario_eventos FOR DELETE USING (auth.uid() = owner_id);

-- Notificaciones: users can only see/edit their own notifications
CREATE POLICY "Users can view own notificaciones" ON notificaciones FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own notificaciones" ON notificaciones FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own notificaciones" ON notificaciones FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own notificaciones" ON notificaciones FOR DELETE USING (auth.uid() = user_id);

-- Invitaciones: users can see invitations they sent
CREATE POLICY "Users can view own invitaciones" ON invitaciones FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Users can insert own invitaciones" ON invitaciones FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users can update own invitaciones" ON invitaciones FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Users can delete own invitaciones" ON invitaciones FOR DELETE USING (auth.uid() = owner_id);

-- Function to create profile on signup
-- SECURITY DEFINER + search_path fijo y EXECUTE restringido (los advisors de
-- Supabase marcan search_path mutable y la exposicion por RPC como mejoras de seguridad).
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;

-- El trigger lo invoca Supabase Auth internamente; ningun rol de la app necesita
-- llamarla via RPC. Restringimos EXECUTE a anon/authenticated.
REVOKE EXECUTE ON FUNCTION handle_new_user() FROM anon, authenticated;

-- Trigger to create profile on signup
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 10. Pagos (cobros de clientes — facturado vs cobrado)
CREATE TABLE IF NOT EXISTS pagos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  cliente_id UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  monto NUMERIC(12,2) NOT NULL CHECK (monto > 0),
  fecha DATE NOT NULL DEFAULT (now() AT TIME ZONE 'America/Bogota')::date,
  metodo TEXT,
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pagos_owner ON pagos(owner_id);
CREATE INDEX IF NOT EXISTS idx_pagos_cliente ON pagos(cliente_id);

ALTER TABLE pagos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own pagos" ON pagos FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Users can insert own pagos" ON pagos FOR INSERT WITH CHECK (
  auth.uid() = owner_id
  AND EXISTS (SELECT 1 FROM clientes WHERE clientes.id = cliente_id AND clientes.owner_id = auth.uid())
);
CREATE POLICY "Users can update own pagos" ON pagos FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Users can delete own pagos" ON pagos FOR DELETE USING (auth.uid() = owner_id);

-- 11. Bug reports (retroalimentación desde la app)
CREATE TABLE IF NOT EXISTS bug_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  descripcion TEXT NOT NULL,
  url TEXT,
  user_agent TEXT,
  screenshot TEXT,
  estado TEXT DEFAULT 'nuevo' CHECK (estado IN ('nuevo', 'en_revision', 'resuelto', 'cerrado')),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bug_reports_owner ON bug_reports(owner_id);

ALTER TABLE bug_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own bug_reports" ON bug_reports FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Users can insert bug_reports" ON bug_reports FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users can update own bug_reports" ON bug_reports FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Users can delete own bug_reports" ON bug_reports FOR DELETE USING (auth.uid() = owner_id);

-- 12. Tokens de Google Calendar (OAuth)
CREATE TABLE IF NOT EXISTS google_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  scope TEXT,
  calendar_email TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT google_tokens_owner_id_key UNIQUE (owner_id)
);

CREATE INDEX IF NOT EXISTS idx_google_tokens_owner ON google_tokens(owner_id);

ALTER TABLE google_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own google_tokens" ON google_tokens FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "Users can insert own google_tokens" ON google_tokens FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Users can update own google_tokens" ON google_tokens FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Users can delete own google_tokens" ON google_tokens FOR DELETE USING (auth.uid() = owner_id);
