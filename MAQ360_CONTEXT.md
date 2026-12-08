# MAQ360 — Contexto técnico y funcional

**Última revisión:** 5 de diciembre de 2026. MAQ-007 se verificó localmente en `develop` sobre la línea base `f79d763`. Para arrancar, consulta [README.md](README.md). Para convenciones de ingeniería, consulta [AGENTS.md](AGENTS.md).

**Ramas vigentes:** `develop` es la rama de desarrollo activo y `main` conserva la línea base estable. La primera línea base integrada es `f79d763`.

La rama de desarrollo se llamaba `IDE` cuando se integró el PR #1. El renombrado a `develop` conservó el historial.

**Cómo interpretar el informe.** «Verificado» significa que existe evidencia en el repositorio. «Riesgo» identifica una condición que merece revisión. «No determinado» significa que se requiere información del entorno o una comprobación posterior. No se incluyen valores de configuración sensibles.

## 1. Propósito y objetivos

MAQ360 es una aplicación web multiempresa para gestionar maquinaria y mantenimiento industrial. Centraliza la ficha de cada activo, su estado operativo, la programación de operarios, los reportes de fallas y las intervenciones técnicas. La trazabilidad conecta la máquina con el reporte, el técnico asignado, el informe, los materiales registrados y la revisión del jefe.

La aplicación separa **administración global de la plataforma**, **gestión de una planta** y **trabajo del personal**. El pasaporte digital agrega una entrada pública mediante QR. Esa ruta debe tratarse como una superficie de publicación de datos, con reglas propias sobre qué información mostrar.

Fuentes: [README](README.md), [memoria técnica existente](MAQ360_CONTEXT.md).

## 2. Stack y dependencias

| Área | Tecnologías y versiones detectadas |
|---|---|
| Frontend | JavaScript con módulos ES y JSX. React y React DOM **19.3.1**, React Router DOM **7.18.7**. |
| Compilación y análisis frontend | Vite **8.4.0**, plugin React **6.3.0**, Oxlint **1.96.0**. El paquete Vite del archivo de bloqueo declara Node `^20.19.0 \|\| >=22.12.0`. |
| Presentación frontend | CSS, Motion **14.14.0**, Lucide React **1.84.0**, `qrcode.react` **4.2.0**, tipografía Inter. |
| Tipos de desarrollo | `@types/react` **19.3.3**, `@types/react-dom` **19.3.0**. Las declaraciones no convierten el código a TypeScript. |
| Backend | Java **21**, Spring Boot **3.5.16**, Maven Wrapper con distribución **3.10.2**, aplicación **0.0.1-SNAPSHOT**. |
| Web, validación y persistencia | Spring MVC, Tomcat embebido, Jackson, Jakarta Bean Validation, Hibernate Validator, Spring Data JPA, Hibernate y JDBC PostgreSQL. El POM delega sus versiones transitivas al padre de Spring Boot. |
| Seguridad | Spring Security, BCrypt para hashes de contraseñas, JJWT **0.12.6** para JWT. |
| Pruebas | Spring Boot Starter Test, JUnit Jupiter, Mockito, Spring MVC Test y Spring Security Test. |
| Servicios externos | PostgreSQL como dependencia operativa. La documentación menciona Supabase como proveedor. Google Fonts sirve Inter con fuentes alternativas del sistema. Maven y npm abastecen las dependencias de desarrollo. |

Las versiones exactas del frontend son las resueltas en el archivo de bloqueo. No se determinó la versión efectiva del servidor PostgreSQL ni el árbol de dependencias transitivas que podría resolver un entorno desplegado. No se observó integración de autenticación con Supabase Auth ni un proveedor externo de correo, notificaciones o SSO.

Fuentes: [package.json](maq360-frontend/package.json), [package-lock.json](maq360-frontend/package-lock.json), [pom.xml](maq360-backend/pom.xml), [Maven Wrapper](maq360-backend/.mvn/wrapper/maven-wrapper.properties).

## 3. Estructura y arquitectura

