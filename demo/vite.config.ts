import { defineConfig } from 'vitest/config';
import { YafPlugin } from 'yaf/vite';

export default defineConfig({
  plugins: [YafPlugin()],
  optimizeDeps: {
    exclude: ['yaf']
  },
  server: {
    proxy: {
      '/api': {
        target: ['https://', 'jsonplaceholder', '.typicode.com'].join(''),
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  },
  test: {
    environment: 'happy-dom',
    server: {
      deps: {
        inline: ['yaf']
      }
    }
  }
});