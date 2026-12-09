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

## Ciclo técnico MAQ-008.4 — integrado y aprobado en desarrollo

- El técnico asignado inicia la misión, guarda un único informe y sus materiales como borrador y selecciona explícitamente COMPLETO o INCOMPLETO para enviarlo. Un resultado incompleto exige explicar los pendientes (mínimo diez caracteres). Durante revisión no se edita.
- El jefe aprueba o devuelve el informe; devolver exige observaciones y responsable activo. Se conservan texto, materiales, plazo original y registro acumulado de revisiones. Aprobar no reactiva la máquina. Tras un resultado incompleto aprobado, la reactivación permanece bloqueada hasta una intervención completa posterior; no se crean órdenes ni asignaciones automáticamente.
- `PATCH /api/v1/ordenes/{id}/intervencion`: `accion` INICIAR, GUARDAR, ENVIAR, APROBAR o DEVOLVER; `version` obligatoria; `informe`, `materiales`, `resultado`, `pendientes` y `comentario` según acción. Identidad y empresa proceden del principal. La respuesta de órdenes incorpora `seguimiento`. Las rutas anteriores `/estado` y `/revision` conservan los otros tipos de orden y rechazan mantenimientos, para impedir omitir el nuevo control.
- Orden bloqueada → persona autenticada bloqueada → máquina bloqueada. El contador del informe se comprueba dentro de la transacción y aumenta en cada acción. Una versión antigua se rechaza sin sobrescribir el borrador persistido. Este protocolo no sustituye las pruebas integrales de concurrencia.
- Una misión directa con operarios todavía asignados se rechaza dentro de la misma transacción. El jefe debe liberar o reasignar la máquina conservando horarios antes de programarla. La conversión de reportes conserva su procedimiento confirmado de liberación. También se rechaza iniciar una misión histórica mientras persistan asignaciones de la máquina.

### Esquema e integración autorizada

[MAQ-008.4.sql](maq360-backend/sql/MAQ-008.4.sql) amplía `ordenes_trabajo` con ocho columnas: versión, inicio real, envío, resultado, pendientes, revisor, fecha de revisión e historial textual de decisiones. No crea una tabla paralela de informes. Solo la versión recibe valor inicial cero; las fechas y resultados históricos no se inventan. Los campos existentes conservan diagnóstico/trabajos y materiales.

**MAQ-008.4 se aplicó con autorización en la instancia Supabase de desarrollo el 8 de diciembre de 2026. No repetir el script sobre esa instancia.** Para otra instancia sigue siendo obligatorio obtener autorización, acreditar un respaldo recuperable y aplicar la migración antes de iniciar el backend actualizado. Si un backend anterior no entrega `seguimiento`, la UI informa que la integración está pendiente y no habilita el ciclo ampliado.

Antes de migrar: respaldo actual con restauración comprobada (el de MAQ-008.3 no basta), backend detenido, huellas y conteos de todas las tablas afectadas, columnas nuevas ausentes y FK compatible con `usuarios.id`. Ejecutar exclusivamente el script revisado. Después: verificar ocho columnas, CHECK, FK, huellas previas y arranque con `ddl-auto=validate`, aprovisionamiento desactivado, SQL init `never`, Flyway/Liquibase desactivados y escucha solo en localhost. No modificar `.env` ni usar actualización automática de Hibernate.

La primera comprobación usó un esquema mínimo ficticio en PostgreSQL 17 desechable. La preparación definitiva descrita debajo amplió esa evidencia con una restauración completa, Hibernate y comprobaciones HTTP sobre PostgreSQL aislado. El resultado posterior de la integración autorizada se registra al final de esta sección. La prueba completa de contexto de la suite Maven continúa omitida.

Revisión manual después de integrar: iniciar una misión disponible → guardar avances → recargar → elegir resultado y enviar → comprobar informe bloqueado → devolver con observación → corregir y reenviar → aprobar → decidir el estado de la máquina por separado. Repetir con otro técnico y otra empresa para comprobar denegaciones; no crear datos reales de prueba sin autorización.


### Preparación definitiva MAQ-008.4 (8 de diciembre de 2026)

Se creó un respaldo actualizado de public fuera del repositorio, se restauró completo y se aplicó el SQL en esa copia. Coincidieron los conteos y las huellas de las nueve tablas, todas las columnas anteriores, índices y restricciones equivalentes. Las ocho columnas comenzaron con versión cero y los otros campos NULL. El manifiesto privado registra fecha, PostgreSQL/pg_dump 17.12, tamaño, SHA-256 y restauración. No se aplicó MAQ-008.4 en Supabase.

Hibernate validó todo el esquema de la copia y Spring inició, usando el JAR compilado con Java 21 sobre Java 25 de una imagen ya instalada. La red de los contenedores es interna, sin salida ni puertos publicados efectivos. El intento inicial con JDK 21 del host no alcanzó el puerto del contenedor interno; no fue una incompatibilidad de esquema. Queda pendiente repetir el arranque integrado con el runtime Java 21 habitual tras la autorización de migración.

