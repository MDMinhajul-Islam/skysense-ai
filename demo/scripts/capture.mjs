import { chromium } from "playwright";
import { mkdir, readFile, rename, rm } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("..");
const rawDir = path.resolve("raw");
const recordingDir = path.join(rawDir, "browser");
const finalRecording = path.join(rawDir, "SkySense_browser_capture.webm");
const baseUrl = "http://localhost:3000";
const guestId = crypto.randomUUID();

await mkdir(rawDir, { recursive: true });
await rm(recordingDir, { recursive: true, force: true });
await mkdir(recordingDir, { recursive: true });
await rm(finalRecording, { force: true });

const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-webgl", "--disable-dev-shm-usage"],
});
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  screen: { width: 1920, height: 1080 },
  colorScheme: "dark",
  reducedMotion: "no-preference",
  acceptDownloads: true,
  recordVideo: { dir: recordingDir, size: { width: 1920, height: 1080 } },
});
await context.addInitScript((id) => {
  localStorage.setItem("skysense_guest_id", id);
  localStorage.setItem("skysense-theme", "dark");
}, guestId);

const page = await context.newPage();
page.setDefaultTimeout(12_000);
const video = page.video();
const started = Date.now();
const elapsed = () => (Date.now() - started) / 1000;
const until = async (second) => {
  const remaining = second * 1000 - (Date.now() - started);
  if (remaining > 0) await page.waitForTimeout(remaining);
};

const titleCard = (eyebrow, title, subtitle, footer = "") => `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#071312;color:#f3f4ee;font-family:Inter,Segoe UI,sans-serif;overflow:hidden}
  body{display:grid;place-items:center;background:radial-gradient(circle at 70% 20%,#17473e 0,#0b2420 28%,#071312 67%)}
  body:before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px);background-size:64px 64px;mask-image:linear-gradient(to bottom,black,transparent)}
  main{position:relative;width:1520px;padding:90px;border:1px solid #295148;border-radius:42px;background:rgba(7,19,18,.84);box-shadow:0 42px 100px #0008}
  .mark{display:flex;align-items:center;gap:18px;font-weight:750;letter-spacing:.08em;font-size:24px}.icon{width:54px;height:54px;border-radius:50%;border:2px solid #9ce5c8;display:grid;place-items:center;color:#9ce5c8}
  .eyebrow{margin-top:105px;color:#9ce5c8;letter-spacing:.22em;text-transform:uppercase;font-size:22px}h1{font-family:Georgia,serif;font-weight:500;font-size:92px;line-height:1.03;margin:18px 0 28px;max-width:1200px}p{font-size:31px;line-height:1.45;color:#c7d5cf;max-width:1180px}.foot{margin-top:72px;color:#7faaa0;font-size:22px}
</style></head><body><main><div class="mark"><span class="icon">◒</span> SKYSENSE AI</div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${subtitle}</p><div class="foot">${footer}</div></main></body></html>`;

await page.setContent(titleCard(
  "PM Accelerator · Technical Assessment",
  "Atmospheric intelligence,<br>grounded in real data.",
  "A 118-second engineering demonstration by Md. Minhajul Islam.",
  "Next.js · FastAPI · PostgreSQL · Redis · Open-Meteo",
));
await until(2.2);

await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
await page.getByText(/Open-Meteo/).first().waitFor({ timeout: 15_000 }).catch(() => {});
await until(8);

await page.goto(`${baseUrl}/dashboard`, { waitUntil: "domcontentloaded" });
await page.locator(".weather-hero-premium").waitFor();
await page.getByRole("button", { name: /Search any location/ }).click();
const dashboardSearch = page.getByLabel("Search location");
await dashboardSearch.fill("Reykjavik");
await page.getByRole("listbox").getByRole("button").first().waitFor();
await page.getByRole("listbox").getByRole("button").first().click();
await page.getByText(/Reykjav/i).first().waitFor();
await until(25);

await page.goto(`${baseUrl}/analytics`, { waitUntil: "domcontentloaded" });
await page.locator("main").waitFor();
await page.waitForTimeout(1500);
await page.mouse.wheel(0, 520);
await until(32);

await page.goto(`${baseUrl}/globe`, { waitUntil: "domcontentloaded" });
await page.locator(".globe-stage").waitFor();
await page.waitForTimeout(1200);
const canvas = page.locator("canvas").first();
const box = await canvas.boundingBox().catch(() => null);
if (box) {
  await page.mouse.move(box.x + box.width * 0.62, box.y + box.height * 0.46);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.38, box.y + box.height * 0.53, { steps: 28 });
  await page.mouse.up();
}
await until(40);

await page.goto(`${baseUrl}/records`, { waitUntil: "domcontentloaded" });
await page.getByRole("button", { name: "New record" }).click();
await page.getByLabel("Record title").fill("SkySense Demo — Reykjavík");
const recordSearch = page.getByLabel("Search location");
await recordSearch.fill("Reykjavik");
await page.getByRole("listbox").getByRole("button").first().waitFor();
await page.getByRole("listbox").getByRole("button").first().click();
await page.getByRole("button", { name: "Create record" }).click();
await page.getByText("Weather record created").waitFor({ timeout: 20_000 });
await until(48);

await page.reload({ waitUntil: "domcontentloaded" });
await page.getByText("SkySense Demo — Reykjavík").first().waitFor();
await page.getByRole("button", { name: "View SkySense Demo — Reykjavík" }).click();
await page.getByRole("complementary", { name: "Record details" }).waitFor().catch(() => {});
await until(51);
await page.getByRole("button", { name: "Close details" }).click();
await page.getByRole("button", { name: "Edit SkySense Demo — Reykjavík" }).click();
await page.getByLabel("Notes").fill("Verified assessment demo dataset; refreshed from provider measurements.");
await page.getByRole("button", { name: "Save & refresh" }).click();
await page.getByText(/Record refreshed/).waitFor({ timeout: 20_000 });
await until(55);

