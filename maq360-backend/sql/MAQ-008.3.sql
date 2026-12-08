BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE public.maquinas DROP CONSTRAINT maquinas_estado_operativo_check,
    ADD CONSTRAINT maquinas_estado_operativo_check CHECK (
        estado_operativo IN ('OPERATIVA', 'EN_ESPERA_MANTENIMIENTO', 'EN_MANTENIMIENTO', 'FUERA_DE_SERVICIO')
    );

CREATE TABLE public.reportes_operarios (
    id uuid PRIMARY KEY,
    empresa_id uuid NOT NULL REFERENCES public.empresas(id),
    autor_id uuid NOT NULL REFERENCES public.usuarios(id),
    maquina_id uuid REFERENCES public.maquinas(id),
    tipo varchar(20) NOT NULL CHECK (tipo IN ('MAQUINARIA', 'INFORMATIVO')),
    estado varchar(20) NOT NULL CHECK (estado IN ('PENDIENTE', 'INFORMATIVO', 'CONVERTIDO')),
    urgencia varchar(20) NOT NULL CHECK (urgencia IN ('BAJA', 'MEDIA', 'ALTA', 'URGENTE')),
    asunto varchar(150) NOT NULL,
    descripcion varchar(4000) NOT NULL,
    creado_at timestamp NOT NULL,
    revisor_id uuid REFERENCES public.usuarios(id),
    revisado_at timestamp,
    observacion varchar(4000),
    mantenimiento_id uuid UNIQUE REFERENCES public.ordenes_trabajo(id),
    CHECK (tipo <> 'MAQUINARIA' OR maquina_id IS NOT NULL),
    CHECK (
        (estado = 'PENDIENTE' AND revisor_id IS NULL AND revisado_at IS NULL AND mantenimiento_id IS NULL)
        OR (estado = 'INFORMATIVO' AND revisor_id IS NOT NULL AND revisado_at IS NOT NULL AND mantenimiento_id IS NULL)
        OR (estado = 'CONVERTIDO' AND revisor_id IS NOT NULL AND revisado_at IS NOT NULL AND mantenimiento_id IS NOT NULL)
    )
);

CREATE INDEX idx_reportes_empresa_fecha ON public.reportes_operarios(empresa_id, creado_at DESC);
CREATE INDEX idx_reportes_autor_maquina ON public.reportes_operarios(empresa_id, autor_id, maquina_id);

CREATE TABLE public.reporte_liberaciones (
    reporte_id uuid NOT NULL REFERENCES public.reportes_operarios(id),
    programacion_id uuid NOT NULL,
    empresa_id uuid NOT NULL,
    operador_id uuid NOT NULL,
    maquina_id uuid NOT NULL,
    turno varchar(30) NOT NULL,
    hora_inicio varchar(5) NOT NULL,
    hora_fin varchar(5) NOT NULL,
    dias_semana varchar(100) NOT NULL,
    liberado_at timestamp NOT NULL,
    PRIMARY KEY (reporte_id, programacion_id)
);

-- Los usuarios de PostgREST no necesitan acceso a estas tablas privadas.
ALTER TABLE public.reportes_operarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reporte_liberaciones ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.reportes_operarios, public.reporte_liberaciones FROM PUBLIC, anon, authenticated, service_role;
COMMIT;
