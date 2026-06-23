import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:3100',
    trace: 'on-first-retry',
  },
  webServer: {
    // Run against a production build, not `next dev`. Two reasons:
    //  1. `next dev` defaults to Turbopack, which panics on the symlinked
    //     node_modules inside a git worktree ("points out of the filesystem
    //     root"). `next build`/`next start` use webpack and follow the symlink.
    //  2. Dev's per-route cold compilation + hydration timing makes the first
    //     interactions flaky (clicks fire before React hydrates). A pre-built
    //     server is fully compiled and hydrates immediately, so E2E is stable.
    command: 'npm run build && npm run start -- --hostname 127.0.0.1 --port 3100',
    url: 'http://127.0.0.1:3100',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
