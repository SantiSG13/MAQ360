# MAQ360

Sistema web para la gestión y seguimiento del mantenimiento de maquinaria en pequeñas empresas industriales.

## Descripción

MAQ360 permite a las empresas industriales gestionar de manera integral el mantenimiento de su maquinaria, incluyendo:

- Registro y administración de maquinaria industrial.
- Gestión de mantenimientos preventivos.
- Reporte de fallas.
- Órdenes de trabajo.
- Intervenciones técnicas.
- Gestión de repuestos e inventario.
- Historial de cada máquina.
- Códigos QR para el pasaporte digital de cada máquina.
- Dashboard con indicadores.

## Tecnologías

### Backend
- Java 21
- Spring Boot
- Spring Data JPA
- Spring Security
- Arquitectura Hexagonal

### Frontend
- React
- Vite
- JavaScript
- CSS

### Base de datos
- PostgreSQL (Supabase)

## Estructura del proyecto

```
MAQ360/
├── maq360-backend/     # API REST con Spring Boot
├── maq360-frontend/    # Aplicación React con Vite
└── README.md
```

## Cómo ejecutar

### Backend
```bash
cd maq360-backend
./mvnw spring-boot:run        # Linux / macOS
mvnw.cmd spring-boot:run      # Windows
```
El backend se ejecuta en `http://localhost:8080`.

Antes de iniciar el backend, configura `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` y `JWT_SECRET` en el entorno. `JWT_SECRET` debe tener al menos 32 bytes. No guardes esos valores en archivos versionados.

El aprovisionamiento de `SUPER_ADMIN` está desactivado por defecto. Para una creación controlada, define temporalmente `SUPER_ADMIN_PROVISIONING_ENABLED=true`, `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL` y `SUPER_ADMIN_PASSWORD` (mínimo 12 caracteres), inicia el backend una vez y vuelve a dejar el aprovisionamiento desactivado. La contraseña se almacena con BCrypt; el login es el mismo que para las cuentas de empresa.

### Frontend
```bash
cd maq360-frontend
npm install
npm run dev
```
El frontend se ejecuta en `http://localhost:5173`.