En esa copia pasaron 22 comprobaciones HTTP reales: inicio y duplicado, borrador, versión desactualizada, incompleto inválido/válido, envío duplicado concurrente, protección durante revisión, aprobación/devolución simultáneas del mismo jefe, reenvío, permisos de técnico, reactivación separada y rechazo con orden activa o resultado incompleto. Un trigger temporal exclusivo de ensayo provocó un fallo de persistencia y confirmó rollback de orden y máquina; el trigger se retiró. Son casos reales de concurrencia seleccionados, no una prueba exhaustiva de todas las interacciones. Se usaron tokens firmados con una clave temporal exclusiva de la copia y cuentas restauradas; no se probaron contraseñas de usuarios reales.

**Permisos: hallazgo previo y corrección validada antes de integrar.** La inspección de solo lectura confirmó entonces RLS deshabilitado y los ocho privilegios de tabla de PostgreSQL 17 para anon, authenticated y service_role sobre ordenes_trabajo. PUBLIC no tenía concesiones de tabla explícitas; tampoco había ACL de columnas ni herencia del propietario para los tres roles API. El rol efectivo de Spring es postgres, propietario, no superusuario y BYPASSRLS. El SQL definitivo activa RLS y revoca ALL a PUBLIC y a esos tres roles dentro de la misma transacción; no crea políticas ni concede permisos. El propietario conserva el acceso y los controles multiempresa siguen siendo responsabilidad de Spring. No se verificó exposición HTTP externa de PostgREST. La aplicación real autorizada se registra debajo.

Se restauró otra base desde el mismo respaldo, reproduciendo las concesiones API y un backend propietario no superusuario con BYPASSRLS y las membresías relevantes. Tras ejecutar el SQL completo como ese backend: RLS activo, cero privilegios efectivos API de tabla/columna y SELECT rechazado con SQLSTATE 42501 para los tres roles, incluido service_role. Se conservaron las huellas y conteos originales. Hibernate validó el esquema y el pool JDBC usó el rol no superusuario previsto. Pasaron diez comprobaciones adicionales (ocho HTTP): lectura, creación, inicio, borrador, envío, aprobación, reactivación separada, conexión JDBC y pasaporte QR público con DTO limitado. El frontend utiliza la API Spring; no se identificó dependencia directa de Supabase/PostgREST en el código inspeccionado. Los consumidores externos no inventariados quedan fuera de esta evidencia. Se mantuvo el runtime Java 25 aislado y el artefacto compilado con Java 21; no se repitieron las 22 comprobaciones anteriores.

El respaldo de public del 8 de diciembre de 2026, 16:07 de Bogotá, mantuvo su SHA-256 y las huellas del origen al cierre de esta preparación. Los informes de permisos, restauración y verificaciones se conservan junto al respaldo privado. Esta vigencia es puntual: repetir la comparación con el backend detenido inmediatamente antes de la futura migración.

Procedimiento de integración, siempre después de autorización específica:

1. Detener solo el backend anterior de MAQ360 y cerrar las sesiones de pruebas manuales que puedan escribir; mantener frontend disponible.
2. Verificar integridad del dump y manifiesto privado, restauración acreditada y que sigue representando el origen. Ejecutar [previas](maq360-backend/sql/MAQ-008.4-previas.sql) y [conservación](maq360-backend/sql/MAQ-008.4-conservacion.sql) en modo de solo lectura. Comparar sus huellas con las del respaldo. Si existe cualquier cambio posterior, crear y restaurar un respaldo nuevo con el backend detenido; no aplicar el SQL basándose en una copia desactualizada.
3. Confirmar autorización expresa para el SQL definitivo, incluidos RLS y REVOKE, y comprobar que su SHA-256 coincide con el validado. Si cambió el propietario, el rol del backend, las ACL o la herencia, detenerse y reevaluar la compatibilidad. Ejecutar exclusivamente [MAQ-008.4.sql](maq360-backend/sql/MAQ-008.4.sql), completo y con su transacción/lock_timeout. Ante un error, detenerse y hacer ROLLBACK si la sesión sigue en transacción; no improvisar ALTER adicionales.
4. Antes de iniciar la aplicación, ejecutar [posteriores](maq360-backend/sql/MAQ-008.4-posteriores.sql) y nuevamente conservación. Deben mantenerse todas las huellas y conteos anteriores, con ocho columnas, tres CHECK nuevos y la FK del revisor; los metadatos nuevos deben seguir sin utilizarse. Confirmar RLS activo, ausencia de concesiones PUBLIC y privilegios efectivos API de tabla/columna, y acceso SELECT/INSERT/UPDATE/DELETE del backend. No añadir políticas permisivas ni permisos generales.
5. Desde maq360-backend, arrancar con Java 21 usando: .\mvnw.cmd spring-boot:run '-Dspring-boot.run.arguments=--spring.jpa.hibernate.ddl-auto=validate --app.super-admin.provisioning.enabled=false --spring.sql.init.mode=never --spring.flyway.enabled=false --spring.liquibase.enabled=false --server.address=127.0.0.1'. No cambiar .env. Comprobar validación Hibernate y arranque antes de continuar.
6. Comprobar Vite en localhost:5173, API en localhost:8080 y las solicitudes autenticadas desde la interfaz. Un 401 sin token solo acredita que el servidor responde y exige sesión, no el flujo completo.
7. Con las cuentas existentes y pruebas manuales autorizadas, verificar iniciar, guardar/recargar, enviar completo e incompleto, devolver/corregir, aprobar y decidir el estado de máquina por separado. Confirmar que horario, reporte original e historial permanecen, y que el técnico no puede aprobar ni reactivar. No añadir registros reales de prueba sin permiso.

