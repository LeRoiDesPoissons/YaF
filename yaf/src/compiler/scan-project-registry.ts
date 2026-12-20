import fs from 'fs';
import path from 'path';
import { ProjectRegistry } from './types';

// Scans src/ for @Component selectors and @Module declarations
export function scanProjectRegistry(srcRoot: string): ProjectRegistry {
  const selectorToComponent = new Map<string, string>();
  const declaredComponents = new Set<string>();

  function walkDir(dir: string) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== 'dist') {
        walkDir(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
        const content = fs.readFileSync(fullPath, 'utf-8');

        // Match @Component({ selector: '...' }) export class FooComponent
        const compMatch = content.match(
          /@Component\s*\(\s*\{[\s\S]*?selector\s*:\s*['"`]([^'"`]+)['"`][\s\S]*?\}\s*\)\s*export\s+class\s+(\w+)/
        );
        if (compMatch) {
          selectorToComponent.set(compMatch[1], compMatch[2]);
        }

        // Match @Module({ declarations: [CompA, CompB], ... })
        const modMatch = content.match(/@Module\s*\(\s*\{([\s\S]*?)\}\s*\)\s*export\s+class\s+\w+/);
        if (modMatch) {
          const declMatch = modMatch[1].match(/declarations\s*:\s*\[([\s\S]*?)\]/);
          if (declMatch) {
            declMatch[1]
              .split(',')
              .map(s => s.trim())
              .filter(Boolean)
              .forEach(cls => declaredComponents.add(cls));
          }
        }
      }
    }
  }

  walkDir(srcRoot);
  return { selectorToComponent, declaredComponents };
}
