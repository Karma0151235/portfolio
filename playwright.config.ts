import { defineConfig } from '@playwright/test'

const PORT = 4318
export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome',
    launchOptions: { args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: { command: `pnpm start -p ${PORT}`, port: PORT, reuseExistingServer: false, timeout: 60_000 },
})