```text
MAQ360/
├── README.md y MAQ360_CONTEXT.md
├── maq360-frontend/
│   ├── index.html, package.json, package-lock.json, vite.config.js
│   ├── public/ y src/assets/       Recursos gráficos
│   └── src/
│       ├── main.jsx y App.jsx      Montaje de React y proveedores
│       ├── routes/                 Rutas, restricciones y redirecciones
│       ├── layouts/                Navegación y estructura interior
│       ├── pages/                  Pantallas y CSS de cada módulo
│       ├── components/             Presentación reutilizable
│       ├── context/                Sesión y empresa activa
│       ├── hooks/                  Carga y gestión de maquinaria
│       ├── services/               Cliente HTTP y módulos de API
│       └── styles/                 Tokens y estilos globales
└── maq360-backend/
    ├── pom.xml, mvnw, mvnw.cmd, .mvn/
    └── src/
        ├── main/resources/        Configuración de Spring
        ├── main/java/com/maq360/
        │   ├── domain/           Modelos, excepciones y puertos de entrada y salida
        │   ├── application/      Servicios que implementan los casos de uso
        │   └── infrastructure/   REST, DTO, JPA, seguridad y configuración
        └── test/java/com/maq360/ Pruebas de servicios, controladores y arranque
```

El backend es un **monolito con arquitectura hexagonal aplicada de forma parcial**. En maquinaria, autenticación y órdenes se reconoce la separación entre controlador, caso de uso, dominio y adaptador de persistencia. La programación es una excepción relevante: `ProgramacionOperadorController` coordina repositorios Spring Data, validación y escritura desde el adaptador REST. `HorarioOperador` sí concentra la regla de solapamiento. Algunas transacciones de órdenes también se declaran en REST, aunque la operación abarca más de una escritura.

El frontend es una **SPA**. `AuthContext` gestiona la sesión, `EmpresaContext` deriva la empresa de esa sesión y `apiClient.js` centraliza JSON, errores HTTP y el encabezado Bearer. El estado del negocio se carga desde REST en páginas y hooks. No se identificó una capa global de caché para esos datos. Las restricciones de React Router ordenan la experiencia del usuario. La autorización efectiva está en el servidor.

Fuentes: [App.jsx](maq360-frontend/src/App.jsx), [cliente HTTP](maq360-frontend/src/services/apiClient.js), [paquete Java](maq360-backend/src/main/java/com/maq360).

## 4. Frontend, rutas y componentes

| Ruta | Pantalla y alcance |
|---|---|
| `/`, `/login`, `/registro` | `LandingPage`, `LoginPage` y `RegisterPage`. La raíz muestra la página pública o redirige a la sesión. El registro distingue empresa y solicitud de empleado. |
| `/pasaporte/:qrId` | `PasaporteDigitalPage`, consulta pública del activo identificado por QR. |
| `/inicio` | `WelcomePage` para el jefe y `EmployeeDashboardPage` para personal. |
| `/super-admin` | `SuperAdminPage`, panel global reservado a `SUPER_ADMIN`. |
| `/maquinas`, `/maquinas/:id` | Inventario del jefe y ficha privada con acceso por relación con la máquina. |
| `/maquinas/nueva`, `/maquinas/:id/editar` | `MaquinaFormPage`, reservado al jefe. |
| `/tareas` | `OperadoresPage` para el jefe. La ruta conserva `OrdenesTrabajoPage` como vista para otros roles de planta. |
| `/programacion`, `/equipo` | Horarios de operarios y gestión de equipo, reservados al jefe. |
| `/reportes-fallas` | Bandeja y seguimiento para el jefe. Registro y consulta de reportes propios para el operario. |
| `/mantenimientos`, `/mis-mantenimientos` | Gestión de misiones para el jefe y consulta/ejecución para el técnico. Comparten `OrdenesTrabajoPage` filtrada por mantenimiento. |
| `/preventivos` | Alias para el jefe que redirige a `/mantenimientos`. El destino gestiona misiones. |

`MainLayout` agrupa navegación, empresa y cierre de sesión. `AuthShowcase` se reutiliza en login y registro. `StatusBadge` representa estados de maquinaria. `useMaquinas` encapsula carga y cambio de estado. Los archivos `*Service.js` traducen acciones de UI a solicitudes HTTP.

