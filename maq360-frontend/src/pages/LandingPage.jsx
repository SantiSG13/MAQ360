import { Link } from 'react-router-dom';
import { useReducedMotion } from 'motion/react';
import * as motion from 'motion/react-m';
import { ArrowDown, ArrowRight, CalendarClock, Check, ChevronRight, Cog, Factory, MessageSquare, QrCode, ShieldCheck, UsersRound, Wrench } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import './LandingPage.css';

const features = [
  {type:'assets',icon:Factory,title:'Cada activo, en contexto.',text:'Identificación, ubicación, criticidad e historial de tu maquinaria en una ficha organizada.'},
  {type:'maintenance',icon:Wrench,title:'Del trabajo al informe.',text:'Programa una intervención, registra su ejecución y revisa el informe técnico.'},
  {type:'qr',icon:QrCode,title:'La ficha, a un escaneo.',text:'Comparte el pasaporte digital público de cada máquina mediante su código QR.'},
  {type:'shifts',icon:CalendarClock,title:'Personas y máquinas, coordinadas.',text:'Consulta turnos recurrentes, horarios y asignaciones de tus operarios.'},
  {type:'reports',icon:MessageSquare,title:'Las novedades tienen seguimiento.',text:'Recibe reportes de planta y decide si requieren una respuesta informativa o mantenimiento.'},
];

function FeatureIllustration({type}) {
  return <div className={'lp-illustration lp-illustration--'+type} aria-hidden="true">
    {type==='assets' && <><svg viewBox="0 0 280 130" fill="none"><path d="M45 105H235M65 105V40H118V105M118 55H212V105M81 40V22H104V40M118 73H212"/><rect x="138" y="34" width="53" height="21" rx="4"/><circle cx="165" cy="87" r="11"/><path d="M85 65H100M85 77H100M48 105V114M230 105V114"/></svg><span className="lp-mini-chip"><i/>Ficha del activo</span></>}
    {type==='maintenance' && <div className="lp-mini-work"><span><Wrench size={16}/>Intervención técnica</span>{['Actividad solicitada','Informe y materiales','Revisión del jefe'].map(text=><div key={text}><Check size={13}/>{text}</div>)}<small>Aprobación y reactivación separadas</small></div>}
    {type==='qr' && <div className="lp-mini-qr"><QrCode size={80} strokeWidth={1}/><span>Pasaporte digital</span><small>Información pública del activo</small></div>}
    {type==='shifts' && <div className="lp-mini-shifts"><div>{['L','M','M','J','V','S','D'].map((day,index)=><span className={index<5 ? 'is-selected' : ''} key={index}>{day}</span>)}</div><span className="lp-mini-shift"><CalendarClock size={15}/>Mañana <small>06:00 — 14:00</small></span><span className="lp-mini-shift lp-mini-shift--late">Tarde <small>14:00 — 22:00</small></span></div>}
    {type==='reports' && <div className="lp-mini-report"><span><MessageSquare size={17}/>Novedad de planta</span><div><i/><span>Reporte enviado</span></div><div><i/><span>Revisión del jefe</span></div><small>Comunicación con trazabilidad</small></div>}
  </div>;
}

function ProductPreview() {
  return <figure className="lp-preview" id="plataforma"><figcaption><span className="lp-eyebrow">ASÍ SE ORGANIZA TU PLANTA</span><h2>Lo importante, en una sola vista.</h2><p>Demostración de la interfaz · todos los datos de esta vista son ilustrativos.</p></figcaption>
    <div className="lp-product" role="img" aria-label="Demostración ilustrativa del dashboard: cinco máquinas registradas, cuatro operativas, programación de operarios y 80 por ciento de disponibilidad según sus estados registrados."><div className="lp-product-inner" aria-hidden="true">
      <aside className="lp-demo-sidebar"><BrandLogo/>{[['Inicio',Factory],['Operadores',UsersRound],['Horarios de operadores',CalendarClock],['Reportes recibidos',MessageSquare],['Maquinaria',Cog],['Mantenimientos',Wrench],['Equipo',UsersRound]].map(([name,Icon],index)=><span key={name} className={index===0 ? 'is-active' : ''}><Icon size={14}/>{name}</span>)}<small>PLANTA DE DEMOSTRACIÓN</small></aside>
      <div className="lp-demo-main"><div className="lp-demo-topbar"><span><Factory size={14}/>Centro de planta</span><small>Planta de demostración</small></div><header><h3>Buen día, equipo.</h3><p>Resumen operativo de maquinaria y mantenimiento.</p></header><div className="lp-demo-kpis">{[['Maquinaria','05'],['Operativas','04'],['Mantenimientos','01'],['Alertas','01']].map(([label,value])=><div key={label}><small>{label}</small><b>{value}</b></div>)}</div>
        <div className="lp-demo-grid"><section><h4>Programación de operarios</h4><div className="lp-demo-table"><div><b>Operario</b><b>Máquina</b><b>Horario</b></div>{[['Operario A','Prensa','06:00 – 14:00'],['Operario B','Compresor','14:00 – 22:00'],['Operario C','Torno','22:00 – 06:00']].map(row=><div key={row[0]}>{row.map(value=><span key={value}>{value}</span>)}</div>)}</div><small>Asignaciones registradas · hora de Bogotá</small></section><section className="lp-demo-availability"><h4>Disponibilidad</h4><div className="lp-demo-ring"><b>80%</b></div><span>4 de 5 operativas</span><small>Según el estado registrado</small></section></div>
      </div>
    </div></div>
  </figure>;
}

