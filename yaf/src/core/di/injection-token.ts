/**
 * Typed key for registering and resolving non-class values in a {@link DIContainer}.
 *
 * @typeParam T Type of the value associated with this token.
 */
export class InjectionToken<T> {
  public readonly __type?: T;

  constructor(public readonly description: string) {}

  public toString(): string {
    return `InjectionToken(${this.description})`;
  }
}
