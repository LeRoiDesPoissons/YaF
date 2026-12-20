import { Provider } from "../../di";

export function Component(_meta: {
  selector: string;
  templateUrl: string;
  styleUrl?: string;
  providers?: Provider[];
}) {
  return function (_constructor: Function) { };
}