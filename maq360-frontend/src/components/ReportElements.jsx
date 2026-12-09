import './ReportElements.css';
import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export function ReportReference({ value, label = 'Referencia' }) {
  const [message, setMessage] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage('Identificador copiado');
    } catch {
      setMessage('Puedes consultar el identificador completo en el texto desplegable.');
    }
  }

  return <span className="report-reference">
    <button type="button" title={value} aria-label={`Copiar ${label.toLowerCase()} completa`} onClick={copy}>
      <span>{value.slice(0, 8)}</span>{message === 'Identificador copiado' ? <Check size={12} /> : <Copy size={12} />}
    </button>
    <details><summary aria-label={`Mostrar ${label.toLowerCase()} completa`}>ID</summary><code>{value}</code></details>
    <span className="report-sr-only" role="status">{message}</span>
  </span>;
}

export function ReportLoading({ label = 'Cargando reportes' }) {
  return <div className="report-loading" role="status" aria-label={label}>
    {[0, 1, 2].map((key) => <div className="report-skeleton" key={key} aria-hidden="true">
      <i /><div><span /><span /><span /></div>
    </div>)}
    <span className="report-sr-only">{label}…</span>
  </div>;
}
