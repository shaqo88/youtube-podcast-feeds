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
    assert.equal(await page.locator("[data-language-select]").isVisible(), true);
    await page.locator("[data-language-select]").selectOption(code);
    assert.equal(await page.locator("[data-language-code]").textContent(), code.toUpperCase());
    assert.equal(await page.locator("[data-nav-menu-toggle]").getAttribute("aria-expanded"), "false");
    assert.equal(await page.locator("html").getAttribute("lang"), code);
    assert.equal(await page.locator("html").getAttribute("dir"), code === "he" ? "rtl" : "ltr");
  }
  const visible = () => page.locator("[data-explore-grid] [data-show-card]:visible").count();
  await page.goto(origin + "/explore/");
  assert.equal(await visible(), 23);
  for (const width of [320, 390, 430, 1280]) {
    await page.setViewportSize({width, height: 844});
    for (const code of ["fr", "es", "he"]) {
      await language(code);
      const header = await page.locator(".site-header").boundingBox();
      const globe = await page.locator("[data-language-select]").boundingBox();
      assert.ok(header.height <= 80, `Header wrapped at ${width}px in ${code}`);
      assert.ok(globe.width >= 44 && globe.height >= 44);
      assert.equal(await page.locator("[data-language-code]").isVisible(), width > 600);
      assert.equal(await page.locator("[data-language-select]").evaluate(select => {
        const {x,y,width,height} = select.getBoundingClientRect();
        return document.elementFromPoint(x + width / 2, y + height / 2) === select;
      }), true);
    }
  }
  const theme = page.locator("[data-theme-select]");
  await theme.selectOption("dark");
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  await theme.selectOption("system");
  await page.setViewportSize({width: 320, height: 844});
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
  const names = {he:"עברית", en:"English", ru:"Русский", fr:"Français", es:"Español"};
  const tags = await page.locator("[data-explore-grid] .show-language:visible").evaluateAll(nodes =>
    nodes.map(tag => [tag.closest("[data-show-card]").dataset.showLanguage, tag.lang, tag.textContent]));
  assert.equal(tags.length, 34);
  for (const [language, lang, label] of tags) {
    assert.equal(lang, language);
    assert.equal(label, names[language]);
  }
  await page.locator("[data-discovery-all]").uncheck();
  assert.equal(await visible(), 0);
  await page.reload();
  assert.equal(await visible(), 0);
  assert.equal(await page.locator("[data-discovery-choice]:checked").count(), 0);
  await page.locator('[data-discovery-choice][value="es"]').check();
  assert.equal(await visible(), 3);
  await page.locator('[data-discovery-choice][value="es"]').uncheck();
  assert.equal(await visible(), 0);
  await page.locator("[data-discovery-widen]").click();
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
  const messages = JSON.parse(await readFile("podcast_feeds/web/messages.v1.json", "utf8"));
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(8000);
  // Never submit a real request or initialize a production identity.
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/assets/firebase-auth.bundle.js") {
      return route.fulfill({ contentType:"text/javascript", body:"export function createAuth(){return {subscribe(fn){fn(null)}}}" });
    }
    return route.continue();
  });
  await page.goto(origin + "/search/");
  const searchAll = page.locator("[data-search-languages] [data-discovery-all]");
  const searchChoice = code => page.locator(`[data-search-languages] [value="${code}"]`);
  const searchShows = page.locator("[data-search-podcast-catalog] [data-show-card]:visible");
  const searchEpisodes = page.locator("[data-search-episode-results] article:visible");
  const searchInput = page.locator("[data-catalog-search]");
  const catalog = JSON.parse(await readFile("public/catalog.json", "utf8"));
  const languageByShow = new Map(catalog.map(show => [show.slug, show.language]));
  async function checkSearchLanguages(...allowed) {
    await searchEpisodes.first().waitFor();
    const shows = await searchShows.evaluateAll(nodes => nodes.map(node => node.dataset.showSlug));
    const episodes = await searchEpisodes.evaluateAll(nodes => nodes.map(node => node.dataset.episodeShowSlug));
    for (const slug of [...shows, ...episodes]) assert.ok(allowed.includes(languageByShow.get(slug)), slug);
  }
  assert.equal(await searchAll.isChecked(), true);
  await searchAll.uncheck();
  assert.equal(await searchShows.count(), 0);
  assert.equal(await searchEpisodes.count(), 0);
  await searchChoice("es").check();
  assert.equal(await searchShows.count(), 3);
  await checkSearchLanguages("es");
  await searchInput.fill("torah");
  await page.locator("[data-search-more]").click();
  assert.equal(await searchEpisodes.count(), 40);
  await checkSearchLanguages("es");
  await searchChoice("en").check();
  await page.reload();
  assert.equal(await searchInput.inputValue(), "torah");
  assert.equal(await searchChoice("es").isChecked(), true);
  assert.equal(await searchChoice("en").isChecked(), true);
  await checkSearchLanguages("es", "en");
  await page.locator("[data-search-clear]").click();
  await page.locator("[data-search-show-all]").click();
  assert.equal(await searchShows.count(), 7);
  await checkSearchLanguages("es", "en");
  await searchAll.check();
  assert.equal(await searchShows.count(), 34);
  assert.equal(new URL(page.url()).searchParams.has("langs"), false);
  await page.goto(origin + "/explore/");
  assert.equal(await visible(), 2);
  await page.goto(origin + "/onboard/");
  const picker = page.locator("[data-language-select]");
  const podcast = page.locator("[data-show-language-input]");
  const check = async code => {
    assert.equal(await picker.inputValue(), code);
    assert.equal(await picker.getAttribute("aria-label"), messages[code].language);
    assert.equal(await page.evaluate(() => JSON.parse(window.TorahPodDiagnostics()).language), code);
    assert.equal(await page.evaluate(() => localStorage.getItem("torahpod-language")), code);
    assert.equal(await page.locator("html").getAttribute("dir"), code === "he" ? "rtl" : "ltr");
  };
  await check("fr");
  assert.equal(await page.locator("main h1").innerText(), "Proposer un podcast");
  await podcast.selectOption("fr");
  for (const code of ["ru", "es", "en", "fr", "he"]) {
    await language(code);
    await check(code);
    assert.equal(await podcast.inputValue(), "fr");
    assert.equal(await page.locator("main h1").textContent(), messages[code].heading);
    assert.equal(await page.locator("#source-youtube").evaluate(input => input.validationMessage), messages[code].sourceRequired);
  }
  await page.locator("#source-feed").check();
  await page.locator("#feed-url").fill("https://example.test/lessons.xml");
  await page.locator("#approval").check();
  await page.locator("#submit-button").click();
  for (const code of ["fr", "es", "ru", "en", "he"]) {
    await language(code);
    assert.equal(await page.locator("#status").innerText(), messages[code].verificationRequired);
    assert.equal(await page.locator("#submit-button").innerText(), messages[code].submitButton);
  }
  const sent = [];
  await page.evaluate(() => {
    const form = document.querySelector("#onboarding-form");
    form.dataset.workerEndpoint = location.origin + "/fixture";
    form.dataset.turnstileToken = "fixture";
  });
  await page.route(origin + "/fixture/submit", async route => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({json:{ok:false,error:"Untranslated server error"},status:400});
  });
  await page.locator("#submit-button").click();
  await page.getByText(messages.he.failure, {exact:true}).waitFor();
  assert.deepEqual(sent.map(item => item.showLanguage), ["fr"]);
  await language("fr");
  assert.equal(await page.locator("#status").innerText(), messages.fr.failure);
  await page.goto(origin + "/about/");
  await page.evaluate(() => { window.sameDocument = true; });
  await page.locator('main a[data-app-route="/onboard/"]').click();
  await page.waitForURL(origin + "/onboard/");
  assert.equal(await page.evaluate(() => window.sameDocument), true);
  await check("fr");
  assert.equal(await page.locator("#source-youtube").evaluate(input => input.validationMessage), messages.fr.sourceRequired);
  await page.goto(origin + "/account/");
  await page.locator("[data-account-content]").getByText(messages.fr.account_publisherSoon, {exact:true}).waitFor();
  for (const code of ["fr","ru","es","he","en"]) {
    await language(code);
    await check(code);
    assert.equal(await page.locator("[data-account-content]").innerText(), messages[code].account_publisherSoon);
    assert.equal(await page.locator("[data-account-toggle]").getAttribute("aria-label"), messages[code].account_signin);
    assert.equal(await page.locator("[data-account-action=signin]").textContent(), messages[code].account_google);
    await page.reload();
    await check(code);
  }
  await page.goto(origin + "/explore/");
  await page.locator("[data-discovery-all]").check();
  for (const slug of ["yoav-akrish","tora-cast"]) {
    await page.locator('[data-show-slug="'+slug+'"] [data-follow-show]').click();
  }
  await language("fr");
  assert.equal(await visible(), 2);
  await page.goto(origin + "/");
  await page.waitForFunction(() => new Set(Array.from(document.querySelectorAll("[data-home-recent-list] article"), el => el.dataset.episodeShowSlug)).size === 2);
  assert.deepEqual(await page.locator("[data-home-recent-list] article").evaluateAll(nodes =>
    [...new Set(nodes.map(n => n.dataset.episodeShowSlug))].sort()), ["tora-cast","yoav-akrish"]);
  assert.deepEqual(await page.locator("[data-home-suggestions] [data-show-card]:visible").evaluateAll(nodes =>
    nodes.map(n => n.dataset.showLanguage)), ["fr","fr"]);
  for (const route of ["privacy", "account-deletion"]) {
    await page.goto(origin + "/" + route + "/");
    assert.equal(await page.locator("section:visible").getAttribute("lang"), "fr");
    for (const code of ["he","ru","en","es","fr"]) {
      await page.locator('nav a[lang="' + code + '"]').click();
      await page.locator("section#" + code + ":visible").waitFor();
      assert.equal(await page.locator("html").getAttribute("dir"), code === "he" ? "rtl" : "ltr");
      assert.equal(await page.locator("section:visible h1").innerText(), await page.title());
      assert.equal(await page.locator("section:visible a").first().getAttribute("href"),
        route === "privacy" ? "../account-deletion/" : "../account/");
    }
  }
  // Exercise the publisher path with a local identity and intercepted API.
  const fixture = "https://fixture.invalid";
  await page.route(origin + "/accounts-config.json", route => route.fulfill({json:{
    environment:"preview",listenerAccounts:false,publisherAccess:true,apiOrigin:fixture,firebase:{}
  }}));
  await page.route(origin + "/assets/firebase-auth.bundle.js", route => route.fulfill({
    contentType:"text/javascript",
    body:"export function createAuth(){const user={uid:'fixture'};return {subscribe(fn){fn(user)},current:()=>user,token:async()=> 'fixture'}}"
  }));
  const requests = [];
  await page.route(fixture + "/**", route => {
    const request = route.request();
    if (request.method() === "POST") requests.push(request.postDataJSON());
    const headers = {"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization,content-type"};
    return route.fulfill({headers,json:{uid:"fixture",shows:[],requests:[],hasMore:false}});
  });
  await page.addInitScript(() => { window.turnstile = {
    render:(_node,options) => {options.callback("fixture"); return 1;}, remove(){}, reset(){}
  }; });
  await page.goto(origin + "/account/");
  await page.locator("[data-account-action=publisher-submit]").click();
  const form = page.locator("[data-publisher-form]");
  await form.locator("[name=showLanguage]").selectOption("fr");
  await form.locator("[name=sourceUrl]").fill("https://example.test/podcast.xml");
  await form.locator("[name=rights]").check();
  await language("he");
  assert.equal(await form.locator("[name=showLanguage]").inputValue(), "fr");
  assert.equal(await form.locator("[type=submit]").innerText(), messages.he.account_send);
  await form.locator("[type=submit]").click();
  await page.locator("[data-publisher-content]").getByText(messages.he.account_noRequests).waitFor();
  assert.deepEqual(requests.map(row => row.payload.showLanguage), ["fr"]);
  assert.deepEqual(errors, []);
  const offline = await browser.newContext({ viewport: { width: 360, height: 844 } });
  const tab = await offline.newPage();
  tab.setDefaultTimeout(12000);
  await tab.goto(origin + "/explore/");
  await tab.waitForFunction(() => navigator.serviceWorker.controller);
  await tab.locator("[data-language-select]").selectOption("ru");
  await tab.goto(origin + "/tora-cast/");
  const href = await tab.locator("main a[href*='/episodes/'], main a[href^='episodes/']").first().getAttribute("href");
  const episode = new URL(href, tab.url()).href;
  await tab.goto(episode);
  const title = await tab.locator("main h1").textContent();
  await tab.waitForFunction(async () => !!(await caches.match(location.href)));
  await offline.setOffline(true);
  await tab.reload();
  assert.equal(await tab.locator("main h1").textContent(), title);
  assert.equal(await tab.locator("[data-language-select]").inputValue(), "ru");
  // A browser can report an active network interface even if the server is unreachable.
  // Confirm a real cache hit first, then exercise the offline event as well.
  await tab.evaluate(async () => {
    try { await fetch("/never-cached.html"); } catch { return; }
    throw Error("Offline test still has network access");
  });
  if (await tab.evaluate(() => navigator.onLine)) {
    await tab.evaluate(() => {
      Object.defineProperty(navigator, "onLine", {value:false,configurable:true});
      window.dispatchEvent(new Event("offline"));
    });
  }
  assert.equal(await tab.locator(".network-status").innerText(), messages.ru.network_offline);
  await tab.goto(origin + "/explore/");
  assert.equal(await tab.locator("[data-explore-grid] [data-show-card]:visible").count(), 2);
  await offline.close();
  console.log("Five locales, onboarding, accounts, mixed subscriptions, discovery and offline playback pages passed.");
} finally { await browser.close(); server.close(); }
