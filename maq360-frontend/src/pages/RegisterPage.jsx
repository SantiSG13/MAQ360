import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Cpu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './PlatformAdmin.css';

export default function RegisterPage() {
  const { usuario, registrarEmpresa } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ nombreEmpresa: '', nit: '', telefono: '', direccion: '', nombreAdministrador: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  if (usuario) return <Navigate to={usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/maquinas'} replace />;

  const cambiar = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const enviar = async (event) => {
    event.preventDefault(); setError(''); setEnviando(true);
    try { const data = await registrarEmpresa(form); navigate(data.usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/maquinas', { replace: true }); }
    catch (e) { setError(e.message || 'No fue posible completar el registro.'); }
    finally { setEnviando(false); }
  };

  return <main className="platform-page platform-login"><form className="platform-card platform-register__form" onSubmit={enviar}>
    <Link className="platform-back" to="/"><ArrowLeft size={16} /> Volver al inicio</Link>
    <span className="platform-eyebrow"><Cpu size={16} /> MAQ360</span><h1>Registra tu empresa</h1><p>Crea tu espacio de trabajo y empieza a organizar tus equipos.</p>
    <div className="platform-register__grid">
      <label>Nombre de la empresa<input name="nombreEmpresa" autoComplete="organization" maxLength="150" required value={form.nombreEmpresa} onChange={cambiar} /></label>
      <label>NIT<input name="nit" autoComplete="off" maxLength="50" required value={form.nit} onChange={cambiar} /></label>
      <label>Teléfono <span>(opcional)</span><input name="telefono" type="tel" autoComplete="tel" maxLength="30" value={form.telefono} onChange={cambiar} /></label>
      <label>Dirección <span>(opcional)</span><input name="direccion" autoComplete="street-address" maxLength="200" value={form.direccion} onChange={cambiar} /></label>
      <label>Tu nombre<input name="nombreAdministrador" autoComplete="name" maxLength="120" required value={form.nombreAdministrador} onChange={cambiar} /></label>
      <label>Correo electrónico<input name="email" type="email" autoComplete="email" maxLength="150" required value={form.email} onChange={cambiar} /></label>
      <label className="platform-register__full">Contraseña<input name="password" type="password" autoComplete="new-password" minLength="8" required value={form.password} onChange={cambiar} /><small>Usa al menos 8 caracteres.</small></label>
    </div>
    {error && <p className="platform-error" role="alert">{error}</p>}
    <button className="platform-button" type="submit" disabled={enviando}>{enviando ? 'Creando cuenta…' : 'Crear cuenta de empresa'}</button>
    <p className="platform-auth-switch">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
  </form></main>;
}
