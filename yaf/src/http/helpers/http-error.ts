export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly statusText: string,
    public readonly data: unknown,
    public readonly url: string
  ) {
    super(`HTTP ${status} (${statusText}) for ${url}`);
    this.name = 'HttpError';
  }
}