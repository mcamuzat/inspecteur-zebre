import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: '/inspecteur-zebre/', // le nom du dépôt : l'adresse sur GitHub Pages
  plugins: [react()],
})
