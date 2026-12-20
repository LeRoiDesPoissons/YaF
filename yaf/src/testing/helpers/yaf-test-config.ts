export function yafTestConfig() {
  return {
    environment: 'happy-dom' as const,
    server: {
      deps: {
        inline: ['yaf']
      }
    }
  };
}
