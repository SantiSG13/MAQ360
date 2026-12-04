# MAQ360 — Memoria Técnica del Proyecto (`MAQ360_CONTEXT.md`)

> **⚠️ INSTRUCCIÓN OBLIGATORIA PARA CUALQUIER IA / ASISTENTE:**
> 1. **Lee este archivo completo antes de hacer cambios.**
> 2. **Actualiza este archivo (`MAQ360_CONTEXT.md`) al finalizar cada etapa o cambio relevante** (nueva entidad, endpoint, pantalla, dependencia o decisión arquitectónica).
> 3. **Rama de trabajo:** Trabajar en la rama `IDE` (creada desde `main`).
> 4. **Forma de trabajo:** Actúa como tutor senior; trabaja por etapas pequeñas y ordenadas, explica cada archivo/dependencia antes de crearlo y no implementes módulos futuros sin aprobación.

---

## 1. Última etapa completada
- **Etapa 8: Historial de Intervenciones** *(Completada — 2026-12-02, rama `IDE`)*

---

## 2. Cómo iniciar los servidores (Backend y Frontend)

### Requisitos de archivos locales (ignorados por Git)
1. **`maq360-backend/.env`** (leído por `application.properties` vía `spring.config.import=optional:file:.env[.properties]`):
   - `DATABASE_URL` (JDBC PostgreSQL Supabase Session Pooler IPv4, puerto `5432`, `?sslmode=require`)
   - `DATABASE_USERNAME`
   - `DATABASE_PASSWORD`
   - `JWT_SECRET` (mínimo 32 bytes para HMAC-SHA256)
   - `SUPER_ADMIN_PROVISIONING_ENABLED=true`, `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`
2. **`maq360-frontend/.env.local`**:
   - `VITE_API_URL=http://localhost:8080/api/v1`

### Comandos de arranque (en dos terminales separadas)

**Terminal 1 — Backend (Spring Boot en puerto `8080`):**
```powershell
cd "maq360-backend"
.\mvnw.cmd spring-boot:run
```
> *Nota:* Spring Boot no tiene recarga automática; si editas archivos Java debes reiniciar el proceso (`Ctrl + C` y volver a ejecutar).

**Terminal 2 — Frontend (React + Vite en puerto `5173`):**
```powershell
cd "maq360-frontend"
npm run dev
```

---

## 3. Tecnologías y versiones

### Backend (`maq360-backend`)
- **Lenguaje:** Java 21 (Temurin 21.0.12)
- **Framework:** Spring Boot `3.5.16`
- **Módulos Spring:** `spring-boot-starter-web`, `spring-boot-starter-data-jpa`, `spring-boot-starter-validation`, `spring-boot-starter-security`, `spring-boot-starter-test`, `spring-security-test`
- **JWT:** `io.jsonwebtoken:jjwt-api`, `jjwt-impl`, `jjwt-jackson` (`0.12.6`)
- **Base de datos / Driver:** PostgreSQL `17.12` en **Supabase** (`org.postgresql:postgresql`)
- **Gestor de construcción:** Maven Wrapper (`mvnw` / `mvnw.cmd`)

### Frontend (`maq360-frontend`)
- **Librería UI:** React `19.3.1` (`react`, `react-dom`)
- **Empaquetador / Dev Server:** Vite `8.4.0`
- **Enrutamiento:** `react-router-dom`
- **Íconos:** `lucide-react`
- **Generación de QR:** `qrcode.react` (`QRCodeCanvas`)
- **Animaciones:** Motion `14.14.0` (`motion`), con `LazyMotion`/`domAnimation`, componentes ligeros desde `motion/react-m` y respeto por la preferencia de movimiento reducido del sistema.
- **Estilos:** CSS modular + tokens globales (`#101B2D`, `#17283D`, `#18B6B0`, `#38D6CA`, `#F4F7FA`, `#94A3B8`, tipografía `Inter`) y animaciones suaves en `global.css` (`fadeInUp`).

---

## 4. Arquitectura

