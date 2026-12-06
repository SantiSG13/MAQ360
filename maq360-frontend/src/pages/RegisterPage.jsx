import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import * as motion from 'motion/react-m';
import { ArrowLeft, ArrowRight, Building2, Check, Cpu, HardHat } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import AuthShowcase from '../components/AuthShowcase';
import BrandLogo from '../components/BrandLogo';
import './AuthPages.css';

const emptyCompanyForm = { nombreEmpresa: '', nit: '', telefono: '', direccion: '', nombreAdministrador: '', email: '', password: '' };
const emptyEmployeeForm = { nitEmpresa: '', nombreCompleto: '', email: '', password: '', rol: 'OPERARIO' };
const panelMotion = { initial: { opacity: 0, y: 10, filter: 'blur(4px)' }, animate: { opacity: 1, y: 0, filter: 'blur(0px)' }, exit: { opacity: 0, y: -8, filter: 'blur(3px)' }, transition: { duration: 0.24, ease: 'easeOut' } };

export default function RegisterPage() {
  const { usuario, registrarEmpresa } = useAuth();
  const navigate = useNavigate();
  const [modo, setModo] = useState('jefe');
  const [formJefe, setFormJefe] = useState(emptyCompanyForm);
  const [formEmpleado, setFormEmpleado] = useState(emptyEmployeeForm);
  const [error, setError] = useState('');
  const [exitoEmpleado, setExitoEmpleado] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/inicio'} replace />;

  const cambiarModo = (nuevoModo) => { setModo(nuevoModo); setError(''); setExitoEmpleado(''); };
  const cambiarJefe = (event) => setFormJefe((form) => ({ ...form, [event.target.name]: event.target.value }));
  const cambiarEmpleado = (event) => setFormEmpleado((form) => ({ ...form, [event.target.name]: event.target.value }));

  const enviarJefe = async (event) => {
    event.preventDefault(); setError(''); setEnviando(true);
    try {
      const data = await registrarEmpresa(formJefe);
      navigate(data.usuario.rol === 'SUPER_ADMIN' ? '/super-admin' : '/inicio', { replace: true });
    } catch (e) { setError(e.message || 'No fue posible completar el registro de la empresa.'); }
    finally { setEnviando(false); }
  };

  const enviarEmpleado = async (event) => {
    event.preventDefault(); setError(''); setExitoEmpleado(''); setEnviando(true);
    try {
      await authService.registrarEmpleado(formEmpleado);
      setExitoEmpleado('Solicitud enviada. El jefe de tu empresa debe activar tu cuenta para que puedas ingresar.');
      setFormEmpleado(emptyEmployeeForm);
    } catch (e) { setError(e.message || 'No fue posible enviar tu solicitud de registro.'); }
    finally { setEnviando(false); }
  };

  return (
    <main className="auth-layout auth-layout--register">
      <AuthShowcase mode="register" />
      <motion.section className="auth-panel auth-panel--register" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
        <div className="auth-panel__inner">
          <BrandLogo className="auth-panel__brand" />
          <div className="auth-panel__top">
            <Link className="auth-panel__back" to="/"><ArrowLeft size={15} /> Volver al sitio</Link>
            <span className="auth-panel__context"><i /> NUEVO ACCESO</span>
          </div>
          <span className="auth-form__eyebrow">UN ESPACIO PARA CADA EQUIPO</span>
          <h1 className="auth-form__title">Comienza por<br />tu lugar en planta.</h1>
          <p className="auth-form__intro">Selecciona tu tipo de cuenta. Cada perfil ingresa solo la información que necesita.</p>

          <div className="auth-tabs" role="tablist" aria-label="Tipo de registro">
            <motion.button className={`auth-tab ${modo === 'jefe' ? 'is-active' : ''}`} role="tab" aria-selected={modo === 'jefe'} type="button" onClick={() => cambiarModo('jefe')} whileTap={{ scale: 0.98 }}>
              {modo === 'jefe' && <motion.span className="auth-tab__indicator" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}
              <Building2 size={17} /> Soy jefe
            </motion.button>
            <motion.button className={`auth-tab ${modo === 'empleado' ? 'is-active' : ''}`} role="tab" aria-selected={modo === 'empleado'} type="button" onClick={() => cambiarModo('empleado')} whileTap={{ scale: 0.98 }}>
              {modo === 'empleado' && <motion.span className="auth-tab__indicator" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}
              <HardHat size={17} /> Operario / técnico
            </motion.button>
          </div>

          <div className="auth-form__panel">
            <AnimatePresence mode="wait" initial={false}>
              {modo === 'jefe' ? (
                <motion.form key="jefe" onSubmit={enviarJefe} {...panelMotion} className="auth-form">
                  <div className="auth-form__grid">
                    <label className="auth-field"><span>Nombre de la empresa</span><input name="nombreEmpresa" autoComplete="organization" maxLength="150" placeholder="Ej. Industrias Andinas" required value={formJefe.nombreEmpresa} onChange={cambiarJefe} /></label>
                    <label className="auth-field"><span>NIT</span><input name="nit" autoComplete="off" maxLength="50" placeholder="900123456-1" required value={formJefe.nit} onChange={cambiarJefe} /></label>
                    <label className="auth-field"><span>Teléfono <small>OPCIONAL</small></span><input name="telefono" type="tel" autoComplete="tel" maxLength="30" placeholder="+57 300 000 0000" value={formJefe.telefono} onChange={cambiarJefe} /></label>
                    <label className="auth-field"><span>Dirección <small>OPCIONAL</small></span><input name="direccion" autoComplete="street-address" maxLength="200" placeholder="Ciudad, dirección" value={formJefe.direccion} onChange={cambiarJefe} /></label>
                    <label className="auth-field"><span>Tu nombre</span><input name="nombreAdministrador" autoComplete="name" maxLength="120" placeholder="Nombre completo" required value={formJefe.nombreAdministrador} onChange={cambiarJefe} /></label>
                    <label className="auth-field"><span>Correo de acceso</span><input name="email" type="email" autoComplete="email" maxLength="150" placeholder="nombre@empresa.com" required value={formJefe.email} onChange={cambiarJefe} /></label>
                    <label className="auth-field auth-form__full"><span>Contraseña <small>MÍNIMO 8 CARACTERES</small></span><input name="password" type="password" autoComplete="new-password" minLength="8" placeholder="Crea una contraseña segura" required value={formJefe.password} onChange={cambiarJefe} /></label>
                  </div>
                  <AnimatePresence>{error && <motion.p className="auth-form__error" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>{error}</motion.p>}</AnimatePresence>
                  <motion.button className="auth-form__submit" type="submit" disabled={enviando} whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }}>{enviando ? <><span className="auth-form__spinner" /> Creando espacio…</> : <><Cpu size={16} /> Crear espacio de empresa <ArrowRight size={16} /></>}</motion.button>
                </motion.form>
              ) : (
                <motion.form key="empleado" onSubmit={enviarEmpleado} {...panelMotion} className="auth-form">
                  <div className="auth-form__grid">
                    <label className="auth-field auth-form__full"><span>NIT de tu empresa</span><input name="nitEmpresa" autoComplete="off" maxLength="50" placeholder="El NIT que registró tu jefe" required value={formEmpleado.nitEmpresa} onChange={cambiarEmpleado} /></label>
                    <label className="auth-field"><span>Nombre completo</span><input name="nombreCompleto" autoComplete="name" maxLength="120" placeholder="Nombre y apellido" required value={formEmpleado.nombreCompleto} onChange={cambiarEmpleado} /></label>
                    <label className="auth-field"><span>Correo de acceso</span><input name="email" type="email" autoComplete="email" maxLength="150" placeholder="nombre@empresa.com" required value={formEmpleado.email} onChange={cambiarEmpleado} /></label>
                    <label className="auth-field"><span>Rol en planta</span><select name="rol" value={formEmpleado.rol} onChange={cambiarEmpleado}><option value="OPERARIO">Operario</option><option value="TECNICO">Técnico</option></select></label>
                    <label className="auth-field"><span>Contraseña</span><input name="password" type="password" autoComplete="new-password" minLength="8" placeholder="Mínimo 8 caracteres" required value={formEmpleado.password} onChange={cambiarEmpleado} /></label>
                  </div>
                  <AnimatePresence mode="wait">
                    {error && <motion.p className="auth-form__error" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>{error}</motion.p>}
                    {exitoEmpleado && <motion.p className="auth-form__success" role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}><Check size={15} /> {exitoEmpleado}</motion.p>}
                  </AnimatePresence>
                  <motion.button className="auth-form__submit" type="submit" disabled={enviando} whileHover={{ y: -2 }} whileTap={{ scale: 0.985 }}>{enviando ? <><span className="auth-form__spinner" /> Enviando solicitud…</> : <><HardHat size={16} /> Solicitar acceso a mi empresa <ArrowRight size={16} /></>}</motion.button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
          <p className="auth-form__switch">¿Ya tienes cuenta? <Link to="/login">Inicia sesión <ArrowRight size={13} /></Link></p>
        </div>
        <footer className="auth-panel__footnote"><span>ACCESO SEGURO POR ROLES</span><span>MAQ360 · ALTA DE CUENTAS</span></footer>
      </motion.section>
    </main>
  );
}
