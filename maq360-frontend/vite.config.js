import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // En Vercel, fallar antes de publicar una SPA que apunte al localhost del visitante.
  // El build y el servidor locales conservan su configuración habitual.
  if (process.env.VERCEL === '1') {
    const api = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL
    let url
    try { url = new URL(api) } catch { throw new Error('Configura VITE_API_URL en Vercel con la URL HTTPS de la API y /api/v1.') }
    if (url.protocol !== 'https:' || url.pathname !== '/api/v1' || url.search || url.hash || url.username || url.password || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
      throw new Error('VITE_API_URL debe ser un origen público HTTPS seguido de /api/v1, sin barra final, credenciales ni parámetros.')
    }
  }
  return { plugins: [react()] }
})
