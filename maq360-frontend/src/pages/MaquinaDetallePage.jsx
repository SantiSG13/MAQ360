/*
  MaquinaDetallePage.jsx
  ======================
  Muestra la ficha técnica completa de una máquina seleccionada
  y genera su código QR de Pasaporte Digital listo para descargar e imprimir.
*/

import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, ExternalLink, Pencil, QrCode } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import StatusBadge from '../components/StatusBadge';
import { useEmpresa } from '../context/EmpresaContext';
import { useAuth } from '../context/AuthContext';
import { maquinaService } from '../services/maquinaService';
import './MaquinaDetallePage.css';

function MaquinaDetallePage() {
  const { id } = useParams();
  const { empresaId } = useEmpresa();
  const { usuario } = useAuth();
  const esJefe = usuario?.rol === 'ADMINISTRADOR';
  const qrContainerRef = useRef(null);

  const [maquina, setMaquina] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let activo = true;
    const cargarDetalle = async () => {
      setCargando(true);
      setError(null);
      try {
        const data = await maquinaService.obtenerPorId(id, empresaId);
        if (activo) setMaquina(data);
      } catch (err) {
        if (activo) setError(err.message || 'No se pudo cargar la máquina.');
      } finally {
        if (activo) setCargando(false);
      }
    };

    cargarDetalle();
    return () => {
      activo = false;
    };
  }, [id, empresaId]);

  const descargarQR = () => {
    const canvas = qrContainerRef.current?.querySelector('canvas');
    if (!canvas || !maquina) return;

    const imagenUrl = canvas.toDataURL('image/png');
    const enlace = document.createElement('a');
    enlace.href = imagenUrl;
    enlace.download = `QR-${maquina.codigoInterno}.png`;
    enlace.click();
  };

  if (cargando) {
    return <div className="state-card">Cargando ficha técnica...</div>;
  }

  if (error || !maquina) {
    return (
      <section>
        <div className="state-card state-card--error">
          <p>{error || 'Máquina no encontrada.'}</p>
          <div className="state-card__actions">
            <Link to="/maquinas" className="btn btn--secondary">
              <ArrowLeft size={16} />
              <span>Volver al listado</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const rutaPasaporte = `/pasaporte/${maquina.identificadorPublicoQR}`;
  const urlCompletaPasaporte = `${window.location.origin}${rutaPasaporte}`;

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">{maquina.nombre}</h1>
          <p className="page-header__subtitle">
            Código interno: <span className="machine-code">{maquina.codigoInterno}</span>
          </p>
        </div>

        <div className="table-actions">
          <Link to="/maquinas" className="btn btn--secondary">
            <ArrowLeft size={16} />
            <span>Volver</span>
          </Link>
          {esJefe && <Link to={`/maquinas/${maquina.id}/editar`} className="btn btn--primary">
            <Pencil size={16} />
            <span>Editar</span>
          </Link>}
        </div>
      </div>

      <div className="detail-card">
        <div className="detail-badges">
          <StatusBadge value={maquina.estadoOperativo} />
          <StatusBadge value={maquina.criticidad} />
        </div>

        <div className="detail-grid">
          <div>
            <div className="detail-item__label">Marca</div>
            <div className="detail-item__value">{maquina.marca}</div>
          </div>

          <div>
            <div className="detail-item__label">Modelo</div>
            <div className="detail-item__value">{maquina.modelo}</div>
          </div>

          <div>
            <div className="detail-item__label">Número de Serie</div>
            <div className="detail-item__value">{maquina.numeroSerie || 'No registrado'}</div>
          </div>

          <div>
            <div className="detail-item__label">Año de Fabricación</div>
            <div className="detail-item__value">{maquina.anioFabricacion}</div>
          </div>

          <div>
            <div className="detail-item__label">Ubicación en Planta</div>
            <div className="detail-item__value">{maquina.ubicacion}</div>
          </div>

          <div>
            <div className="detail-item__label">Fecha de Adquisición</div>
            <div className="detail-item__value">{maquina.fechaAdquisicion || 'No registrada'}</div>
          </div>

          <div>
            <div className="detail-item__label">Identificador Público QR</div>
            <div className="detail-item__value detail-item__value--mono">
              {maquina.identificadorPublicoQR}
            </div>
          </div>

          <div>
            <div className="detail-item__label">Fecha de Registro</div>
            <div className="detail-item__value">
              {new Date(maquina.createdAt).toLocaleString()}
            </div>
          </div>

          <div>
            <div className="detail-item__label">Última Actualización</div>
            <div className="detail-item__value">
              {new Date(maquina.updatedAt).toLocaleString()}
            </div>
          </div>
        </div>

        <div className="detail-description">
          <div className="detail-item__label">Descripción / Notas Técnicas</div>
          <p className="detail-description__text">
            {maquina.descripcion || 'Sin observaciones técnicas adicionales.'}
          </p>
        </div>
      </div>

      {/* Tarjeta de Pasaporte Digital QR */}
      <div className="qr-card">
        <div className="qr-card__canvas-box" ref={qrContainerRef}>
          <QRCodeCanvas
            value={urlCompletaPasaporte}
            size={172}
            bgColor="#F4F7FA"
            fgColor="#101B2D"
            level="M"
            includeMargin
          />
        </div>

        <div className="qr-card__info">
          <h2 className="qr-card__title">
            <QrCode size={18} style={{ verticalAlign: 'text-bottom', marginRight: '0.4rem', color: 'var(--color-accent)' }} />
            Pasaporte Digital QR
          </h2>
          <p className="qr-card__subtitle">
            Imprime y pega este código QR en la máquina. Al escanearlo desde cualquier
            dispositivo, mostrará su ficha técnica pública sin exponer datos internos.
          </p>

          <div className="qr-card__url">{urlCompletaPasaporte}</div>

          <div className="qr-card__actions">
            <button type="button" className="btn btn--primary" onClick={descargarQR}>
              <Download size={16} />
              <span>Descargar QR (PNG)</span>
            </button>
            <Link to={rutaPasaporte} className="btn btn--secondary">
              <ExternalLink size={16} />
              <span>Abrir Pasaporte</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default MaquinaDetallePage;