La dashboard local del jefe reúne inventario, disponibilidad, actividad semanal de mantenimientos, alertas y accesos a los módulos. El porcentaje de disponibilidad se deriva de máquinas con estado operativo registrado. El gráfico semanal cuenta órdenes creadas en el período. Son métricas de registros de la aplicación. No se identificó telemetría industrial, medición de horas de funcionamiento ni cálculo de OEE. El contador de alertas suma máquinas fuera de servicio y reportes abiertos, por lo que una misma máquina puede contribuir a ambos grupos.

Fuentes: [AppRoutes.jsx](maq360-frontend/src/routes/AppRoutes.jsx), [MainLayout.jsx](maq360-frontend/src/layouts/MainLayout.jsx), [WelcomePage.jsx](maq360-frontend/src/pages/WelcomePage.jsx), [EmployeeDashboardPage.jsx](maq360-frontend/src/pages/EmployeeDashboardPage.jsx).

## 5. Backend y contrato REST

Las rutas de esta tabla son relativas a `/api/v1`. Los controladores usan DTO de entrada y salida y un envoltorio de respuesta. `GlobalExceptionHandler` traduce errores de entrada y del dominio a respuestas HTTP.

| Familia | Métodos y recursos | Regla principal |
|---|---|---|
| `/auth` | `POST /login`, `POST /registro-empresa`, `POST /registro-empleado`, `GET /me` | Las tres primeras operaciones son públicas. `me` requiere autenticación. |
| `/maquinas` | `GET` y `POST` en la colección, `GET`, `PUT`, `DELETE /{id}`, `PATCH /{id}/estado`, `GET /qr/{qrId}` | Inventario y escritura del jefe. Ficha privada contextual para empleados y consulta QR pública. |
| `/usuarios` | `GET`, `POST`, `PATCH /{id}/estado` | El jefe administra su equipo. |
| `/programacion-operadores` | `GET`, `PUT /{operadorId}`, `GET /mi-horario` | Lista y escritura para el jefe. Consulta personal por identidad autenticada. |
| `/ordenes` | `GET`, `POST`, `POST /reportes`, `PATCH /{id}/asignacion`, `/estado`, `/revision`, `/cancelar` | El jefe crea, asigna, revisa y cancela. Solo los operarios reportan fallas sobre su máquina asignada. Cada empleado puede actualizar las órdenes asignadas según las reglas del servicio. |
| `/preventivos` | `GET`, `POST`, `PUT /{id}`, `PATCH /{id}/estado`, `DELETE /{id}`, `POST /{id}/orden`, `GET /mis-mantenimientos` | API de planes recurrentes conservada. La consulta personal está autenticada y usa la identidad del usuario. |
| `/admin` | `GET /estadisticas`, `/auditoria`, `/empresas`, `/usuarios`, `PATCH /empresas/{id}/estado`, `PATCH /usuarios/{id}/estado` | Operación global de `SUPER_ADMIN`. |

### Reglas de negocio relevantes

- **Maquinaria.** El servicio aplica validaciones de pertenencia y unicidad de identificadores de inventario. El adaptador rechaza el borrado si existen órdenes, preventivos o programaciones vinculados. En la ficha se presenta el historial de trabajos aprobados con su informe y los materiales registrados.
- **Horarios.** Se asocia operario, máquina opcional, turno, horas, días, área y observaciones. El servidor comprueba formato, horas distintas y solapamientos, incluyendo cruces de medianoche. El guardado con máquina usa una transacción y un bloqueo pesimista sobre el activo. La UI ofrece horarios predeterminados por turno.
- **Mantenimiento por misión.** Requiere máquina, técnico activo de la empresa y fecha de inicio. El backend calcula el vencimiento avanzando **cinco días de lunes a viernes**, empezando el día siguiente. El cálculo no incorpora festivos. El paso a «En progreso» se rechaza antes de la fecha de inicio usando `America/Bogota`.
- **Reporte de falla.** Lo registra un operario o técnico contra una máquina. Nace sin asignación y el jefe puede asignarlo a un técnico activo. El flujo permite registrar avance, bloqueo e informe. `OrdenTrabajo` valida las transiciones. El jefe resuelve la revisión y el historial de la máquina recoge el trabajo aprobado.
- **Preventivos recurrentes.** Continúan como modelo y API. La generación enlaza una orden con el plan. Cancelar libera el enlace y aprobar puede avanzar la periodicidad. No se identificó un planificador automático en el código revisado. La sección visible de mantenimiento gira alrededor de misiones directas.

