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

## MAQ-008.4 — estado local del ciclo técnico

Implementación local sin publicar, integrada con autorización en Supabase de desarrollo el 8 de diciembre de 2026 y pendiente de aceptación funcional del propietario. Reutiliza OrdenTrabajo, informe, materiales, estados y revisión; añade SeguimientoMantenimiento como valor de dominio embebido en la misma fila JPA y CicloMantenimientoService como coordinador transaccional. No incorpora inventario ni adjuntos.

Transiciones: PENDIENTE/BLOQUEADA → EN_PROGRESO al iniciar; GUARDAR conserva EN_PROGRESO; ENVIAR → EN_REVISION con resultado explícito; APROBAR → COMPLETADA; DEVOLVER → EN_PROGRESO con observación y técnico activo. El plazo no se reinicia. La fecha real inicial se registra una sola vez; envío y revisión se registran en Bogotá. Los datos ausentes de órdenes históricas se muestran como no registrados.

API nueva: PATCH `/api/v1/ordenes/{id}/intervencion`, con acción y versión. El servicio valida rol, identidad, cuenta, empresa y asignación, y usa bloqueos de orden, persona y máquina y contador de versión explícito (no @Version). El principal JWT sigue comprobando empresa activa. Las consultas del DTO privado añaden `seguimiento`; el DTO público QR no cambia. Los contratos legados de estado/revisión se reservan a órdenes que no sean de mantenimiento.

GUARDAR actualiza el único borrador sin enviar; ENVIAR bloquea la edición. Resultado incompleto exige explicación. Aprobar conserva la máquina indisponible. La reactivación sigue separada y exclusiva del jefe; un último mantenimiento aprobado incompleto bloquea volver a operar. La revisión acumula decisiones, fechas, revisor y observaciones sin crear versiones documentales completas. Las misiones directas requieren liberar asignaciones antes de reservar la máquina; la conversión de reportes conserva su liberación transaccional confirmada. No se alteran horarios automáticamente.

La interfaz comparte MantenimientoTrabajo entre jefe y técnico, filtros y estadísticas por estados reales, referencias abreviadas, confirmación de envío, conservación de textos ante fallo y guardado explícito. Los estilos de referencias y skeletons se extraen a ReportElements.css para reutilizarlos sin importar CSS de otra página.

Requiere `sql/MAQ-008.4.sql`: ocho columnas y CHECK/FK sobre órdenes, sin modificar registros originales ni inventar fechas, más RLS y revocación del acceso directo API a esa tabla. La validación inicial con esquema ficticio se amplió a una restauración completa y operaciones HTTP sobre PostgreSQL aislado. La migración se aplicó posteriormente con autorización en Supabase y el backend actualizado arrancó con Java 21 y validate. Las verificaciones visuales previas usaron API simulada; la comprobación posterior de disponibilidad usó la sesión real existente, sin ejecutar acciones de mantenimiento. Ver el resultado al final y README para el procedimiento y limitaciones.

Verificación final local de MAQ-008.4 (2026-12-08): Maven Wrapper `clean test` terminó con 91 pruebas contabilizadas, 90 aprobadas, cero fallos, cero errores y una omitida. La línea base previa era 56 aprobadas y una omitida. Frontend lint y build terminaron con código cero: 14 advertencias previas y aviso de paquete Vite superior a 500 kB. `git diff --check` sin errores. Se revisaron jefe y técnico en escritorio, tableta y móvil con API simulada, guardado, confirmación incompleta, bloqueo de edición, error con borrador conservado y bandeja vacía. No se ejecutaron escrituras de prueba en Supabase ni la migración real. Las pruebas MVC usan principal de prueba con filtros activos: no acreditan JWT/multiempresa de extremo a extremo.


