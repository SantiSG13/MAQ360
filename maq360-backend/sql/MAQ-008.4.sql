-- MAQ-008.4: ampliación del informe existente; no crea informes ni rellena fechas históricas.
-- Antes: respaldo recuperable ACTUAL, backend detenido, conteos y huellas de MAQ-008.3.
-- Previa (solo lectura): comprobar que estas ocho columnas aún no existen y los tipos de id/empresa.
-- SELECT column_name,data_type,is_nullable FROM information_schema.columns
-- WHERE table_schema='public' AND table_name='ordenes_trabajo';
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE public.ordenes_trabajo
    ADD COLUMN informe_version bigint NOT NULL DEFAULT 0,
    ADD COLUMN inicio_real timestamp,
    ADD COLUMN informe_enviado_at timestamp,
    ADD COLUMN resultado_tecnico varchar(20),
    ADD COLUMN actividades_pendientes varchar(4000),
    ADD COLUMN revisor_id uuid REFERENCES public.usuarios(id),
    ADD COLUMN informe_revisado_at timestamp,
    ADD COLUMN historial_revision text,
    ADD CONSTRAINT ordenes_informe_version_check CHECK (informe_version >= 0),
    ADD CONSTRAINT ordenes_resultado_tecnico_check CHECK (resultado_tecnico IS NULL OR resultado_tecnico IN ('COMPLETO','INCOMPLETO')),
    ADD CONSTRAINT ordenes_pendientes_check CHECK (resultado_tecnico IS DISTINCT FROM 'INCOMPLETO' OR length(trim(coalesce(actividades_pendientes,''))) >= 10);
-- El backend es propietario y BYPASSRLS; conserva su acceso por la API Spring.
ALTER TABLE public.ordenes_trabajo
    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.ordenes_trabajo
    FROM PUBLIC, anon, authenticated, service_role;
COMMIT;
-- Después: repetir huellas de todas las columnas previas y conteos; verificar columnas, FK y CHECK.
-- Las fechas, resultado y revisor de órdenes históricas permanecen NULL. No son datos inferidos.
-- No se requieren índices nuevos: las consultas siguen usando los índices de empresa, asignado y estado.
-- Recuperación: ante error en la sesión ejecutar ROLLBACK. Tras COMMIT, conservar columnas/datos;
-- volver a una versión previa del código solo después de evaluar órdenes en curso y conservar sus informes.
-- No eliminar columnas después de utilizarlas; restaurar respaldo supone reconciliar escrituras posteriores.
