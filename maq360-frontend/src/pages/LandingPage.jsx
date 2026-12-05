import { Link } from 'react-router-dom';
import { useReducedMotion } from 'motion/react';
import * as motion from 'motion/react-m';
import { ArrowDown, ArrowRight, Check, Cpu, QrCode, ShieldCheck, Wrench } from 'lucide-react';
import './LandingPage.css';

const features = [
  { icon: Cpu, title: 'Inventario de maquinaria', text: 'Centraliza datos, ubicación, estado y criticidad de tus equipos en un solo lugar.' },
  { icon: Wrench, title: 'Mantenimiento organizado', text: 'Consulta la información de cada activo y facilita el seguimiento de su operación.' },
  { icon: QrCode, title: 'Pasaporte digital', text: 'Accede a la ficha de una máquina desde planta con su código QR.' },
];

export default function LandingPage() {
  const reduceMotion = useReducedMotion();
  return (
    <main className="landing">
      <motion.header className="landing-nav" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: 'easeOut' }}>
        <Link className="landing-brand" to="/" aria-label="MAQ360 inicio"><span className="landing-brand__mark"><Cpu size={21} /></span>MAQ<span>360</span></Link>
        <nav className="landing-nav__links" aria-label="Navegación principal">
          <a href="#funciones">Funciones</a>
          <a href="#como-funciona">Cómo funciona</a>
        </nav>
        <div className="landing-nav__actions">
          <Link className="landing-login" to="/login">Iniciar sesión</Link>
          <Link className="landing-register" to="/registro">Registrarse <ArrowRight size={16} /></Link>
        </div>
      </motion.header>

      <section className="landing-hero">
        <motion.div className="landing-hero__copy" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.12 } } }}>
          <span className="landing-kicker"><span /> Gestión industrial, más clara</span>
          <motion.h1 variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }}>Tu maquinaria,<br />bajo control <em>360°.</em></motion.h1>
          <motion.p variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}>MAQ360 reúne el inventario y la información clave de tus equipos para que tu empresa pueda cuidar sus activos y mantener la operación en marcha.</motion.p>
          <motion.div className="landing-hero__actions" variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}>
            <Link className="landing-primary" to="/registro">Registra tu empresa <ArrowRight size={18} /></Link>
            <a className="landing-secondary" href="#funciones">Conoce la plataforma <ArrowDown size={16} /></a>
          </motion.div>
          <motion.div className="landing-proof" variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }}><ShieldCheck size={17} /><span>Información centralizada</span><i /> <span>Acceso por roles</span></motion.div>
        </motion.div>

        <motion.div className="landing-visual" aria-label="Vista ilustrativa del panel de maquinaria MAQ360" initial={{ opacity: 0, scale: 0.96, x: 16 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}>
          <div className="landing-orbit landing-orbit--one" /><div className="landing-orbit landing-orbit--two" />
          <div className="landing-panel">
            <div className="landing-panel__top"><div className="landing-panel__brand"><Cpu size={16} /> MAQ360</div><span className="landing-panel__period">RESUMEN GENERAL <span>•</span></span></div>
            <div className="landing-panel__heading"><div><small>ACTIVOS INDUSTRIALES</small><strong>Tu operación, en un vistazo</strong></div><span className="landing-live"><i /> EN LÍNEA</span></div>
            <div className="landing-metrics">
              <div><span>Maquinaria</span><strong>124</strong><small>Activos registrados</small></div>
              <div><span>Operativas</span><strong>96<span className="landing-metric-up"> +4</span></strong><small><b>En funcionamiento</b></small></div>
            </div>
            <div className="landing-panel__chart"><div className="landing-chart__label"><span>ESTADO DE EQUIPOS</span><span>ÚLTIMOS 7 DÍAS</span></div><div className="landing-chart__bars">{[46,68,55,82,61,92,73,100,70,86,58,79,96,67,88,59,75,94,65,83].map((height, i) => <motion.i key={i} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.45, delay: 0.5 + i * 0.025 }} style={{ '--bar-height': `${height}%`, transformOrigin: 'bottom' }} />)}</div><div className="landing-chart__days"><span>LUN</span><span>MAR</span><span>MIÉ</span><span>JUE</span><span>VIE</span><span>SÁB</span><span>DOM</span></div></div>
            <div className="landing-panel__footer"><span><i className="dot-green" /> Operativa <b>96</b></span><span><i className="dot-amber" /> Mantenimiento <b>18</b></span><span><i className="dot-red" /> Fuera de servicio <b>10</b></span></div>
          </div>
          <motion.div className="landing-float landing-float--qr" animate={reduceMotion ? { y: 0 } : { y: [0, -5, 0] }} transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}><span><QrCode size={18} /></span><div><b>Ficha digital</b><small>Disponible con QR</small></div><Check size={16} /></motion.div>
          <motion.div className="landing-float landing-float--status" animate={reduceMotion ? { y: 0 } : { y: [0, 5, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}><i /><div><b>Estado actualizado</b><small>Información centralizada</small></div></motion.div>
          <span className="landing-visual__caption">UNA VISIÓN COMPLETA DE TUS ACTIVOS</span>
        </motion.div>
      </section>

      <section className="landing-features" id="funciones">
        <div className="landing-section-heading"><span className="landing-kicker">Una plataforma para tu operación</span><h2>Todo lo esencial de tus equipos,<br />en un solo lugar.</h2><p>Organiza la información industrial para tomar decisiones con mayor contexto.</p></div>
        <div className="landing-feature-grid">{features.map(({ icon: Icon, title, text }, i) => <motion.article className="landing-feature" key={title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.48, delay: 0.3 + i * 0.1 }} whileHover={{ y: -4, borderColor: 'var(--color-accent-border)' }}><span className="landing-feature__icon"><Icon size={21} /></span><span className="landing-feature__number">0{i + 1}</span><h3>{title}</h3><p>{text}</p><a href="#como-funciona" aria-label={`Conocer ${title}`}><ArrowRight size={17} /></a></motion.article>)}</div>
      </section>

      <motion.section className="landing-bottom" id="como-funciona" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.5 }}><div><span className="landing-kicker">Empieza hoy</span><h2>Conoce mejor cada máquina.</h2><p>Crea la cuenta de tu empresa y reúne los datos de tus equipos en MAQ360.</p></div><Link className="landing-primary" to="/registro">Crear cuenta <ArrowRight size={18} /></Link></motion.section>
      <footer className="landing-footer"><Link className="landing-brand" to="/"><span className="landing-brand__mark"><Cpu size={18} /></span>MAQ<span>360</span></Link><span>Gestión y seguimiento de maquinaria industrial.</span><small>© 2026 MAQ360</small></footer>
    </main>
  );
}