await page.getByRole("button", { name: "Export SkySense Demo — Reykjavík" }).click();
await page.locator(".menu-popover").waitFor();
await page.waitForTimeout(1600);
const downloadPromise = page.waitForEvent("download");
await page.locator(".menu-popover").getByRole("button", { name: "CSV" }).click();
await downloadPromise;
await page.getByText(/CSV export downloaded/).waitFor();
await until(59);

await page.goto("http://localhost:8000/docs", { waitUntil: "domcontentloaded" });
await page.locator(".swagger-ui").waitFor({ timeout: 12_000 }).catch(() => {});
await until(63);
await page.goto("http://localhost:8000/api/v1/readiness", { waitUntil: "domcontentloaded" });
await until(65);

await page.goto(`${baseUrl}/records`, { waitUntil: "domcontentloaded" });
await page.getByText("SkySense Demo — Reykjavík").first().waitFor();
await page.getByRole("button", { name: "Delete SkySense Demo — Reykjavík" }).click();
await page.getByRole("button", { name: "Delete record" }).click();
await page.getByText("Record deleted").waitFor();
await until(69);

await page.goto(`${baseUrl}/assistant`, { waitUntil: "domcontentloaded" });
await page.getByText(/deterministic/i).first().waitFor({ timeout: 15_000 }).catch(() => {});
const composer = page.getByRole("textbox").last();
await composer.fill("Is this afternoon good for a walk in Reykjavik? Show the weather evidence.");
await page.getByRole("button", { name: "Send question" }).click();
await page.locator(".message.assistant").nth(1).waitFor({ timeout: 25_000 }).catch(() => {});
await until(81);

await page.goto(`${baseUrl}/planner`, { waitUntil: "domcontentloaded" });
const plannerSearch = page.getByLabel("Search location");
await plannerSearch.fill("Singapore");
await page.getByRole("listbox").getByRole("button").first().waitFor();
await page.getByRole("listbox").getByRole("button").first().click();
await page.getByText(/Multi-destination intelligence/).waitFor({ timeout: 15_000 }).catch(() => {});
await page.mouse.wheel(0, 480);
await until(90);

const codeFiles = [
  ["Next.js frontend", "frontend/lib/api.ts", 1, 46],
  ["FastAPI + provider integration", "backend/app/services/weather.py", 1, 54],
  ["PostgreSQL models", "backend/app/models.py", 1, 70],
  ["Redis cache + rate limits", "backend/app/core/redis_client.py", 1, 82],
  ["Typed agent tools", "backend/app/ai/tools/registry.py", 1, 76],
  ["Automated CI", ".github/workflows/ci.yml", 1, 86],
];

const escapeHtml = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const codePage = (label, file, source, firstLine) => {
  const numbered = source.split("\n").map((line, index) => `<span class="ln">${String(firstLine + index).padStart(3, " ")}</span>${escapeHtml(line)}`).join("\n");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#06100f;color:#dce9e4;font-family:Inter,Segoe UI,sans-serif;overflow:hidden}
  header{height:150px;padding:42px 70px;display:flex;justify-content:space-between;align-items:end;border-bottom:1px solid #244b43;background:#0a1b18}header p{margin:0 0 8px;color:#8ce0be;text-transform:uppercase;letter-spacing:.17em;font-size:18px}h1{margin:0;font:500 38px Georgia,serif}.file{font:20px ui-monospace,Consolas,monospace;color:#86a99f}
  pre{margin:0;padding:38px 58px 60px;font:20px/1.48 ui-monospace,SFMono-Regular,Consolas,monospace;white-space:pre-wrap;color:#e6eee9;height:930px;overflow:hidden;background:linear-gradient(135deg,#071513,#0a1f1b)}.ln{display:inline-block;width:60px;color:#527a70;user-select:none}
  .badge{position:absolute;right:70px;bottom:42px;border:1px solid #327563;border-radius:999px;padding:10px 18px;color:#9ce5c8;background:#0b211d}
  </style></head><body><header><div><p>Actual repository source</p><h1>${label}</h1></div><div class="file">${file}</div></header><pre>${numbered}</pre><div class="badge">skysense-ai · main</div></body></html>`;
};

for (let index = 0; index < codeFiles.length; index += 1) {
  const [label, file, startLine, endLine] = codeFiles[index];
  const text = await readFile(path.join(root, file), "utf8");
  const lines = text.split(/\r?\n/).slice(startLine - 1, endLine);
  await page.setContent(codePage(label, file, lines.join("\n"), startLine));
  await until(90 + (index + 1) * 2.65);
}

await page.goto("https://github.com/MDMinhajul-Islam/skysense-ai/actions", { waitUntil: "domcontentloaded", timeout: 20_000 }).catch(() => {});
await page.waitForTimeout(1000);
await until(112);

await page.setContent(titleCard(
  "Submission-ready assessment build",
  "SkySense AI",
  "Developed by Md. Minhajul Islam for PM Accelerator Frontend Assessment #1 and Backend Assessment #2.",
  "github.com/MDMinhajul-Islam/skysense-ai  ·  Local stack verified  ·  Public deployment pending OAuth authorization",
));
await until(118);

await context.close();
const capturedPath = await video.path();
await browser.close();
await rename(capturedPath, finalRecording);
console.log(JSON.stringify({ capture: finalRecording, elapsed_seconds: elapsed().toFixed(2) }, null, 2));
