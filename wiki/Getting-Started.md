# Getting Started

This guide covers scaffolding a new YAF app with the CLI or configuring an existing Vite + TypeScript project manually.

## Quick Start with the CLI

```bash
npx yaf new my-app
cd my-app
npm install
yaf dev
```

Verify your project configuration at any time with:

```bash
yaf doctor
```

## Manual Setup

### 1. TypeScript Configuration (`tsconfig.json`)

Enable `experimentalDecorators` and disable `useDefineForClassFields` so class fields do not overwrite `@Prop()` and `@Emit()` prototype accessors:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "strict": true,
    "experimentalDecorators": true,
    "useDefineForClassFields": false
  },
  "include": ["src"]
}
```

### 2. Vite & Vitest Configuration (`vite.config.ts`)

Register `YafPlugin()` and exclude `yaf` from `optimizeDeps` so singleton registries (`Injector`, `Router`, `pipeRegistry`) are never duplicated during dev pre-bundling:

```typescript
import { defineConfig } from 'vitest/config';
import { YafPlugin, yafTestConfig } from 'yaf/vite';

export default defineConfig({
  plugins: [YafPlugin()],
  optimizeDeps: {
    exclude: ['yaf']
  },
  server: {
    proxy: {
      '/api': {
        target: 'https://api.example.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  },
  test: yafTestConfig()
});
```

### 3. Bootstrap Entrypoint (`src/main.ts`)

```typescript
import { bootstrapModule } from 'yaf/core';
import { AppModule } from './app.module';

bootstrapModule(AppModule, 'body');
```

## Recommended Project Layout

```text
src/
├── main.ts
├── app.module.ts
├── app.component.ts
├── app.component.html
├── app.component.scss
├── core/
│   └── api.service.ts
├── shared/
│   └── ui-card/
│       ├── ui-card.component.ts
│       ├── ui-card.component.html
│       └── ui-card.component.scss
└── tasks/
    ├── tasks.module.ts
    ├── task.store.ts
    └── components/
        └── task-list/
```

Next: [[Components-and-Templates]]
