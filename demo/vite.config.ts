import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import fs from 'fs'

// Use local source in dev, npm package on Vercel
const localSrc = path.resolve(__dirname, '../src/index.ts')
const localCss = path.resolve(__dirname, '../src/components/GooeyToast.css')
const localToast = path.resolve(__dirname, '../src/components/GooeyToast.tsx')
const localIcons = path.resolve(__dirname, '../src/icons/index.ts')
const useLocalSource = fs.existsSync(localSrc)

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      ...(useLocalSource
        ? {
            'goey-toast/styles.css': localCss,
            // Internal toast component, rendered standalone in the hero stage
            // and playground preview (not part of the package's public API).
            'goey-toast/internal': localToast,
            // The toast's own type icons, for the playground's type picker.
            'goey-toast/icons': localIcons,
            'goey-toast': localSrc,
          }
        : {}),
      react: path.resolve(__dirname, 'node_modules/react'),
      'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
      motion: path.resolve(__dirname, 'node_modules/motion'),
    },
  },
})