### Backend: Arquitectura Hexagonal (Ports & Adapters)
- **`domain/`**: Java puro (Modelos, Enums, Excepciones, Puertos `port/in/` y `port/out/`). **Cero dependencias de Spring o JPA.**
- **`application/`**: Servicios (`service/`) que implementan los casos de uso (`port/in/`). **Cero dependencias de Spring.**
- **`infrastructure/`**:
  - `adapter/in/rest/`: Controladores REST, DTOs Request/Response, Mappers y `GlobalExceptionHandler`.
  - `adapter/out/persistence/`: Entidades `@Entity` JPA, repositorios `JpaRepository` y adaptadores que implementan `port/out/`.
  - `security/`: `UsuarioPrincipal`, `JwtTokenProviderAdapter`, `JwtAuthenticationFilter`, `BCryptPasswordEncoderAdapter`.
  - `config/`: `SecurityConfig`, `CorsConfig`, `AuthBeanConfig`, `MaquinaBeanConfig`, `OrdenTrabajoBeanConfig`, `MantenimientoPreventivoBeanConfig`, `AdminSeedConfig`.

### Frontend: Arquitectura Modular por Capas
- `src/components/`: Componentes reutilizables (`StatusBadge`, `AuthShowcase`, etc.).
- `src/pages/`: `LandingPage`, `WelcomePage` (dashboard de jefe), `EmployeeDashboardPage` (dashboard de operario/técnico), `OrdenesTrabajoPage`, `ReportesFallasPage`, `OperadoresPage`, `ProgramacionPage`, `PreventivosPage`, `MantenimientosTecnicoPage`, `LoginPage`, `RegisterPage` (con 2 paneles: Jefe/Empresa y Operario/Técnico), `SuperAdminPage`, `MaquinasPage`, `MaquinaFormPage`, `MaquinaDetallePage`, `PasaporteDigitalPage`.
- `src/layouts/`: `MainLayout` (Sidebar según rol, Topbar con empresa activa y botón **Cerrar sesión**).
- `src/services/`: `apiClient.js` (adjunta `Authorization: Bearer <token>`), `authService.js`, `maquinaService.js`, `ordenTrabajoService.js`, `mantenimientoPreventivoService.js`, `programacionOperadorService.js`, `usuarioService.js`, `adminEmpresaService.js`.
- `src/hooks/`: `useMaquinas.js`.
- `src/context/`: `AuthContext.jsx` (token JWT + usuario + empresa).
- `src/routes/`: `AppRoutes.jsx` (transiciones entre páginas con Motion y rutas administrativas protegidas por rol).
- `src/styles/`: `variables.css`, `global.css`.

---

## 5. Entidades y roles actuales

### Roles del sistema (`RolUsuario`)
- `SUPER_ADMIN`: Administrador global de la plataforma MAQ360 ("nosotros"). Sin `empresaId`.
- `ADMINISTRADOR`: Jefe/administrador de una empresa cliente. Gestiona su empresa, máquinas y equipo.
- `TECNICO`: Empleado de mantenimiento (consulta activos, atiende órdenes asignadas, informa bloqueos y envía trabajos a revisión; no administra máquinas).
- `OPERARIO`: Opera activos, consulta fichas, reporta fallas/condiciones inseguras y atiende órdenes de operación asignadas; no administra máquinas ni cambia su estado.

### Tablas en Supabase PostgreSQL
- **`empresas`:** `id` (UUID), `nombre`, `nit` (único), `telefono`, `direccion`, `activa`, `created_at`, `updated_at`.
- **`usuarios`:** `id` (UUID), `empresa_id` (UUID, nullable solo para `SUPER_ADMIN`), `nombre_completo`, `email` (único global), `password_hash` (BCrypt), `rol` (`CHECK (rol IN ('SUPER_ADMIN', 'ADMINISTRADOR', 'OPERARIO', 'TECNICO'))`), `activo`, `created_at`, `updated_at`.
- **`maquinas`:** `id` (UUID), `empresa_id` (UUID), `codigo_interno`, `nombre`, `marca`, `modelo`, `numero_serie`, `anio_fabricacion`, `ubicacion`, `fecha_adquisicion`, `descripcion`, `estado_operativo` (`OPERATIVA`, `EN_MANTENIMIENTO`, `FUERA_DE_SERVICIO`), `criticidad` (`BAJA`, `MEDIA`, `ALTA`), `identificador_publico_qr` (UUID único), `created_at`, `updated_at`.
- **`ordenes_trabajo`:** `id`, `empresa_id`, `maquina_id` (opcional salvo reporte de falla), `asignado_a_id` (nullable para fallas por asignar), `creado_por_id`, `tipo`, `titulo`, `descripcion`, `prioridad`, `estado`, `fecha_limite`, `informe`, `comentario_revision`, `created_at`, `updated_at`, `completed_at`. Hibernate `ddl-auto=update` crea/actualiza la tabla e índices.
- **`mantenimientos_preventivos`:** `id`, `empresa_id`, `maquina_id`, `tecnico_id`, `creado_por_id`, `nombre`, `instrucciones`, `intervalo_dias`, `proxima_fecha`, `activo`, `orden_activa_id` (único y nullable), `ultimo_mantenimiento_at`, `created_at`, `updated_at`. Hibernate crea/actualiza la tabla e índices.
- **`programacion_operadores`:** `id`, `empresa_id`, `operador_id` (único), `maquina_id` (nullable), `turno`, `hora_inicio`, `hora_fin`, `dias_semana`, `area`, `observaciones`, `updated_at`. Hibernate crea/actualiza la tabla.
- **`ordenes_trabajo.materiales_usados`:** texto nullable (máximo 4000 caracteres) con los materiales/repuestos declarados por el responsable al enviar el trabajo a revisión. Se conserva con la orden para la ficha histórica de la máquina.

