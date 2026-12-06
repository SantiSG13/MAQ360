/*
  PasaporteDigitalPage.jsx
  ========================
  Vista pública de Pasaporte Digital al escanear el código QR de una máquina.
  Se renderiza fuera de MainLayout para ofrecer una experiencia limpia en móviles
  sin exponer el panel administrativo ni identificadores internos.
*/

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Cpu, ShieldCheck } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { maquinaService } from '../services/maquinaService';
import './PasaporteDigitalPage.css';

function PasaporteDigitalPage() {
  const { usuario } = useAuth();
  const { qrId } = useParams();
  const [pasaporte, setPasaporte] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let activo = true;
    const cargarPasaporte = async () => {
      setCargando(true);
      setError(null);
      try {
        const data = await maquinaService.obtenerPasaportePorQR(qrId);
        if (activo) setPasaporte(data);
      } catch (err) {
        if (activo) setError(err.message || 'Pasaporte digital no encontrado.');
      } finally {
        if (activo) setCargando(false);
      }
    };

    cargarPasaporte();
    return () => {
      activo = false;
    };
  }, [qrId]);

  if (cargando) {
    return (
      <main className="passport-shell">
        <div className="passport-card" style={{ textAlign: 'center', color: 'var(--color-gray)' }}>
          Consultando pasaporte digital...
        </div>
      </main>
    );
  }

  if (error || !pasaporte) {
    return (
      <main className="passport-shell">
        <div className="passport-card" style={{ textAlign: 'center' }}>
          <h1 className="passport-title" style={{ fontSize: '1.35rem' }}>
            Pasaporte no disponible
          </h1>
          <p style={{ color: 'var(--color-danger-light)', margin: '0.75rem 0 1.25rem', fontSize: '0.9rem' }}>
            {error || 'No se encontró ninguna máquina asociada a este código QR.'}
          </p>
          <Link to="/" className="btn btn--secondary">
            Ir a MAQ360
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="passport-shell">
      <article className="passport-card">
        <header className="passport-header">
          <div className="passport-brand">
            <Cpu size={20} style={{ color: 'var(--color-accent)' }} />
            <span>
              MAQ<span className="passport-brand__accent">360</span>
            </span>
          </div>
          <span className="passport-tag">Pasaporte Digital</span>
        </header>

        <h1 className="passport-title">{pasaporte.nombre}</h1>
        <div className="passport-code">Código: {pasaporte.codigoInterno}</div>

        <div className="detail-badges">
          <StatusBadge value={pasaporte.estadoOperativo} />
          <StatusBadge value={pasaporte.criticidad} />
        </div>

        <div className="passport-grid">
          <div>
            <div className="detail-item__label">Marca</div>
            <div className="detail-item__value">{pasaporte.marca}</div>
          </div>

          <div>
            <div className="detail-item__label">Modelo</div>
            <div className="detail-item__value">{pasaporte.modelo}</div>
          </div>

          <div>
            <div className="detail-item__label">Número de Serie</div>
            <div className="detail-item__value">{pasaporte.numeroSerie || 'No registrado'}</div>
          </div>

          <div>
            <div className="detail-item__label">Año de Fabricación</div>
            <div className="detail-item__value">{pasaporte.anioFabricacion}</div>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <div className="detail-item__label">Ubicación en Planta</div>
            <div className="detail-item__value">{pasaporte.ubicacion}</div>
          </div>
        </div>

        <div className="detail-description">
          <div className="detail-item__label">Descripción Técnica</div>
          <p className="detail-description__text">
            {pasaporte.descripcion || 'Sin observaciones técnicas registradas.'}
          </p>
        </div>

        <footer className="passport-footer">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <ShieldCheck size={15} style={{ color: 'var(--color-accent)' }} />
            Ficha verificada por MAQ360
          </span>
          <Link to={usuario?.rol === 'ADMINISTRADOR' ? '/maquinas' : '/'}>{usuario ? 'Ir a mi panel' : 'Ir al inicio'}</Link>
        </footer>
      </article>
    </main>
  );
}

export default PasaporteDigitalPage;
