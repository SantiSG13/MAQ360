-- Solo lectura; ejecutar antes y después con la conexión real del backend.
BEGIN READ ONLY;
SELECT current_user,rolsuper,rolbypassrls FROM pg_roles WHERE rolname=current_user;
SELECT relname,pg_get_userbyid(relowner) propietario,relrowsecurity FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind='r' ORDER BY relname;
SELECT c.relname,rol,has_table_privilege(rol,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') acceso_tabla,has_any_column_privilege(rol,c.oid,'SELECT,INSERT,UPDATE,REFERENCES') acceso_columna FROM pg_class c CROSS JOIN unnest(ARRAY['anon','authenticated','service_role',current_user::text])r(rol) WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' ORDER BY 1,2;
SELECT c.relname,a.privilege_type FROM pg_class c CROSS JOIN LATERAL aclexplode(coalesce(c.relacl,acldefault('r',c.relowner)))a WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.grantee=0;
SELECT attrelid::regclass,attname,attacl FROM pg_attribute WHERE attrelid IN(SELECT oid FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind='r') AND attacl IS NOT NULL;
SELECT a.rolname,r.rolname heredado FROM pg_roles a CROSS JOIN pg_roles r WHERE a.rolname IN('anon','authenticated','service_role') AND a.oid<>r.oid AND pg_has_role(a.oid,r.oid,'USAGE');
ROLLBACK;
-- Después: RLS true, acceso API false y cero concesiones PUBLIC; backend conserva acceso.
-- Comparar además las nueve huellas completas antes/después, sin restar columnas.
