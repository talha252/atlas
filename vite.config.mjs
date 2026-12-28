import { defineConfig } from 'vite'

// The full atlas and four small apps share src/ and content/. Each has its own page.
export default defineConfig({
  build: {
    rollupOptions: {
      input: { index: 'index.html', oku: 'oku/index.html', ogren: 'ogren/index.html', muze: 'muze/index.html', cevir: 'cevir/index.html' },
    },
  },
})
