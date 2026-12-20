const { defineConfig } = require('@playwright/test');

const browserName = process.env.BROWSER || 'chromium';
const executablePath = process.env.BROWSER_PATH;

module.exports = defineConfig({
  testDir: '.',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    browserName,
    channel: browserName === 'chromium' && !executablePath ? 'chrome' : undefined,
    launchOptions: { executablePath },
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
});
