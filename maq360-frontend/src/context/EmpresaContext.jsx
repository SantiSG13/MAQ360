import { createContext, useContext } from 'react';
import { useAuth } from './AuthContext';

const EmpresaContext = createContext(null);

export function EmpresaProvider({ children }) {
  const { empresa } = useAuth();
  const value = { empresaId: empresa?.id ?? null, empresaActual: empresa };
  return <EmpresaContext.Provider value={value}>{children}</EmpresaContext.Provider>;
}

export function useEmpresa() {
  const context = useContext(EmpresaContext);
  if (!context) throw new Error('useEmpresa debe usarse dentro de un EmpresaProvider');
  return context;
}