Si el arranque falla después del COMMIT, mantener la aplicación detenida y conservar las columnas y los datos nuevos. Preparar una corrección hacia adelante o una recuperación autorizada, valorando las escrituras posteriores; no eliminar columnas ni restaurar a ciegas.

### Resultado de integración autorizada MAQ-008.4 (8 de diciembre de 2026)

Con el backend anterior detenido se verificaron el destino autorizado, SHA-256 del respaldo, restauración acreditada, esquema, permisos y huellas/conteos de las nueve tablas. No hubo cambios respecto a la copia respaldada ni otras transacciones activas detectadas, por lo que no fue necesario otro respaldo. El SQL aplicado coincide con el validado: SHA-256 `56460eac53a95c7a56e3509f081b5e9cd2e490f47750b094924cf07bfbf6e997`.

La primera invocación no transmitió SQL por falta de entrada interactiva del contenedor; una lectura confirmó cero columnas nuevas y RLS deshabilitado. Tras corregir exclusivamente la invocación y repetir todas las previas, se ejecutó íntegramente el archivo aprobado y se confirmó COMMIT. No se ejecutaron modificaciones adicionales de esquema. Antes de arrancar Spring se confirmaron ocho columnas con tipos/nulabilidad/default previstos, tres CHECK y FK del revisor, versión cero y restantes metadatos NULL en las órdenes históricas. Las huellas de todas las columnas anteriores y los conteos de las nueve tablas coincidieron, incluidos informes, materiales, horarios y plazos. RLS quedó activo en órdenes y siguió activo en las dos tablas de MAQ-008.3. PUBLIC quedó sin concesiones de tabla; los tres roles API quedaron sin privilegios efectivos de tabla/columna y el backend conservó SELECT/INSERT/UPDATE/DELETE.

Spring Boot actualizado arrancó con Temurin Java 21.0.12 y Hibernate completó la validación. Se mantuvieron `ddl-auto=validate`, aprovisionamiento desactivado, SQL init `never`, Flyway/Liquibase desactivados y escucha `127.0.0.1:8080`; se desactivó temporalmente la impresión SQL por argumento, sin cambiar `.env`. Vite habitual sigue en `localhost:5173`. Se recargó en Chrome la sesión existente del técnico, se cargaron sus mantenimientos y se abrió un detalle: el seguimiento ampliado apareció y el aviso de integración pendiente no se mostró. Solo se consultaron datos existentes; no se crearon cuentas ni registros ficticios y no se ejecutaron acciones de mantenimiento en Supabase. Las pruebas funcionales de escritura quedan a cargo del propietario antes de aprobar la publicación. El respaldo, las comprobaciones y el registro de ejecución permanecen en almacenamiento privado fuera del repositorio. No se hicieron commits ni push.

## MAQ-008.4C — integrado y aprobado en desarrollo

El jefe dispone de Programar continuación desde un mantenimiento aprobado INCOMPLETO: conserva la máquina, elige técnico activo y nueva fecha, edita las instrucciones precargadas y obtiene una orden vinculada con cinco días hábiles propios. El original no cambia. Las continuaciones incompletas pueden continuar; cancelar permite reprogramar pero no resuelve el pendiente. Solo una continuación vinculada aprobada COMPLETO resuelve los trabajos; la reactivación sigue siendo una decisión separada del jefe. Ver MAQ360_CONTEXT.md para los contratos, persistencia y garantías.

MAQ-008.4C.sql se aplicó con autorización en Supabase de desarrollo el 8 de diciembre de 2026. No repetirlo en esa instancia. En otro entorno se requiere autorización, respaldo actualizado/restaurado y migración antes de iniciar el backend modificado. No se programó ninguna continuación ni se modificó manualmente la máquina real. El resultado de integración consta debajo.