---

## 6. Endpoints implementados

- **Auth (`/api/v1/auth`):**
  - `POST /registro-empresa` (público — crea Empresa + `ADMINISTRADOR`)
  - `POST /registro-empleado` (público — solicitud de `OPERARIO`/`TECNICO` por NIT de empresa)
  - `POST /login` (público — devuelve JWT)
  - `GET /me` (autenticado)
- **Maquinaria (`/api/v1/maquinas`):**
  - `POST` (`ADMINISTRADOR`), `GET` (`ADMINISTRADOR`, `OPERARIO`, `TECNICO`), `GET /{id}` (`ADMINISTRADOR`, `OPERARIO`, `TECNICO`), `PUT /{id}` (`ADMINISTRADOR`), `PATCH /{id}/estado` (`ADMINISTRADOR`), `DELETE /{id}` (`ADMINISTRADOR`; se bloquea si tiene órdenes, planes preventivos u horarios asociados)
  - `GET /qr/{qrId}` (público — devuelve `MaquinaPasaporteResponse` sin `id` ni `empresaId`)
- **Órdenes (`/api/v1/ordenes`):** `GET` (jefe: todas las de su empresa; empleado: asignadas y reportes propios), `POST` (jefe crea y asigna), `POST /reportes` (operario o técnico reporta una falla), `PATCH /{id}/asignacion` (jefe asigna/reasigna una orden pendiente), `PATCH /{id}/estado` (responsable inicia, bloquea o envía a revisión con informe y materiales usados), `PATCH /{id}/revision` (jefe aprueba o devuelve con observación), `PATCH /{id}/cancelar` (jefe cancela). Estados: `PENDIENTE` → `EN_PROGRESO` → `EN_REVISION` → `COMPLETADA`; también `BLOQUEADA` con motivo y `CANCELADA` por el jefe.
- **Programación de operadores (`/api/v1/programacion-operadores`):** `GET` (jefe consulta programación de su empresa), `PUT /{operadorId}` (jefe asigna/actualiza turno, horas, días, área, máquina y observaciones; bloquea turnos solapados en la misma máquina), `GET /mi-horario` (empleado autenticado consulta su horario). La UI predetermina MAÑANA 06:00–14:00, TARDE 14:00–22:00 y NOCHE 22:00–06:00.
- **Mantenimiento preventivo (`/api/v1/preventivos`):** endpoints protegidos para `ADMINISTRADOR`: `GET`, `POST`, `PUT /{id}`, `PATCH /{id}/estado`, `POST /{id}/orden`, `DELETE /{id}`. No se elimina un plan con una orden activa. Cada plan es de una máquina y técnico activo de la empresa. Al aprobar la orden se registra el servicio y se avanza la fecha según el intervalo.
- **Usuarios (`/api/v1/usuarios`):** gestión de equipo por empresa (`ADMINISTRADOR`).
- **Admin Plataforma (`/api/v1/admin/...`):** gestión de empresas, usuarios y estadísticas (`SUPER_ADMIN`).

---

