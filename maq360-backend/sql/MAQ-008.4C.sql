-- Aplicar solo con autorización posterior y respaldo recuperable actualizado.
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE public.ordenes_trabajo
    ADD COLUMN mantenimiento_anterior_id uuid REFERENCES public.ordenes_trabajo(id),
    ADD CONSTRAINT ordenes_continuacion_no_autorreferencia CHECK (mantenimiento_anterior_id IS DISTINCT FROM id);
CREATE UNIQUE INDEX ordenes_continuacion_vigente_unica
    ON public.ordenes_trabajo (mantenimiento_anterior_id)
    WHERE mantenimiento_anterior_id IS NOT NULL AND estado <> 'CANCELADA';
COMMIT;
-- No rellena históricos ni modifica RLS o privilegios.
