import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Publicado junto com a pasta "projetos": https://institutoidv.org/geptec/aprovae/
// O site pronto vai para a pasta site/ (versionada), que o .htaccess serve.
// A API em PHP fica em aprovae/api/. No `npm run dev`, /api vai para um PHP local:
//   php -S 127.0.0.1:8765 -t ..   (rodado na pasta aprovae; usa o segredos.php da pasta projetos)
export default defineConfig(({ command }) => ({
  base: command === 'build' ? (process.env.VITE_BASE ?? '/geptec/aprovae/') : '/',
  build: { outDir: 'site', emptyOutDir: true },
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api/': {
        target: process.env.APROVAE_API ?? 'http://127.0.0.1:8765',
        rewrite: (p) => `/aprovae${p}`,
      },
    },
  },
}))
