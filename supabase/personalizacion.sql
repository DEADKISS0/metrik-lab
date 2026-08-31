-- ============================================================
-- Metrik·Lab — Personalización por usuario (aplicar en Supabase → SQL Editor)
-- Añade columnas de onboarding/identidad a `profiles`. Idempotente.
-- ============================================================

-- Tipo de perfil: quién usa la cuenta
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS perfil_tipo TEXT
  DEFAULT 'persona'
  CHECK (perfil_tipo IN ('persona', 'emprendedor', 'agencia_pequena', 'empresa'));

-- Nombre de la marca / negocio
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS negocio_nombre TEXT;

-- Qué hace / a qué se dedica (1 línea)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS negocio_desc TEXT;

-- Color principal elegido por el usuario (hex) → tiñe toda la app
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS color_primario TEXT DEFAULT '#8b5cf6';

-- Ícono de marca elegido del banco (clave del catálogo)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS marca_icono TEXT DEFAULT 'pulse';

-- Orden preferido de secciones/menús del sidebar (JSON de claves, ej. ["dashboard","clientes",...])
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS sidebar_order JSONB DEFAULT '[{"section":"dashboard","items":["dashboard","calendario"]},...]'::jsonb;

-- Marca si ya completó el cuestionario de personalización
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS onboarded BOOLEAN DEFAULT false;

-- Índice útil (opcional, por si querés filtrar pronto)
CREATE INDEX IF NOT EXISTS idx_profiles_onboarded ON profiles(onboarded);
