-- ============================================================
-- Metrik·Lab — SQL de mantenimiento (aplicar UNA vez en Supabase → SQL Editor)
-- Generado por la auditoría + fixes (2026-08-30). Idempotente.
-- ============================================================

-- 1) gastos.fecha: default en hora de Bogotá (antes UTC → cierre de mes mal contado)
ALTER TABLE gastos ALTER COLUMN fecha SET DEFAULT (now() AT TIME ZONE 'America/Bogota')::date;

-- 2) RLS: tareas UPDATE con WITH CHECK de ownership (evita mover tareas a proyectos ajenos)
DROP POLICY IF EXISTS "Users can update own tareas" ON tareas;
CREATE POLICY "Users can update own tareas" ON tareas FOR UPDATE USING (
  EXISTS (SELECT 1 FROM proyectos WHERE proyectos.id = tareas.proyecto_id AND proyectos.owner_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM proyectos WHERE proyectos.id = tareas.proyecto_id AND proyectos.owner_id = auth.uid())
);

-- 3) RLS: INSERT de proyectos/gastos/eventos solo con cliente (y colaborador) del mismo owner
DROP POLICY IF EXISTS "Users can insert own proyectos" ON proyectos;
CREATE POLICY "Users can insert own proyectos" ON proyectos FOR INSERT WITH CHECK (
  auth.uid() = owner_id
  AND (
    cliente_id IS NULL
    OR EXISTS (SELECT 1 FROM clientes WHERE clientes.id = cliente_id AND clientes.owner_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "Users can insert own gastos" ON gastos;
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

DROP POLICY IF EXISTS "Users can insert own eventos" ON calendario_eventos;
CREATE POLICY "Users can insert own eventos" ON calendario_eventos FOR INSERT WITH CHECK (
  auth.uid() = owner_id
  AND (
    cliente_id IS NULL
    OR EXISTS (SELECT 1 FROM clientes WHERE clientes.id = cliente_id AND clientes.owner_id = auth.uid())
  )
);

-- 4) RLS: políticas faltantes (notificaciones DELETE, invitaciones UPDATE/DELETE)
DROP POLICY IF EXISTS "Users can delete own notificaciones" ON notificaciones;
CREATE POLICY "Users can delete own notificaciones" ON notificaciones FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own invitaciones" ON invitaciones;
CREATE POLICY "Users can update own invitaciones" ON invitaciones FOR UPDATE USING (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Users can delete own invitaciones" ON invitaciones;
CREATE POLICY "Users can delete own invitaciones" ON invitaciones FOR DELETE USING (auth.uid() = owner_id);

-- 5) Tabla pagos: cobros de clientes (facturado vs cobrado)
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

DROP POLICY IF EXISTS "Users can view own pagos" ON pagos;
CREATE POLICY "Users can view own pagos" ON pagos FOR SELECT USING (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Users can insert own pagos" ON pagos;
CREATE POLICY "Users can insert own pagos" ON pagos FOR INSERT WITH CHECK (
  auth.uid() = owner_id
  AND EXISTS (SELECT 1 FROM clientes WHERE clientes.id = cliente_id AND clientes.owner_id = auth.uid())
);
DROP POLICY IF EXISTS "Users can update own pagos" ON pagos;
CREATE POLICY "Users can update own pagos" ON pagos FOR UPDATE USING (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Users can delete own pagos" ON pagos;
CREATE POLICY "Users can delete own pagos" ON pagos FOR DELETE USING (auth.uid() = owner_id);

-- 6) Tabla bug_reports (botón de reportar bugs en la app)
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

DROP POLICY IF EXISTS "Users can view own bug_reports" ON bug_reports;
CREATE POLICY "Users can view own bug_reports" ON bug_reports FOR SELECT USING (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Users can insert bug_reports" ON bug_reports;
CREATE POLICY "Users can insert bug_reports" ON bug_reports FOR INSERT WITH CHECK (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Users can update own bug_reports" ON bug_reports;
CREATE POLICY "Users can update own bug_reports" ON bug_reports FOR UPDATE USING (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Users can delete own bug_reports" ON bug_reports;
CREATE POLICY "Users can delete own bug_reports" ON bug_reports FOR DELETE USING (auth.uid() = owner_id);

-- 7) Tabla google_tokens (OAuth de Google Calendar)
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

-- Aseguramos el UNIQUE por si la tabla ya existía sin él (requerido por el
-- upsert ON CONFLICT (owner_id) del callback de Google Calendar).
ALTER TABLE google_tokens DROP CONSTRAINT IF EXISTS google_tokens_owner_id_key;
ALTER TABLE google_tokens ADD CONSTRAINT google_tokens_owner_id_key UNIQUE (owner_id);

ALTER TABLE google_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own google_tokens" ON google_tokens;
CREATE POLICY "Users can view own google_tokens" ON google_tokens FOR SELECT USING (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Users can insert own google_tokens" ON google_tokens;
CREATE POLICY "Users can insert own google_tokens" ON google_tokens FOR INSERT WITH CHECK (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Users can update own google_tokens" ON google_tokens;
CREATE POLICY "Users can update own google_tokens" ON google_tokens FOR UPDATE USING (auth.uid() = owner_id);
DROP POLICY IF EXISTS "Users can delete own google_tokens" ON google_tokens;
CREATE POLICY "Users can delete own google_tokens" ON google_tokens FOR DELETE USING (auth.uid() = owner_id);

-- IMPORTANTE: si la tabla bug_reports YA existía de un run anterior, agregar la columna:
ALTER TABLE bug_reports ADD COLUMN IF NOT EXISTS screenshot TEXT;
