## Quick start
### Quick Start with the CLI

Scaffold a new YAF project in seconds:
```bash
npx yaf new my-app
cd my-app
npm install
npm run dev
```

#### Generating Schematics (yaf g)

Generate components (with `.spec.ts`), services, feature modules, Redux stores, pipes, or route guards from your project root—YAF automatically imports and registers them into your nearest `*.module.ts`:
```bash
yaf g component shared/modal       # Creates .ts, .html, .scss, .spec.ts & adds to declarations
yaf g service core/auth            # Creates @Injectable() service & adds to providers
yaf g store tasks/tasks            # Creates Redux Store & adds to providers
yaf g module admin                 # Creates a feature @Module() with forChild()
yaf g pipe shared/truncate         # Creates a custom @Pipe()
yaf g guard core/auth              # Creates a route guard
yaf check                          # Validates & typechecks all component templates
```

Pass `--dry-run` to `yaf new` or `yaf g` to preview files without writing to disk.

### Manual Installation & Setup

#### 1. Configure tsconfig.json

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

#### 2. Configure vite.config.ts (with Dev Proxy)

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
        target: 'https://your-api-domain.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  },
  test: yafTestConfig()
});
```