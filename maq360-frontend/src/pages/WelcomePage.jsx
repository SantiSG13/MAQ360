/*
  WelcomePage.jsx
  ===============
  Pantalla inicial de bienvenida de MAQ360 dentro del MainLayout.
  Incluye un acceso directo al módulo de Maquinaria.
*/

import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import './WelcomePage.css';

function WelcomePage() {
  return (
    <section className="welcome">
      <span className="welcome__badge">En desarrollo</span>

      <h1 className="welcome__title">
        Bienvenido a <span className="welcome__title--accent">MAQ360</span>
      </h1>

      <p className="welcome__description">
        Sistema de gestión y seguimiento de mantenimiento de maquinaria industrial.
      </p>

      <div className="welcome__actions">
        <Link to="/maquinas" className="welcome__cta">
          <span>Ir a Maquinaria</span>
          <ArrowRight size={18} />
        </Link>

        <div className="welcome__status">
          <span className="welcome__status-dot"></span>
          Sistema funcionando correctamente
        </div>
      </div>
    </section>
  );
}

export default WelcomePage;
