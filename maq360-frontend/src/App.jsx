/*
  App.jsx
  =======
  Componente raíz de la aplicación.
  
  Por ahora simplemente renderiza la página de bienvenida.
  Más adelante aquí configuraremos el sistema de rutas (React Router)
  para navegar entre las diferentes páginas del sistema.
*/

import WelcomePage from './pages/WelcomePage';

function App() {
  return <WelcomePage />;
}

export default App;
