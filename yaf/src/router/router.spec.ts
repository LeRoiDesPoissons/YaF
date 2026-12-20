import { describe, it, expect, beforeEach } from 'vitest';
import { effect } from '../core/reactivity';
import { CurrentNavigation, Router, RouterLink } from './index';

describe('Router query params, RouterLink & CurrentNavigation', () => {
  beforeEach(() => {
    Router.reset();
    window.history.replaceState({}, '', '/');
  });

  it('supports query params and mergeQuery in Router.navigate()', async () => {
    Router.registerRoutes([{ path: '/tasks' }]);

    await Router.navigate('/tasks', { query: { filter: 'active', page: 2 } });
    expect(window.location.pathname + window.location.search).toBe('/tasks?filter=active&page=2');
    expect(Router.current.query).toEqual({ filter: 'active', page: '2' });

    await Router.navigate('/tasks', { query: { page: 3, filter: null }, mergeQuery: true });
    expect(window.location.pathname + window.location.search).toBe('/tasks?page=3');
    expect(Router.current.query).toEqual({ page: '3' });
  });

  it('reactively updates CurrentNavigation consumers without @Prop()', async () => {
    Router.registerRoutes([{ path: '/tasks/:id' }]);
    const nav = new CurrentNavigation();
    const seen: Array<string | undefined> = [];

    const stop = effect(() => {
      seen.push(`${nav.getParam('id') ?? ''}:${nav.getQuery('tab') ?? ''}`);
    });

    await Router.navigate('/tasks/42', { query: { tab: 'details' } });
    await Router.navigate('/tasks/42', { query: { tab: 'comments' } });
    stop();

    expect(seen).toEqual([':', '42:details', '42:comments']);
  });

  it('builds href and navigates with [query] on <router-link>', async () => {
    Router.registerRoutes([{ path: '/tasks' }]);
    const link = document.createElement('router-link') as RouterLink;
    link.to = '/tasks';
    link.query = { filter: 'completed', limit: 5 };
    document.body.appendChild(link);

    const anchor = link.shadowRoot!.querySelector('a')!;
    expect(anchor.getAttribute('href')).toBe('/tasks?filter=completed&limit=5');

    anchor.click();
    await new Promise(r => setTimeout(r, 0));

    expect(window.location.pathname + window.location.search).toBe('/tasks?filter=completed&limit=5');
    expect(Router.current.query).toEqual({ filter: 'completed', limit: '5' });

    link.remove();
  });
});
