/*
  MaquinaFormPage.jsx
  ===================
  Formulario unificado para Registrar (POST) o Editar (PUT) una máquina.
  Si recibe un parámetro :id en la URL, carga los datos existentes para editar.
*/

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Cog, Factory, Fingerprint, Pencil, Plus, Save } from 'lucide-react';
import { useEmpresa } from '../context/EmpresaContext';
import { maquinaService } from '../services/maquinaService';
import './MaquinaFormPage.css';
import '../styles/MachineryUI.css';

const ESTADO_INICIAL = {
  codigoInterno: '',
  nombre: '',
  marca: '',
  modelo: '',
  numeroSerie: '',
  anioFabricacion: new Date().getFullYear(),
  ubicacion: '',
  fechaAdquisicion: '',
  descripcion: '',
  estadoOperativo: 'OPERATIVA',
  criticidad: 'MEDIA',
};

function MaquinaFormPage() {
  const { id } = useParams();
  const esEdicion = Boolean(id);
  const navigate = useNavigate();
  const { empresaId } = useEmpresa();

  const [form, setForm] = useState(ESTADO_INICIAL);
  const [cargando, setCargando] = useState(esEdicion);
  const [guardando, setGuardando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!esEdicion) {
      setForm(ESTADO_INICIAL);
      setCargando(false);
      return;
    }

    let activo = true;
    const cargarMaquina = async () => {
      setCargando(true);
      setErrorGeneral(null);
      try {
        const maquina = await maquinaService.obtenerPorId(id, empresaId);
        if (!activo) return;
        setForm({
          codigoInterno: maquina.codigoInterno || '',
          nombre: maquina.nombre || '',
          marca: maquina.marca || '',
          modelo: maquina.modelo || '',
          numeroSerie: maquina.numeroSerie || '',
          anioFabricacion: maquina.anioFabricacion || new Date().getFullYear(),
          ubicacion: maquina.ubicacion || '',
          fechaAdquisicion: maquina.fechaAdquisicion || '',
          descripcion: maquina.descripcion || '',
          estadoOperativo: maquina.estadoOperativo || 'OPERATIVA',
          criticidad: maquina.criticidad || 'MEDIA',
        });
      } catch (err) {
        if (activo) {
          setErrorGeneral(err.message || 'No se pudo cargar la máquina para editar.');
        }
      } finally {
        if (activo) setCargando(false);
      }
    };

    cargarMaquina();
    return () => {
      activo = false;
    };
  }, [id, esEdicion, empresaId]);

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setErrorGeneral(null);
    setFieldErrors({});

    const payload = {
      codigoInterno: form.codigoInterno,
      nombre: form.nombre,
      marca: form.marca,
      modelo: form.modelo,
      numeroSerie: form.numeroSerie.trim() === '' ? null : form.numeroSerie,
      anioFabricacion: form.anioFabricacion === '' ? null : Number(form.anioFabricacion),
      ubicacion: form.ubicacion,
      fechaAdquisicion: form.fechaAdquisicion === '' ? null : form.fechaAdquisicion,
      descripcion: form.descripcion.trim() === '' ? null : form.descripcion,
      criticidad: form.criticidad,
    };

    if (!esEdicion) {
      payload.estadoOperativo = form.estadoOperativo;
    }

    try {
      if (esEdicion) {
        await maquinaService.actualizar(id, payload, empresaId);
      } else {
        await maquinaService.registrar(payload, empresaId);
      }
      navigate('/maquinas');
    } catch (err) {
      setErrorGeneral(err.message || 'Ocurrió un error al guardar la máquina.');
      if (err.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return <div className="state-card">Cargando información de la máquina...</div>;
  }

  return (
    <section className="machinery-page machine-form-page">
      <div className="page-header">
        <div className="machine-form-heading"><span className="machine-identification__icon">{esEdicion ? <Pencil size={21}/> : <Plus size={21}/>}</span><div>
          <h1 className="page-header__title">
            {esEdicion ? 'Editar máquina' : 'Registrar máquina'}
          </h1>
          <p className="page-header__subtitle">
            {esEdicion
              ? `${form.codigoInterno} · ${form.nombre}`
              : 'Completa la ficha técnica para incorporar el equipo a MAQ360.'}
          </p>
        </div></div>

        <Link to="/maquinas" className="btn btn--secondary">
          <ArrowLeft size={16} />
          <span>Volver</span>
        </Link>
      </div>

      <form className="form-card" onSubmit={manejarEnvio} noValidate>
        {errorGeneral && <div className="form-alert" role="alert">{errorGeneral}</div>}

        <fieldset className="machine-form-section"><legend><Fingerprint size={17}/>Identificación del activo</legend><p>Información básica de la maquinaria</p><div className="form-grid">
          <div className="form-group">
            <label htmlFor="nombre" className="form-label">
              Nombre de la Máquina<span className="form-required">*</span>
            </label>
            <input
              id="nombre"
              name="nombre"
              type="text"
              className={`form-input ${fieldErrors.nombre ? 'form-input--error' : ''}`}
              placeholder="Ej: Torno Paralelo CNC"
              value={form.nombre}
              onChange={manejarCambio}
            />
            {fieldErrors.nombre && <span className="form-error">{fieldErrors.nombre}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="codigoInterno" className="form-label">
              Código Interno<span className="form-required">*</span>
            </label>
            <input
              id="codigoInterno"
              name="codigoInterno"
              type="text"
              className={`form-input ${fieldErrors.codigoInterno ? 'form-input--error' : ''}`}
              placeholder="Ej: TOR-001"
              value={form.codigoInterno}
              onChange={manejarCambio}
            />
            {fieldErrors.codigoInterno && (
              <span className="form-error">{fieldErrors.codigoInterno}</span>
            )}
          </div>

        </div></fieldset>
        <fieldset className="machine-form-section"><legend><Cog size={17}/>Información técnica</legend><p>Fabricante y características del equipo</p><div className="form-grid">
          <div className="form-group">
            <label htmlFor="marca" className="form-label">
              Marca<span className="form-required">*</span>
            </label>
            <input
              id="marca"
              name="marca"
              type="text"
              className={`form-input ${fieldErrors.marca ? 'form-input--error' : ''}`}
              placeholder="Ej: Haas"
              value={form.marca}
              onChange={manejarCambio}
            />
            {fieldErrors.marca && <span className="form-error">{fieldErrors.marca}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="modelo" className="form-label">
              Modelo<span className="form-required">*</span>
            </label>
            <input
              id="modelo"
              name="modelo"
              type="text"
              className={`form-input ${fieldErrors.modelo ? 'form-input--error' : ''}`}
              placeholder="Ej: ST-10"
              value={form.modelo}
              onChange={manejarCambio}
            />
            {fieldErrors.modelo && <span className="form-error">{fieldErrors.modelo}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="numeroSerie" className="form-label">
              Número de Serie (opcional)
            </label>
            <input
              id="numeroSerie"
              name="numeroSerie"
              type="text"
              className={`form-input ${fieldErrors.numeroSerie ? 'form-input--error' : ''}`}
              placeholder="Ej: SN-88412"
              value={form.numeroSerie}
              onChange={manejarCambio}
            />
            {fieldErrors.numeroSerie && (
              <span className="form-error">{fieldErrors.numeroSerie}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="anioFabricacion" className="form-label">
              Año de Fabricación<span className="form-required">*</span>
            </label>
            <input
              id="anioFabricacion"
              name="anioFabricacion"
              type="number"
              className={`form-input ${fieldErrors.anioFabricacion ? 'form-input--error' : ''}`}
              value={form.anioFabricacion}
              onChange={manejarCambio}
            />
            {fieldErrors.anioFabricacion && (
              <span className="form-error">{fieldErrors.anioFabricacion}</span>
            )}
          </div>

        </div></fieldset>
        <fieldset className="machine-form-section"><legend><Factory size={17}/>Información operativa</legend><p>Ubicación, adquisición y criticidad</p><div className="form-grid">
          <div className="form-group">
            <label htmlFor="ubicacion" className="form-label">
              Ubicación en Planta<span className="form-required">*</span>
            </label>
            <input
              id="ubicacion"
              name="ubicacion"
              type="text"
              className={`form-input ${fieldErrors.ubicacion ? 'form-input--error' : ''}`}
              placeholder="Ej: Nave A - Línea 2"
              value={form.ubicacion}
              onChange={manejarCambio}
            />
            {fieldErrors.ubicacion && (
              <span className="form-error">{fieldErrors.ubicacion}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="fechaAdquisicion" className="form-label">
              Fecha de Adquisición (opcional)
            </label>
            <input
              id="fechaAdquisicion"
              name="fechaAdquisicion"
              type="date"
              className="form-input"
              value={form.fechaAdquisicion}
              onChange={manejarCambio}
            />
          </div>

          <div className="form-group">
            <label htmlFor="criticidad" className="form-label">
              Criticidad
            </label>
            <select
              id="criticidad"
              name="criticidad"
              className="form-input"
              value={form.criticidad}
              onChange={manejarCambio}
            >
              <option value="BAJA">Baja</option>
              <option value="MEDIA">Media</option>
              <option value="ALTA">Alta</option>
            </select>
          </div>

          {!esEdicion && (
            <div className="form-group">
              <label htmlFor="estadoOperativo" className="form-label">
                Estado Operativo Inicial
              </label>
              <select
                id="estadoOperativo"
                name="estadoOperativo"
                className="form-input"
                value={form.estadoOperativo}
                onChange={manejarCambio}
              >
                <option value="OPERATIVA">Operativa</option>
                <option value="EN_MANTENIMIENTO">En mantenimiento</option>
                <option value="FUERA_DE_SERVICIO">Fuera de servicio</option>
              </select>
            </div>
          )}

          <div className="form-group form-group--full">
            <label htmlFor="descripcion" className="form-label">
              Descripción / Observaciones Técnicas
            </label>
            <textarea
              id="descripcion"
              name="descripcion"
              className="form-textarea"
              placeholder="Notas relevantes sobre operación, capacidad o especificaciones..."
              value={form.descripcion}
              onChange={manejarCambio}
            />
          </div>
        </div></fieldset>

        <div className="form-actions">
          <small className="machine-required-note">* Campos obligatorios</small>
          <Link to="/maquinas" className="btn btn--secondary">
            Cancelar
          </Link>
          <button type="submit" className="btn btn--primary" disabled={guardando}>
            <Save size={16} />
            <span>{guardando ? 'Guardando...' : esEdicion ? 'Guardar Cambios' : 'Registrar Máquina'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}

export default MaquinaFormPage;
