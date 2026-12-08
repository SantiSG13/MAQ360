# MAQ360

Aplicación web multiempresa para gestionar maquinaria y mantenimiento industrial. Incluye inventario de máquinas, pasaportes QR, horarios de operarios, reportes de fallas, misiones de mantenimiento, informes e historial por activo. El catálogo de repuestos y el control de existencias siguen pendientes.

- [Contexto técnico](MAQ360_CONTEXT.md) para arquitectura, roles, API, persistencia, riesgos y roadmap.
- [Convenciones para Codex](AGENTS.md) para reglas de ingeniería y trabajo en el repositorio.

## Requisitos

- Java 21 y PostgreSQL para el backend Spring Boot en `maq360-backend/`. El repositorio incluye Maven Wrapper.
- Node.js compatible con Vite y npm para el frontend React en `maq360-frontend/`. El bloqueo actual admite Node `^20.19.0 || >=22.12.0`.

## Desarrollo local

Configura `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` y `JWT_SECRET` en el entorno del backend. La clave JWT debe tener al menos 32 bytes. Spring también admite un `.env` local con sintaxis de propiedades. Usa una base de desarrollo autorizada porque la configuración actual de Hibernate aplica actualizaciones de esquema al arrancar.

Desde la raíz, inicia cada servicio en su propia terminal.

**Backend en PowerShell**

```powershell
cd maq360-backend
.\mvnw.cmd spring-boot:run
```

En macOS y Linux, usa `./mvnw spring-boot:run` en el mismo directorio. La API local usa `http://localhost:8080/api/v1`.

**Frontend**

```sh
cd maq360-frontend
npm ci
npm run dev
```

Vite normalmente sirve en `http://localhost:5173`. Si la API usa otra URL, define `VITE_API_URL` con su prefijo `/api/v1` y verifica que el origen del frontend esté permitido por CORS.

## Comprobaciones disponibles

En el frontend, ejecuta `npm run lint` y `npm run build`. El resultado de compilación queda en `dist/`.

Desde `maq360-backend`, ejecuta las pruebas unitarias y las comprobaciones de aislamiento:

```powershell
.\mvnw.cmd '-Dtest=AuthServiceTest,MaquinaServiceTest,UsuarioServiceTest,TestEnvironmentIsolationTest' test
```

En macOS y Linux, usa `./mvnw` con los mismos argumentos. Las pruebas Spring arrancan con configuración exclusiva de pruebas y sin autoconfiguración JDBC/JPA. Una URL JDBC o un origen JNDI explícito para el datasource se rechaza al preparar el entorno. Para incluir las pruebas MVC, ejecuta el objetivo test sin el selector de clases. La prueba de contexto completo figura como omitida hasta disponer de infraestructura PostgreSQL aislada y autorizada.

## Integración continua

La rama de desarrollo activo es `develop`. `main` conserva la línea base estable.

[CI MAQ360](.github/workflows/ci.yml) valida pushes a `develop` y `main`, pull requests hacia esas ramas y ejecuciones manuales. Dos trabajos independientes ejecutan `npm ci`, lint y build del frontend, y la compilación limpia y las pruebas aisladas del backend.

Consulta **Actions → CI MAQ360** para ver los logs o **Checks** en el pull request. La prueba de contexto completo permanece omitida hasta disponer de PostgreSQL aislado y autorizado. La CI no arranca la aplicación, ejecuta migraciones ni despliega.

## Administración de plataforma

El aprovisionamiento de `SUPER_ADMIN` está desactivado por defecto. En una instalación autorizada se controla con `SUPER_ADMIN_PROVISIONING_ENABLED`, `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL` y `SUPER_ADMIN_PASSWORD`. La contraseña debe tener al menos 12 caracteres y se almacena con BCrypt. Tras el aprovisionamiento, vuelve a desactivar esa opción. La cuenta usa el mismo formulario de acceso que los usuarios de planta.

## Compatibilidad de esquema para MAQ-008.3

El backend actualizado requiere aplicar el script propuesto [MAQ-008.3.sql](maq360-backend/sql/MAQ-008.3.sql) con autorización explícita. El script amplía el CHECK del estado de maquinaria y crea las tablas privadas de reportes y liberaciones. No rellena ni transforma registros anteriores. Ejecuta las comprobaciones primero en PostgreSQL desechable con roles equivalentes a Supabase y verifica el arranque con `ddl-auto=validate`.

