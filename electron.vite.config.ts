import { resolve } from 'node:path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      outDir: 'out/main',
      lib: {
        entry: resolve(__dirname, 'electron/main/index.ts')
      }
    },
    resolve: {
      alias: {
        '@shared': resolve(__dirname, 'src/shared')
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      outDir: 'out/preload',
      lib: {
        entry: resolve(__dirname, 'electron/preload/index.ts')
      }
    },
    resolve: {
      alias: {
        '@shared': resolve(__dirname, 'src/shared')
      }
    }
  },
  renderer: {
    root: resolve(__dirname, 'src'),
    build: {
      outDir: 'out/renderer',
      target: 'chrome120',
      cssCodeSplit: true,
      reportCompressedSize: false,
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        input: resolve(__dirname, 'src/index.html'),
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined
            if (id.includes('pdfjs-dist')) return 'vendor-pdfjs'
            if (id.includes('pdf-lib')) return 'vendor-pdflib'
            if (id.includes('@tiptap') || id.includes('prosemirror')) return 'vendor-tiptap'
            if (id.includes('framer-motion')) return 'vendor-framer'
            if (id.includes('lucide-react')) return 'vendor-icons'
            if (id.includes('@radix-ui')) return 'vendor-radix'
            if (id.includes('react-dom') || id.includes('scheduler')) return 'vendor-react'
            if (
              id.includes('/react/') ||
              id.includes('\\react\\') ||
              id.endsWith('/react/index.js')
            ) {
              return 'vendor-react'
            }
            if (id.includes('zustand') || id.includes('use-sync-external-store')) {
              return 'vendor-state'
            }
            if (id.includes('perfect-freehand')) return 'vendor-freehand'
            return undefined
          }
        }
      }
    },
    plugins: [react()],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
        '@shared': resolve(__dirname, 'src/shared')
      }
    },
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true
    }
  }
})