**MAQ-007.** El jefe y el administrador de plataforma no pueden desactivar técnicos con órdenes pendientes, en progreso o bloqueadas. Una orden en revisión aún se puede aprobar, pero para devolverla debe haber un responsable activo. El horario de un operario inactivo se conserva sin reservar la máquina. Antes de reactivarlo se valida su turno guardado contra las reservas activas, incluso si cruza medianoche. Las escrituras sobre órdenes existentes bloquean la fila de la orden dentro de la transacción y evalúan las reglas sobre el estado leído bajo ese bloqueo. No se cambia el esquema. La concurrencia real y las consultas JPA quedan pendientes de validación contra PostgreSQL aislado.

Fuentes: [controladores REST y DTO](maq360-backend/src/main/java/com/maq360/infrastructure/adapter/in/rest), [servicios de aplicación](maq360-backend/src/main/java/com/maq360/application/service), [modelo OrdenTrabajo](maq360-backend/src/main/java/com/maq360/domain/model/OrdenTrabajo.java).

## 6. Base de datos y relaciones

| Tabla | Relaciones lógicas observadas |
|---|---|
| `empresas` | Raíz de la organización. NIT único según el mapeo. |
| `usuarios` | Pertenece a una empresa para roles de planta. La cuenta `SUPER_ADMIN` tiene alcance global. Correo único según el mapeo. |
| `maquinas` | Pertenece a una empresa. Guarda identificación, características, ubicación, estado, criticidad y datos de pasaporte. El mapeo declara restricciones compuestas para identificadores del inventario. |
| `ordenes_trabajo` | Pertenece a una empresa. Referencia al creador, a una máquina cuando corresponde y opcionalmente a un asignado. Conserva tipo, estado, fechas, informe y materiales. |
| `programacion_operadores` | Pertenece a una empresa y referencia al operario y a una máquina opcional. Restricción de unicidad por empresa y operario. |
| `mantenimientos_preventivos` | Referencia a empresa, máquina, técnico y orden activa opcional. La orden activa tiene restricción de unicidad en el mapeo. |
| `auditoria_plataforma` | Registra eventos administrativos de plataforma. Su presencia no acredita cobertura de todas las acciones de planta. |

Los mapeos usan referencias por identificador. Eso permite describir la relación lógica, pero no verificar claves foráneas, restricciones `CHECK`, políticas de seguridad por fila o índices instalados en una base real. No se encontraron migraciones versionadas en los archivos rastreados. La memoria técnica menciona un ajuste previo para `usuarios_rol_check`. Su presencia y nombre exacto en el entorno actual no se verificaron.

Fuentes: [entidades y repositorios JPA](maq360-backend/src/main/java/com/maq360/infrastructure/adapter/out/persistence), [modelos del dominio](maq360-backend/src/main/java/com/maq360/domain/model).

## 7. Autenticación, autorización y roles

1. `LoginPage` invoca `AuthContext`, que llama a `authService` y al cliente HTTP. Spring recibe la solicitud en `AuthController`. `AuthService` resuelve las credenciales con el adaptador BCrypt y emite el JWT mediante el puerto de tokens.
2. El frontend guarda el JWT en `localStorage`. Al recargar, consulta `/auth/me` para reconstruir usuario y empresa. El cierre de sesión elimina el token del navegador.
3. `JwtAuthenticationFilter` verifica el token y vuelve a consultar al usuario. Comprueba vigencia de la cuenta, coincidencia de rol y empresa y, para roles de planta, que la empresa esté activa. Construye el principal y la autoridad que usan las reglas de Spring Security.
4. `@PreAuthorize` limita operaciones por rol y los casos de uso aplican pertenencia por empresa y asignación cuando corresponde. La empresa del principal autenticado es la referencia para acceder a datos de planta.

