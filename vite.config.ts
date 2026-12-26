import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => {
  const isSingleFile = mode === 'singlefile'

  return {
    plugins: isSingleFile ? [react(), tailwindcss(), viteSingleFile()] : [react(), tailwindcss()],
    build: isSingleFile
      ? {
          assetsInlineLimit: 100_000_000,
          cssCodeSplit: false,
        }
      : {
          rollupOptions: {
            output: {
              manualChunks(id) {
                if (!id.includes('node_modules')) return undefined
                if (id.includes('/three/') || id.includes('/three-stdlib/') || id.includes('/@react-three/')) {
                  return 'vendor-three'
                }
                if (id.includes('/mathjs/')) return 'vendor-mathjs'
                if (id.includes('/katex/')) return 'vendor-katex'
                if (id.includes('/mafs/')) return 'vendor-mafs'
                return undefined
              },
            },
          },
          chunkSizeWarningLimit: 900,
        },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  }
})