Preparación de integración MAQ-008.4, 2026-12-08: respaldo actualizado de public con pg_dump 17.12, restauración completa verificada y migración ejecutada únicamente en la copia PostgreSQL 17.12. Nueve tablas originales conservadas por huellas y conteos; fechas/resultados históricos NULL y versión cero. Hibernate validó el esquema completo restaurado y Spring inició con el JAR compilado en Java 21 sobre runtime Java 25 aislado. Se ejecutaron 22 comprobaciones HTTP reales, incluidas concurrencia del mismo técnico y del mismo jefe, versión antigua, revisión y rollback inducido. El arranque en Java 21 habitual y la integración final con Supabase todavía no se han ejecutado. No hay cambios funcionales ni visuales nuevos en esta preparación.

Resolución preparada del hallazgo de permisos (2026-12-08): el origen concede los ocho privilegios de tabla PostgreSQL 17 a anon, authenticated y service_role sobre ordenes_trabajo, sin RLS. PUBLIC no tiene concesiones explícitas de tabla; no hay ACL de columnas ni herencia del propietario para esos roles API. Spring usa postgres, propietario no superusuario con BYPASSRLS. El SQL definitivo añade ENABLE ROW LEVEL SECURITY y REVOKE ALL a PUBLIC y a los tres roles API dentro de la transacción; no concede permisos ni crea políticas. No se cambiaron privilegios ni datos reales y no se verificó exposición HTTP externa.

Otra restauración del respaldo reprodujo esas concesiones y un backend propietario no superusuario con BYPASSRLS. La migración completa conservó las filas previas, habilitó RLS y dejó cero privilegios efectivos API de tabla/columna. SELECT fue rechazado con SQLSTATE 42501 para los tres roles. Hibernate validó el esquema usando ese backend y pasaron diez comprobaciones adicionales, ocho HTTP, del ciclo esencial y pasaporte QR público con DTO limitado. El frontend inspeccionado consume Spring, sin dependencia directa identificada de PostgREST. Persisten las limitaciones de consumidores externos no inventariados y runtime Java 25 aislado con artefacto compilado en Java 21. El respaldo de public mantuvo su huella y coincidencia con las nueve tablas del origen al cierre; comprobar otra vez su vigencia antes de integrar. La corrección está validada en copia y pendiente de autorización para Supabase. Las relaciones históricas inspeccionadas no cruzan empresas; el único administrador por empresa se conserva en el flujo de aplicación, sin añadir índices ni cambiar el modelo. Ver README y consultas de previas, posteriores y conservación.

Integración real autorizada (2026-12-08): tras detener el backend anterior se verificaron respaldo/restauración, SHA-256, destino, esquema, permisos y huellas/conteos de las nueve tablas, sin cambios posteriores ni otras transacciones activas detectadas. La primera invocación no transmitió SQL; se comprobó la ausencia de cambios, se corrigió únicamente la invocación y se repitieron las previas. El archivo definitivo se ejecutó completo y terminó con COMMIT. Las ocho columnas, tres CHECK y FK coincidieron con la copia validada; las nueve tablas conservaron las huellas de sus columnas anteriores. Las órdenes históricas comenzaron con versión cero y los otros metadatos NULL. RLS activo, sin concesiones PUBLIC ni privilegios efectivos API de tabla/columna, y backend con CRUD. MAQ-008.3 mantuvo sus tablas y RLS.

El backend actualizado inició con Java 21.0.12 y Hibernate validate, sin aprovisionamiento ni inicializaciones SQL/Flyway/Liquibase, limitado a localhost:8080. Vite habitual sigue en localhost:5173. Chrome recargó la sesión existente del técnico, mostró los mantenimientos y el detalle del seguimiento ampliado sin aviso de integración pendiente. No se crearon datos ficticios ni se probaron escrituras funcionales en Supabase. Estas corresponden al propietario antes de aprobar la publicación; no hay commits ni push. Se conservaron todos los cambios locales y la eliminación sin preparar de la guía. El resultado real sustituye las condiciones de integración pendiente descritas en las notas históricas anteriores, sin acreditar todavía aceptación funcional ni despliegue de producción.

