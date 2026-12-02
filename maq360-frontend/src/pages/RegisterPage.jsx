import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Cpu, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import './PlatformAdmin.css';

export default function RegisterPage() {
  const { usuario, registrarEmpresa } = useAuth();
  const navigate = useNavigate();

  const [modo, setModo] = useState('jefe'); // 'jefe' | 'empleado'
  const [formJefe, setFormJefe] = useState({
    nombreEmpresa: '',
    nit: '',
    telefono: '',
    direccion: '',
    nombreAdministrador: '',
    email: '',
    password: '',
  });
  const [formEmpleado, setFormEmpleado] = useState({
    nitEmpresa: '',
    rol: 'OPERARIO',
    nombreCompleto: '',
    email: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [exitoEmpleado, setExitoEmpleado] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) {
    return <Navigate to={usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/maquinas'} replace />;
  }

  const cambiarModo = (nuevoModo) => {
    setModo(nuevoModo);
    setError('');
    setExitoEmpleado('');
  };

  const cambiarJefe = (event) => {
    setFormJefe({ ...formJefe, [event.target.name]: event.target.value });
  };

  const cambiarEmpleado = (event) => {
    setFormEmpleado({ ...formEmpleado, [event.target.name]: event.target.value });
  };

  const enviarJefe = async (event) => {
    event.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const data = await registrarEmpresa(formJefe);
      navigate(data.usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/maquinas', { replace: true });
    } catch (e) {
      setError(e.message || 'No fue posible completar el registro de la empresa.');
    } finally {
      setEnviando(false);
    }
  };

  const enviarEmpleado = async (event) => {
    event.preventDefault();
    setError('');
    setExitoEmpleado('');
    setEnviando(true);
    try {
      await authService.registrarEmpleado(formEmpleado);
      setExitoEmpleado('Solicitud enviada. El jefe de tu empresa debe activar tu cuenta para que puedas ingresar.');
      setFormEmpleado({
        nitEmpresa: '',
        rol: 'OPERARIO',
        nombreCompleto: '',
        email: '',
        password: '',
      });
    } catch (e) {
      setError(e.message || 'No fue posible enviar tu solicitud de registro.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="platform-page platform-login">
      <div className="platform-card platform-register__form">
        <Link className="platform-back" to="/">
          <ArrowLeft size={16} /> Volver al inicio
        </Link>

        <span className="platform-eyebrow">
          <Cpu size={16} /> MAQ360
        </span>

        <h1>Crear cuenta</h1>
        <p>Elige cómo deseas registrarte en la plataforma.</p>

        {/* Selector de los 2 paneles */}
        <div
          role="tablist"
          aria-label="Tipo de registro"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.5rem',
            margin: '1rem 0 1.25rem',
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={modo === 'jefe'}
            onClick={() => cambiarModo('jefe')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              padding: '0.65rem 0.75rem',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              backgroundColor: modo === 'jefe' ? 'var(--color-accent)' : 'var(--color-primary-dark)',
              color: modo === 'jefe' ? 'var(--color-primary-dark)' : 'var(--color-gray)',
              border: '1px solid rgba(148, 163, 184, 0.2)',
            }}
          >
            <Building2 size={16} />
            <span>Soy Jefe (Empresa)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={modo === 'empleado'}
            onClick={() => cambiarModo('empleado')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              padding: '0.65rem 0.75rem',
              borderRadius: '0.5rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              backgroundColor: modo === 'empleado' ? 'var(--color-accent)' : 'var(--color-primary-dark)',
              color: modo === 'empleado' ? 'var(--color-primary-dark)' : 'var(--color-gray)',
              border: '1px solid rgba(148, 163, 184, 0.2)',
            }}
          >
            <Wrench size={16} />
            <span>Operario / Técnico</span>
          </button>
        </div>

        {/* Panel 1: Jefe (Nueva Empresa) */}
        {modo === 'jefe' ? (
          <form onSubmit={enviarJefe}>
            <div className="platform-register__grid">
              <label>
                Nombre de la empresa
                <input
                  name="nombreEmpresa"
                  autoComplete="organization"
                  maxLength="150"
                  required
                  value={formJefe.nombreEmpresa}
                  onChange={cambiarJefe}
                />
              </label>
              <label>
                NIT
                <input
                  name="nit"
                  autoComplete="off"
                  maxLength="50"
                  required
                  value={formJefe.nit}
                  onChange={cambiarJefe}
                />
              </label>
              <label>
                Teléfono <span>(opcional)</span>
                <input
                  name="telefono"
                  type="tel"
                  autoComplete="tel"
                  maxLength="30"
                  value={formJefe.telefono}
                  onChange={cambiarJefe}
                />
              </label>
              <label>
                Dirección <span>(opcional)</span>
                <input
                  name="direccion"
                  autoComplete="street-address"
                  maxLength="200"
                  value={formJefe.direccion}
                  onChange={cambiarJefe}
                />
              </label>
              <label>
                Tu nombre
                <input
                  name="nombreAdministrador"
                  autoComplete="name"
                  maxLength="120"
                  required
                  value={formJefe.nombreAdministrador}
                  onChange={cambiarJefe}
                />
              </label>
              <label>
                Correo electrónico
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength="150"
                  required
                  value={formJefe.email}
                  onChange={cambiarJefe}
                />
              </label>
              <label className="platform-register__full">
                Contraseña
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength="8"
                  required
                  value={formJefe.password}
                  onChange={cambiarJefe}
                />
                <small>Usa al menos 8 caracteres.</small>
              </label>
            </div>

            {error && (
              <p className="platform-error" role="alert">
                {error}
              </p>
            )}

            <button className="platform-button" type="submit" disabled={enviando}>
              {enviando ? 'Creando cuenta…' : 'Crear cuenta de empresa'}
            </button>
          </form>
        ) : (
          /* Panel 2: Operario / Técnico (Unirse a empresa existente) */
          <form onSubmit={enviarEmpleado}>
            <div className="platform-register__grid">
              <label>
                NIT de tu empresa
                <input
                  name="nitEmpresa"
                  autoComplete="off"
                  maxLength="50"
                  placeholder="Ej: 900123456-1"
                  required
                  value={formEmpleado.nitEmpresa}
                  onChange={cambiarEmpleado}
                />
              </label>
              <label>
                Tu rol en planta
                <select
                  name="rol"
                  value={formEmpleado.rol}
                  onChange={cambiarEmpleado}
                  style={{
                    backgroundColor: 'var(--color-primary-dark)',
                    color: 'var(--color-white)',
                    border: '1px solid rgba(148, 163, 184, 0.22)',
                    borderRadius: '0.5rem',
                    padding: '0.65rem 0.85rem',
                  }}
                >
                  <option value="OPERARIO">Operario (trabajo en máquina)</option>
                  <option value="TECNICO">Técnico (mantenimiento)</option>
                </select>
              </label>
              <label>
                Nombre completo
                <input
                  name="nombreCompleto"
                  autoComplete="name"
                  maxLength="120"
                  required
                  value={formEmpleado.nombreCompleto}
                  onChange={cambiarEmpleado}
                />
              </label>
              <label>
                Correo electrónico
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength="150"
                  required
                  value={formEmpleado.email}
                  onChange={cambiarEmpleado}
                />
              </label>
              <label className="platform-register__full">
                Contraseña
                <input
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength="8"
                  required
                  value={formEmpleado.password}
                  onChange={cambiarEmpleado}
                />
                <small>Usa al menos 8 caracteres. Tu jefe activará tu cuenta.</small>
              </label>
            </div>

            {error && (
              <p className="platform-error" role="alert">
                {error}
              </p>
            )}

            {exitoEmpleado && (
              <p
                role="status"
                style={{
                  backgroundColor: 'rgba(34, 197, 94, 0.14)',
                  border: '1px solid rgba(34, 197, 94, 0.35)',
                  color: '#4ade80',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  marginBottom: '1rem',
                }}
              >
                {exitoEmpleado}
              </p>
            )}

            <button className="platform-button" type="submit" disabled={enviando}>
              {enviando ? 'Enviando solicitud…' : 'Solicitar acceso'}
            </button>
          </form>
        )}

        <p className="platform-auth-switch">
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
        </p>
      </div>
    </main>
  );
}
