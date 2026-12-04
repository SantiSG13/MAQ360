# Defensa del código MAQ360: flujos y preguntas

Guía de estudio para explicar el código por capas y responder preguntas sobre su funcionamiento. Basada en la estructura actual del repositorio.

## 1. La idea central en 30 segundos

> MAQ360 permite a empresas administrar sus máquinas y coordinar su operación y mantenimiento. El frontend React presenta pantallas distintas según el rol. El backend Spring Boot publica una API REST, autentica con JWT, verifica permisos y ejecuta reglas de negocio. PostgreSQL almacena empresas, usuarios, máquinas, órdenes, planes preventivos y programación de operadores. La arquitectura separa el dominio de HTTP y de la persistencia mediante puertos y adaptadores.

## 2. Mapa para orientarse en el código

| Pregunta | Dónde mirar |
|---|---|
| ¿Por dónde inicia React? | `maq360-frontend/src/main.jsx`, `App.jsx` |
| ¿Dónde se decide qué página mostrar? | `maq360-frontend/src/routes/AppRoutes.jsx` |
| ¿Dónde están las pantallas? | `maq360-frontend/src/pages/` |
| ¿Cómo llama React al servidor? | `maq360-frontend/src/services/` y `apiClient.js` |
| ¿Dónde llegan las peticiones REST? | `maq360-backend/.../infrastructure/adapter/in/rest/` |
| ¿Dónde viven los casos de uso? | `maq360-backend/.../application/service/` |
| ¿Dónde están las reglas y estados? | `maq360-backend/.../domain/model/` |
| ¿Cómo se guarda en PostgreSQL? | `maq360-backend/.../infrastructure/adapter/out/persistence/` |
| ¿Quién decide qué rol tiene permiso? | `SecurityConfig.java`, `@PreAuthorize` en controladores y guards de rutas |

## 3. Arquitectura con un ejemplo sencillo

```text
Pantalla React
   │ llama al servicio frontend
   ▼
apiClient.js ── HTTP + JSON + JWT ──► Controller REST
                                          │ DTO a Command / UseCase
                                          ▼
                                   Servicio de aplicación
                                          │ reglas del dominio
                                          ▼
                                      Port / interfaz
                                          │ implementado por
                                          ▼
                                   Adaptador JPA → PostgreSQL
```

- **Dominio:** describe conceptos y reglas propias del negocio; idealmente no sabe de Spring, HTTP ni SQL.
- **Aplicación:** coordina un caso de uso, como registrar máquina o aprobar orden.
- **Puerto:** contrato de entrada o salida. Expresa lo que se necesita sin acoplarlo al mecanismo concreto.
- **Adaptador:** conecta el contrato con una tecnología: un controlador REST recibe HTTP y un adaptador JPA habla con la base de datos.

Frase fácil de recordar: **el controlador recibe, el servicio decide, el dominio valida y el adaptador guarda**.

## 4. Flujo A: iniciar sesión y hacer una petición protegida

### Archivos y orden

1. `src/pages/LoginPage.jsx`: captura correo y contraseña y llama `iniciarSesion`.
2. `src/context/AuthContext.jsx`: llama el servicio, guarda el JWT en `localStorage` y actualiza el usuario/empresa globales.
3. `src/services/authService.js`: construye el `POST /auth/login`.
4. `src/services/apiClient.js`: serializa JSON y hace `fetch`; en el login omite el token porque aún no se ha iniciado sesión.
5. `AuthController.java`: recibe `LoginRequest` validado y llama al caso de uso.
6. `AuthUseCase.java`: contrato de autenticación; `AuthService.java` contiene la lógica.
7. `UsuarioJpaAdapter.java` y Spring Data buscan el usuario por correo; `BCryptPasswordEncoderAdapter` compara contraseña ingresada con el hash.
8. `AuthService` revisa contraseña, usuario activo y empresa activa. Si todo pasa, `JwtTokenProviderAdapter.java` firma el JWT.
9. `AuthController` devuelve token + perfil + empresa dentro de la respuesta API.
10. `LoginPage` navega a `/super-admin` o `/inicio`. `AppRoutes.jsx` elige el dashboard que corresponde al rol.