## MAQ-008.4C — continuidad integrada en desarrollo, sin publicar

La programación normal rechazaba máquinas en mantenimiento y no había vínculo entre órdenes. Se añade mantenimientoAnteriorId nullable en la misma orden (JPA: mantenimiento_anterior_id). POST /api/v1/ordenes/{id}/intervencion/continuaciones solo acepta ADMINISTRADOR y toma identidad/empresa del principal. Requiere predecesor aprobado INCOMPLETO, técnico activo de la empresa, fecha de inicio e instrucciones; conserva máquina y prioridad, calcula cinco días de lunes a viernes desde el día siguiente y crea un informe nuevo vacío. El original no se modifica. Orden anterior → jefe → máquina son los bloqueos; la comprobación de intervenciones incompatibles se hace con la máquina bloqueada. No se añaden administradores ni roles.

No puede haber dos hijas no canceladas del mismo predecesor. Una hija incompleta se continúa desde ella; una cancelada permite reprogramar desde su predecesor. La reactivación recorre únicamente enlaces explícitos de la misma empresa/máquina: cada incompleto aprobado debe alcanzar una continuación aprobada COMPLETO. Una orden independiente o una cancelación no resuelve pendientes. La aprobación no reactiva maquinaria y el QR no incorpora nuevos datos.

El script sql/MAQ-008.4C.sql añade FK autorrelacional nullable, CHECK contra autorreferencia e índice único parcial. No rellena relaciones históricas ni cambia RLS/permisos. Los ciclos y cruces se impiden en el flujo de creación (nuevo UUID, origen validado y vínculo inmutable), no mediante un trigger general de base de datos. Las escrituras SQL manuales quedan fuera de esa garantía.

No reiniciar el backend modificado contra Supabase hasta autorizar y aplicar esta migración, con respaldo vigente y restauración comprobada. El proceso anterior puede seguir sirviendo MAQ-008.4; el frontend muestra integración pendiente de continuaciones si falta el nuevo campo. No se ejecutaron acciones sobre la máquina real del propietario.

Validaciones: SQL completo en PostgreSQL 17 aislado con esquema mínimo ficticio, conservación, FK/CHECK, rechazo de duplicado y reprogramación tras cancelar. Las comprobaciones de servicio y MVC usan mocks y filtros activos: no acreditan por sí mismas concurrencia HTTP/JPA real ni aislamiento multiempresa extremo a extremo. El arranque y HTTP/JPA se validaron posteriormente sobre una restauración completa con Java 21, como se detalla al final. La integración real sigue pendiente. La prueba de contexto de la suite permanece omitida.

Demostración desechable: http://localhost:5173/target/continuidad-preview.html (archivo generado ignorado por Git). Usa el componente real y respuestas simuladas, sin llamadas a Supabase. Se revisaron formulario precargado, fecha futura y confirmación simulada en móvil 390 px y escritorio 1366 px. Después de autorizar la migración: abrir un incompleto aprobado → Programar continuación → elegir técnico/fecha → guardar → realizar el ciclo técnico → aprobar → reactivar por separado como jefe. Repetir con resultado incompleto, cancelación, usuario denegado y otra empresa en entorno aislado antes de acreditar integración completa.

Resultado MAQ-008.4C: 108 pruebas contabilizadas, 107 aprobadas y una omitida, sin errores ni fallos; lint/build cero, 14 advertencias previas y paquete superior a 500 kB. Concurrencia PostgreSQL aislado del índice: dos inserciones simultáneas, una confirmada y una rechazada. No equivale a dos solicitudes HTTP completas concurrentes ni valida el arranque JPA con el nuevo esquema. Sin cambios en Supabase, .env, permisos reales, commits o push.

