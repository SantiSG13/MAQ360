import { useReducedMotion } from 'motion/react';
import * as motion from 'motion/react-m';
import { Activity, ArrowUpRight, ScanLine, ShieldCheck, Waves } from 'lucide-react';
import BrandLogo from './BrandLogo';
import './AuthShowcase.css';

const lines = [
  { d: 'M40 155 H118 V114 H188', delay: 0.25 },
  { d: 'M118 155 V206 H228 V169 H300', delay: 0.5 },
  { d: 'M188 114 V72 H270 V104 H334', delay: 0.75 },
];

export default function AuthShowcase({ mode = 'login' }) {
  const reduceMotion = useReducedMotion();
  const register = mode === 'register';

  return (
    <aside className="auth-showcase">
      <div className="auth-showcase__grid" aria-hidden="true" />
      <motion.div
        className="auth-showcase__glow"
        aria-hidden="true"
        animate={reduceMotion ? { opacity: 0.38 } : { opacity: [0.38, 0.68, 0.38], scale: [1, 1.08, 1] }}
        transition={reduceMotion ? { duration: 0 } : { duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      />

      <header className="auth-showcase__header">
        <a className="auth-showcase__brand" href="/" aria-label="MAQ360 inicio">
          <BrandLogo decorative />
        </a>
        <span className="auth-showcase__index">PLATAFORMA / 01</span>
      </header>

      <div className="auth-showcase__content">
        <motion.div
          className="auth-showcase__copy"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="auth-showcase__eyebrow"><i /> CONTROL INDUSTRIAL INTELIGENTE</span>
          <h2>{register ? <>Empieza con una<br /><em>operación conectada.</em></> : <>El pulso de tu<br /><em>planta, en una vista.</em></>}</h2>
          <p>{register ? 'Un espacio único para cuidar tus activos y coordinar a cada persona de tu equipo.' : 'Conecta activos, personas e información de mantenimiento en una sola plataforma.'}</p>
        </motion.div>

        <motion.div
          className="auth-console"
          initial={{ opacity: 0, y: 24, rotateX: 7 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="auth-console__top">
            <div className="auth-console__title"><Activity size={15} /><BrandLogo variant="wordmark" className="auth-console__brand" /><span><i>/</i> LIVE MONITOR</span></div>
            <span className="auth-console__online"><i /> SISTEMA ACTIVO</span>
          </div>
          <div className="auth-console__body">
            <div className="auth-console__readout"><small>RED DE ACTIVOS</small><strong>Visibilidad <span>total</span></strong><p>Información organizada. Decisiones oportunas.</p></div>
            <div className="auth-console__diagram" aria-label="Diagrama animado de una red de activos">
              <svg viewBox="0 0 370 250" role="img" aria-hidden="true">
                <defs><linearGradient id="auth-line" x1="0" x2="1"><stop offset="0" stopColor="var(--color-accent-base)" stopOpacity=".15" /><stop offset="1" stopColor="var(--color-accent-light)" stopOpacity=".9" /></linearGradient></defs>
                {lines.map((line) => <motion.path key={line.d} d={line.d} fill="none" stroke="url(#auth-line)" strokeWidth="1.4" strokeDasharray="5 6" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 1.1, delay: line.delay, ease: 'easeInOut' }} />)}
                {[[40,155],[118,155],[188,114],[228,206],[270,72],[300,169],[334,104]].map(([cx,cy], index) => <g key={`${cx}-${cy}`}><circle cx={cx} cy={cy} r="12" fill="var(--color-accent-surface)" stroke={index === 1 || index === 4 ? 'var(--color-accent-light)' : 'var(--color-accent-border)'} strokeWidth="1.2" /><circle cx={cx} cy={cy} r="3" fill={index === 1 || index === 4 ? 'var(--color-accent-highlight)' : 'var(--color-gray)'} /><motion.circle cx={cx} cy={cy} r="17" fill="none" stroke="var(--color-accent)" strokeWidth=".8" initial={{ opacity: 0, scale: .7 }} animate={reduceMotion ? { opacity: 0, scale: 1 } : { opacity: [0, .38, 0], scale: [0.72, 1.4, 1.4] }} transition={reduceMotion ? { duration: 0 } : { duration: 2.8, delay: index * .25 + .5, repeat: Infinity, ease: 'easeOut' }} /></g>)}
              </svg>
              <span className="auth-console__map-label auth-console__map-label--one"><ScanLine size={12} /> ASSET 04</span>
              <span className="auth-console__map-label auth-console__map-label--two"><Waves size={12} /> LINE A</span>
            </div>
            <div className="auth-console__stats"><div><span>ACTIVOS</span><b>01 <small>/</small> CENTRALIZADOS</b></div><div><span>ACCESO</span><b>POR ROL <ShieldCheck size={12} /></b></div></div>
          </div>
          <div className="auth-console__footer"><span><i /> ENLACE SEGURO</span><span>LAT <b>04.71° N</b></span><ArrowUpRight size={14} /></div>
        </motion.div>

        <div className="auth-showcase__rail"><span>DISEÑADO PARA INDUSTRIA</span><span>01 — 360</span></div>
      </div>

      <footer className="auth-showcase__footer"><span>GESTIÓN DE ACTIVOS INDUSTRIALES</span><span>© MAQ360 · 2026</span></footer>
    </aside>
  );
}
