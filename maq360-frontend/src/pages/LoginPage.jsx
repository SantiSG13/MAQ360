import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './PlatformAdmin.css';

export default function LoginPage() {
  const { usuario, iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/'} replace />;

  const enviar = async (event) => {
    event.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const data = await iniciarSesion(email, password);
      navigate(data.usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/', { replace: true });
    } catch (e) {
      setError(e.message || 'No fue posible iniciar sesión.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="platform-page platform-login">
      <form className="platform-card platform-login__form" onSubmit={enviar}>
        <Link className="platform-back" to="/">
          <ArrowLeft size={16} /> Volver al inicio
        </Link>
        <span className="platform-eyebrow">MAQ360</span>
        <h1>Iniciar sesión</h1>
        <p>Ingresa con la cuenta que te fue asignada.</p>
        <label>Correo electrónico<input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p className="platform-error" role="alert">{error}</p>}
        <button className="platform-button" type="submit" disabled={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
        <p className="platform-auth-switch">¿Aún no tienes cuenta? <Link to="/registro">Registra tu empresa</Link></p>
      </form>
    </main>
  );
}