## 7. Funcionalidades terminadas
- ✅ **Etapa 1:** Estructura inicial, Spring Boot, React + Vite, tokens visuales.
- ✅ **Etapa 2:** Conexión PostgreSQL en Supabase.
- ✅ **Etapa 3:** Módulo Maquinaria Backend (Hexagonal + REST + Tests).
- ✅ **Etapa 4:** Frontend SaaS oscuro, Layout, Rutas y CRUD de Maquinaria.
- ✅ **Etapa 5:** Pasaporte Digital y Códigos QR (endpoint público + descarga PNG + vista móvil `/pasaporte/:qrId`).
- ✅ **Etapa 6:** Autenticación JWT, Empresas, Usuarios, Roles (`SUPER_ADMIN`, `ADMINISTRADOR`, `OPERARIO`, `TECNICO`), Login con botón volver a landing, Registro en 2 paneles, botón Cerrar sesión y animaciones globales.
- ✅ **Mejora visual frontend (2026-12-01, rama `IDE`):** Landing, login, registro y dashboards con Motion; nuevo panel visual industrial compartido para autenticación, transiciones de rutas, microinteracciones y preferencia de movimiento reducido. Se mantienen los comandos de inicio de esta guía.
- ✅ **Flujo por roles y órdenes de trabajo (2026-12-01, rama `IDE`):** Dashboard distinto para jefes y empleados; jefe crea/asigna/reasigna/cancela órdenes y asigna reportes a técnicos; el operario reporta fallas sin cambiar el activo; el responsable registra avance, bloqueos e informe final; el jefe revisa, aprueba o devuelve el trabajo. Acceso multiempresa validado en el caso de uso. Crear/editar máquinas y cambiar su estado queda reservado a `ADMINISTRADOR` tanto en UI como en API.
- ✅ **Etapa 7 — Mantenimiento Preventivo (2026-12-01, rama `IDE`):** Planes por máquina con intervalo y próxima fecha, asignación a técnico activo, alertas de vencidos y próximos 30 días, pausa/reactivación, creación de orden enlazada y avance automático de la periodicidad tras la aprobación del jefe.
- ✅ **Programación de operadores (2026-12-02, rama `IDE`):** El jefe asigna máquina, turno, horario, días de semana, área y observaciones a cada operario; el operario ve su horario en el dashboard.
- ✅ **Eliminaciones y validación de turnos (2026-12-04, rama `IDE`):** El jefe puede eliminar máquinas sin órdenes, preventivos ni programaciones asociadas y planes preventivos sin orden activa. La programación impide compartir máquina con horas/días solapados, incluso cruzando medianoche; valida en frontend y backend. Los turnos comunes rellenan horas predeterminadas.
- ✅ **Reportes de fallas por rol (2026-12-02, rama `IDE`):** Operarios y técnicos reportan fallas; el jefe recibe los reportes, asigna técnicos, revisa avances y aprueba o devuelve el cierre. La programación de operarios se mantiene en una sección independiente.
- ✅ **Etapa 8 — Historial de Intervenciones (2026-12-02, rama `IDE`):** En la ficha de cada máquina se muestran los trabajos aprobados con informe técnico, materiales usados, fecha de creación/aprobación y referencia de orden. El técnico registra materiales al enviar mantenimiento o falla atendida a revisión; el dato se conserva en `ordenes_trabajo.materiales_usados`.

---

## 8. Plan de desarrollo pendiente (en orden)
- 📋 **Etapa 9 — Repuestos e Inventario:**
  - Catálogo de repuestos por empresa, control de stock mínimo y consumo en intervenciones.
- 📋 **Etapa 10 — Dashboard con Indicadores (KPIs):**
  - Gráficos y métricas de estado de maquinaria, fallas, órdenes y mantenimientos.
- 📋 **Etapa 11 — Cierre, Pruebas Finales y Despliegue:**
  - Despliegue del frontend en **Vercel** y backend en la nube conectado a **Supabase**.

---

## 9. Errores conocidos y notas operativas
- El borrado de máquinas se rechaza si quedan órdenes (incluido historial), planes preventivos u horarios vinculados. Primero se deben eliminar los planes y quitar la máquina de los horarios; las órdenes se conservan como trazabilidad.
- **Restricción `usuarios_rol_check` en Supabase:** Hibernate `ddl-auto=update` no actualiza `CHECK` constraints existentes en PostgreSQL. Si en el futuro se agrega un nuevo valor a un `Enum`, debe actualizarse el `CHECK` en Supabase SQL Editor.
- **CORS:** `app.cors.allowed-origins` en `application.properties` incluye `http://localhost:5173,http://localhost:5174`.
