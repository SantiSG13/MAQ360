# MAQ360 — Memoria Técnica del Proyecto (`MAQ360_CONTEXT.md`)

> **Propósito:** Este archivo funciona como memoria técnica permanente del proyecto **MAQ360**. Debe actualizarse al finalizar cada etapa del roadmap.

---

## 1. Última etapa completada
- **Etapa 5: Pasaporte Digital y Códigos QR** *(Completada — 2026-11-30)*

---

## 2. Tecnologías y versiones

### Backend (`maq360-backend`)
- **Lenguaje:** Java 21 (Temurin 21.0.12)
- **Framework:** Spring Boot `3.5.16`
- **Módulos Spring:**
  - `spring-boot-starter-web` (API REST + Tomcat embebido)
  - `spring-boot-starter-data-jpa` (Hibernate ORM + JPA)
  - `spring-boot-starter-validation` (Jakarta Bean Validation + Hibernate Validator)
  - `spring-boot-starter-test` (JUnit 5, Mockito, MockMvc)
- **Base de datos / Driver:** PostgreSQL JDBC Driver (`org.postgresql:postgresql`)
- **Gestor de construcción:** Maven Wrapper (`mvnw` / `mvnw.cmd`)

### Frontend (`maq360-frontend`)
- **Librería UI:** React `19.3.1` (`react`, `react-dom`)
- **Empaquetador / Dev Server:** Vite `8.4.0`
- **Enrutamiento:** `react-router-dom`
- **Íconos:** `lucide-react`
- **Generación de QR:** `qrcode.react` (`QRCodeCanvas`)
- **Estilos:** CSS modular por vista/componente + tokens globales en `src/styles/variables.css` (tema oscuro `#101B2D`, `#17283D`, acento `#18B6B0`, tipografía `Inter`)

### Base de datos
- **Motor:** PostgreSQL `17.12` alojado en **Supabase** (conectado mediante Session Pooler IPv4 en puerto `5432` con `sslmode=require`).

---

## 3. Arquitectura

### Backend: Arquitectura Hexagonal (Ports & Adapters)
- **`domain/`**: Java puro (POJOs, Enums, Excepciones de negocio, Puertos de entrada `port/in/` y Puertos de salida `port/out/`). **Cero dependencias de Spring o JPA.**
- **`application/`**: Servicios de aplicación (`service/`) que implementan los casos de uso (`port/in/`) y orquestan la lógica usando los puertos de salida (`port/out/`). **Cero dependencias de Spring.**
- **`infrastructure/`**:
  - `adapter/in/rest/`: Controladores REST, DTOs Request/Response, Mappers y `GlobalExceptionHandler`.
  - `adapter/out/persistence/`: Entidades `@Entity` JPA, repositorios `JpaRepository` y adaptadores que implementan `port/out/`.
  - `config/`: Clases `@Configuration` (`MaquinaBeanConfig`, `CorsConfig`).

### Frontend: Arquitectura Modular por Capas
- `src/components/`: Componentes visuales reutilizables (`StatusBadge`).
- `src/pages/`: Pantallas completas (`WelcomePage`, `MaquinasPage`, `MaquinaFormPage`, `MaquinaDetallePage`, `PasaporteDigitalPage`).
- `src/layouts/`: Estructuras envolventes (`MainLayout` con Sidebar + Topbar).
- `src/services/`: Cliente HTTP (`apiClient.js` sobre `fetch`) y servicios por módulo (`maquinaService.js`).
- `src/hooks/`: Custom hooks (`useMaquinas.js`).
- `src/context/`: Estado global (`EmpresaContext.jsx`).
- `src/routes/`: Enrutamiento central (`AppRoutes.jsx`).
- `src/styles/`: Variables CSS globales (`variables.css`) y estilos base (`global.css`).

---

## 4. Estructura de carpetas actual