Verificación realizada: Maven offline test, 108 contabilizadas (107 aprobadas, una omitida), sin fallos/errores; npm run lint y npm run build con salida cero, 14 advertencias previas y aviso de paquete superior a 500 kB; git diff --check correcto. PostgreSQL 17 aislado validó la migración sobre esquema ficticio, conservación, FK/CHECK, unicidad y reprogramación tras cancelar. Dos inserciones simultáneas: una confirmada y otra rechazada por el índice único. La validación final posterior, descrita debajo, amplió esta evidencia a HTTP/JPA y Java 21 sobre la restauración completa. La integración real de MAQ-008.4C sigue pendiente.

Demostración local con datos ficticios: http://localhost:5173/target/continuidad-preview.html. Usa el componente real y respuestas simuladas; no accede a Supabase. Formulario y guardado simulado revisados a 390 px y 1366 px. El archivo es un artefacto desechable ignorado por Git. Después de autorizar la migración: abrir un incompleto aprobado → Programar continuación → técnico/fecha/instrucciones → guardar → ciclo técnico existente → aprobación completa → reactivación separada por el jefe. Antes de acreditar integración completa, repetir los casos negativos y la concurrencia del servicio en un entorno aislado.

### MAQ-008.4C — validación final y preparación de integración

El 8 de diciembre de 2026, 23:43 de Bogotá, se generó otro respaldo privado de public con PostgreSQL/pg_dump 17.12 (38.586 bytes). SHA-256: f4ffacdb3c797527228d45e5d4a145806efff12e63ccd2bf7d1478baed540749. Incluye las ocho columnas de MAQ-008.4 y los datos posteriores a la aceptación funcional. Se restauraron las nueve tablas y se compararon todas las columnas anteriores, incluidas las de seguimiento, por conteos/huellas. Se reprodujeron propietarios y ACL efectivas, con backend no superusuario BYPASSRLS; RLS/ACL quedaron iguales antes y después de la migración aislada. El dump archiva ACL originales, pero no roles globales, Auth ni Storage. El manifiesto y los registros están fuera del repositorio, en almacenamiento privado.

MAQ-008.4C.sql se aplicó completo solo en esa copia: nueva columna nullable con históricos NULL, FK autorrelacional, CHECK e índice parcial verificados; ninguna modificación de filas previas. SHA-256 del SQL validado: e645fa81b2ce1a9d807688a05cf1f5f1be998a526dcebf7f33f385ccbb3c30f2. Spring Boot arrancó con Java 21.0.12 y Hibernate validate, aprovisionamiento/SQL init/Flyway/Liquibase desactivados, sin importar .env ni utilizar credenciales reales. PostgreSQL permaneció sin red; el JDK del host accedió mediante un canal TCP exclusivamente localhost transportado por Docker exec. Las pruebas usaron localhost:8081 y una clave JWT temporal exclusiva de la copia.

Pasaron 39 comprobaciones HTTP/JPA específicas: continuar el caso real restaurado sin corregir el original; dos solicitudes del mismo jefe concurrentes (200 y 400); límites de empresa/técnico; origen no elegible; máquina y precedente determinados por el servidor incluso ante campos adicionales manipulados; cancelación/reprogramación; cadena incompleta sucesiva; aprobación completa sin reactivación automática; reactivación posterior del jefe; rechazo de inicio futuro; rechazo de reactivación por orden independiente o por otra obligación aún pendiente. Se comprobó que una referencia de otra máquina no resuelve obligaciones y que HTTP no creó ciclos. Algunos estados adversos se prepararon por SQL únicamente en la copia. Un solo ADMINISTRADOR por empresa, también en los datos ficticios. Se usaron JWT firmados con clave local, no contraseñas de usuarios reales. No es una prueba exhaustiva de carga o de toda combinación concurrente. La suite Maven no se repitió por no haber cambiado código funcional; mantiene su prueba de contexto omitida.

La consulta real de solo lectura identificó un incompleto aprobado elegible: máquina en mantenimiento, técnico activo disponible, ninguna intervención incompatible ni programación de operario. La copia permitió crear su continuación y conservó intacto su registro original. Esto acredita compatibilidad con el caso existente, sin ejecutar acciones en Supabase. Las nueve huellas reales siguieron coincidiendo con el respaldo al cierre; debe comprobarse otra vez inmediatamente antes de integrar.

Procedimiento pendiente de autorización expresa:

