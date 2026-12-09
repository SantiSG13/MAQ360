-- Ejecutar después del COMMIT, antes de iniciar la aplicación.
BEGIN READ ONLY;
SET LOCAL statement_timeout='30s';
SELECT column_name,data_type,is_nullable,column_default,character_maximum_length
FROM information_schema.columns WHERE table_schema='public' AND table_name='ordenes_trabajo'
AND column_name IN ('informe_version','inicio_real','informe_enviado_at','resultado_tecnico','actividades_pendientes','revisor_id','informe_revisado_at','historial_revision') ORDER BY column_name;
SELECT conname,pg_get_constraintdef(oid) AS definicion,convalidated FROM pg_constraint
WHERE conrelid='public.ordenes_trabajo'::regclass AND conname IN
('ordenes_informe_version_check','ordenes_resultado_tecnico_check','ordenes_pendientes_check','ordenes_trabajo_revisor_id_fkey') ORDER BY conname;
-- Debe ser 0 antes de cualquier prueba funcional.
SELECT count(*) AS filas_con_metadatos_no_iniciales FROM public.ordenes_trabajo
WHERE informe_version<>0 OR inicio_real IS NOT NULL OR informe_enviado_at IS NOT NULL
OR resultado_tecnico IS NOT NULL OR actividades_pendientes IS NOT NULL OR revisor_id IS NOT NULL
OR informe_revisado_at IS NOT NULL OR historial_revision IS NOT NULL;
SELECT count(*) AS revisores_inexistentes FROM public.ordenes_trabajo o LEFT JOIN public.usuarios u ON u.id=o.revisor_id WHERE o.revisor_id IS NOT NULL AND u.id IS NULL;
SELECT count(*) AS revisores_de_otra_empresa FROM public.ordenes_trabajo o JOIN public.usuarios u ON u.id=o.revisor_id WHERE o.empresa_id<>u.empresa_id;
SELECT relname,relrowsecurity FROM pg_class WHERE oid IN ('public.reportes_operarios'::regclass,'public.reporte_liberaciones'::regclass);
SELECT has_table_privilege(current_user,'public.ordenes_trabajo','SELECT') AS consulta,
       has_table_privilege(current_user,'public.ordenes_trabajo','INSERT') AS insercion,
       has_table_privilege(current_user,'public.ordenes_trabajo','UPDATE') AS actualizacion;

-- Las ACL de PUBLIC no son una cuenta: se inspeccionan con grantee=0.
SELECT pg_get_userbyid(relowner) AS propietario,relrowsecurity AS rls,relforcerowsecurity AS force_rls
FROM pg_class WHERE oid='public.ordenes_trabajo'::regclass;
SELECT rolname,rolsuper,rolbypassrls,rolinherit FROM pg_roles
WHERE rolname IN ('anon','authenticated','service_role',current_user);
SELECT CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END AS destinatario,a.privilege_type
FROM pg_class c CROSS JOIN LATERAL aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
WHERE c.oid='public.ordenes_trabajo'::regclass ORDER BY 1,2;
SELECT r.rol,p.permiso,has_table_privilege(r.rol,'public.ordenes_trabajo',p.permiso) AS permitido
FROM unnest(ARRAY['anon','authenticated','service_role',current_user::text]) r(rol)
CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) p(permiso) ORDER BY 1,2;
SELECT r.rol,has_any_column_privilege(r.rol,'public.ordenes_trabajo','SELECT,INSERT,UPDATE,REFERENCES') AS algun_permiso_por_columna,
       pg_has_role(r.rol,(SELECT relowner FROM pg_class WHERE oid='public.ordenes_trabajo'::regclass),'USAGE') AS hereda_propietario
FROM unnest(ARRAY['anon','authenticated','service_role',current_user::text]) r(rol);
SELECT attname,attacl FROM pg_attribute WHERE attrelid='public.ordenes_trabajo'::regclass AND attacl IS NOT NULL;
SELECT policyname,roles,cmd FROM pg_policies WHERE schemaname='public' AND tablename='ordenes_trabajo';

ROLLBACK;
