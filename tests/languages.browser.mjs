// PLAYWRIGHT_MODULE and CHROMIUM_EXECUTABLE can point to an existing browser installation.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve("public");
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json",
  ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".xml": "application/xml" };
const server = createServer(async (req, res) => {
  try {
    let file = path.resolve(root, "." + decodeURIComponent(new URL(req.url, "http://localhost").pathname));
    if (!file.startsWith(root + path.sep) && file !== root) throw Error();
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end("Not found"); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ headless: true,
  ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}) });
try {
  const context = await browser.newContext({ viewport: { width: 320, height: 844 }, serviceWorkers: "block" });
  const page = await context.newPage();
  async function language(code) {
    await page.locator("[data-nav-menu-toggle]").click();
    await page.locator("[data-language-select]").selectOption(code);
    await page.locator("[data-nav-menu-toggle]").click();
    assert.equal(await page.locator("html").getAttribute("lang"), code);
    assert.equal(await page.locator("html").getAttribute("dir"), code === "he" ? "rtl" : "ltr");
  }
  const visible = () => page.locator("[data-explore-grid] [data-show-card]:visible").count();
  await page.goto(origin + "/explore/");
  assert.equal(await visible(), 23);
  for (const [code, count] of [["en",4],["ru",2],["fr",2],["es",3],["he",23]]) {
    await language(code);
    assert.equal(await visible(), count);
  }
  await language("en");
  await page.locator('[data-discovery-choice][value="he"]').check();
  assert.equal(await visible(), 27);
  await page.reload();
  assert.equal(await visible(), 27);
  await language("en");
  assert.equal(await visible(), 27);
  await page.locator("[data-discovery-all]").check();
  assert.equal(await visible(), 34);
  await language("fr");
  assert.equal(await visible(), 2);
  await page.locator("[data-explore-filter]").fill("no matching podcast xyz");
  assert.equal(await visible(), 0);
  await page.locator("[data-discovery-widen]").click();
  await page.locator("[data-explore-filter]").fill("");
  assert.equal(await visible(), 34);
  await page.goto(origin + "/");
  assert.equal(await page.locator("[data-home-suggestions] [data-show-card]:visible").count(), 3);
  await page.goto(origin + "/explore/");
  await language("en");
  await language("fr");
  await page.goto(origin + "/");
  await page.waitForFunction(() => document.querySelectorAll("[data-home-suggestions] [data-show-card]:not([hidden])").length === 2);
  assert.equal(await page.locator("[data-home-suggestions] [data-show-card]:visible").count(), 2);
  console.log("Five languages, persistence, All, no matches and Home suggestions passed.");
} finally { await browser.close(); server.close(); }
