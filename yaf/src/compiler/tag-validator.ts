import { parseTemplateHTML } from './html-parser';
import { ParsedNode, ProjectRegistry } from './types';

const BUILTIN_TAGS = new Set(['router-outlet', 'router-link', 'slot']);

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

    if (tag.includes('-') && !BUILTIN_TAGS.has(tag)) {
      const compClass = registry.selectorToComponent.get(tag);
      const loc = node.line !== undefined ? `:${node.line}:${node.column ?? 1}` : '';

      if (!compClass) {
        errors.push(
          `[Unknown Element] <${tag}> in ${htmlFilePath}${loc} does not match any @Component({ selector: '${tag}' }).`
        );
      } else if (!registry.declaredComponents.has(compClass)) {
        errors.push(
          `[Undeclared Component] <${tag}> (${compClass}) is used in ${htmlFilePath}${loc}, but ${compClass} is not listed in any @Module({ declarations: [...] }).`
        );
      }
    }

    node.children.forEach(checkNode);
  }

  nodes.forEach(checkNode);
  return errors;
}