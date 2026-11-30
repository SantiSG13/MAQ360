/*
  WelcomePage.jsx
  ===============
  Página de bienvenida de MAQ360.
  
  Esta es una pantalla temporal que nos permite verificar que:
  1. React funciona correctamente.
  2. Los estilos globales se aplican bien.
  3. La identidad visual (colores, tipografía) se ve como esperamos.
  
  Será reemplazada por el dashboard cuando lleguemos a esa etapa.
*/

import './WelcomePage.css';

function WelcomePage() {
  return (
    <main className="welcome">
      {/* Badge superior */}
      <span className="welcome__badge">
        En desarrollo
      </span>

      {/* Título principal */}
      <h1 className="welcome__title">
        Bienvenido a <span className="welcome__title--accent">MAQ360</span>
      </h1>

      {/* Descripción */}
      <p className="welcome__description">
        Sistema de gestión y seguimiento de mantenimiento 
        de maquinaria industrial.
      </p>

      {/* Indicador de estado */}
      <div className="welcome__status">
        <span className="welcome__status-dot"></span>
        Sistema funcionando correctamente
      </div>
    </main>
  );
}

export default WelcomePage;
