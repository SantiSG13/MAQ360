/*
  App.jsx
  =======
  Componente raíz de MAQ360.
  Envuelve el sistema de rutas con los proveedores globales (EmpresaProvider).
*/

import { AuthProvider } from './context/AuthContext';
import { EmpresaProvider } from './context/EmpresaContext';
import AppRoutes from './routes/AppRoutes';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>
        <AuthProvider>
          <EmpresaProvider>
            <AppRoutes />
          </EmpresaProvider>
        </AuthProvider>
      </LazyMotion>
    </MotionConfig>
  );
}

export default App;
