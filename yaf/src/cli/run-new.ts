import fs from 'fs';
import path from 'path';

const colors = {
  cyan: (s: string) => `\x1b[36m${s}\x1b[0m`,
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`
};

function writeFile(filePath: string, content: string, dryRun: boolean) {
  const rel = path.relative(process.cwd(), filePath);
  if (dryRun) {
    console.log(`  ${colors.yellow('DRY-RUN CREATE')} ${rel}`);
    return;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content.trimStart(), 'utf-8');
  console.log(`  ${colors.green('CREATE')} ${rel}`);
}

export function runNew(appName?: string, dryRun = false) {
  if (!appName) {
    console.error(`\nUsage: ${colors.cyan('yaf new <app-name> [--dry-run]')}\n`);
    process.exit(1);
  }

  const root = path.resolve(process.cwd(), appName);
  console.log(`\n${colors.bold(colors.cyan('YAF CLI'))} — Creating ${appName}\n`);

  writeFile(
    path.join(root, 'package.json'),
    `{
  "name": "${appName}",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest run",
    "check": "yaf check"
  },
  "dependencies": {
    "@leroidespoissons/yaf": "^0.1.0"
  },
  "devDependencies": {
    "happy-dom": "^21.0.4",
    "sass": "^1.72.0",
    "typescript": "^5.4.0",
    "vite": "^6.0.0",
    "vitest": "^5.1.2"
  }
}\n`,
    dryRun
  );

  writeFile(
    path.join(root, 'tsconfig.json'),
    `{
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
}\n`,
    dryRun
  );

  writeFile(
    path.join(root, 'vite.config.ts'),
    `import { defineConfig } from 'vitest/config';
import { YafPlugin, yafTestConfig } from '@leroidespoissons/yaf/vite';

export default defineConfig({
  plugins: [YafPlugin()],
  optimizeDeps: {
    exclude: ['@leroidespoissons/yaf']
  },
  test: yafTestConfig()
});\n`,
    dryRun
  );

  writeFile(
    path.join(root, 'index.html'),
    `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${appName}</title>
  </head>
  <body>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>\n`,
    dryRun
  );

  writeFile(
    path.join(root, 'src/main.ts'),
    `import { bootstrapModule } from '@leroidespoissons/yaf/core';
import { AppModule } from './app.module';

bootstrapModule(AppModule, 'body');\n`,
    dryRun
  );

  writeFile(
    path.join(root, 'src/app.module.ts'),
    `import { Module } from '@leroidespoissons/yaf/core';
import { AppComponent } from './app.component';

@Module({
  declarations: [AppComponent],
  bootstrap: AppComponent
})
export class AppModule {}\n`,
    dryRun
  );

  writeFile(
    path.join(root, 'src/app.component.ts'),
    `import { Component } from '@leroidespoissons/yaf/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = '${appName}';
}\n`,
    dryRun
  );

  writeFile(
    path.join(root, 'src/app.component.html'),
    `<main>
  <h1>Welcome to {{ title }}</h1>
</main>\n`,
    dryRun
  );

  writeFile(
    path.join(root, 'src/app.component.scss'),
    `main {
  font-family: system-ui, sans-serif;
  padding: 2rem;
}\n`,
    dryRun
  );
}
