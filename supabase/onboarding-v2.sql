-- ============================================================
-- Metrik·Lab — Onboarding Premium (Fase 1 identidad)
-- Añade columnas nuevas a `profiles` y crea `onboarding_progreso`.
-- Aplica en Supabase → SQL Editor (idempotente).
-- ============================================================

-- Servicios que ofrece el negocio (multi-select, array de keys)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS servicios JSONB DEFAULT '[]'::jsonb;

-- Tamaño del equipo (rango)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS equipo_size TEXT;

-- Objetivos principales (multi-select, array de keys)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS objetivos JSONB DEFAULT '[]'::jsonb;

-- Email de Google que se conectará al calendario (pre-rellenado en login gmail)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS google_email TEXT;

-- ------------------------------------------------------------------
-- Progreso del onboarding Fase 2 (métricas). Guarda respuestas por
-- paso para que no se pierda si el usuario cierra el cuestionario.
-- ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS onboarding_progreso (
  owner_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  fase TEXT DEFAULT 'metricas',
  paso_actual INTEGER DEFAULT 0,
  datos JSONB DEFAULT '{}'::jsonb,
  completado BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE onboarding_progreso ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='onboarding_progreso' AND policyname='onboarding_progreso_select_own') THEN
    CREATE POLICY onboarding_progreso_select_own ON onboarding_progreso
      FOR SELECT USING (owner_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='onboarding_progreso' AND policyname='onboarding_progreso_insert_own') THEN
    CREATE POLICY onboarding_progreso_insert_own ON onboarding_progreso
      FOR INSERT WITH CHECK (owner_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='onboarding_progreso' AND policyname='onboarding_progreso_update_own') THEN
    CREATE POLICY onboarding_progreso_update_own ON onboarding_progreso
      FOR UPDATE USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
  END IF;
END $$;

-- Índice útil para las consultas por usuario
CREATE INDEX IF NOT EXISTS idx_onboarding_progreso_owner ON onboarding_progreso(owner_id);