1. Detener solo el backend real anterior y las sesiones que escriban. Mantener el frontend. Confirmar SHA-256 del SQL/dump y restauración acreditada.
2. Ejecutar sql/MAQ-008.4C-previas.sql y sql/MAQ-008.4C-conservacion.sql en solo lectura. Esperar cero columnas mantenimiento_anterior_id, MAQ-008.4 completo, RLS activo, API sin privilegios efectivos y backend con acceso. Comparar las nueve huellas con el respaldo actualizado; si cambió cualquier fila, crear y restaurar otra copia antes de migrar.
3. Solo tras autorización, ejecutar exclusivamente sql/MAQ-008.4C.sql íntegro, transacción y lock_timeout incluidos. Ante error, detenerse y ROLLBACK. No usar update ni improvisar ALTER.
4. Antes de escrituras, ejecutar sql/MAQ-008.4C-posteriores.sql y conservación. Confirmar FK/CHECK/índice, columna UUID nullable, cero vínculos históricos, cero referencias inválidas/ciclos, nueve huellas idénticas y mismos RLS/privilegios.
5. Iniciar con Java 21, ddl-auto=validate, aprovisionamiento desactivado, SQL init never, Flyway/Liquibase desactivados y server.address=127.0.0.1, según el comando seguro ya documentado. No modificar .env. Si falla después del COMMIT, conservar datos y detener el backend, sin restauración automática.
6. Comprobar sesión/frontend en localhost:5173 y backend localhost:8080. El propietario probará Programar continuación con sus cuentas existentes. No crear datos ficticios reales. Publicación posterior solo tras aprobación funcional.

No se aplicó MAQ-008.4C ni se modificaron permisos/datos en Supabase; tampoco hubo commits/push. Solo se añadieron las consultas de preparación y documentación en esta validación.

### MAQ-008.4C — resultado de integración autorizada (8 de diciembre de 2026)

Con develop activa y el backend anterior detenido, se verificaron destino autorizado, SHA-256 del respaldo de las 23:43 de Bogotá, restauración acreditada, vigencia mediante las nueve huellas/conteos y coincidencia exacta del SQL validado. No había otras transacciones activas detectadas ni cambios posteriores en los datos, por lo que se reutilizó el respaldo actualizado. MAQ-008.4C.sql se ejecutó íntegro y confirmó COMMIT a las 23:54 de Bogotá, con lock_timeout de cinco segundos. No se ejecutaron otras modificaciones de esquema, permisos o datos.

Antes del arranque se confirmaron mantenimiento_anterior_id UUID nullable sin default, FK autorrelacional validada, CHECK contra autorreferencia e índice único parcial con predicado de continuaciones no canceladas. Las nueve tablas conservaron todas las huellas y los metadatos anteriores, incluidos seguimiento MAQ-008.4, informes, materiales, horarios, fechas y plazos. Los vínculos históricos quedaron NULL. Propietarios, RLS, políticas, ACL de tabla/columna, características de roles y privilegios efectivos coincidieron antes y después.

El backend actualizado arrancó con Java 21.0.12 y Hibernate validate; aprovisionamiento, SQL init, Flyway y Liquibase desactivados, escucha 127.0.0.1:8080. Frontend localhost:5173 respondió 200; API protegida sin token 401; preflight CORS del origen habitual 200. La sesión existente del jefe recargó sus mantenimientos mediante consultas autenticadas. La consulta real no destructiva confirmó que el incompleto aprobado sigue elegible, sin conflictos activos ni operarios asignados y con técnico disponible. No se crearon continuaciones, informes, cuentas ni otros datos ficticios en Supabase. La programación, ejecución, aprobación y reactivación reales quedan exclusivamente para la aceptación manual del propietario. No hubo incidencias de migración o arranque.

Se actualizaron únicamente README y contexto técnico en esta integración; .env y código funcional permanecieron intactos. Los registros/manifiesto se guardaron fuera del repositorio y se retiró el archivo temporal de conexión. No hubo commits/push y se preservaron todos los cambios locales, incluida la eliminación sin preparar de la guía. El resultado sustituye las menciones históricas de integración pendiente de MAQ-008.4C. Esperar aceptación funcional antes de publicar en develop.

### Checkpoint de cierre aprobado — 9 de diciembre de 2026

El propietario aprobó funcional y visualmente MAQ-008.4, MAQ-008.4B y MAQ-008.4C y declaró satisfactorias sus 36 comprobaciones manuales de aceptación. Es evidencia comunicada por el propietario; no se inventaría un desglose que no fue aportado. Las integraciones autorizadas de MAQ-008.4.sql y MAQ-008.4C.sql en Supabase de desarrollo finalizaron correctamente y fueron verificadas con Java 21/Hibernate validate. No repetir esos scripts en esa instancia.

El checkpoint reúne inicio programado, borrador único, materiales, envío completo/incompleto, revisión y devolución con historial conservado, continuaciones vinculadas con plazos propios y reactivación exclusiva del jefe. El informe/plazo original no se sobrescribe, la aprobación no reactiva automáticamente, y una orden independiente o una cancelación no resuelve obligaciones incompletas. La interfaz de mantenimientos y sus formularios fueron aprobados visualmente. Se conservan las restricciones de empresa, asignación y un único ADMINISTRADOR por empresa.