Validación final MAQ-008.4C (8 de diciembre de 2026, Bogotá): nuevo pg_dump public posterior a las pruebas del propietario, PostgreSQL 17.12, 38.586 bytes, SHA-256 f4ffacdb3c797527228d45e5d4a145806efff12e63ccd2bf7d1478baed540749. Restauración completa, huellas de nueve tablas incluyendo seguimiento MAQ-008.4, propietarios/ACL/RLS equivalentes y migración aislada correctas. Sin vínculos históricos inventados. Java 21.0.12 validó Hibernate y arrancó contra PostgreSQL sin red, usando un transporte exclusivamente local por Docker exec; sin configuración/credenciales de Supabase. Backend de prueba no superusuario BYPASSRLS.

39 comprobaciones HTTP/JPA aprobadas: continuación real restaurada sin alterar el original; solicitudes concurrentes del mismo jefe con 200/400; empresa/técnico ajenos; precedente no elegible; conservación de la máquina/predecesor del servidor ante campos manipulados; cancelación/reprogramación; cadena incompleta y resolución completa; reactivación separada; inicio futuro denegado; una orden independiente no resuelve pendientes; resolver una cadena no oculta otra obligación. Los datos adversos adicionales se prepararon solo en la copia; no se permiten dos jefes de la misma empresa en los escenarios. No se acreditan escrituras SQL arbitrarias seguras ni carga/concurrencia exhaustivas. Los JWT fueron temporales y exclusivos del entorno aislado; no se probaron contraseñas reales.

La lectura de Supabase identificó un mantenimiento incompleto aprobado elegible, sin conflicto activo ni operarios asignados, con técnico disponible. Se pudo continuar su copia sin corregir datos. Las huellas reales del origen y el SHA del respaldo permanecieron iguales al cierre. Se prepararon sql/MAQ-008.4C-previas.sql, posteriores.sql y conservacion.sql; procedimiento en README. Los resultados nuevos sustituyen las limitaciones históricas de arranque/HTTP pendientes de los párrafos anteriores. Sigue pendiente la autorización para migrar Supabase, verificar allí y realizar aceptación funcional. No se modificaron código funcional, .env ni datos reales en esta validación; sin commits/push y con la eliminación local de la guía preservada.

Integración definitiva MAQ-008.4C, 8 de diciembre de 2026: tras detener el backend se acreditaron vigencia/SHA/restauración del respaldo de las 23:43, nueve huellas idénticas, SQL validado y ausencia de otras transacciones activas detectadas. El archivo aprobado terminó con COMMIT a las 23:54 de Bogotá. Columna UUID nullable, FK, CHECK e índice único parcial/predicado verificados; sin otros cambios de metadatos ni vínculos históricos. Se conservaron las nueve tablas y todos sus campos anteriores de MAQ-008.4. Propietarios, RLS, políticas, ACL de tabla/columna, flags de roles y privilegios efectivos permanecieron iguales.

Backend habitual actualizado: Java 21.0.12, Hibernate validate correcto, aprovisionamiento/SQL init/Flyway/Liquibase desactivados y localhost:8080. Vite localhost:5173 responde 200, API sin sesión 401 y CORS habitual 200. La sesión existente del jefe recargó la bandeja con consultas autenticadas. El mantenimiento incompleto real sigue elegible para continuar; solo se comprobó por lectura. No se ejecutaron en nombre del propietario programación, trabajo técnico, aprobación ni reactivación, ni se crearon datos ficticios reales. Sin incidencias de migración/arranque. Sigue pendiente aceptación funcional antes de publicar. Este resultado reemplaza las condiciones históricas de autorización/integración pendiente de los apartados anteriores. Código y .env sin cambios en esta tarea, sin commits/push, eliminación local de la guía preservada; evidencia privada conservada y conexión temporal retirada.

### Checkpoint de cierre aprobado — 9 de diciembre de 2026

