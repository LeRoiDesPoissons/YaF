import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    'core/index': 'src/core/index.ts',
    'router/index': 'src/router/index.ts',
    'store/index': 'src/store/index.ts',
    'http/index': 'src/http/index.ts',
    'forms/index': 'src/forms/index.ts',
    'testing/index': 'src/testing/index.ts',
    'compiler/vite-plugin': 'src/compiler/vite-plugin.ts'
  },
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  external: ['vite', 'typescript', 'ts-morph', '@babel/core', '@babel/parser', '@babel/traverse', '@babel/generator', '@babel/types', 'node-html-parser']
});