import { defineConfig } from "@playwright/test";

const port = 3107;
const touch = { isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  // Half the cores or so: with more, the animation gets too few frames to test.
  workers: "50%",
  reporter: "list",
  use: {
    baseURL: `http://localhost:${port}`,
    // The Chrome on this computer. Without one: `npx playwright install chrome`.
    channel: "chrome",
  },
  webServer: {
    command: `npm run build && npm start -- -p ${port}`,
    url: `http://localhost:${port}`,
    timeout: 180_000,
  },
  projects: [
    { name: "small phone", use: { ...touch, viewport: { width: 320, height: 568 } } },
    { name: "phone", use: { ...touch, viewport: { width: 390, height: 844 } } },
    { name: "phone on its side", use: { ...touch, viewport: { width: 844, height: 390 } } },
    { name: "tablet", use: { ...touch, viewport: { width: 820, height: 1180 } } },
    { name: "tablet on its side", use: { ...touch, viewport: { width: 1180, height: 820 } } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "large desktop", use: { viewport: { width: 2560, height: 1300 } } },
  ],
});