Validación final de cierre ejecutada: Maven clean test offline con Java 21: 108 contabilizadas, 107 aprobadas, una omitida, cero fallos/errores; lint cero con 14 advertencias conocidas; build de producción correcto con aviso de paquete superior a 500 kB; git diff --check correcto. El script npm run lint utiliza actualmente Oxlint, aunque se haya denominado ESLint en instrucciones históricas. La prueba SpringBootTest general sigue omitida; las 39 comprobaciones HTTP/JPA aisladas anteriores acreditan los escenarios seleccionados, no una carga/concurrencia exhaustivas ni contraseñas reales. Los vínculos arbitrarios introducidos mediante SQL manual quedan fuera de las garantías del flujo API.

Este cierre sustituye las menciones históricas de aceptación/publicación pendiente en las notas anteriores. Se autoriza un commit conjunto en develop; main no cambia. Respaldos, credenciales, registros privados, demostraciones generadas y eliminación local de GUIA_DEFENSA_CODIGO_MAQ360.md quedan fuera de la publicación. MAQ-008.5 requiere inicio formal independiente.

## MAQ-009.1 — preparación del despliegue académico (9 de diciembre de 2026)

Configuración local preparada, sin publicar ni desplegar. Se mantiene Vercel + Render + Supabase: no se detectó incompatibilidad de arquitectura. La fecha de entrega es el 10 de diciembre; no se añaden funcionalidades.

**Bloqueo antes de exponer la aplicación:** la lectura focalizada de metadatos encontró acceso efectivo de los roles anon, authenticated y service_role, sin RLS, en usuarios, empresas, maquinas, mantenimientos_preventivos, programacion_operadores y auditoria_plataforma. Órdenes, reportes y liberaciones sí mantienen RLS y sin acceso API. No se comprobó la explotación HTTP de PostgREST ni si Data API está habilitada en el panel. No se cambiaron permisos. El cliente consume exclusivamente Spring; la alternativa mínima propuesta es desactivar Data API si no hay consumidores externos legítimos, con autorización previa, según https://supabase.com/docs/guides/api/securing-your-api. La otra alternativa es restringir esas tablas de forma revisada y autorizada, sin políticas permisivas. No publicar hasta resolver/acreditar esa frontera.

### Render Free mediante Docker (solo después de autorización)

1. Servicio del repositorio MAQ360, rama develop, Root Directory: maq360-backend. Runtime: Docker; Dockerfile Path: ./Dockerfile; Docker Build Context: .; plan Free; Auto-Deploy: Off. No crear otra base de datos ni un volumen. Una réplica basta para la entrega. Mantener despliegues automáticos desactivados hasta autorizar publicación/despliegue.
2. Build: Dockerfile multietapa con Java 21 y Maven Wrapper; ejecuta ./mvnw --batch-mode --no-transfer-progress -DskipTests package. Las pruebas se ejecutan por separado en CI. No definir un Docker Command alternativo en Render: utilizar el ENTRYPOINT del Dockerfile (java -XX:MaxRAMPercentage=65.0 -jar /app/app.jar --spring.profiles.active=deploy --spring.config.import=).
3. Variables privadas obligatorias: DATABASE_URL, DATABASE_USERNAME, DATABASE_PASSWORD, JWT_SECRET. Variable de configuración: CORS_ALLOWED_ORIGINS=https://TU-FRONTEND.vercel.app, sin barra final, comodines ni rutas. Para varios orígenes explícitos, separarlos por comas. No agregar previews arbitrarios. Render proporciona PORT; el perfil deploy escucha 0.0.0.0 en ese puerto. No añadir overrides SPRING_* que anulen validate o habiliten inicializaciones.
4. DATABASE_URL debe ser JDBC, sin usuario/contraseña incrustados: jdbc:postgresql://HOST-DEL-SESSION-POOLER:5432/postgres?sslmode=require. Tomar host/usuario exactos del panel Connect de la instancia existente; no copiar valores a Git o Vercel. La conexión local inspeccionada ya utiliza Session Pooler IPv4, puerto 5432 y sslmode=require. Conservar ese modo para JDBC/Hikari: cinco conexiones máximas, una mínima. Evitar sustituirlo por el Transaction Pooler de 6543. La conexión directa puede requerir IPv6. require exige cifrado; verify-full con CA del proveedor añade verificación de identidad cuando se configure su certificado. No desactivar TLS.
5. JWT_SECRET: secreto privado aleatorio estable, mínimo 32 bytes (preferible 64), generado en un gestor seguro. No utilizar un literal de ejemplo ni prefijo VITE_. Mantenerlo estable durante la evaluación; cambiarlo invalida sesiones. No proporcionar variables de aprovisionamiento. El perfil fija validate, SQL init never, Flyway/Liquibase false y aprovisionamiento false. No ejecuta migraciones.
6. Generar dominio HTTPS de Render y usarlo en Vercel. Verificar el puerto dinámico PORT (habitualmente 10000). No configurar healthcheck HTTP sobre una ruta privada que devuelve 401 ni sobre / (sin controlador). Esta preparación no añade endpoint de salud ni Actuator; comprobar arranque en los logs y respuesta de la API.