export default function LandingPage() {
  const reduceMotion=useReducedMotion();
  const entry={initial:{opacity:0,y:reduceMotion ? 0 : 16},whileInView:{opacity:1,y:0},viewport:{once:true,amount:.12},transition:{duration:reduceMotion ? 0 : .45}};
  return <main className="landing">
    <a className="lp-skip" href="#contenido">Saltar al contenido</a>
    <header className="landing-nav"><Link className="landing-brand" to="/" aria-label="MAQ360 inicio"><BrandLogo decorative/></Link><nav aria-label="Navegación principal"><a href="#funciones">Funciones</a><a href="#como-funciona">Cómo funciona</a><a href="#roles">Roles</a></nav><div className="landing-nav__actions"><Link className="landing-login" to="/login">Iniciar sesión</Link><Link className="landing-register" to="/registro">Registrarse</Link></div></header>
    <section className="landing-hero" id="contenido"><motion.div {...entry}><span className="lp-eyebrow">GESTIÓN INDUSTRIAL</span><h1>Tu operación industrial.<br/>Una visión de 360°.</h1><p>Conecta tu maquinaria, organiza el mantenimiento y coordina a tu equipo desde una sola plataforma.</p><div className="landing-hero__actions"><Link className="landing-primary" to="/registro">Registra tu empresa<ArrowRight size={16}/></Link><a className="landing-secondary" href="#plataforma">Explorar plataforma<ArrowDown size={15}/></a></div><span className="lp-hero-note"><ShieldCheck size={14}/>Información organizada. Acceso por roles.</span></motion.div></section>
    <ProductPreview/>
    <section className="lp-features" id="funciones"><header className="lp-section-heading"><span className="lp-eyebrow">CONECTA TU OPERACIÓN</span><h2>Cada máquina. Cada turno.<br/>Cada intervención.</h2><p>Una plataforma para coordinar el trabajo real de tu planta.</p></header><div className="lp-bento">{features.map(({type,icon:Icon,title,text})=><motion.article key={type} className={'lp-feature lp-feature--'+type} {...entry}><FeatureIllustration type={type}/><div className="lp-feature-copy"><span><Icon size={17}/></span><h3>{title}</h3><p>{text}</p></div></motion.article>)}</div></section>
    <section className="lp-process" id="como-funciona"><header className="lp-section-heading"><span className="lp-eyebrow">UN FLUJO CONECTADO</span><h2>De la información a la coordinación.</h2></header><ol>{[['Registra tu empresa','Crea el acceso del jefe de planta y organiza a tu equipo.'],['Incorpora tus activos','Registra las máquinas y consulta sus fichas técnicas.'],['Coordina el trabajo','Programa operarios, recibe novedades y da seguimiento a las intervenciones.']].map(([title,text],index)=><li key={title}><span>0{index+1}</span><h3>{title}</h3><p>{text}</p></li>)}</ol></section>
    <section className="lp-roles" id="roles"><header className="lp-section-heading"><span className="lp-eyebrow">CADA PERSONA, SU ESPACIO</span><h2>La planta se coordina en equipo.</h2></header><div>{[[UsersRound,'Jefe de planta','Gestión y coordinación','Organiza activos y turnos, programa mantenimientos y revisa informes.'],[Wrench,'Técnico','Ejecución y documentación','Consulta tus intervenciones, registra avances y envía el informe técnico.'],[Cog,'Operario','Programación y comunicación','Consulta tu jornada y tu máquina asignada, y comunica novedades.']].map(([Icon,title,tag,text])=><article key={title}><span className="lp-role-icon"><Icon size={23}/></span><small>{tag}</small><h3>{title}</h3><p>{text}</p></article>)}</div></section>
    <motion.section className="landing-bottom" {...entry}><span className="lp-eyebrow">TU PLANTA, CONECTADA</span><h2>El control de tu planta<br/>empieza aquí.</h2><p>Organiza tu operación industrial con MAQ360.</p><Link className="landing-primary" to="/registro">Registra tu empresa<ChevronRight size={17}/></Link></motion.section>
    <footer className="landing-footer"><Link to="/" aria-label="MAQ360 inicio"><BrandLogo/></Link><span>Gestión y seguimiento de maquinaria industrial.</span><small>© 2026 MAQ360</small></footer>
  </main>;
}