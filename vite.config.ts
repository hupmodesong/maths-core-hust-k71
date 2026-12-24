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
      : {},
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  }
})
