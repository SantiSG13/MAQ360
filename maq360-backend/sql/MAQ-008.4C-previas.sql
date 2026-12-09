-- Con el backend detenido, conexión autorizada y respaldo actualizado/restaurado.
BEGIN READ ONLY;
SET LOCAL statement_timeout='30s';
-- Debe ser 0 antes de la primera migración.
SELECT count(*) AS columna_presente FROM information_schema.columns WHERE table_schema='public' AND table_name='ordenes_trabajo' AND column_name='mantenimiento_anterior_id';
SELECT column_name,data_type,is_nullable,column_default FROM information_schema.columns WHERE table_schema='public' AND table_name='ordenes_trabajo' ORDER BY ordinal_position;
SELECT conname,pg_get_constraintdef(oid),convalidated FROM pg_constraint WHERE conrelid='public.ordenes_trabajo'::regclass ORDER BY conname;
SELECT indexname,indexdef FROM pg_indexes WHERE schemaname='public' AND tablename='ordenes_trabajo' ORDER BY indexname;
SELECT pg_get_userbyid(relowner) AS propietario,relrowsecurity AS rls,relforcerowsecurity AS force_rls FROM pg_class WHERE oid='public.ordenes_trabajo'::regclass;
SELECT rolname,rolsuper,rolbypassrls,rolinherit FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role',current_user);
SELECT CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END AS destinatario,a.privilege_type FROM pg_class c CROSS JOIN LATERAL aclexplode(coalesce(c.relacl,acldefault('r',c.relowner)))a WHERE c.oid='public.ordenes_trabajo'::regclass ORDER BY 1,2;
SELECT rol,p,has_table_privilege(rol,'public.ordenes_trabajo',p) AS permitido FROM unnest(ARRAY['anon','authenticated','service_role',current_user::text])r(rol) CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN'])t(p) ORDER BY 1,2;
SELECT rol,has_any_column_privilege(rol,'public.ordenes_trabajo','SELECT,INSERT,UPDATE,REFERENCES') AS acceso_columna FROM unnest(ARRAY['anon','authenticated','service_role'])r(rol);
SELECT attname,attacl FROM pg_attribute WHERE attrelid='public.ordenes_trabajo'::regclass AND attacl IS NOT NULL;
SELECT policyname,roles,cmd FROM pg_policies WHERE schemaname='public' AND tablename='ordenes_trabajo';
-- Debe existir un único administrador por empresa; no cambiar esa regla en esta migración.
SELECT count(*) AS empresas_con_jefes_duplicados FROM(SELECT empresa_id FROM usuarios WHERE rol='ADMINISTRADOR' GROUP BY empresa_id HAVING count(*)>1)x;
SELECT count(*) AS incompletos_aprobados FROM ordenes_trabajo WHERE tipo='MANTENIMIENTO' AND estado='COMPLETADA' AND resultado_tecnico='INCOMPLETO';
ROLLBACK;
