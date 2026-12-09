-- Ejecutar solo tras autorización y con respaldo recuperable vigente.
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE public.auditoria_plataforma ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mantenimientos_preventivos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maquinas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programacion_operadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE
    public.auditoria_plataforma,
    public.empresas,
    public.mantenimientos_preventivos,
    public.maquinas,
    public.programacion_operadores,
    public.usuarios
    FROM PUBLIC, anon, authenticated, service_role;
COMMIT;
-- El propietario JDBC conserva sus permisos; no crear políticas permisivas.
