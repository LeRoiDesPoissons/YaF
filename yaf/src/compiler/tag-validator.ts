import fs from 'fs';
import path from 'path';
import { parseTemplateHTML, ParsedNode } from './html-parser';

const BUILTIN_TAGS = new Set(['router-outlet', 'router-link', 'slot']);

export interface ProjectRegistry {
  selectorToComponent: Map<string, string>; // 'app-todo-item' -> 'TodoItemComponent'
  declaredComponents: Set<string>;          // Set of component class names declared in any @Module
}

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

export function validateTemplateTags(
  htmlFilePath: string,
  htmlContent: string,
  registry: ProjectRegistry
): string[] {
  const errors: string[] = [];
  const nodes = parseTemplateHTML(htmlContent);

  function checkNode(node: ParsedNode) {
    if (node.type !== 'element') return;

    const tag = node.tagName;
    // Custom elements always contain a hyphen '-'
    if (tag.includes('-') && !BUILTIN_TAGS.has(tag)) {
      const compClass = registry.selectorToComponent.get(tag);

      if (!compClass) {
        errors.push(
          `[Unknown Element] <${tag}> in ${htmlFilePath} does not match any @Component({ selector: '${tag}' }).`
        );
      } else if (!registry.declaredComponents.has(compClass)) {
        errors.push(
          `[Undeclared Component] <${tag}> (${compClass}) is used in ${htmlFilePath}, but ${compClass} is not listed in any @Module({ declarations: [...] }).`
        );
      }
    }

    node.children.forEach(checkNode);
  }

  nodes.forEach(checkNode);
  return errors;
}