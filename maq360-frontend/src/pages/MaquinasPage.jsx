/*
  MaquinasPage.jsx
  ================
  Pantalla principal del módulo de Maquinaria.
  - Lista todas las máquinas de la empresa seleccionada.
  - Permite filtrar por texto y por estado operativo.
  - Permite cambiar rápidamente el estado operativo (PATCH).
*/

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Eye, Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { useEmpresa } from '../context/EmpresaContext';
import { useMaquinas } from '../hooks/useMaquinas';
import { useAuth } from '../context/AuthContext';
import { maquinaService } from '../services/maquinaService';
import './MaquinasPage.css';

function MaquinasPage() {
  const { empresaActual } = useEmpresa();
  const { usuario } = useAuth();
  const esJefe = usuario?.rol === 'ADMINISTRADOR';
  const { maquinas, loading, error, recargar, cambiarEstado } = useMaquinas();

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('TODOS');
  const [actualizandoId, setActualizandoId] = useState(null);
  const [errorAccion, setErrorAccion] = useState(null);
  const [eliminandoId, setEliminandoId] = useState(null);
  const [maquinaPorEliminar, setMaquinaPorEliminar] = useState(null);

  useEffect(() => {
    if (!maquinaPorEliminar || eliminandoId) return undefined;
    const cerrarConEscape = (event) => {
      if (event.key === 'Escape') setMaquinaPorEliminar(null);
    };
    window.addEventListener('keydown', cerrarConEscape);
    return () => window.removeEventListener('keydown', cerrarConEscape);
  }, [maquinaPorEliminar, eliminandoId]);

  const maquinasFiltradas = maquinas.filter((maquina) => {
    const texto = busqueda.toLowerCase().trim();
    const coincideTexto =
      !texto ||
      maquina.codigoInterno.toLowerCase().includes(texto) ||
      maquina.nombre.toLowerCase().includes(texto) ||
      maquina.marca.toLowerCase().includes(texto) ||
      maquina.ubicacion.toLowerCase().includes(texto);

    const coincideEstado =
      filtroEstado === 'TODOS' || maquina.estadoOperativo === filtroEstado;

    return coincideTexto && coincideEstado;
  });

  const manejarCambioEstado = async (maquinaId, nuevoEstado) => {
    setActualizandoId(maquinaId);
    setErrorAccion(null);
    try {
      await cambiarEstado(maquinaId, nuevoEstado);
    } catch (err) {
      setErrorAccion(err.message || 'No se pudo actualizar el estado.');
    } finally {
      setActualizandoId(null);
    }
  };

  const manejarEliminar = async () => {
    if (!maquinaPorEliminar) return;
    const maquina = maquinaPorEliminar;
    setErrorAccion(null);
    setEliminandoId(maquina.id);
    try {
      await maquinaService.eliminar(maquina.id);
      await recargar();
      setMaquinaPorEliminar(null);
    } catch (err) {
      setErrorAccion(err.message || 'No se pudo eliminar la máquina.');
    } finally {
      setEliminandoId(null);
    }
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Maquinaria Industrial</h1>
          <p className="page-header__subtitle">
            Activos registrados en <strong>{empresaActual.nombre}</strong>
          </p>
        </div>

        {esJefe && <Link to="/maquinas/nueva" className="btn btn--primary">
          <Plus size={18} />
          <span>Nueva Máquina</span>
        </Link>}
      </div>

      {/* Filtros de búsqueda */}
      <div className="filters-bar">
        <div className="search-box">
          <Search size={17} className="search-box__icon" />
          <input
            type="text"
            className="search-box__input"
            placeholder="Buscar por código, nombre, marca o ubicación..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        <select
          className="filter-select"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
          aria-label="Filtrar por estado operativo"
        >
          <option value="TODOS">Todos los estados</option>
          <option value="OPERATIVA">Operativa</option>
          <option value="EN_ESPERA_MANTENIMIENTO">En espera de mantenimiento</option>
            <option value="EN_MANTENIMIENTO">En mantenimiento</option>
          <option value="FUERA_DE_SERVICIO">Fuera de servicio</option>
        </select>
      </div>

      {errorAccion && (
        <div className="state-card state-card--error" style={{ marginBottom: '1rem', padding: '0.85rem' }}>
          {errorAccion}
        </div>
      )}

      {loading ? (
        <div className="state-card">Cargando maquinaria...</div>
      ) : error ? (
        <div className="state-card state-card--error">
          <p>{error}</p>
          <div className="state-card__actions">
            <button type="button" className="btn btn--secondary" onClick={recargar}>
              <RefreshCw size={16} />
              <span>Reintentar</span>
            </button>
          </div>
        </div>
      ) : maquinasFiltradas.length === 0 ? (
        <div className="state-card">
          <p>
            {maquinas.length === 0
              ? 'No hay máquinas registradas para esta empresa todavía.'
              : 'Ninguna máquina coincide con los filtros de búsqueda.'}
          </p>
        </div>
      ) : (
        <div className="table-card">
          <table className="machines-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Máquina</th>
                <th>Ubicación</th>
                <th>Criticidad</th>
                {esJefe && <th>Estado Actual</th>}
                {esJefe && <th>Cambiar Estado</th>}
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {maquinasFiltradas.map((maquina) => (
                <tr key={maquina.id}>
                  <td>
                    <span className="machine-code">{maquina.codigoInterno}</span>
                  </td>
                  <td>
                    <div className="machine-name">{maquina.nombre}</div>
                    <div className="machine-sub">
                      {maquina.marca} · {maquina.modelo} ({maquina.anioFabricacion})
                    </div>
                  </td>
                  <td>{maquina.ubicacion}</td>
                  <td>
                    <StatusBadge value={maquina.criticidad} />
                  </td>
                  {esJefe && <td>
                    <StatusBadge value={maquina.estadoOperativo} />
                  </td>}
                  {esJefe && <td>
                    <select
                      className="status-select"
                      value={maquina.estadoOperativo}
                      disabled={actualizandoId === maquina.id}
                      onChange={(e) => manejarCambioEstado(maquina.id, e.target.value)}
                      aria-label={`Cambiar estado de ${maquina.nombre}`}
                    >
                      <option value="EN_ESPERA_MANTENIMIENTO" disabled>En espera de mantenimiento</option>
                      <option value="OPERATIVA">Operativa</option>
                      <option value="EN_MANTENIMIENTO">En mantenimiento</option>
                      <option value="FUERA_DE_SERVICIO">Fuera de servicio</option>
                    </select>
                  </td>}
                  <td>
                    <div className="table-actions">
                      {(esJefe || usuario?.rol === 'TECNICO' || usuario?.rol === 'OPERARIO') && <Link
                        to={`/maquinas/${maquina.id}`}
                        className="icon-btn"
                        title="Ver detalle"
                        aria-label={`Ver detalles de ${maquina.nombre}`}
                      >
                        <Eye size={16} />
                      </Link>}
                      {esJefe && <Link
                        to={`/maquinas/${maquina.id}/editar`}
                        className="icon-btn"
                        title="Editar máquina"
                      >
                        <Pencil size={16} />
                      </Link>}
                      {esJefe && <button type="button" className="icon-btn icon-btn--danger" title="Eliminar máquina"
                        aria-label={`Eliminar máquina ${maquina.nombre}`} disabled={eliminandoId === maquina.id}
                        onClick={() => setMaquinaPorEliminar(maquina)}>
                        <Trash2 size={16} />
                      </button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {maquinaPorEliminar && (
        <div className="machine-delete-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !eliminandoId) setMaquinaPorEliminar(null);
        }}>
          <section className="machine-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-machine-title" aria-describedby="delete-machine-description">
            <div className="machine-delete-dialog__top">
              <div className="machine-delete-dialog__icon"><AlertTriangle size={23} /></div>
              <button type="button" className="machine-delete-dialog__close" aria-label="Cerrar" disabled={Boolean(eliminandoId)} onClick={() => setMaquinaPorEliminar(null)}><X size={19} /></button>
            </div>
            <p className="machine-delete-dialog__eyebrow">ACCIÓN PERMANENTE</p>
            <h2 id="delete-machine-title">¿Eliminar esta máquina?</h2>
            <p id="delete-machine-description" className="machine-delete-dialog__description">
              Vas a eliminar <strong>{maquinaPorEliminar.nombre}</strong> ({maquinaPorEliminar.codigoInterno}). Solo se puede borrar si no tiene órdenes, mantenimientos preventivos ni horarios asociados.
            </p>
            <div className="machine-delete-dialog__notice">El registro se quitará del inventario de tu empresa.</div>
            <div className="machine-delete-dialog__actions">
              <button type="button" className="btn btn--secondary" disabled={Boolean(eliminandoId)} onClick={() => setMaquinaPorEliminar(null)}>Cancelar</button>
              <button type="button" className="machine-delete-dialog__confirm" disabled={Boolean(eliminandoId)} onClick={manejarEliminar}>
                <Trash2 size={16} />{eliminandoId ? 'Eliminando…' : 'Eliminar máquina'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

export default MaquinasPage;