| Rol | Permisos observados |
|---|---|
| `SUPER_ADMIN` | Consulta global de empresas, usuarios, estadísticas y auditoría. Gestiona estados a través de `/admin`. Tiene una ruta de interfaz independiente. |
| `ADMINISTRADOR` | Único jefe de planta de su empresa. Gestiona máquinas, equipo, programación y órdenes de su planta. Asigna y revisa el trabajo técnico. |
| `TECNICO` | Consulta fichas de sus órdenes y atiende trabajos asignados desde «Mis mantenimientos». |
| `OPERARIO` | Consulta su horario, su máquina y las fichas vinculadas a sus órdenes. Reporta fallas sobre su asignación actual y actualiza órdenes de operación asignadas conforme al dominio. |

El registro de empresa crea al administrador. El registro de empleado solicita acceso a una empresa y queda pendiente de activación por el jefe. No se observaron flujos de recuperación de contraseña, MFA, refresh token ni revocación individual de sesiones. El código sí comprueba el estado de cuenta y empresa en cada solicitud autenticada.

Fuentes: [AuthContext.jsx](maq360-frontend/src/context/AuthContext.jsx), [SecurityConfig.java](maq360-backend/src/main/java/com/maq360/infrastructure/config/SecurityConfig.java), [filtro y adaptadores de seguridad](maq360-backend/src/main/java/com/maq360/infrastructure/security).

### Acceso a maquinaria y reportes

El inventario privado pertenece al jefe de planta. Técnicos y operarios consultan la ficha por ID cuando la máquina de su empresa figura en una orden asignada o creada por su cuenta. El operario también puede consultar la máquina de su programación actual o vinculada a un reporte propio. Los reportes nuevos se crean mediante la API descrita abajo. Los reportes previos siguen en la consulta de órdenes autorizadas. El pasaporte público conserva su ruta y DTO.

Cada empresa tiene un único ADMINISTRADOR. Las solicitudes concurrentes pueden proceder del mismo jefe y de sus sesiones en varios dispositivos. Esta regla no requiere ampliar roles ni modificar el esquema de usuarios.

### Novedades de operarios (MAQ-008.3)

- `GET /api/v1/reportes-operarios` lista reportes propios para el operario y reportes de la empresa para el jefe. `POST` admite problemas de maquinaria y novedades informativas. La ruta anterior `POST /api/v1/ordenes/reportes` convierte la solicitud anterior en un nuevo reporte de maquinaria y devuelve el DTO del nuevo módulo.
- `PATCH /api/v1/reportes-operarios/{id}/informativo` registra respuesta opcional, responsable y fecha. `POST /api/v1/reportes-operarios/{id}/mantenimiento` crea la misión con fecha y técnico, vincula la orden y registra las asignaciones liberadas. Ambas acciones son del jefe.
- La edición general y los cambios operativos leen bajo bloqueo de escritura dentro de una transacción. El DTO de edición excluye el estado. La reactivación comprueba que no haya intervenciones abiertas.
- La conversión conserva el texto original y usa una sola transacción. Bloquea reporte, técnico, máquina y programaciones en ese orden. Comprueba que los operarios afectados coincidan con la confirmación. Las horas, los días y el turno siguen en programación. Las asignaciones liberadas se registran con su máquina previa. El historial anterior sigue disponible en el flujo legado.
- Una máquina operativa pasa a `EN_ESPERA_MANTENIMIENTO`. Una máquina fuera de servicio conserva su estado y las intervenciones abiertas bloquean otra conversión. Las nuevas reservas requieren estado operativo.
- El SQL propuesto está en `maq360-backend/sql/MAQ-008.3.sql`. Hasta su ejecución autorizada, la funcionalidad queda pendiente de integración. Las pruebas unitarias no comprueban bloqueos concurrentes ni reversión en PostgreSQL.

## 8. Sistema de diseño

El símbolo y el logotipo tipográfico oficiales se conservan como SVG transparentes en `maq360-frontend/public/brand`. `BrandLogo` reutiliza los archivos en las vistas y el navegador utiliza el símbolo como favicon.

