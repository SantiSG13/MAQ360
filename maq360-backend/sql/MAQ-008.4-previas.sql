-- Ejecutar con la conexión autorizada del backend, antes de migrar.
BEGIN READ ONLY;
SET LOCAL statement_timeout='30s';
SELECT current_setting('server_version') AS version_postgresql,
       current_setting('transaction_read_only') AS solo_lectura;
SELECT table_name,column_name,data_type,is_nullable,column_default,character_maximum_length
FROM information_schema.columns WHERE table_schema='public'
AND table_name IN ('ordenes_trabajo','usuarios','reportes_operarios','reporte_liberaciones')
ORDER BY table_name,ordinal_position;
-- Debe devolver 0 antes de la primera ejecución.
SELECT count(*) AS columnas_nuevas_presentes FROM information_schema.columns
WHERE table_schema='public' AND table_name='ordenes_trabajo' AND column_name IN
('informe_version','inicio_real','informe_enviado_at','resultado_tecnico','actividades_pendientes','revisor_id','informe_revisado_at','historial_revision');
SELECT conrelid::regclass AS tabla,conname,pg_get_constraintdef(oid) AS definicion,convalidated
FROM pg_constraint WHERE conrelid IN ('public.ordenes_trabajo'::regclass,'public.usuarios'::regclass,'public.maquinas'::regclass)
ORDER BY tabla,conname;
SELECT pg_has_role(current_user,(SELECT relowner FROM pg_class WHERE oid='public.ordenes_trabajo'::regclass),'USAGE') AS puede_alterar_por_propiedad,
       has_schema_privilege(current_user,'public','USAGE') AS uso_schema,
       has_table_privilege(current_user,'public.ordenes_trabajo','SELECT') AS consulta,
       has_table_privilege(current_user,'public.ordenes_trabajo','INSERT') AS insercion,
       has_table_privilege(current_user,'public.ordenes_trabajo','UPDATE') AS actualizacion,
       has_table_privilege(current_user,'public.usuarios','REFERENCES') AS referencia_revisor;
SELECT tipo,estado,count(*) FROM public.ordenes_trabajo GROUP BY tipo,estado ORDER BY tipo,estado;
SELECT count(*) AS empresas_con_administradores_duplicados FROM
(SELECT empresa_id FROM public.usuarios WHERE rol='ADMINISTRADOR' GROUP BY empresa_id HAVING count(*)>1) t;
SELECT count(*) AS maquinas_de_otra_empresa FROM public.ordenes_trabajo o JOIN public.maquinas m ON m.id=o.maquina_id WHERE o.empresa_id<>m.empresa_id;
SELECT count(*) AS asignados_de_otra_empresa FROM public.ordenes_trabajo o JOIN public.usuarios u ON u.id=o.asignado_a_id WHERE o.empresa_id<>u.empresa_id;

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
