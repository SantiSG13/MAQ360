/*
  main.jsx
  ========
  Punto de entrada de la aplicación React.
  
  Este archivo hace DOS cosas:
  1. Importa los estilos globales (que contienen nuestra identidad visual).
  2. Renderiza el componente raíz <App /> dentro del elemento #root del HTML.
  
  createRoot: Método de React 18+ para montar la aplicación en el DOM.
  StrictMode: Componente de desarrollo que detecta problemas potenciales.
              No afecta la producción, solo muestra advertencias en la consola.
*/

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
