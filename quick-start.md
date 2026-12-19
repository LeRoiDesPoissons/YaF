## 1. Configure tsconfig.json

Enable experimental decorators and disable useDefineForClassFields so class properties work cleanly with @Input() and @Output() accessors:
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

## 2. Configure vite.config.ts

Add YafPLugin() to your Vite configuration:
```typescript
import { defineConfig } from 'vite';
import { YafPLugin } from 'yaf/vite';

export default defineConfig({
  plugins: [YafPLugin()],
  optimizeDeps: {
    exclude: ['yaf']
  }
});
```