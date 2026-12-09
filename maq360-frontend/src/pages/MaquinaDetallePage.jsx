/*
  MaquinaDetallePage.jsx
  ======================
  Muestra la ficha técnica completa de una máquina seleccionada
  y genera su código QR de Pasaporte Digital listo para descargar e imprimir.
*/

import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ClipboardList, Download, ExternalLink, Factory, Pencil, QrCode } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { ReportReference } from '../components/ReportElements';
import '../styles/MachineryUI.css';
import StatusBadge from '../components/StatusBadge';
import { useEmpresa } from '../context/EmpresaContext';
import { useAuth } from '../context/AuthContext';
import { maquinaService } from '../services/maquinaService';
import { ordenTrabajoService } from '../services/ordenTrabajoService';
import './MaquinaDetallePage.css';

function MaquinaDetallePage() {
  const { id } = useParams();
  const { empresaId } = useEmpresa();
  const { usuario } = useAuth();
  const esJefe = usuario?.rol === 'ADMINISTRADOR';
  const qrContainerRef = useRef(null);

  const [maquina, setMaquina] = useState(null);
  const [errorHistorial, setErrorHistorial] = useState('');
  const [historial, setHistorial] = useState([]);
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
        const ordenes = await ordenTrabajoService.listar().catch(() => { if (activo) setErrorHistorial('No se pudo consultar el historial de intervenciones.'); return []; });
        if (activo) setHistorial(ordenes.filter((orden) => orden.maquinaId === id && orden.estado === 'COMPLETADA')
          .sort((a, b) => new Date(b.completedAt || b.updatedAt) - new Date(a.completedAt || a.updatedAt)));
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
            <Link to={esJefe ? "/maquinas" : usuario?.rol === "TECNICO" ? "/mis-mantenimientos" : "/inicio"} className="btn btn--secondary">
              <ArrowLeft size={16} />
              <span>Volver</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const rutaPasaporte = `/pasaporte/${maquina.identificadorPublicoQR}`;
  const urlCompletaPasaporte = `${window.location.origin}${rutaPasaporte}`;

  return <section className="machinery-page machine-detail-page">
    <header className="page-header"><div><span className="machine-detail-eyebrow"><Factory size={15}/>FICHA DEL ACTIVO</span><h1 className="page-header__title">{maquina.nombre}</h1><p className="page-header__subtitle"><span className="machine-code">{maquina.codigoInterno}</span> · {maquina.marca} {maquina.modelo}</p><div className="detail-badges"><StatusBadge value={maquina.estadoOperativo}/><StatusBadge value={maquina.criticidad}/></div></div>
      <div className="table-actions"><Link to={esJefe ? '/maquinas' : usuario?.rol === 'TECNICO' ? '/mis-mantenimientos' : '/inicio'} className="btn btn--secondary"><ArrowLeft size={16}/>Volver</Link>{esJefe && <Link to={`/maquinas/${maquina.id}/editar`} className="btn btn--primary"><Pencil size={16}/>Editar</Link>}</div>
    </header>
    <div className="machine-detail-layout">
      <div className="detail-card"><h2 className="machine-section-title">Especificaciones técnicas</h2>
        <dl className="detail-grid">{[['Marca',maquina.marca],['Modelo',maquina.modelo],['Número de serie',maquina.numeroSerie],['Año de fabricación',maquina.anioFabricacion],['Ubicación en planta',maquina.ubicacion],['Fecha de adquisición',maquina.fechaAdquisicion]].map(([label,value])=><div key={label}><dt className="detail-item__label">{label}</dt><dd className="detail-item__value">{value || 'No registrado'}</dd></div>)}</dl>
        <div className="detail-description"><h3 className="detail-item__label">Observaciones técnicas</h3><p className="detail-description__text">{maquina.descripcion || 'Sin observaciones técnicas adicionales.'}</p></div>
        <details className="machine-additional"><summary>Información adicional</summary><dl className="detail-grid"><div><dt className="detail-item__label">Identificador público QR</dt><dd className="detail-item__value detail-item__value--mono">{maquina.identificadorPublicoQR}</dd></div><div><dt className="detail-item__label">Fecha de registro</dt><dd className="detail-item__value">{maquina.createdAt ? new Date(maquina.createdAt).toLocaleString() : 'No registrada'}</dd></div><div><dt className="detail-item__label">Última actualización</dt><dd className="detail-item__value">{maquina.updatedAt ? new Date(maquina.updatedAt).toLocaleString() : 'No registrada'}</dd></div></dl></details>
      </div>
      <aside className="qr-card"><div className="qr-card__info"><h2 className="qr-card__title"><QrCode size={18}/>Pasaporte digital</h2><p className="qr-card__subtitle">Escanea el código para consultar la ficha pública del activo.</p></div>
        <div className="qr-card__canvas-box" ref={qrContainerRef}><QRCodeCanvas value={urlCompletaPasaporte} size={172} bgColor="#F4F7FA" fgColor="#101B2D" level="M" includeMargin/></div>
        <div className="qr-card__actions"><button type="button" className="btn btn--primary" onClick={descargarQR}><Download size={16}/>Descargar QR (PNG)</button><Link to={rutaPasaporte} className="btn btn--secondary"><ExternalLink size={16}/>Abrir pasaporte</Link></div>
        <details className="machine-additional"><summary>Ver enlace del pasaporte</summary><div className="qr-card__url">{urlCompletaPasaporte}</div></details>
      </aside>
    </div>
    <section className="machine-history" aria-labelledby="machine-history-title"><div className="machine-history__heading"><span><ClipboardList size={18}/></span><div><h2 id="machine-history-title">Historial de intervenciones</h2><p>Trabajos aprobados e informes registrados para este activo.</p></div></div>
      {errorHistorial ? <div className="machine-history__empty" role="alert">{errorHistorial}</div> : !historial.length ? <div className="machine-history__empty">Aún no hay intervenciones aprobadas registradas para esta máquina.</div> : <div className="machine-history__list">{historial.map(orden=><article className="machine-history__item" key={orden.id}><div className="machine-history__timeline"/><div className="machine-history__body"><div className="machine-history__top"><h3>{orden.titulo}</h3><span>{orden.tipo === 'REPORTE_FALLA' ? 'Falla atendida' : orden.tipo === 'MANTENIMIENTO' ? 'Mantenimiento' : orden.tipo}</span>{orden.seguimiento?.resultado && <span>{orden.seguimiento.resultado === 'COMPLETO' ? 'Completo' : 'Incompleto'}</span>}</div>
        <details className="machine-history__report-details"><summary>Informe técnico y materiales</summary><p className="machine-history__report">{orden.informe || orden.descripcion}</p>{orden.materialesUsados && <p className="machine-history__report"><b>Materiales usados:</b> {orden.materialesUsados}</p>}{orden.seguimiento?.pendientes && <p className="machine-history__report"><b>Actividades pendientes:</b> {orden.seguimiento.pendientes}</p>}
        </details><details className="machine-additional"><summary>Fechas y trazabilidad</summary><div className="machine-history__meta"><span>Creada: {orden.createdAt ? new Date(orden.createdAt).toLocaleString() : '—'}</span><span>Aprobada: {orden.completedAt ? new Date(orden.completedAt).toLocaleString() : '—'}</span><ReportReference value={orden.id} label="Referencia de orden"/></div>
          {orden.mantenimientoAnteriorId && <p>Intervención anterior: <ReportReference value={orden.mantenimientoAnteriorId}/></p>}{orden.seguimiento && <div className="machine-history__meta"><span>Inicio real: {orden.seguimiento.inicioReal || 'No registrado'}</span><span>Envío a revisión: {orden.seguimiento.enviadoAt || 'No registrado'}</span><span>Revisión: {orden.seguimiento.revisadoAt || 'No registrada'}</span></div>}{orden.seguimiento?.historialRevision && <p className="machine-history__report">{orden.seguimiento.historialRevision}</p>}
        </details>
      </div></article>)}</div>}
    </section>
  </section>;
}
export default MaquinaDetallePage;