import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { maquinaService } from '../services/maquinaService';
import { ordenTrabajoService } from '../services/ordenTrabajoService';
import { programacionOperadorService } from '../services/programacionOperadorService';
import TechnicianDashboard from '../components/TechnicianDashboard';
import OperatorDashboard from '../components/OperatorDashboard';

export default function EmployeeDashboardPage() {
  const { usuario } = useAuth();
  const [maquinas, setMaquinas] = useState([]);
  const [maquinasConsultadas, setMaquinasConsultadas] = useState(null);
  const [ordenes, setOrdenes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [horario, setHorario] = useState(null);
  const [horarioCargando, setHorarioCargando] = useState(true);
  const [horarioError, setHorarioError] = useState('');
  const esOperario = usuario?.rol === 'OPERARIO';
  const esTecnico = usuario?.rol === 'TECNICO';
  const claveMaquinas = [...new Set([horario?.maquinaId, ...ordenes.map(orden=>orden.maquinaId)].filter(Boolean))].sort().join(',');

  useEffect(() => {
    let activo = true;
    ordenTrabajoService.listar().then((data) => { if (activo) setOrdenes(data); })
      .catch((e) => { if (activo) setError(e.message || 'No se pudo consultar el trabajo asignado.'); })
      .finally(() => { if (activo) setLoading(false); });
    return () => { activo = false; };
  }, []);

  useEffect(() => {
    if (!esOperario) { setHorarioCargando(false); return undefined; }
    let activo = true;
    programacionOperadorService.obtenerMiHorario()
      .then((data) => { if (activo) setHorario(data); })
      .catch((e) => { if (activo) { setHorario(null); setHorarioError(e.message || 'No se pudo consultar tu programación.'); } })
      .finally(() => { if (activo) setHorarioCargando(false); });
    return () => { activo = false; };
  }, [esOperario]);

  useEffect(() => {
    let vigente = true;
    maquinaService.consultarRelacionadas([horario?.maquinaId, ...ordenes.map((orden) => orden.maquinaId)])
      .then((datos) => { if (vigente) { setMaquinas(datos); setMaquinasConsultadas(claveMaquinas); } });
    return () => { vigente = false; };
  }, [horario, ordenes, claveMaquinas]);

  if (esTecnico) return <TechnicianDashboard usuario={usuario} ordenes={ordenes} maquinas={maquinas} loading={loading} error={error}/>;

  return <OperatorDashboard usuario={usuario} horario={horario} horarioCargando={horarioCargando} horarioError={horarioError} maquinas={maquinas} maquinasCargando={maquinasConsultadas !== claveMaquinas}/>;
}
