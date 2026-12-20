# YAF — Yet Another Framework Wiki

Welcome to the official documentation wiki for **YAF**, a lightweight, compiled TypeScript frontend framework built on native Web Components, Shadow DOM encapsulation, Proxy + fine-grained reactivity, and zero-VDOM surgical DOM updates.

> [!NOTE]
> YAF is an experimental framework inspired by Angular's class-and-decorator architecture, designed to be small, readable, and easy to hack on.

## Documentation Map

| Guide | Topics Covered |
| :--- | :--- |
| [[Getting-Started]] | CLI scaffolding, manual Vite + TypeScript setup, project structure |
| [[Components-and-Templates]] | `@Component`, Shadow DOM, `<slot>`, template syntax, `@Prop`, `@Emit`, `@Reflect`, `@On` |
| [[Reactivity-and-Lifecycle]] | Proxy reactivity, `ref()`, `derived()`, `effect()`, `resource()`, `OnMount`, `OnChanges`, `OnUnmount`, `@Observe` |
| [[Modules-and-Dependency-Injection]] | `@Module`, `bootstrapModule`, `forChild`, `@Injectable`, `InjectionToken`, `DIContainer` |
| [[Routing]] | `Router`, `CurrentNavigation`, `<router-outlet>`, `<router-link>`, query params, guards, resolvers, lazy loading |
| [[State-Management-Store]] | `Store`, `createStore`, `effectActionMiddleware`, `createEffectAction`, `store.connect()` |
| [[HTTP-Client]] | `HttpClient`, interceptors, retries, hierarchical `CacheKey` caching & invalidation |
| [[Reactive-Forms]] | `Form`, `FormField`, `Validators`, `[formControl]` binding |
| [[Pipes]] | Built-in pipes (`uppercase`, `lowercase`, `json`, `currency`, `date`) and custom `@Pipe()` |
| [[Testing]] | `TestHarness`, `ComponentFixture`, mocking providers, querying Shadow DOM in Vitest |
| [[CLI-and-Vite-Plugin]] | `yaf` CLI commands, schematics, `YafPlugin()`, template typechecking, HMR, devtools |

## Package Entry Points

- `yaf/core` — Components, decorators, modules, DI, reactivity, pipes, devtools
- `yaf/router` — `Router`, `CurrentNavigation`, `<router-outlet>`, `<router-link>`
- `yaf/store` — Redux-style `Store`, `createStore`, `createEffectAction`, `effectActionMiddleware`
- `yaf/http` — `HttpClient`, `HttpError`, interceptors, caching, retries
- `yaf/forms` — `Form`, `FormField`, `Validators`
- `yaf/testing` — `TestHarness`, `ComponentFixture`
- `yaf/vite` — `YafPlugin`, `yafTestConfig`
