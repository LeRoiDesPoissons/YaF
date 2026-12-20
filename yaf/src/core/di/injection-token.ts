export class InjectionToken<T> {
  public readonly __type?: T;

  constructor(public readonly description: string) {}

  public toString(): string {
    return `InjectionToken(${this.description})`;
  }
}
