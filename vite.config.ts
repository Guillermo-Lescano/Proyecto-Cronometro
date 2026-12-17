import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { brand } from './src/config/brand'

// Sin "base": Netlify sirve el sitio desde la raíz del dominio
// (https://tu-sitio.netlify.app/), a diferencia de GitHub Pages,
// que lo serviría en /<nombre-del-repo>/. Si en algún momento se
// vuelve a deployar en GitHub Pages, acá es donde hay que agregar
// base: '/<nombre-del-repo>/' otra vez (y actualizar start_url y
// scope del manifest más abajo).

// Reemplaza en index.html los __TOKENS__ con los datos de brand.ts, para
// que el color de fondo (y el nombre) salgan de un único lugar.
function brandHtml(): Plugin {
  return {
    name: 'brand-html',
    transformIndexHtml(html) {
      return html
        .replaceAll('__BRAND_NAME__', brand.name)
        .replaceAll('__BG_LIGHT__', brand.colors.light.background)
        .replaceAll('__BG_DARK__', brand.colors.dark.background)
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    brandHtml(),
    VitePWA({
      // 'autoUpdate': cuando hay una versión nueva del build, el
      // service worker se actualiza solo en segundo plano (sin
      // preguntar), y la toma la próxima vez que se abre la app.
      registerType: 'autoUpdate',
      // Deja correr el service worker también en `npm run dev`,
      // para poder probar el modo offline sin tener que buildear.
      devOptions: { enabled: true },

      // Mismo manifest que la versión vanilla (nombre, colores,
      // ícono), para que se instale igual en el celular. Los colores
      // y el ícono se actualizan en el paso 4 del rediseño.
      manifest: {
        name: 'Crono Natación',
        short_name: 'Crono',
        description: 'Cronómetro por andarivel para postas americanas de natación',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },

      // Cachea los assets del build para que la app abra offline una
      // vez instalada. Incluye la fuente Inter (solo los subsets latin:
      // alcanzan para español; los demás idiomas de la fuente no se
      // descargan ni se cachean si nunca se usan).
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,ico}', '**/*latin*.woff2'],
        // Si en algún momento agregamos llamadas a una API (por
        // ejemplo, el futuro backend en FastAPI), acá se suman
        // reglas de runtimeCaching para esas rutas — hoy no hace
        // falta porque todo el estado vive en localStorage.
      },
    }),
  ],
})