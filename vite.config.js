import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // gita.html: stessa app, ma con titolo e anteprima social della gita (link /gita/<id>)
      input: { main: 'index.html', gita: 'gita.html' },
    },
  },
})
