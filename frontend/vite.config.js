import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import themeStyles from './themeStyles.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  css: { postcss: { plugins: [themeStyles()] } },
})
