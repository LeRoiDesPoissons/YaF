/**
 * Returns the recommended Vitest configuration (`happy-dom` environment and inlined `yaf` deps) for testing YAF components.
 */
export function yafTestConfig() {
  return {
    environment: 'happy-dom' as const,
    server: {
      deps: {
        inline: ['@leroidespoissons/yaf']
      }
    }
  };
}