El propietario aprobó funcional y visualmente MAQ-008.4, MAQ-008.4B y MAQ-008.4C y declaró satisfactorias sus 36 comprobaciones manuales de aceptación. Es evidencia comunicada por el propietario; no se inventaría un desglose que no fue aportado. Las integraciones autorizadas de MAQ-008.4.sql y MAQ-008.4C.sql en Supabase de desarrollo finalizaron correctamente y fueron verificadas con Java 21/Hibernate validate. No repetir esos scripts en esa instancia.

El checkpoint reúne inicio programado, borrador único, materiales, envío completo/incompleto, revisión y devolución con historial conservado, continuaciones vinculadas con plazos propios y reactivación exclusiva del jefe. El informe/plazo original no se sobrescribe, la aprobación no reactiva automáticamente, y una orden independiente o una cancelación no resuelve obligaciones incompletas. La interfaz de mantenimientos y sus formularios fueron aprobados visualmente. Se conservan las restricciones de empresa, asignación y un único ADMINISTRADOR por empresa.

Validación final de cierre ejecutada: Maven clean test offline con Java 21: 108 contabilizadas, 107 aprobadas, una omitida, cero fallos/errores; lint cero con 14 advertencias conocidas; build de producción correcto con aviso de paquete superior a 500 kB; git diff --check correcto. El script npm run lint utiliza actualmente Oxlint, aunque se haya denominado ESLint en instrucciones históricas. La prueba SpringBootTest general sigue omitida; las 39 comprobaciones HTTP/JPA aisladas anteriores acreditan los escenarios seleccionados, no una carga/concurrencia exhaustivas ni contraseñas reales. Los vínculos arbitrarios introducidos mediante SQL manual quedan fuera de las garantías del flujo API.

Este cierre sustituye las menciones históricas de aceptación/publicación pendiente en las notas anteriores. Se autoriza un commit conjunto en develop; main no cambia. Respaldos, credenciales, registros privados, demostraciones generadas y eliminación local de GUIA_DEFENSA_CODIGO_MAQ360.md quedan fuera de la publicación. MAQ-008.5 requiere inicio formal independiente.

## MAQ-009.1 — configuración académica de despliegue (preparada, sin publicar)

Vercel sirve la SPA de maq360-frontend con VITE_API_URL y rewrite de React Router. vite.config.js valida HTTPS y prefijo /api/v1 en builds de Vercel; no cambia el fallback local. El QR existente usa el origen del navegador, por lo que debe generarse desde el dominio estable público. Render Free usará maq360-backend/Dockerfile con Java 21, usuario no root, contextos COPY restringidos y .dockerignore; el perfil application-deploy.properties configura PORT/0.0.0.0, CORS obligatorio explícito, TLS JDBC, pool máximo cinco, validate e inicializaciones/aprovisionamiento desactivados. Los secretos solo se configuran en Render Free. Guía operativa y costes en README.

Lectura focalizada de Supabase del 9 de diciembre: Session Pooler IPv4:5432 y sslmode=require ya configurados. Seis tablas (usuarios, empresas, maquinas, mantenimientos_preventivos, programacion_operadores, auditoria_plataforma) tienen acceso efectivo API y RLS deshabilitado. No se probaron accesos HTTP externos ni el estado del interruptor Data API. Esto bloquea recomendar exposición pública hasta restringir o desactivar la vía directa con autorización; la app y QR usan Spring/JDBC, sin SDK Supabase. No hubo cambios reales de datos/permisos. Público por diseño: login, registros de empresa/empleado y pasaporte QR limitado al DTO existente; reglas y sesiones JWT/localStorage permanecen iguales.

Maven package: 107 aprobadas/una omitida; lint 14 advertencias previas; builds local/HTTPS simulado correctos y localhost público rechazado. Imagen Docker/arranque deploy/Vercel y Render Free reales no ejecutados. No hay despliegue, compra, commit, push ni nuevas funcionalidades. Se preserva la eliminación local de la guía.