La transacción del script revierte completa ante un error. Para volver a la versión anterior después de usar la función, conserva las tablas nuevas y registra los datos antes de decidir cómo tratar las máquinas en espera y las asignaciones liberadas. Restaurar el CHECK anterior requiere resolver esos estados con una migración explícita. No reasignes automáticamente máquinas ni descartes reportes.

### Integración de MAQ-008.3 después de autorización

1. Detener únicamente el proceso Spring Boot de MAQ360 en 8080, manteniendo Vite en 5173.
2. Confirmar un respaldo recuperable de la instancia y su procedimiento de restauración. El repositorio no acredita su existencia.
3. Ejecutar las consultas previas abajo en una transacción READ ONLY. Guardar las huellas localmente para compararlas después.
4. Tras autorización, ejecutar íntegramente maq360-backend/sql/MAQ-008.3.sql. Ante cualquier error, ejecutar ROLLBACK en esa sesión y revisar la causa.
5. Verificar columnas, CHECK, claves foráneas, índices, RLS y privilegios efectivos del backend y los roles API. Repetir las huellas antes de las pruebas manuales. Las tablas nuevas deben comenzar vacías.
6. Arrancar con ddl-auto=validate, app.super-admin.provisioning.enabled=false, spring.sql.init.mode=never, spring.flyway.enabled=false y spring.liquibase.enabled=false.
7. Confirmar validación Hibernate, servidor 8080 y comunicación desde Vite en 5173. Probar informativo sin máquina, resolución, conversión, conservación del horario y rechazo de nuevas asignaciones indisponibles.

Las comprobaciones concurrentes representan sesiones del mismo jefe de planta, solicitudes duplicadas o interacciones autorizadas entre roles. Cada empresa tiene un único ADMINISTRADOR.

Consultas previas de solo lectura, finalizando con ROLLBACK:

~~~sql
BEGIN READ ONLY;
SELECT to_regclass('public.reportes_operarios'), to_regclass('public.reporte_liberaciones');
SELECT pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'public.maquinas'::regclass
  AND conname = 'maquinas_estado_operativo_check';
SELECT estado_operativo, count(*) FROM public.maquinas GROUP BY 1;
ROLLBACK;
~~~

Repetir esta huella antes y después del SQL, con el backend detenido:

~~~sql
WITH filas AS (
    SELECT 'empresas' AS tabla, id, to_jsonb(t) AS fila FROM public.empresas t
    UNION ALL SELECT 'usuarios', id, to_jsonb(t) FROM public.usuarios t
    UNION ALL SELECT 'maquinas', id, to_jsonb(t) FROM public.maquinas t
    UNION ALL SELECT 'ordenes_trabajo', id, to_jsonb(t) FROM public.ordenes_trabajo t
    UNION ALL SELECT 'programacion_operadores', id, to_jsonb(t) FROM public.programacion_operadores t
    UNION ALL SELECT 'mantenimientos_preventivos', id, to_jsonb(t) FROM public.mantenimientos_preventivos t
    UNION ALL SELECT 'auditoria_plataforma', id, to_jsonb(t) FROM public.auditoria_plataforma t
)
SELECT tabla, count(*), md5(string_agg(md5(fila::text), '' ORDER BY id)) AS huella
FROM filas GROUP BY tabla ORDER BY tabla;
~~~

Comprobaciones posteriores de solo lectura:

~~~sql
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name IN ('reportes_operarios','reporte_liberaciones')
ORDER BY table_name, ordinal_position;

SELECT conrelid::regclass, conname, convalidated, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid IN ('public.reportes_operarios'::regclass,
                  'public.reporte_liberaciones'::regclass, 'public.maquinas'::regclass);

SELECT tablename, indexname, indexdef FROM pg_indexes
WHERE schemaname = 'public' AND tablename IN ('reportes_operarios','reporte_liberaciones');

SELECT relname, relrowsecurity, pg_has_role(current_user, relowner, 'USAGE') AS propietario
FROM pg_class
WHERE oid IN ('public.reportes_operarios'::regclass, 'public.reporte_liberaciones'::regclass);

