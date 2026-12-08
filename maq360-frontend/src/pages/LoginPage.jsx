import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import * as motion from 'motion/react-m';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

export default function LoginPage() {
  const { usuario, iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/inicio'} replace />;

  const enviar = async (event) => {
    event.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const data = await iniciarSesion(email, password);
      navigate(data.usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/inicio', { replace: true });
    } catch (e) {
      setError(e.message || 'No fue posible iniciar sesión.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="auth-panel">
        <div className="auth-panel__inner">
          <BrandLogo className="auth-panel__brand" />
          <div className="auth-panel__top">
            <Link className="auth-panel__back" to="/"><ArrowLeft size={15} /> Volver al sitio</Link>
            <span className="auth-panel__context"><i /> ACCESO DE USUARIO</span>
          </div>

          <div>
            <span className="auth-form__eyebrow">PORTAL DE OPERACIONES</span>
            <h1 tabIndex={-1} className="auth-form__title">Qué bueno tenerte<br />de vuelta.</h1>
            <p className="auth-form__intro">Ingresa para consultar el estado de tus equipos y continuar con tu operación.</p>

            <form className="auth-form" onSubmit={enviar}>
              <label className="auth-field">
                <span>Correo electrónico</span>
                <input type="email" autoComplete="username" placeholder="nombre@empresa.com" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="auth-field">
                <span>Contraseña</span>
                <div className="auth-password">
                  <input type={mostrarPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Ingresa tu contraseña" required value={password} onChange={(e) => setPassword(e.target.value)} />
                  <button className="auth-password__toggle" type="button" onClick={() => setMostrarPassword((value) => !value)} aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>{mostrarPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </div>
              </label>
              <AnimatePresence mode="wait">
                {error && <motion.p className="auth-form__error" role="alert" initial={{ opacity: 0, height: 0, y: -5 }} animate={{ opacity: 1, height: 'auto', y: 0 }} exit={{ opacity: 0, height: 0, y: -5 }} transition={{ duration: 0.2 }}>{error}</motion.p>}
              </AnimatePresence>
              <motion.button className="auth-form__submit" type="submit" disabled={enviando} whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }}>
                {enviando ? <><span className="auth-form__spinner" /> Verificando acceso…</> : <><LockKeyhole size={16} /> Entrar al sistema <ArrowRight size={16} /></>}
              </motion.button>
            </form>
            <p className="auth-form__switch">¿Tu empresa aún no está en MAQ360? <Link to="/registro">Crear acceso <ArrowRight size={13} /></Link></p>
          </div>
        </div>
        <footer className="auth-panel__footnote"><span>SESIÓN PROTEGIDA</span><span>MAQ360 · ACCESO SEGURO</span></footer>
    </section>
  );
}
