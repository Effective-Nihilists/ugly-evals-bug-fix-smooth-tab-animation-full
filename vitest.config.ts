import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: [
        'shared/bahai/**/*.ts',
        'shared/api.ts',
        'shared/utils.ts',
        'server/aiChat.ts',
        'server/fileSearch.ts',
      ],
      exclude: [
        'server/index.ts',
        'shared/collections.ts',
        'shared/cron.ts',
        'shared/experiments.ts',
        'shared/pages.ts',
        'shared/strings.ts',
        'shared/lang/en.ts',
        'server/push.ts',
        'server/test-page.ts',
        'server/migrations/**',
        'shared/Build.ts',
      ],
      // Lower thresholds for server integration code that requires external API/database mocking
      // These files handle complex async WebSocket processing and external API calls
      thresholds: {
        lines: 60,
        functions: 70,
        branches: 80,
        statements: 60,
      },
    },
  },
});