### Vercel (solo después de autorización)

1. Importar el mismo repositorio; Root Directory: maq360-frontend; Framework: Vite; Node: 24.x; Install Command: npm ci; Build Command: npm run build; Output: dist. Production Branch: develop. No modificar main ni crear PR para desplegar la entrega.
2. Única variable de frontend necesaria: VITE_API_URL=https://TU-BACKEND.onrender.com/api/v1. Es una URL pública, no un secreto; sin barra final. Nunca incluir DATABASE_*, JWT_SECRET ni claves Supabase aquí. Vite incorpora estas variables al compilar: al cambiarlas, volver a desplegar.
3. El build de Vercel rechaza VITE_API_URL ausente, HTTP o localhost. El build local sigue admitiendo su fallback existente. vercel.json resuelve las rutas de React Router con index.html; los recursos estáticos los sirve Vercel. No crear funciones serverless ni proxy innecesario.
4. Obtener el dominio estable real de Vercel y configurar exactamente ese origen en CORS_ALLOWED_ORIGINS de Render; volver a desplegar el backend si cambia. Los dominios de preview no se autorizan automáticamente. Confirmar acceso público para el jurado y QR, sin protección de despliegue que exija una cuenta del proveedor.
5. El QR ya toma window.location.origin + /pasaporte/{identificadorPublicoQR}. Generarlo o imprimirlo desde el dominio estable de la entrega; un QR creado en localhost o en un preview conserva esa URL antigua y debe regenerarse. El pasaporte sigue consumiendo la API Spring mediante VITE_API_URL y el mismo DTO público aprobado (serie, ubicación y descripción incluidas; sin informes, usuarios ni empresas).

### Costes, comprobaciones y límites

Render Free: US$0, 512 MB, 750 horas mensuales compartidas por workspace, suspensión tras 15 minutos de inactividad y arranque frío que puede tardar alrededor de un minuto. Sin disco persistente y sin garantías de disponibilidad. Confirmar cuotas de transferencia/build y evitar compras automáticas. Spring puede agotar los 512 MB: validar memoria real y abrir la aplicación antes de la sustentación, sin garantizar disponibilidad permanente. No crear Render Postgres: se reutiliza Supabase. Vercel Hobby y Supabase mantienen sus planes existentes; no se contrató nada. Fuentes: https://render.com/docs/free y https://render.com/hosting/java.

Validación local: Maven package con Java 21, 107 pruebas aprobadas y una omitida, sin fallos/errores; lint correcto con 14 advertencias previas; build local y build simulando Vercel con URL HTTPS ficticia correctos; URL pública localhost rechazada. La imagen Docker, el arranque real del perfil deploy y la configuración de los proveedores no se ejecutaron: requieren la fase autorizada de despliegue. No se descargaron imágenes ni se instalaron dependencias. El entorno local continúa sin cambios de perfiles/puertos.

Después de desplegar: verificar Java 21 y Hibernate validate, ausencia de migraciones/aprovisionamiento, HTTPS en ambos servicios, API privada sin sesión 401 y login con las cuentas existentes; preflight desde el origen autorizado y rechazo de otro origen; recarga directa de /login, /mantenimientos y /pasaporte/QR en incógnito; sesión por rol, lecturas autenticadas y QR sin información adicional. No repetir escrituras de aceptación ni crear datos ficticios sin permiso. Revisar bundle/logs para descartar secretos y confirmar límites de gasto antes de contratar. URLs finales, cuenta/plan disponible, acceso del jurado, Docker build y validación pública permanecen pendientes.

## MAQ-009.1B — protección aplicada y comprobación externa confirmada

El propietario informó dos respuestas HTTP 200 en /usuarios?limit=0 con clave publishable pese a desactivar Data API. Por tanto, no se considera suficiente esa opción. Lectura focalizada: JDBC usa postgres no superusuario BYPASSRLS y propietario de las nueve tablas. No hay concesiones de columna ni herencia adicional de los roles API; no se encontraron vistas dependientes ni funciones relacionadas (se revisaron referencias en cuerpos y funciones SECURITY DEFINER públicas, sin exponer sus cuerpos). Las dependencias dinámicas que no mencionen las tablas o los esquemas externos no configurados no quedan acreditadas por esta inspección. MAQ360 y QR usan Spring/JDBC, sin dependencia de acceso directo Supabase.