```text
MAQ360/
├── MAQ360_CONTEXT.md
├── README.md
├── .gitignore
├── maq360-backend/
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/
│       ├── main/
│       │   ├── java/com/maq360/
│       │   │   ├── Maq360BackendApplication.java
│       │   │   ├── domain/
│       │   │   │   ├── model/ (Maquina, EstadoOperativo, Criticidad)
│       │   │   │   ├── port/in/ (RegistrarMaquinaUseCase, ConsultarMaquinaUseCase, ActualizarMaquinaUseCase, CambiarEstadoMaquinaUseCase)
│       │   │   │   ├── port/out/ (MaquinaRepositoryPort)
│       │   │   │   └── exception/ (MaquinaNoEncontradaException, CodigoInternoDuplicadoException, NumeroSerieDuplicadoException)
│       │   │   ├── application/
│       │   │   │   └── service/ (MaquinaService)
│       │   │   └── infrastructure/
│       │   │       ├── adapter/in/rest/ (MaquinaController, dto/, mapper/, exception/GlobalExceptionHandler)
│       │   │       ├── adapter/out/persistence/ (MaquinaEntity, SpringDataMaquinaRepository, MaquinaJpaAdapter)
│       │   │       └── config/ (MaquinaBeanConfig, CorsConfig)
│       │   └── resources/application.properties
│       └── test/java/com/maq360/
│           ├── Maq360BackendApplicationTests.java
│           ├── application/service/MaquinaServiceTest.java
│           └── infrastructure/adapter/in/rest/MaquinaControllerTest.java
└── maq360-frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── components/ (StatusBadge)
        ├── context/ (EmpresaContext)
        ├── hooks/ (useMaquinas)
        ├── layouts/ (MainLayout)
        ├── pages/ (WelcomePage, MaquinasPage, MaquinaFormPage, MaquinaDetallePage, PasaporteDigitalPage)
        ├── routes/ (AppRoutes)
        ├── services/ (apiClient, maquinaService)
        └── styles/ (variables.css, global.css)
```

---

## 5. Entidades y relaciones

### `Maquina` (tabla `maquinas`)
- `id`: `UUID` (PK, interno)
- `empresa_id`: `UUID` (obligatorio, indexado `idx_maquinas_empresa_id`)
- `codigo_interno`: `VARCHAR(50)` (obligatorio)
- `nombre`: `VARCHAR(120)` (obligatorio)
- `marca`: `VARCHAR(80)` (obligatorio)
- `modelo`: `VARCHAR(80)` (obligatorio)
- `numero_serie`: `VARCHAR(100)` (opcional)
- `anio_fabricacion`: `INTEGER` (obligatorio, rango `1900..año actual`)
- `ubicacion`: `VARCHAR(150)` (obligatorio)
- `fecha_adquisicion`: `DATE` (opcional)
- `descripcion`: `TEXT` (opcional)
- `estado_operativo`: `Enum` (`OPERATIVA`, `EN_MANTENIMIENTO`, `FUERA_DE_SERVICIO`)
- `criticidad`: `Enum` (`BAJA`, `MEDIA`, `ALTA`)
- `identificador_publico_qr`: `UUID` (obligatorio, único `idx_maquinas_qr`)
- `created_at` / `updated_at`: `TIMESTAMP`

**Restricciones únicas compuestas:**
- `uk_maquinas_empresa_codigo`: `(empresa_id, codigo_interno)`
- `uk_maquinas_empresa_serie`: `(empresa_id, numero_serie)`

---

## 6. Endpoints implementados

Base URL: `/api/v1/maquinas`

| Método | Ruta | Header requerido | Descripción | Respuesta éxito |
| :---: | :--- | :--- | :--- | :---: |
| `POST` | `/api/v1/maquinas` | `X-Empresa-Id` | Registra una nueva máquina | `201 Created` |
| `GET` | `/api/v1/maquinas` | `X-Empresa-Id` | Lista máquinas de la empresa | `200 OK` |
| `GET` | `/api/v1/maquinas/{id}` | `X-Empresa-Id` | Consulta máquina por ID interno | `200 OK` |
| `PUT` | `/api/v1/maquinas/{id}` | `X-Empresa-Id` | Actualiza datos generales | `200 OK` |
| `PATCH` | `/api/v1/maquinas/{id}/estado` | `X-Empresa-Id` | Cambia `estadoOperativo` | `200 OK` |
| `GET` | `/api/v1/maquinas/qr/{qrId}` | *Ninguno (público)* | Consulta Pasaporte Digital por QR | `200 OK` |

---

