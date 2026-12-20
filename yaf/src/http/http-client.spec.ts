import { describe, it, expect, vi, afterEach } from 'vitest';
import { HttpClient } from './http-client';

describe('HttpClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not repopulate cache when invalidateCache is called while request is in flight', async () => {
    const client = new HttpClient();
    let resolveFirst!: (val: Response) => void;
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementationOnce(
        () =>
          new Promise<Response>(resolve => {
            resolveFirst = resolve;
          })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ fresh: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        })
      );

    const p1 = client.get<{ fresh: boolean }>('/items', { cacheKey: ['items'] });
    client.invalidateCache(['items']);

    resolveFirst(
      new Response(JSON.stringify({ fresh: false }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      })
    );
    await p1;

    const second = await client.get<{ fresh: boolean }>('/items', { cacheKey: ['items'] });
    expect(second).toEqual({ fresh: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
