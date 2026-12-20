import { defineConfig } from 'vitest/config';
import { YafPlugin, yafTestConfig } from 'yaf/vite';

export default defineConfig({
  plugins: [YafPlugin({ typecheck: true })],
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
  test: yafTestConfig()
});