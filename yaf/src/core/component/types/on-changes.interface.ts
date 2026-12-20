import { SimpleChange } from "./simple-change.interface";

export interface OnChanges {
  onChanges(changes: Record<string, SimpleChange>): void;
}