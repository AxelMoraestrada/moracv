-- =====================================================================
-- MoraCV — Esquema PostgreSQL (Supabase / Neon). Solo estadísticas anónimas.
-- No hay cuentas de usuario ni se guardan CVs: la persona arma y descarga su CV en su navegador.
-- Aquí solo se SUMAN contadores (incrementos atómicos), sin COUNT(*) y sin datos personales.
-- =====================================================================

CREATE TABLE IF NOT EXISTS system_metrics (
  key         text PRIMARY KEY,
  value       bigint NOT NULL DEFAULT 0,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

INSERT INTO system_metrics (key) VALUES
  ('visits'),                                   -- sesiones que abrieron la landing
  ('builder_opens'), ('builder_opens_sin'), ('builder_opens_con'),
  ('downloads_docx'), ('downloads_pdf'),
  ('downloads_sin'), ('downloads_con'),         -- por plantilla (sin / con experiencia)
  ('ats_score_sum'), ('ats_score_count'),       -- promedio = sum / count
  ('downloads_with_repo')                       -- tasa de CVs con repositorio
ON CONFLICT (key) DO NOTHING;

-- Serie MENSUAL (mes calendario de Lima) para la gráfica de actividad: ~3 filas por mes, sin datos por día.
-- Si ya habías creado la versión anterior (daily_metrics), ejecuta antes:
--   DROP FUNCTION IF EXISTS bump_metric(text, bigint, boolean);  DROP TABLE IF EXISTS daily_metrics;
CREATE TABLE IF NOT EXISTS monthly_metrics (
  month  date   NOT NULL,   -- siempre el día 1 del mes
  key    text   NOT NULL,
  value  bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (month, key)
);

-- Ranking de puestos y tecnologías/habilidades más ingresadas (solo texto de catálogo, sin datos personales)
CREATE TABLE IF NOT EXISTS keyword_stats (
  kind     text   NOT NULL CHECK (kind IN ('role', 'tech', 'soft')),
  term     text   NOT NULL,
  display  text   NOT NULL,
  uses     bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (kind, term)
);
CREATE INDEX IF NOT EXISTS idx_keyword_stats_rank ON keyword_stats (kind, uses DESC);

CREATE OR REPLACE FUNCTION lima_month() RETURNS date LANGUAGE sql STABLE AS
$$ SELECT date_trunc('month', now() AT TIME ZONE 'America/Lima')::date $$;

CREATE OR REPLACE FUNCTION bump_metric(p_key text, p_delta bigint DEFAULT 1, p_monthly boolean DEFAULT false)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO system_metrics (key, value) VALUES (p_key, p_delta)
  ON CONFLICT (key) DO UPDATE SET value = system_metrics.value + EXCLUDED.value, updated_at = now();
  IF p_monthly THEN
    INSERT INTO monthly_metrics (month, key, value) VALUES (lima_month(), p_key, p_delta)
    ON CONFLICT (month, key) DO UPDATE SET value = monthly_metrics.value + EXCLUDED.value;
  END IF;
END $$;

-- Tope de palabras clave distintas: al llegar, ya no se crean nuevas (las existentes siguen sumando). Evita que la tabla crezca sin límite.
CREATE OR REPLACE FUNCTION keyword_cap() RETURNS int LANGUAGE sql IMMUTABLE AS $$ SELECT 5000 $$;

CREATE OR REPLACE FUNCTION bump_keyword(p_kind text, p_term text)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_norm text := lower(btrim(regexp_replace(p_term, '\s+', ' ', 'g')));
BEGIN
  IF v_norm = '' OR length(v_norm) > 60 THEN RETURN; END IF;
  UPDATE keyword_stats SET uses = uses + 1 WHERE kind = p_kind AND term = v_norm;
  IF FOUND THEN RETURN; END IF;
  IF (SELECT count(*) FROM keyword_stats) >= keyword_cap() THEN RETURN; END IF;  -- solo se cuenta al crear una palabra nueva
  INSERT INTO keyword_stats (kind, term, display, uses) VALUES (p_kind, v_norm, btrim(p_term), 1)
  ON CONFLICT (kind, term) DO UPDATE SET uses = keyword_stats.uses + 1;
END $$;

-- Un solo llamado por evento (una ida y vuelta a la base): visita, apertura del editor o descarga.
-- p_template: 'sin' | 'con'.  p_format: 'docx' | 'pdf'.
CREATE OR REPLACE FUNCTION record_event(
  p_type text, p_template text, p_format text,
  p_role text, p_techs text[], p_softs text[], p_score int, p_has_repo boolean
) RETURNS void LANGUAGE plpgsql AS $$
DECLARE t text;
BEGIN
  IF p_type = 'visit' THEN
    PERFORM bump_metric('visits', 1, true);
  ELSIF p_type = 'builder' THEN
    PERFORM bump_metric('builder_opens', 1, true);
    PERFORM bump_metric('builder_opens_' || p_template, 1, false);
  ELSIF p_type = 'download' THEN
    PERFORM bump_metric('downloads_' || p_format, 1, true);
    PERFORM bump_metric('downloads_' || p_template, 1, false);
    IF p_score IS NOT NULL THEN
      PERFORM bump_metric('ats_score_sum', p_score);
      PERFORM bump_metric('ats_score_count', 1);
    END IF;
    IF p_has_repo THEN PERFORM bump_metric('downloads_with_repo', 1); END IF;
    IF p_role IS NOT NULL THEN PERFORM bump_keyword('role', p_role); END IF;
    FOREACH t IN ARRAY COALESCE(p_techs, ARRAY[]::text[]) LOOP PERFORM bump_keyword('tech', t); END LOOP;
    FOREACH t IN ARRAY COALESCE(p_softs, ARRAY[]::text[]) LOOP PERFORM bump_keyword('soft', t); END LOOP;
  END IF;
END $$;

-- Vista de una sola fila para el panel (lectura O(1))
CREATE OR REPLACE VIEW admin_dashboard AS
SELECT
  (SELECT value FROM system_metrics WHERE key = 'visits')              AS visits,
  (SELECT value FROM system_metrics WHERE key = 'builder_opens')       AS builder_opens,
  (SELECT value FROM system_metrics WHERE key = 'builder_opens_sin')   AS builder_opens_sin,
  (SELECT value FROM system_metrics WHERE key = 'builder_opens_con')   AS builder_opens_con,
  (SELECT value FROM system_metrics WHERE key = 'downloads_docx')      AS downloads_docx,
  (SELECT value FROM system_metrics WHERE key = 'downloads_pdf')       AS downloads_pdf,
  (SELECT value FROM system_metrics WHERE key = 'downloads_sin')       AS downloads_sin,
  (SELECT value FROM system_metrics WHERE key = 'downloads_con')       AS downloads_con,
  (SELECT value FROM system_metrics WHERE key = 'downloads_docx') + (SELECT value FROM system_metrics WHERE key = 'downloads_pdf') AS downloads_total,
  CASE WHEN (SELECT value FROM system_metrics WHERE key = 'ats_score_count') > 0
       THEN round((SELECT value FROM system_metrics WHERE key = 'ats_score_sum')::numeric / (SELECT value FROM system_metrics WHERE key = 'ats_score_count'), 1)
       ELSE 0 END AS avg_ats_score,
  CASE WHEN (SELECT value FROM system_metrics WHERE key = 'downloads_docx') + (SELECT value FROM system_metrics WHERE key = 'downloads_pdf') > 0
       THEN round(100.0 * (SELECT value FROM system_metrics WHERE key = 'downloads_with_repo')
            / ((SELECT value FROM system_metrics WHERE key = 'downloads_docx') + (SELECT value FROM system_metrics WHERE key = 'downloads_pdf')), 1)
       ELSE 0 END AS repo_rate_pct;

-- Seguridad: el backend usa su propia conexión; sin políticas = nadie más puede leer ni escribir por la API pública.
ALTER TABLE system_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE keyword_stats  ENABLE ROW LEVEL SECURITY;

-- Los contadores mensuales son muy pocos (unas filas por mes). Desde el panel se puede borrar un mes completo.
