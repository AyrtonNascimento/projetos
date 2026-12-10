import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Publicado junto com a pasta "projetos": https://institutoidv.org/geptec/aprovae/
// O site pronto vai para a pasta site/ (versionada), que o .htaccess serve.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? (process.env.VITE_BASE ?? '/geptec/aprovae/') : '/',
  build: { outDir: 'site', emptyOutDir: true },
  plugins: [react(), tailwindcss()],
}))
