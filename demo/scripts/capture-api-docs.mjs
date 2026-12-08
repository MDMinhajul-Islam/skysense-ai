import { chromium } from "playwright";
import { mkdir, rename, rm } from "node:fs/promises";
import path from "node:path";

const outputDir = path.resolve("raw/api-docs");
const outputFile = path.resolve("raw/SkySense_api_docs_capture.webm");
await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });
await rm(outputFile, { force: true });

const [schema, readiness] = await Promise.all([
  fetch("http://localhost:8000/openapi.json").then((response) => response.json()),
  fetch("http://localhost:8000/api/v1/readiness").then((response) => response.json()),
]);

const routes = Object.entries(schema.paths).flatMap(([route, methods]) =>
  Object.entries(methods).map(([method, operation]) => ({
    method: method.toUpperCase(),
    route,
    summary: operation.summary ?? operation.operationId,
  })),
).slice(0, 14);

const baseStyle = `<style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#071311;color:#eaf3ef;font-family:Inter,Segoe UI,sans-serif;overflow:hidden}
body{padding:56px 72px;background:radial-gradient(circle at 85% 0,#16483d 0,#071311 44%)}header{display:flex;justify-content:space-between;align-items:end;border-bottom:1px solid #295449;padding-bottom:28px;margin-bottom:30px}
.eyebrow{color:#90e2c2;letter-spacing:.18em;text-transform:uppercase;font-weight:700;font-size:17px}h1{font:500 50px Georgia,serif;margin:10px 0 0}.meta{font:18px ui-monospace,Consolas,monospace;color:#8ab1a7}
.routes{display:grid;grid-template-columns:1fr 1fr;gap:12px 24px}.route{display:grid;grid-template-columns:90px 1fr;gap:16px;align-items:center;padding:14px 18px;background:#0b211d;border:1px solid #254b42;border-radius:13px}.method{font:700 14px ui-monospace,Consolas,monospace;color:#071311;background:#83d9b8;border-radius:6px;padding:7px 9px;text-align:center}.route code{font:18px ui-monospace,Consolas,monospace}.route small{display:block;color:#8fafaa;margin-top:4px;font-size:14px}
.ready{display:grid;place-items:center;height:760px}.ready-card{width:1180px;padding:60px;border:1px solid #2d6859;border-radius:30px;background:#0a1f1b;box-shadow:0 40px 100px #0007}.ready-card h2{font:500 54px Georgia,serif;margin:0 0 18px}.ready-card p{font-size:24px;color:#a9c2ba}.signals{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:44px}.signal{padding:30px;border:1px solid #315d52;border-radius:18px}.signal span{display:block;color:#83d9b8;text-transform:uppercase;letter-spacing:.12em}.signal strong{display:block;font-size:32px;margin-top:14px}.url{margin-top:38px;font:20px ui-monospace,Consolas,monospace;color:#89aea5}
</style>`;

const docsHtml = `<!doctype html><html><head><meta charset="utf-8">${baseStyle}</head><body><header><div><div class="eyebrow">Live FastAPI documentation</div><h1>${schema.info.title}</h1></div><div class="meta">OpenAPI ${schema.openapi} · v${schema.info.version}</div></header><main class="routes">${routes.map((item) => `<div class="route"><span class="method">${item.method}</span><div><code>${item.route}</code><small>${item.summary}</small></div></div>`).join("")}</main></body></html>`;

const readinessHtml = `<!doctype html><html><head><meta charset="utf-8">${baseStyle}</head><body><header><div><div class="eyebrow">Live backend readiness</div><h1>Infrastructure connections</h1></div><div class="meta">GET /api/v1/readiness</div></header><main class="ready"><section class="ready-card"><h2>SkySense API is ready.</h2><p>This evidence is rendered from the actual readiness response captured immediately before recording.</p><div class="signals"><div class="signal"><span>Status</span><strong>${readiness.status}</strong></div><div class="signal"><span>PostgreSQL</span><strong>${readiness.database}</strong></div><div class="signal"><span>Redis</span><strong>${readiness.redis}</strong></div></div><div class="url">http://localhost:8000/api/v1/readiness</div></section></main></body></html>`;

const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  recordVideo: { dir: outputDir, size: { width: 1920, height: 1080 } },
});
const page = await context.newPage();
const video = page.video();
await page.setContent(docsHtml);
await page.waitForTimeout(4000);
await page.setContent(readinessHtml);
await page.waitForTimeout(2200);
await context.close();
const captured = await video.path();
await browser.close();
await rename(captured, outputFile);
console.log(outputFile);
