import { ParsedNode } from "./parsed-node.type";

export interface ParsedElement {
  type: 'element';
  tagName: string;
  attributes: Map<string, string>;
  children: ParsedNode[];
  line?: number;
  column?: number;
}