La identidad del workspace usa azul muy oscuro y negro azulado como base. Los tokens principales son fondo `#050810`, superficie `#0D1420`, morado base `#4C2882`, acento `#7C4DCC`, morado secundario `#9B72E8`, lavanda `#B89AF5`, texto `#F5F7FA` y gris `#94A3B8`. Verde `#43C997`, ámbar `#F2B45F` y rojo `#F04444` identifican éxito, advertencia y peligro. Inter, los iconos Lucide, los bordes translúcidos y los halos morados componen el estilo industrial.

`variables.css` define tokens y `global.css` aplica el fondo, los estilos base, el foco visible y reglas de movimiento reducido. Las páginas también declaran colores y gradientes propios. Login y registro comparten `AuthLayout`, persistente entre `/login` y `/registro`. Una sola instancia de `AuthShowcase` presenta el PNG original `public/brand/maq360-emblema-purpura.png`, sin textos superpuestos ni geometría o colores modificados. En escritorio, Motion desplaza el panel visual en 760 ms desde la derecha (login) hasta la izquierda (registro); los formularios cambian mediante opacidad. La versión ampliada del PNG llena el panel con `object-fit: cover` y un encuadre al 80 % horizontal para aprovechar el fondo adicional y mantener visible el emblema. Hasta 900 px, la imagen pasa a un encabezado compacto y se evita el desplazamiento horizontal. El layout gestiona foco, visibilidad y exclusión de foco del formulario saliente; respeta movimiento reducido. `AuthPages.css` consolida los estilos de autenticación. Los campos, validaciones y servicios de autenticación y registro se conservan. MAQ-008.3C se revisó en navegador local en escritorio, tableta y móvil, con navegación entre rutas, recarga, Atrás/Adelante, foco y campos obligatorios. La preferencia de movimiento reducido se contempla en Motion y CSS; su comprobación visual con esa preferencia activa y la revisión con tecnologías de apoyo quedan pendientes. No se crearon cuentas durante la revisión.

Fuentes: [variables.css](maq360-frontend/src/styles/variables.css), [global.css](maq360-frontend/src/styles/global.css), [AuthPages.css](maq360-frontend/src/pages/AuthPages.css).

## 9. Estado funcional

| Estado | Hallazgo |
|---|---|
| Implementado en código | Registro y acceso, perfiles por rol, administración de empresa y equipo, CRUD de máquinas, pasaporte QR, horarios de operarios, reporte de fallas, mantenimiento por misión, revisión de informes, materiales e historial por activo. |
| Implementado en código | Dashboard del jefe con indicadores, gráfica semanal y disponibilidad a partir de los estados registrados. |
| Capacidad backend sin interfaz dedicada | Planes preventivos recurrentes. La antigua ruta del frontend redirige al flujo de misiones. Hace falta decidir el destino de la API y de sus datos históricos. |
| Alcance por precisar | El flujo de horarios está diseñado para operarios. El técnico ve sus mantenimientos, pero no se identificó un módulo equivalente para programar su jornada. |
| Pendiente documentado | Catálogo de repuestos, existencias, mínimos de stock y consumo ligado a intervenciones. El texto de materiales de una orden no sustituye un inventario. |
| Pendiente de acreditar | Despliegue de producción, protección de sesión en producción, respaldo y restauración, observabilidad, y pruebas de extremo a extremo. |

## 10. Riesgos técnicos y deuda

La prioridad refleja el impacto potencial. Esta auditoría no demuestra explotación ni incidentes en producción.