## 7. Reglas de negocio vigentes
1. Toda máquina pertenece obligatoriamente a una empresa (`empresaId`).
2. `codigoInterno` es único por empresa (no globalmente).
3. `numeroSerie`, cuando se registra, es único por empresa.
4. `anioFabricacion` debe estar entre `1900` y el año calendario actual.
5. El aislamiento multi-empresa impide consultar o modificar máquinas ajenas (responde `404 Not Found` sin revelar existencia).
6. El Pasaporte Digital QR utiliza `identificadorPublicoQR` (distinto de `id`) y **no expone** `id` ni `empresaId`.

---

## 8. Decisiones arquitectónicas clave
1. **Separación Dominio / Persistencia:** `Maquina` (Java puro) vs `MaquinaEntity` (JPA), con métodos factoría `Maquina.crear(...)` y `Maquina.reconstituir(...)`.
2. **Inyección pura en Aplicación:** `MaquinaService` se registra mediante `@Bean` en `MaquinaBeanConfig` en lugar de usar `@Service`.
3. **Aislamiento temporal con `X-Empresa-Id`:** Hasta implementar Spring Security + JWT (Etapa 10), el header `X-Empresa-Id` y `EmpresaContext.jsx` permiten probar el comportamiento multi-empresa sin alterar rutas ni DTOs futuros.
4. **Envoltura JSON uniforme:** `ApiResponse<T>` para éxitos y `ApiErrorResponse` para errores controlados vía `@RestControllerAdvice` (`GlobalExceptionHandler`).
5. **Conexión IPv4 a Supabase:** Uso de Session Pooler (`5432`) para evitar fallos de conectividad IPv6 en redes locales, con `spring.jpa.open-in-view=false`.

---

## 9. Funcionalidades terminadas
- ✅ Etapa 1: Estructura raíz, backend Spring Boot, frontend React + Vite y tokens visuales.
- ✅ Etapa 2: Conexión PostgreSQL en Supabase con Spring Data JPA / Hibernate.
- ✅ Etapa 3: Módulo Maquinaria completo en backend (Dominio, Persistencia, Aplicación, API REST y 18 tests automatizados).
- ✅ Etapa 4: Configuración CORS, Layout SaaS oscuro, React Router, servicios `fetch`, `EmpresaContext` y vistas CRUD completas de Maquinaria.
- ✅ Etapa 5: Endpoint público seguro `/qr/{qrId}`, generación y descarga PNG de QR (`qrcode.react`) y vista pública móvil `/pasaporte/:qrId`.

---

## 10. Funcionalidades pendientes
- 📋 **Autenticación, Empresas, Usuarios y Roles (Login y Registro):**
  - **Roles del sistema:**
    - `ADMIN_SISTEMA`: Administrador global de la plataforma MAQ360 ("nosotros").
    - `JEFE`: Jefe o administrador de una empresa industrial (gestiona maquinaria, personal, reportes y métricas de su empresa).
    - `OPERARIO`: Empleado que trabaja directamente en la máquina (consulta fichas y reporta fallas).
    - `TECNICO`: Empleado de mantenimiento (atiende fallas, ejecuta mantenimientos preventivos, órdenes de trabajo e intervenciones técnicas).
  - Registro e inicio de sesión con Spring Security + JWT, reemplazando el selector temporal `EmpresaContext` / `X-Empresa-Id`.
- 📋 **Módulo de Reporte de Fallas y Mantenimiento Preventivo.**
- 📋 **Módulo de Órdenes de Trabajo e Intervenciones Técnicas.**
- 📋 **Módulo de Repuestos e Inventario.**
- 📋 **Dashboard con Indicadores (KPIs).**
- 📋 **Despliegue final** (Vercel + servidor backend).

---

## 11. Errores conocidos y consideraciones operativas
- **Credenciales en `application.properties`:** Actualmente la contraseña de Supabase está configurada directamente en `application.properties` para desarrollo local. **Antes de subir a un repositorio público o desplegar a producción**, debe migrarse a variables de entorno (`${DB_PASSWORD}`).
- **Advertencias menores de `oxlint`:** El linter reporta 3 advertencias de estilo React 19 (`only-export-components` en `EmpresaContext.jsx` y `set-state-in-effect` en `useMaquinas.js` y `MaquinaFormPage.jsx`), con 0 errores bloqueantes.
- **Reinicio del backend:** Spring Boot no recarga clases Java automáticamente; tras editar el backend es necesario reiniciar `mvnw.cmd spring-boot:run`.