MAQ-009.1B: se prepara sql/MAQ-009.1B.sql para seis tablas con permisos directos, dado que el propietario confirmó HTTP 200 externo pese a desactivar Data API. JDBC postgres propietario no superusuario BYPASSRLS; sin grants de columnas/herencia API ni vistas/funciones relacionadas detectadas en el alcance inspeccionado. Se generó respaldo public actualizado con ACL y se restauró aislado. El SQL se probó solo en copia: RLS en nueve tablas, sin acceso efectivo API/PUBLIC, 18 SELECT LIMIT 0 denegados, permisos CRUD del backend y datos preservados. No se modificó Supabase. Render Free sustituye a Railway como destino vigente; el Dockerfile/perfil deploy ya admiten PORT y 0.0.0.0. No se necesita otro manifiesto ni base de datos. Ver README para pasos, límites 512 MB/suspensión y comprobación externa posterior.

Cierre de preparación MAQ-009.1B: nuevo respaldo 39.859 bytes, SHA-256 fd57b935bbf5fc4660c8be6383b1c2cfac3b44ff3d8115d2888de3d756fac81b, restauración verificada. Java 21/Hibernate validate y GET autenticados de órdenes/maquinaria correctos en la copia protegida. No se ejecutaron escrituras de negocio ni peticiones externas de Supabase. Se añadieron sql/MAQ-009.1B.sql y MAQ-009.1B-verificacion.sql. Pendiente autorización para aplicar y comprobar rechazo externo efectivo; no considerar resuelto el bloqueo real hasta entonces.

### MAQ-009.1B — aplicación real autorizada (9 de diciembre de 2026)

El propietario autorizó ejecutar exclusivamente MAQ-009.1B.sql. Se detuvo el backend y se verificaron respaldo recuperable/SHA, nueve huellas completas, esquema y ACL idénticos a la preparación; sin concesiones de columna ni herencia API adicional y sin otras transacciones activas detectadas. Docker estaba apagado en el primer intento de lectura: se inició y se repitieron las previas sin ejecutar SQL de modificación hasta completarlas satisfactoriamente.

El SQL íntegro terminó con COMMIT, con lock_timeout de cinco segundos. MAQ-009.1B-verificacion.sql se ejecutó después en solo lectura: nueve tablas con RLS, cero permisos efectivos API de tabla/columna, cero concesiones PUBLIC y permisos CRUD del backend conservados. Se mantuvieron todas las huellas de datos y la estructura anterior; no se modificaron filas ni reglas de negocio ni otras migraciones.

Spring Boot habitual inició con Java 21.0.12, Hibernate validate, inicializaciones SQL/Flyway/Liquibase y aprovisionamiento desactivados, limitado a localhost. Frontend 5173 respondió 200, API privada sin sesión 401 y pasaporte QR local 200. .env no cambió. Se guardó evidencia privada y se retiró la conexión temporal; no hubo commits, push ni despliegues y se preservó la eliminación de la guía. La corrección PostgreSQL está aplicada. El 9 de diciembre de 2026 el propietario confirmó mediante PowerShell el rechazo externo sobre usuarios: HTTP 401 Unauthorized, PostgreSQL 42501 y permission denied for table usuarios. Esta evidencia externa fue aportada por el propietario, sin publicar la clave utilizada. Junto con la verificación SQL de las nueve tablas, se considera resuelto el bloqueante de acceso directo en el alcance comprobado. No se afirma haber repetido desde fuera las otras tablas.

Publicación autorizada MAQ-009.1/009.1B: configuración vigente Render Free + Vercel + Supabase y protección PostgreSQL aplicada. Se utiliza la CI del nuevo commit para validación, sin repetir pruebas locales ni ejecutar SQL adicional. No se autoriza todavía ningún despliegue público, contrato o funcionalidad nueva.