| Prioridad | Evidencia y riesgo | Acción recomendada |
|---|---|---|
| **P0 antes de producción** | `application.properties` declara `ddl-auto=update`. Sin migraciones en Git, el esquema puede divergir entre entornos y las restricciones históricas quedar fuera del control de cambios. | Adoptar Flyway o Liquibase, fijar una línea base y validar el esquema por ambiente. |
| **P0 antes de producción** | JWT accesible a JavaScript en `localStorage`. Una eventual ejecución de código en el origen podría leerlo. No se verificaron CSP efectiva, HTTPS, revocación individual ni limitación de intentos en infraestructura. | Revisar el diseño de sesión según el despliegue y definir expiración, cierre, protección contra abuso y manejo de claves. Evaluar cookies seguras junto con su protección CSRF si se cambia el transporte. |
| **P0 antes de producción** | Multiempresa y QR público son fronteras de acceso distintas. Hay controles en código, pero no evidencia suficiente de pruebas negativas para todos los recursos. | Automatizar pruebas con dos empresas y todos los roles. Revisar el DTO público del pasaporte y su política de publicación. |
| **P1** | Órdenes manipulan estados y, en algunos flujos, escriben sobre planes ligados. Hay transacciones en ciertos controladores y no se identificó control optimista con `@Version` en las entidades inspeccionadas. | Probar revisiones y reasignaciones simultáneas. Ubicar las garantías transaccionales en los casos de uso y definir cómo detectar escrituras concurrentes. |
| **P1** | Los horarios validan solapamientos bajo bloqueo del activo, pero los días y horas se almacenan como texto. La garantía está asociada al flujo de aplicación. | Probar concurrencia con PostgreSQL y cruces de semana. Evaluar tipos nativos o un modelo de intervalos si aparecen más vías de escritura. |
| **P1** | Varias consultas devuelven listas completas. La dashboard descarga colecciones para producir agregados en el navegador. | Medir volumen y latencia. Agregar paginación, filtros y agregados del servidor en las pantallas de mayor uso. |
| **P1** | El filtro JWT captura excepciones de forma amplia. `show-sql` está activo en la configuración revisada. | Distinguir token inválido de fallo de infraestructura en los registros operativos. Separar perfiles y ajustar el nivel de registro para producción. |
| **P2** | Convivencia de preventivos y misiones, ruta `/tareas` con significado variable y estilos de autenticación superpuestos. | Definir el vocabulario de producto, resolver la compatibilidad de rutas y consolidar CSS por componente. |

Fuentes adicionales: [ProgramacionOperadorController.java](maq360-backend/src/main/java/com/maq360/infrastructure/adapter/in/rest/ProgramacionOperadorController.java), [OrdenTrabajoService.java](maq360-backend/src/main/java/com/maq360/application/service/OrdenTrabajoService.java), [configuración de Spring](maq360-backend/src/main/resources/application.properties).

## 11. Pruebas automatizadas

La línea base MAQ-001 inventarió **28 métodos anotados con `@Test` en seis clases**. Tras MAQ-002 había 30 pruebas. MAQ-007 añade seis comprobaciones de integridad, para un total de **36 pruebas en nueve clases**. Los servicios cubiertos por clases específicas son autenticación, maquinaria y usuarios. Hay pruebas web dedicadas a `AuthController` y `MaquinaController`, y una prueba de arranque con `@SpringBootTest`. El frontend declara scripts de compilación y lint. El frontend no declara un script de pruebas automatizadas.

MAQ-002 añade dos comprobaciones de aislamiento. Un `EnvironmentPostProcessor` registrado solo en recursos de prueba fija la ubicación de configuración antes de que Spring Boot cargue Config Data. Sustituye las rutas e importaciones heredadas, bloquea URLs JDBC y orígenes JNDI explícitos de datasource, y excluye las autoconfiguraciones de datasource, Hibernate y repositorios JPA. La suite mantiene `@SpringBootTest` explícitamente deshabilitada hasta definir una vía de integración con PostgreSQL aislado y autorizado. Esta protección cubre los arranques de Spring Boot con el classpath de pruebas, no conexiones JDBC programadas directamente en una prueba futura.