En solicitudes posteriores `apiClient.js` envía `Authorization: Bearer ...`. `JwtAuthenticationFilter.java` valida el token y comprueba que usuario, rol y empresa sigan vigentes. `SecurityConfig.java` exige autenticación en `/api/**`; `@PreAuthorize` restringe acciones concretas por rol.

Al recargar, `AuthContext` recupera el token y llama `GET /auth/me`; si es válido restaura el perfil, y si falla elimina el token local.

### Qué destacar si preguntan por seguridad

- La contraseña no se almacena en texto plano; se guarda un hash BCrypt.
- JWT permite identificar al usuario en cada petición sin mantener una sesión HTTP tradicional.
- El frontend oculta o protege rutas para mejorar la navegación, pero la autorización real está en backend.
- El backend toma la identidad del principal validado, no confía en un `empresaId` enviado por el navegador.

## 5. Flujo B: registrar y consultar una máquina

### Registrar una máquina

1. `MaquinasPage.jsx` o `MaquinaFormPage.jsx` reúne los datos.
2. `maquinaService.js` manda `POST /maquinas` usando `apiClient.js`.
3. `MaquinaController.java` permite el endpoint solo a `ADMINISTRADOR`; obtiene el `empresaId` del principal autenticado.
4. `RegistrarMaquinaRequest` valida entrada; `MaquinaRestMapper` la convierte en `RegistrarMaquinaCommand`.
5. `MaquinaService.registrar` crea el modelo `Maquina`, valida reglas y unicidad del código y serie dentro de la empresa.
6. `MaquinaRepositoryPort` define el contrato; `MaquinaJpaAdapter` y `SpringDataMaquinaRepository` persisten la entidad.
7. El mapper produce `MaquinaResponse`; el controlador devuelve HTTP `201 Created`.

### Aislamiento multiempresa

Al consultar por ID, el caso de uso busca la máquina y filtra por el `empresaId` autenticado. Una máquina de otra empresa se devuelve como no encontrada. Esto evita que cambiar el UUID en la URL permita consultar activos ajenos.

### Pasaporte QR

El backend genera y almacena `identificadorPublicoQR`. El frontend (`MaquinaDetallePage.jsx`) crea el QR que apunta a `/pasaporte/:qrId`. `PasaporteDigitalPage.jsx` consulta el endpoint público `/api/v1/maquinas/qr/{qrId}`. El controlador usa `MaquinaPasaporteResponse`, pensado para no devolver el ID interno ni el `empresaId`.

## 6. Flujo C: reporte de falla hasta cierre

Es uno de los mejores recorridos para demostrar MAQ360 porque atraviesa casi todas las capas.

1. Operario o técnico abre `ReportesFallasPage.jsx`, elige máquina, prioridad, título y detalles.
2. `ordenTrabajoService.js` manda `POST /ordenes/reportes`.
3. `OrdenTrabajoController.reportar` permite roles `OPERARIO` y `TECNICO`, toma empresa y creador desde `UsuarioPrincipal`.
4. `OrdenTrabajoService.reportarFalla` confirma que la máquina pertenezca a esa empresa y crea una orden de tipo `REPORTE_FALLA`, inicialmente sin asignar.
5. El jefe ve los reportes en su sección, selecciona técnico y la aplicación manda `PATCH /ordenes/{id}/asignacion`.
6. El servicio verifica que el técnico esté activo, sea de la misma empresa y tenga rol correcto.
7. El técnico inicia el trabajo, registra avances o bloqueos y lo envía a revisión con informe. Al enviar mantenimiento/falla atendida puede incluir materiales usados.
8. El jefe aprueba o devuelve con comentario usando `PATCH /ordenes/{id}/revision`.
9. Si se aprueba, el modelo pasa a `COMPLETADA`, guarda `completedAt` y el trabajo aprobado aparece en el historial de la máquina.

### Estados de orden

```text
PENDIENTE → EN_PROGRESO → EN_REVISION → COMPLETADA
                 │              │
                 ▼              └─ devolución: vuelve a EN_PROGRESO
             BLOQUEADA ── reanudar → EN_PROGRESO

Una orden no finalizada también puede ser CANCELADA por el jefe.
```

