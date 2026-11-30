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

### Frontend
```bash
cd maq360-frontend
npm install
npm run dev
```
El frontend se ejecuta en `http://localhost:5173`.
