import { Constructor } from "../../types";

export function Injectable() {
  return function (_target: Constructor) {};
}