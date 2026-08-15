import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Config is a function so we can read .env files here too — `base` and
// `sourcemap` are build-level settings that import.meta.env can't reach.
export default defineConfig(({ mode }) => {
  // Third arg '' loads every var, not just VITE_-prefixed ones.
  const env = loadEnv(mode, process.cwd(), '')

  // Vite requires base to start and end with '/'. Normalising here means
  // VITE_BASE_PATH=/pos, /pos/ and pos/ all behave the same, instead of
  // producing a silently broken build with 404ing asset URLs.
  const rawBase = (env.VITE_BASE_PATH || '/').trim()
  const base = rawBase === '/' ? '/' : `/${rawBase.replace(/^\/+|\/+$/g, '')}/`

  return {
    base,
    plugins: [react(), tailwindcss()],

    server: {
      port: Number(env.VITE_DEV_PORT) || 5173,
      // Optional: set VITE_DEV_PROXY=http://localhost:5000 to route /api
      // through Vite and sidestep CORS entirely while developing.
      proxy: env.VITE_DEV_PROXY
        ? { '/api': { target: env.VITE_DEV_PROXY, changeOrigin: true } }
        : undefined,
    },

    preview: {
      port: Number(env.VITE_PREVIEW_PORT) || 4173,
    },

    build: {
      outDir: 'dist',
      // Sourcemaps expose readable source to anyone who opens devtools, so
      // they're opt-in via VITE_SOURCEMAP rather than on by default.
      sourcemap: env.VITE_SOURCEMAP === 'true',
      // cPanel serves these straight from disk; a slightly larger chunk is
      // cheaper than many round trips on a shared host.
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          // Split rarely-changing vendor code so a redeploy of app code
          // doesn't bust the whole cache for returning users.
          // Vite 8 runs Rolldown, which only accepts the function form here.
          manualChunks(id) {
            if (!id.includes('node_modules')) return
            if (/[\\/]node_modules[\\/](recharts|d3-|victory-)/.test(id)) return 'charts'
            if (/[\\/]node_modules[\\/](framer-motion)/.test(id)) return 'motion'
            return 'vendor'
          },
        },
      },
    },
  }
})
