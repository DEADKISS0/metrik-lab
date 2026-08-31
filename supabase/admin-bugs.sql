-- ============================================================
-- Metrik·Lab — Sistema de reporte de bugs + rol de administrador
-- Aplica en Supabase → SQL Editor (idempotente).
-- ============================================================

-- 1) Columna de rol en `profiles` (usuario | admin)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS rol TEXT DEFAULT 'usuario' CHECK (rol IN ('usuario','admin'));

-- 2) Función determinística de "es admin" (usada por las políticas RLS)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND rol = 'admin'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM anon, authenticated;

-- 3) Columnas de reportero y anotación en `bug_reports`
ALTER TABLE public.bug_reports ADD COLUMN IF NOT EXISTS marked_region JSONB;
ALTER TABLE public.bug_reports ADD COLUMN IF NOT EXISTS annotated BOOLEAN DEFAULT false;
ALTER TABLE public.bug_reports ADD COLUMN IF NOT EXISTS email_reporter TEXT;
ALTER TABLE public.bug_reports ADD COLUMN IF NOT EXISTS full_name_reporter TEXT;

-- 4) Políticas RLS: el admin ve/gestiona TODOS los bugs; cada usuario solo los suyos.
DROP POLICY IF EXISTS "Users can view own bug_reports" ON public.bug_reports;
DROP POLICY IF EXISTS "Users can update own bug_reports" ON public.bug_reports;
DROP POLICY IF EXISTS "Users can delete own bug_reports" ON public.bug_reports;

DROP POLICY IF EXISTS bug_reports_select ON public.bug_reports;
DROP POLICY IF EXISTS bug_reports_update ON public.bug_reports;
DROP POLICY IF EXISTS bug_reports_delete ON public.bug_reports;

CREATE POLICY bug_reports_select ON public.bug_reports
  FOR SELECT USING (public.is_admin() OR auth.uid() = owner_id);

CREATE POLICY bug_reports_update ON public.bug_reports
  FOR UPDATE USING (public.is_admin() OR auth.uid() = owner_id)
  WITH CHECK (public.is_admin() OR auth.uid() = owner_id);

CREATE POLICY bug_reports_delete ON public.bug_reports
  FOR DELETE USING (public.is_admin() OR auth.uid() = owner_id);

-- 5) Elevar cuentas del owner/administrador (ajusta a tus correos).
UPDATE public.profiles SET rol = 'admin'
WHERE id IN (
  SELECT id FROM auth.users WHERE email IN ('rraliadosteam@gmail.com','santiago1209andres@gmail.com')
);
