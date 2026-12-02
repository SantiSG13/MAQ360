/*
  useMaquinas.js
  ==============
  Custom Hook para gestionar la carga y cambio de estado de las máquinas
  de la empresa activa. Separa la lógica de estado de la presentación JSX.
*/

import { useCallback, useEffect, useState } from 'react';
import { useEmpresa } from '../context/EmpresaContext';
import { maquinaService } from '../services/maquinaService';

export function useMaquinas() {
  const { empresaId } = useEmpresa();
  const [maquinas, setMaquinas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const cargarMaquinas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await maquinaService.listar(empresaId);
      setMaquinas(data);
    } catch (err) {
      setError(err.message || 'Error al cargar las máquinas.');
      setMaquinas([]);
    } finally {
      setLoading(false);
    }
  }, [empresaId]);

  useEffect(() => {
    cargarMaquinas();
  }, [cargarMaquinas]);

  const cambiarEstado = async (maquinaId, nuevoEstado) => {
    const actualizada = await maquinaService.cambiarEstado(maquinaId, nuevoEstado, empresaId);
    setMaquinas((prev) =>
      prev.map((m) => (m.id === maquinaId ? actualizada : m))
    );
    return actualizada;
  };

  return {
    maquinas,
    loading,
    error,
    recargar: cargarMaquinas,
    cambiarEstado,
  };
}
