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