sql/MAQ-009.1B.sql activa RLS y revoca ALL a PUBLIC, anon, authenticated y service_role únicamente en las seis tablas identificadas. No cambia registros, roles, propietarios, políticas ni las otras tres tablas protegidas. El respaldo actualizado privado de public incluye datos/ACL; se restauró completo y se verificaron nueve huellas y metadatos. El dump no incluye roles globales/Auth/Storage; la restauración de prueba reprodujo los roles pertinentes sin credenciales reales. No es necesario repetir migraciones MAQ-008.4/008.4C.

Tras autorización futura: detener el backend y otras escrituras, comprobar de nuevo respaldo/huellas y que siguen sin existir permisos por columna, herencia o vías alternativas; aplicar solo el SQL revisado con su transacción. Verificar RLS y privilegios efectivos de tabla/columna de las nueve tablas y conservar huellas, antes de arrancar con validate. La existencia de nuevas vías obliga a detenerse, no a conceder permisos.

Verificación externa posterior: desde un equipo externo, con la misma clave publishable y cabeceras apikey/Authorization apropiadas al tipo de clave (sin imprimirlas ni ponerlas en URL), solicitar GET /rest/v1/{tabla}?select=*&limit=0 para las seis tablas. Esperar rechazo 401/403 y error de permisos 42501 cuando la API esté activa; si está deshabilitada, un rechazo explícito de API también sirve. Un 200, incluso vacío, no acredita cierre; detener publicación. No solicitar filas ni realizar escrituras. Revisar igualmente las tres tablas protegidas y las funciones/vistas si aparecen. Las comprobaciones como authenticated/service_role se hacen con credenciales privadas en entorno controlado, jamás en Vercel o frontend. No se repitieron peticiones externas reales en esta preparación por no disponer de la clave publishable; los rechazos SQL se comprobaron solo en la copia.

Validación MAQ-009.1B: respaldo de public del 9 de diciembre, 00:44 de Bogotá, 39.859 bytes, PostgreSQL/pg_dump 17.12, SHA-256 fd57b935bbf5fc4660c8be6383b1c2cfac3b44ff3d8115d2888de3d756fac81b. Restauración completa recuperable acreditada, nueve huellas idénticas y ACL originales archivadas. En la copia protegida, Java 21 inició con Hibernate validate y las consultas autenticadas de órdenes y máquinas devolvieron 200. Se verificaron los permisos CRUD del rol JDBC en las nueve tablas, sin ejecutar escrituras de negocio. Fuente real y SHA del respaldo siguieron sin cambios al cierre. Consultas posteriores: sql/MAQ-009.1B-verificacion.sql. Render: dejar Health Check Path sin configurar para el chequeo TCP predeterminado; no usar una ruta 401/404 como chequeo HTTP. El Dockerfile no necesita cambios para Render; la imagen y el despliegue público siguen pendientes.

### MAQ-009.1B — aplicación real autorizada (9 de diciembre de 2026)

El propietario autorizó ejecutar exclusivamente MAQ-009.1B.sql. Se detuvo el backend y se verificaron respaldo recuperable/SHA, nueve huellas completas, esquema y ACL idénticos a la preparación; sin concesiones de columna ni herencia API adicional y sin otras transacciones activas detectadas. Docker estaba apagado en el primer intento de lectura: se inició y se repitieron las previas sin ejecutar SQL de modificación hasta completarlas satisfactoriamente.

El SQL íntegro terminó con COMMIT, con lock_timeout de cinco segundos. MAQ-009.1B-verificacion.sql se ejecutó después en solo lectura: nueve tablas con RLS, cero permisos efectivos API de tabla/columna, cero concesiones PUBLIC y permisos CRUD del backend conservados. Se mantuvieron todas las huellas de datos y la estructura anterior; no se modificaron filas ni reglas de negocio ni otras migraciones.

Spring Boot habitual inició con Java 21.0.12, Hibernate validate, inicializaciones SQL/Flyway/Liquibase y aprovisionamiento desactivados, limitado a localhost. Frontend 5173 respondió 200, API privada sin sesión 401 y pasaporte QR local 200. .env no cambió. Se guardó evidencia privada y se retiró la conexión temporal; no hubo commits, push ni despliegues y se preservó la eliminación de la guía. La corrección PostgreSQL está aplicada. El 9 de diciembre de 2026 el propietario confirmó mediante PowerShell el rechazo externo sobre usuarios: HTTP 401 Unauthorized, PostgreSQL 42501 y permission denied for table usuarios. Esta evidencia externa fue aportada por el propietario, sin publicar la clave utilizada. Junto con la verificación SQL de las nueve tablas, se considera resuelto el bloqueante de acceso directo en el alcance comprobado. No se afirma haber repetido desde fuera las otras tablas.

Publicación autorizada MAQ-009.1/009.1B: configuración vigente Render Free + Vercel + Supabase y protección PostgreSQL aplicada. Se utiliza la CI del nuevo commit para validación, sin repetir pruebas locales ni ejecutar SQL adicional. No se autoriza todavía ningún despliegue público, contrato o funcionalidad nueva.
