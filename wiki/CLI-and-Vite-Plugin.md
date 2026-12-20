# CLI & Vite Plugin

## YAF CLI (`yaf`)

When `yaf` is installed, the `yaf` binary is available in `node_modules/.bin/yaf`.

### Project & Diagnostic Commands

| Command | Description |
| :--- | :--- |
| `yaf new <app-name>` | Scaffolds a new YAF application |
| `yaf dev` | Starts the Vite dev server |
| `yaf build` | Builds the application for production |
| `yaf test [--watch]` | Runs Vitest unit tests |
| `yaf check [--watch]` | Validates custom element tags and typechecks all component templates |
| `yaf doctor` | Verifies `src/`, `tsconfig.json`, `vite.config.ts`, and prints environment info |
| `yaf routes` | Scans `*.module.ts` files and prints the resolved route table |
| `yaf --version` | Prints the CLI version |

### Code Generation (`yaf g`)

```bash
yaf g component shared/modal       # .ts, .html, .scss, .spec.ts + auto-registers in declarations
yaf g service core/auth            # @Injectable() service + auto-registers in providers
yaf g store tasks/tasks            # Redux Store + auto-registers in providers
yaf g module admin                 # Feature @Module() with forChild()
yaf g pipe shared/truncate         # Custom @Pipe()
yaf g guard core/auth              # Route guard
yaf g resolver tasks/task          # Route data resolver
yaf g interceptor core/auth        # HTTP request interceptor
yaf g token core/api-url           # DI InjectionToken
```

Flags:
- `--dry-run` — Preview created/updated files without writing to disk
- `--skip-tests` — Omit `.spec.ts` when generating a component
- `--flat` — Generate component files directly in the target folder without a subfolder

## Vite Plugin (`YafPlugin`)

```typescript
import { YafPlugin } from 'yaf/vite';

export default defineConfig({
  plugins: [
    YafPlugin({
      typecheck: true // Set to false to skip ts-morph template typechecking during dev builds
    })
  ]
});
```

`YafPlugin` handles:
1. Babel transformation of `@Component()` and `@Injectable()` classes (injecting `static __inject` and constructor DI resolution).
2. Compiling `.html` templates into direct Shadow DOM `mount` and `update` functions.
3. Scoped `.scss`/`.css` stylesheet injection via Constructable `CSSStyleSheet` (`adoptedStyleSheets`) with `<style>` fallback.
4. Custom element tag validation with `line:column` diagnostics.
5. `ts-morph` control-flow template typechecking (`*if`/`*else`, `*for` with `index as i` and `trackBy`).
6. State-preserving Hot Module Replacement (HMR) when `.ts`, `.html`, or `.scss` files change.

## Browser Devtools (`window.__YAF__`)

When bootstrapped via `bootstrapModule()`, YAF attaches `window.__YAF__`:
- `window.__YAF__.components()` — Inspect all mounted component instances and their reactive state
- `window.__YAF__.injector` — Inspect the root `DIContainer`
- `window.__YAF__.pipes` — Inspect registered pipes