SELECT rol, tabla, permiso, has_table_privilege(rol, tabla, permiso) AS permitido
FROM unnest(ARRAY['anon','authenticated','service_role',current_user::text]) AS r(rol)
CROSS JOIN unnest(ARRAY['public.reportes_operarios','public.reporte_liberaciones']) AS t(tabla)
CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) AS p(permiso);

SELECT count(*) FROM public.reportes_operarios;
SELECT count(*) FROM public.reporte_liberaciones;
~~~

Verificar los permisos usando también la conexión del backend. Los roles API deben quedar sin privilegios efectivos y las operaciones requeridas del backend deben estar permitidas. El propietario o BYPASSRLS del backend sigue dependiendo de los controles multiempresa de Spring.

Arranque previsto desde maq360-backend en Windows:

~~~powershell
.mvnw.cmd spring-boot:run '-Dspring-boot.run.arguments=--spring.jpa.hibernate.ddl-auto=validate --app.super-admin.provisioning.enabled=false --spring.sql.init.mode=never --spring.flyway.enabled=false --spring.liquibase.enabled=false --server.address=127.0.0.1'
~~~

Un fallo posterior al COMMIT requiere mantener el backend detenido, conservar los datos nuevos y decidir una corrección hacia adelante o restauración del respaldo. Los bloqueos concurrentes y la reversión transaccional real siguen pendientes de validación en PostgreSQL aislado y autorizado.

### Respaldo y recuperación con PostgreSQL 17

La integración de MAQ-008.3 se validó con pg_dump y pg_restore 17.12, usando la imagen oficial postgres:17-alpine. El servidor de desarrollo también era PostgreSQL 17.12.

Para futuras migraciones, guardar un archivo custom de pg_dump fuera del repositorio y de carpetas sincronizadas, dentro de una carpeta privada del usuario. Proporcionar la conexión mediante un archivo de servicio PostgreSQL temporal con permisos restringidos. Evitar contraseñas en argumentos, documentación y logs. Al terminar, retirar el archivo temporal de conexión.

El respaldo utilizado incluye todos los objetos del esquema public que exporta pg_dump, con sus datos, restricciones, índices y ACL archivadas. Su alcance es la aplicación. No incluye Supabase Auth, Storage, archivos de buckets, roles globales ni configuración del proyecto. Revisar dependencias entre esquemas antes de asumir que una copia de public es suficiente.

Comandos base dentro de una herramienta PostgreSQL compatible, con la conexión preparada en el servicio privado maqdev:

~~~sh
pg_dump --dbname=service=maqdev --format=custom --schema=public --file=maq360-public.dump
pg_restore --list maq360-public.dump
~~~

La existencia del archivo requiere acompañarse de una restauración comprobada. Para verificarla, crear una instancia local desechable sin acceso público. En esta integración se utilizó un contenedor sin red ni puertos publicados. Ejecutar pg_restore mediante docker exec sobre la base local, con --exit-on-error --no-owner --no-privileges. Estas dos últimas opciones adaptan propietarios y ACL al entorno desechable. Las ACL originales permanecen archivadas en el dump.

Antes de restaurar, retirar únicamente el esquema public vacío de la base desechable si el archivo intenta crearlo. Nunca ejecutar ese paso contra Supabase. Crear localmente los roles anon y authenticated como NOLOGIN y service_role como NOLOGIN BYPASSRLS para ensayar la migración. Reproducir los privilegios predeterminados de las tablas para comprobar que el REVOKE del script los elimina.

Comparar todas las columnas, restricciones e índices con los metadatos del origen. El reanálisis de algunos CHECK puede cambiar la ubicación de los casts de arrays, por lo que corresponde verificar su equivalencia y los valores admitidos. Comparar también los conteos y las huellas de todas las filas antes del respaldo, después del respaldo y tras la restauración. Registrar fecha, versiones, tamaño y SHA-256 en un manifiesto local privado.

La migración MAQ-008.3 se ensayó sobre esa restauración y luego se ejecutó sobre Supabase con el backend detenido. Las huellas anteriores coincidieron, las tablas nuevas quedaron vacías y se verificaron restricciones, índices, RLS y privilegios. El backend actualizado arrancó con validate y aprovisionamiento e inicializaciones automáticas desactivados. Las pruebas simultáneas de conversión, asignación y reversión funcional completa siguen pendientes de ejecución aislada.
