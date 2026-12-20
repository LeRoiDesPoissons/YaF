## Quick start
### Quick Start with the CLI

Scaffold a new YAF project in seconds:
```bash
npx yaf new my-app
cd my-app
npm install
npm run dev
```

#### Project & Diagnostic Commands

```bash
yaf dev                            # Start the Vite dev server
yaf build                          # Build the app for production
yaf test                           # Run Vitest unit tests (--watch for watch mode)
yaf check [--watch]                # Validate & typecheck all component templates
yaf doctor                         # Verify tsconfig.json, vite.config.ts, and environment
yaf routes                         # Print resolved routes from *.module.ts files
yaf --version                      # Print CLI version
```

#### Generating Schematics (yaf g)

Generate components (with `.spec.ts`), services, feature modules, Redux stores, pipes, route guards, resolvers, HTTP interceptors, or DI tokens from your project root—YAF automatically imports and registers components, services, and stores into your nearest `*.module.ts`:
```bash
yaf g component shared/modal       # Creates .ts, .html, .scss, .spec.ts & adds to declarations
yaf g service core/auth            # Creates @Injectable() service & adds to providers
yaf g store tasks/tasks            # Creates Redux Store & adds to providers
yaf g module admin                 # Creates a feature @Module() with forChild()
yaf g pipe shared/truncate         # Creates a custom @Pipe()
yaf g guard core/auth              # Creates a route guard
yaf g resolver tasks/task          # Creates a route data resolver
yaf g interceptor core/auth        # Creates an HTTP request interceptor
yaf g token core/api-url           # Creates a typed InjectionToken
```

Flags: `--dry-run` (preview without writing), `--skip-tests` (omit `.spec.ts` on component), `--flat` (no subfolder on component).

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