import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.SKYSENSE_CAPTURE_URL ?? "https://skysense-ai-beta.vercel.app";
const outputDir = path.resolve("../docs/screenshots");

await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-webgl", "--disable-dev-shm-usage"],
});

const scenes = [
  ["landing", "/", 1440, 900],
  ["dashboard", "/dashboard", 1440, 900],
  ["forecast", "/analytics", 1440, 900],
  ["globe", "/globe", 1440, 900],
  ["records", "/records", 1440, 900],
  ["copilot", "/assistant", 1440, 900],
  ["mobile-dashboard", "/dashboard", 390, 844],
];

for (const [name, route, width, height] of scenes) {
  const context = await browser.newContext({
    viewport: { width, height },
    screen: { width, height },
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  await context.addInitScript(() => {
    localStorage.setItem("skysense-theme", "dark");
    localStorage.setItem("skysense-reduced-motion", "true");
  });

  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
  await page.locator("main").waitFor();
  await page.getByText(/Open-Meteo/).first().waitFor({ timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(route === "/globe" ? 3_000 : 1_500);
  await page.screenshot({
    path: path.join(outputDir, `${name}.webp`),
    type: "webp",
    quality: 82,
    fullPage: false,
  });
  await context.close();
  console.log(`Captured ${name} from ${baseUrl}${route}`);
}

await browser.close();