La transición vive en `domain/model/OrdenTrabajo.java`, método `cambiarEstado`; el servicio también comprueba que el actor sea el responsable asignado. Así no depende solo de que la interfaz oculte botones.

## 7. Flujo D: órdenes de trabajo normales

El jefe crea una asignación desde `OrdenesTrabajoPage.jsx`; el servicio manda `POST /ordenes`. `OrdenTrabajoController` construye un `CrearOrdenCommand`; `OrdenTrabajoService.crear` verifica máquina y persona asignada, incluyendo empresa y rol adecuado. El responsable trabaja la tarea y el jefe la revisa.

Tipos relevantes: operación, inspección, mantenimiento y reporte de falla. Las tareas de operación corresponden a operarios; mantenimiento y fallas se asignan a técnicos. Esta regla está en `OrdenTrabajoService.validarEmpleado`.

## 8. Flujo E: mantenimiento preventivo

1. Jefe define un plan desde `PreventivosPage.jsx`: máquina, técnico, intervalo, próxima fecha e instrucciones.
2. `mantenimientoPreventivoService.js` se comunica con `/preventivos`.
3. `MantenimientoPreventivoController` protege las operaciones de gestión para `ADMINISTRADOR`.
4. `MantenimientoPreventivoService` valida que máquina y técnico activo sean de la misma empresa.
5. Para ejecutar el plan, el backend genera una orden `MANTENIMIENTO` enlazada al plan.
6. Técnico consulta sus preventivos en `MantenimientosTecnicoPage.jsx` y atiende la orden por el flujo normal de trabajo.
7. Cuando el jefe aprueba, `OrdenTrabajoService.resolverRevision` avisa al plan; el dominio registra mantenimiento completado, libera orden activa y calcula la siguiente fecha según intervalo.

El enlace entre `orden_activa_id` y el plan evita que se generen varias órdenes activas para el mismo mantenimiento.

## 9. Flujo F: horario de operadores

1. El jefe abre `ProgramacionPage.jsx`, elige operario, máquina, turno, horas, días, área y observaciones.
2. `programacionOperadorService.js` llama `PUT /programacion-operadores/{operadorId}`.
3. `ProgramacionOperadorController` comprueba rol, empresa, formato `HH:mm` y evita que dos operadores reserven la misma máquina en horas/días solapados. `HorarioOperador` compara la semana completa, incluso intervalos que cruzan la medianoche.
4. Guarda o actualiza `ProgramacionOperadorEntity` en `programacion_operadores`.
5. El empleado obtiene su programación por `GET /programacion-operadores/mi-horario`; el dashboard la muestra.

**Detalle arquitectónico a conocer:** este controlador usa directamente repositorios Spring Data y la entidad JPA, en lugar de pasar por puertos y un servicio de aplicación como el módulo de máquinas/órdenes. Si preguntan, explícalo como una implementación directa del módulo; una mejora de arquitectura sería extraer sus validaciones y persistencia a un caso de uso y adaptadores.

## 10. Flujo G: historial de intervenciones

Cuando el responsable envía el trabajo a revisión, el request de estado puede incluir `informe` y `materialesUsados`. El dato pasa por `ActualizarOrdenRequest` → `OrdenTrabajoController` → `GestionarOrdenesTrabajoUseCase` → `OrdenTrabajoService` → `OrdenTrabajo` → `OrdenTrabajoJpaAdapter` → `OrdenTrabajoEntity`.

Tras la aprobación del jefe, `MaquinaDetallePage.jsx` consulta las órdenes permitidas para el usuario y filtra las completadas asociadas a la máquina. Muestra informe, materiales, fecha de creación, fecha de aprobación y referencia de orden.

Los materiales se guardan como texto descriptivo en `ordenes_trabajo.materiales_usados`; todavía no existe un catálogo con cantidades y movimientos de inventario. Esa función corresponde a la etapa futura de repuestos e inventario.

## 11. Conceptos de Spring/REST que pueden preguntar

