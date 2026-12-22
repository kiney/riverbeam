import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e',
  timeout: 120000,
  workers: 1,
  reporter: 'line',
  expect: { timeout: 20000 },
  use: {
    actionTimeout: 15000,
    viewport: { width: 1280, height: 800 },
    baseURL: 'http://127.0.0.1:5139',
    screenshot: 'only-on-failure',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5139 --strictPort',
    url: 'http://127.0.0.1:5139',
    reuseExistingServer: !process.env.CI,
  },
})
