# AGENTS.md — Convenciones para MAQ360

Estas instrucciones aplican a todo el repositorio. Consulta [README.md](README.md) para el arranque y [MAQ360_CONTEXT.md](MAQ360_CONTEXT.md) para el inventario técnico, rutas, riesgos y roadmap. Ante diferencias, inspecciona el código y distingue el estado local de lo publicado.

## Flujo de trabajo

- Trabaja en `develop` para el desarrollo activo. `main` conserva la línea base estable.

- Antes de editar, revisa `git status --short`, los cambios locales y los archivos del módulo. Conserva el trabajo existente, incluidas eliminaciones ajenas a la tarea.
- Cambia solo lo necesario y evita dependencias y abstracciones innecesarias. No instales paquetes nuevos, ejecutes migraciones, escribas en bases compartidas, publiques cambios ni hagas commit o push sin autorización para esa acción.
- No leas ni muestres valores secretos para documentar el proyecto. Usa nombres de variables, ejemplos sin secretos y datos ficticios. Nunca incluyas contraseñas, tokens ni credenciales en Git, logs o respuestas.

## Arquitectura y contratos

- Backend Java 21 y Spring Boot. Modelos y reglas en `domain`, casos de uso y límites transaccionales en `application`, y HTTP, DTO, persistencia y seguridad en `infrastructure`. La programación actual concentra parte de la coordinación en el controlador. Para lógica nueva, favorece un caso de uso explícito y evita acoplar el dominio a Spring o JPA.
- Frontend React/JSX con CSS. Mantén el acceso HTTP en `src/services` a través de `apiClient.js`, la sesión en `AuthContext` y la empresa activa en `EmpresaContext`. Revisa consumidores de ambos lados antes de cambiar rutas, DTO o formatos de error.
- Actualiza la documentación pertinente cuando cambien la arquitectura, los contratos REST o las reglas de negocio.
- No introduzcas cambios de esquema incidentalmente. Documenta impacto, compatibilidad y plan de migración cuando una tarea requiera cambios de persistencia.

## Seguridad multiempresa

- Obtén el identificador de empresa del principal autenticado. No confíes en la empresa, rol o identidad suministrados desde la interfaz para autorizar una acción.
- Aplica autorización por rol en la API y comprueba pertenencia y asignación para cada recurso y referencia relacionada. El filtrado u ocultamiento de controles en React no sustituye la autorización del servidor.
- Mantén `SUPER_ADMIN` separado de los roles de planta. Conserva las comprobaciones de vigencia de usuario y empresa. Limita los datos públicos del pasaporte QR a su DTO.
- No debilites la autenticación o el aislamiento multiempresa para facilitar desarrollo o depuración.

## Reglas de negocio que deben preservarse

- Cada empresa tiene un único ADMINISTRADOR, su jefe de planta. Conserva las restricciones de creación y gestión. Los escenarios concurrentes representan solicitudes del mismo jefe, sus sesiones o interacciones entre roles autorizados.

- Las misiones de mantenimiento se asignan a técnicos activos de la empresa y requieren máquina y fecha de inicio. El vencimiento cuenta cinco días de lunes a viernes a partir del día siguiente. Los festivos que caen de lunes a viernes se cuentan como cualquier otro día laborable. El inicio anticipado se rechaza según la fecha de Bogotá.
- Solo los operarios crean reportes. Los problemas de maquinaria requieren asignación vigente y las novedades informativas admiten omitir la máquina. La conversión a mantenimiento debe bloquear el reporte y liberar solo la máquina, conservando y registrando el horario. El jefe asigna técnicos y revisa informes. El inventario es exclusivo del jefe. La ficha privada requiere una máquina de la misma empresa vinculada a la programación actual del operario o a una orden propia. Solo la persona asignada actualiza su orden y las transiciones se validan en el dominio.
- La programación de operarios y la agenda de mantenimiento son flujos distintos. Conserva la validación de solapamiento por máquina y días, los cruces de medianoche y la protección transaccional contra guardados concurrentes.
- Conserva la trazabilidad de órdenes e informes. El borrado de máquinas con órdenes, preventivos u horarios vinculados se rechaza. La API de preventivos recurrentes sigue existiendo aunque la interfaz principal use misiones.

## Identidad visual

- Reutiliza los tokens de `src/styles/variables.css` y estilos compartidos. La base es oscura, con halos y acentos morados, tipografía Inter e iconos Lucide. Usa los SVG oficiales de `public/brand` mediante `BrandLogo` para representar la marca. Reserva los colores semánticos para estados y acompáñalos con texto.
- Contempla estados de carga, error, éxito y vacío en las interfaces, según corresponda.
- Mantén contraste, etiquetas de campos, foco visible, navegación por teclado, adaptación móvil y preferencia de movimiento reducido. Revisa el panel correspondiente al rol cuando cambies navegación o dashboards.

## Comandos y verificación

| Desde | Comando | Uso |
|---|---|---|
| `maq360-backend` | `.\mvnw.cmd spring-boot:run` | Arranque local en Windows |
| `maq360-backend` | `./mvnw spring-boot:run` | Arranque local en macOS/Linux |
| `maq360-backend` | `.\mvnw.cmd test` o `./mvnw test` | Pruebas backend con configuración aislada |
| `maq360-frontend` | `npm run dev`, `npm run lint`, `npm run build` | Desarrollo, análisis y compilación |

- Antes de arrancar Spring o ejecutar la prueba de contexto, confirma que el destino es una base de desarrollo o pruebas autorizada. La configuración actual permite que Hibernate actualice el esquema.
- Verifica según el alcance. Si cambia un permiso, comprueba roles permitidos y denegados y el acceso entre dos empresas. Si cambian órdenes u horarios, considera transiciones, casos límite y concurrencia.
- Al finalizar, informa los archivos modificados, las decisiones tomadas, las pruebas ejecutadas y sus resultados, y los riesgos o comprobaciones pendientes. No presentes inspección estática como ejecución de pruebas.

### Ciclo técnico de mantenimiento

- El único informe se guarda como borrador solo en EN_PROGRESO. Enviar exige resultado explícito COMPLETO o INCOMPLETO, con explicación de pendientes si es incompleto. EN_REVISION impide editar. La devolución conserva informe, materiales, plazo e historial de revisiones.
- Aprobar el informe no reactiva maquinaria. El regreso a OPERATIVA requiere al jefe y ausencia de intervenciones abiertas; cada mantenimiento aprobado incompleto bloquea la reactivación hasta una continuación vinculada aprobada completa; una orden independiente o una cancelación no lo resuelve. No generar órdenes ni reasignar operarios automáticamente.
- Mantén el bloqueo de orden → persona → máquina del ciclo técnico y comprueba la versión del informe en cada acción. No uses el contrato legado para eludir el resultado o la revisión. No arranques MAQ-008.4 contra Supabase antes de su migración específica autorizada y un respaldo actual recuperable.
