export { transformComponentClass } from './class-transformer';
export { compileExpression } from './expression-compiler';
export { parseTemplateHTML } from './html-parser';
export { scanProjectRegistry } from './scan-project-registry';
export { validateTemplateTags } from './tag-validator';
export { compileTemplate } from './template-compiler';
export { typeCheckTemplate } from './typecheck';
export { YafPlugin } from './vite-plugin';
export { yafTestConfig } from './yaf-test-config';
export type {
  ComponentMeta,
  TransformResult,
  ParsedText,
  ParsedElement,
  ParsedNode,
  ProjectRegistry,
  YafVitePlugin,
  YafPluginOptions
} from './types';