MAQ-003 recuperó las pruebas MVC con la cadena de seguridad real y casos de uso simulados. La suite reportó 29 aprobadas y una omitida. Los casos autenticados inyectan un principal de prueba, por lo que no acreditan la validación de JWT ni el aislamiento multiempresa de extremo a extremo. Consulta el [README](README.md#comprobaciones-disponibles) para ejecutar la selección segura. Siguen pendientes la cobertura de aislamiento entre empresas, cambios de rol y suspensión, ciclo de órdenes, turnos simultáneos y nocturnos, borrado con dependencias y acceso al dashboard por rol.

MAQ-004 añade [CI en GitHub Actions](.github/workflows/ci.yml) con trabajos independientes para frontend y backend. Se activa en pushes y pull requests hacia `develop` o `main`, y admite ejecución manual. Los resultados se consultan en **Actions** o **Checks** del PR. La CI conserva la omisión de la prueba de contexto completo y no incluye pruebas con bases reales, migraciones ni despliegues.

Fuente: [pruebas del backend](maq360-backend/src/test/java/com/maq360).

## 12. Configuración de desarrollo y producción

| Entorno | Configuración observada |
|---|---|
| Desarrollo backend | Java 21, Maven Wrapper y PostgreSQL. En Windows se inicia con `.\mvnw.cmd spring-boot:run` desde `maq360-backend`. Puerto predeterminado `8080`. Spring permite importar un `.env` local como propiedades. |
| Desarrollo frontend | Node compatible con Vite, instalación reproducible con `npm ci` y arranque con `npm run dev` desde `maq360-frontend`. La URL de API se configura mediante `VITE_API_URL` y tiene una alternativa local. CORS contempla los orígenes de desarrollo documentados. |
| Empaquetado | Maven configura el plugin de Spring Boot para el JAR. `npm run build` prepara la SPA en `dist/`. Un host de la SPA necesita redirigir las rutas de navegación a `index.html` para que funcionen al recargar. |
| Producción | La memoria propone Vercel para frontend y un backend en la nube conectado a Supabase. No se encontraron manifiestos rastreados que acrediten ese despliegue ni perfiles separados de producción. |

Antes del primer despliegue verificable, conviene documentar los nombres de variables requeridas sin sus valores, los orígenes públicos permitidos, la estrategia de migración, el proceso de backup y restauración, y los controles de HTTPS y del proxy. `VITE_API_URL` es configuración pública del frontend. Las credenciales y las claves corresponden al entorno del backend.

Fuentes: [vite.config.js](maq360-frontend/vite.config.js), [configuración de Spring](maq360-backend/src/main/resources/application.properties), [CorsConfig.java](maq360-backend/src/main/java/com/maq360/infrastructure/config/CorsConfig.java).

## 13. Roadmap propuesto

| Fase | Trabajo | Criterio de salida |
|---|---|---|
| **1. Base reproducible** | Alinear README y memoria con ramas, roles y flujos actuales. Documentar configuración por nombres. Incorporar migraciones y PostgreSQL aislado para pruebas. | Un entorno limpio puede iniciar con datos de prueba y reconstruir el esquema desde Git. |
| **2. Seguridad y regresión** | CI con build, lint y pruebas. Matriz multiempresa y por rol. Revisión de JWT, rutas públicas, administración global y recuperación ante errores. | Las acciones permitidas y denegadas están cubiertas y CI bloquea regresiones. |
| **3. Integridad de planta** | Probar concurrencia de turnos, borrado y revisión de órdenes. Resolver la convivencia de preventivos y misiones y decidir el alcance de horarios técnicos. | El equipo puede explicar y comprobar un ciclo completo desde programación hasta historial. |
| **4. Despliegue piloto** | Configurar un ambiente de validación con HTTPS, CORS por origen, observabilidad, respaldos y restauración ensayada. Medir carga de dashboard y bandejas. | Un entorno accesible pasa las comprobaciones de acceso, recuperación y rendimiento acordadas. |
| **5. Repuestos e indicadores** | Diseñar catálogo y movimientos de stock por empresa. Asociar consumos a intervenciones. Refinar métricas con definiciones operativas y agregación en el servidor. | Cada salida de inventario tiene trazabilidad y cada KPI tiene una fórmula, alcance y fuente acordados. |

## 14. Límites de verificación

**Información que requiere evidencia externa.** Estado y URL de producción, versión y esquema efectivo de PostgreSQL, políticas de acceso y respaldos del proveedor, orígenes CORS y cabeceras efectivas, configuración real de expiración y rotación de claves, cobertura y resultados de CI, comportamiento con carga, accesibilidad en navegador y criterios de producto para festivos, retención de auditoría y publicación por QR. Estas comprobaciones son necesarias antes de calificar el sistema como listo para producción.
