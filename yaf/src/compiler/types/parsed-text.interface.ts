export interface ParsedText {
  type: 'text';
  text: string;
  line?: number;
  column?: number;
}
