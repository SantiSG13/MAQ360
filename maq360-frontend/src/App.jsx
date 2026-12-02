/*
  App.jsx
  =======
  Componente raíz de MAQ360.
  Envuelve el sistema de rutas con los proveedores globales (EmpresaProvider).
*/

import { AuthProvider } from './context/AuthContext';
import { EmpresaProvider } from './context/EmpresaContext';
import AppRoutes from './routes/AppRoutes';

function App() {
  return (
    <AuthProvider>
      <EmpresaProvider>
        <AppRoutes />
      </EmpresaProvider>
    </AuthProvider>
  );
}

export default App;
