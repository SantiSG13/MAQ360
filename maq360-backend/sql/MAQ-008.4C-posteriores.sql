-- Después del COMMIT, antes de permitir pruebas funcionales.
BEGIN READ ONLY;
SET LOCAL statement_timeout='30s';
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
-- Debe ser 0 inmediatamente después de migrar; no inventar vínculos históricos.
SELECT count(*) AS vinculos_iniciales FROM ordenes_trabajo WHERE mantenimiento_anterior_id IS NOT NULL;
SELECT count(*) AS referencias_invalidas FROM ordenes_trabajo h LEFT JOIN ordenes_trabajo p ON p.id=h.mantenimiento_anterior_id WHERE h.mantenimiento_anterior_id IS NOT NULL AND (p.id IS NULL OR p.id=h.id OR p.empresa_id<>h.empresa_id OR p.maquina_id IS DISTINCT FROM h.maquina_id);
WITH RECURSIVE enlaces AS (
 SELECT id,mantenimiento_anterior_id,ARRAY[id] AS vistos,false AS ciclo FROM ordenes_trabajo
 UNION ALL SELECT e.id,p.mantenimiento_anterior_id,e.vistos||p.id,p.id=ANY(e.vistos) FROM enlaces e JOIN ordenes_trabajo p ON p.id=e.mantenimiento_anterior_id WHERE NOT e.ciclo
) SELECT count(*) AS ciclos FROM enlaces WHERE ciclo;
ROLLBACK;