- `@RestController`: la clase recibe solicitudes REST y responde JSON.
- `@RequestMapping`: prefijo común de ruta.
- `@GetMapping`, `@PostMapping`, `@PutMapping`, `@PatchMapping`: verbo y ruta de un endpoint.
- `@RequestBody`: convierte JSON entrante en un objeto Java.
- `@Valid`: ejecuta restricciones declaradas en el DTO, como `@NotBlank` y `@Size`.
- `@AuthenticationPrincipal`: obtiene el usuario autenticado desde Spring Security.
- `@PreAuthorize`: restringe métodos según roles.
- `ResponseEntity`: controla cuerpo y código HTTP (`200`, `201`, etc.).
- `@Transactional`: agrupa operaciones en una transacción; ante error permite no confirmar cambios parciales.
- `@Entity` / `JpaRepository`: mapean objetos a tablas y ofrecen persistencia.
- `@RestControllerAdvice`: captura excepciones y las convierte en errores JSON comunes.

## 12. Errores y respuestas

`GlobalExceptionHandler.java` centraliza errores. Ejemplos: validación o argumento incorrecto → `400`; credenciales inválidas → `401`; falta de permisos → `403`; recurso inexistente → `404`; duplicados → `409`; error no esperado → `500` con mensaje genérico y detalle en logs.

En React, `apiClient.js` revisa `response.ok`; cuando no lo es, crea `ApiError` con mensaje, estado y errores por campo. La página puede presentarlo al usuario.

## 13. Preguntas que podría hacer el jurado

### “¿Por qué no poner toda la lógica en el controlador?”

Porque el controlador debería ocuparse de HTTP. Si contiene reglas, estas se duplican y son difíciles de reutilizar o probar. La lógica está en servicios/modelos y el controlador delega.

### “¿Qué diferencia hay entre autenticación y autorización?”

Autenticación responde “¿quién eres?” (JWT e identidad). Autorización responde “¿puedes ejecutar esto?” (rol, empresa y reglas de negocio).

### “¿Qué es multiempresa?”

Es una aplicación compartida por varias compañías, pero cada operación consulta y valida datos bajo la empresa de la identidad autenticada. La empresa no debe confiarse al cliente.

### “¿Qué pasa si el técnico manda un estado arbitrario?”

El DTO transforma el estado al enum; el controlador limita estados permitidos para empleados y el modelo valida la transición desde el estado actual. No basta con modificar el frontend.

### “¿Qué hace Hibernate `ddl-auto=update`?”

En desarrollo, compara entidades con el esquema y aplica cambios básicos. No reemplaza migraciones versionadas para producción; una evolución profesional debería usar Flyway o Liquibase y revisar cambios de datos/constraints.

### “¿Cómo se prueba?”

Hay pruebas backend bajo `src/test/java` para servicios y controladores (JUnit/Mockito/Spring Test). El frontend tiene scripts de build y lint en `package.json`; no se debe decir que algo está probado si no se ejecutó en esta versión.

### “¿Qué queda pendiente?”

De acuerdo con `MAQ360_CONTEXT.md`: inventario de repuestos, métricas/KPIs y pruebas finales/despliegue. El registro de materiales actual es descriptivo, no descuenta existencias.

## 14. Guion de demostración de 5 minutos

1. **Login por rol:** explicar JWT y mostrar que jefe y empleado tienen paneles distintos.
2. **Catálogo:** consultar una máquina y abrir su ficha/QR.
3. **Falla:** reportarla desde empleado, entrar como jefe y asignarla a técnico.
4. **Intervención:** técnico registra avance e informe/materiales; jefe aprueba.
5. **Historial:** volver a la ficha de máquina y mostrar la intervención cerrada.
6. **Preventivo/programación:** mostrar un plan asignado y un horario de operador.
7. Explicar arquitectura señalando un flujo completo, no enumerando archivos sin relación.

## 15. Qué decir con honestidad sobre el alcance

- El QR muestra un pasaporte público limitado, no permite administrar la máquina.
- El historial se alimenta de órdenes aprobadas visibles para el usuario autenticado.
- Los materiales son texto en la orden; aún no hay inventario ni control de cantidades.
- La programación sí detecta solapamientos semanales de máquina, incluyendo turnos nocturnos; no es un planificador automático de capacidad o demanda de planta.
- El frontend puede restringir navegación, pero los permisos definitivos los valida el backend.
- La rama actual puede tener cambios locales aún sin commit/push; revisar `git status` antes de afirmar que todo está publicado.

