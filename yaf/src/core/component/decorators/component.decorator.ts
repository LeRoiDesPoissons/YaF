import { Provider } from "../../di";
import { ValidComponentSelector } from "../types";

/**
 * Declares a YAF Web Component backed by Shadow DOM and a compiled HTML template.
 *
 * @example
 * ```ts
 * @Component({
 *   selector: 'app-counter',
 *   templateUrl: './counter.component.html',
 *   styleUrl: './counter.component.scss'
 * })
 * export class CounterComponent {
 *   count = 0;
 * }
 * ```
 */
export function Component<S extends string>(_meta: {
  /**
   * Custom element tag name (must contain a hyphen).
   * @example `'app-task-card'`
   */
  selector: ValidComponentSelector<S>;
  /**
   * Relative path to the component's HTML template file.
   * @example `'./task-card.component.html'`
   */
  templateUrl: string;
  /**
   * Optional relative path to a scoped `.scss` or `.css` stylesheet.
   * @example `'./task-card.component.scss'`
   */
  styleUrl?: string;
  /**
   * Optional list of component-scoped DI providers.
   */
  providers?: Provider[];
}) {
  return function (_constructor: Function) { };
}
