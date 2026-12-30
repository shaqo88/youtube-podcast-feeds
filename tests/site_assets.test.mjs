import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const app = readFileSync("public/assets/app.js", "utf8");
const worker = readFileSync("public/sw.js", "utf8");
const headers = readFileSync("public/_headers", "utf8");
const source = ["podcast_feeds/site.py", "podcast_feeds/web/app.js", "podcast_feeds/web/listening-pages.js", "podcast_feeds/web/base.css", "podcast_feeds/web/listening.css"].map((path) => readFileSync(path, "utf8")).join("\n");
const css = readFileSync("public/assets/site.css", "utf8");

function appFunction(name, context) {
  const start = app.indexOf(`  ${name}(`);
  assert.notEqual(start, -1);
  const end = app.indexOf("\n  }", start);
  assert.notEqual(end, -1);
  return runInNewContext(`(${app.slice(start, end + 4).trim()})`, context);
}

test("mobile docks follow measured text reflow without rewriting unchanged layout", () => {
  const rules = [];
  let writes = 0;
  const sheet = { href: "https://local.test/assets/site.css", cssRules: rules,
    insertRule: (rule, index) => { rules.splice(index, 0, rule); writes++; },
    deleteRule: (index) => rules.splice(index, 1) };
  const header = { getBoundingClientRect: () => ({ height: 66 }) };
  let navHeight = 84, expanded = false;
  const nav = { getBoundingClientRect: () => ({ height: navHeight }) };
  const player = { hidden: false, classList: { contains: () => expanded },
    getBoundingClientRect: () => ({ height: 112.2 }) };
  const frames = [];
  let resized;
  const setupMobileLayout = appFunction("function setupMobileLayout", {
    URL, location: { origin: "https://local.test" }, player,
    document: { styleSheets: [sheet], querySelector: (selector) => selector === ".site-header" ? header : nav,
      addEventListener: () => {} },
    window: { requestAnimationFrame: (callback) => frames.push(callback), addEventListener: () => {} },
    ResizeObserver: class { constructor(callback) { resized = callback; } observe() {} },
    MutationObserver: class { observe() {} },
  });
  setupMobileLayout();
  frames.shift()();
  assert.match(rules[0], /--mobile-nav-height: 84px/);
  assert.match(rules[0], /--mobile-player-height: 113px/);
  const unchanged = writes;
  resized(); frames.shift()();
  assert.equal(writes, unchanged);
  navHeight = 240;
  resized(); frames.shift()();
  assert.match(rules[0], /--mobile-nav-height: 240px/);
  expanded = true;
  resized(); frames.shift()();
  assert.match(rules[0], /--mobile-player-height: 0px/);
  expanded = false; player.hidden = true;
  resized(); frames.shift()();
  assert.match(rules[0], /--mobile-player-height: 0px/);
});

test("overflowing player titles support reading keys while activation keys stay native", () => {
  const scrollPlayerTitle = appFunction("function scrollPlayerTitle", {
    getComputedStyle: () => ({ lineHeight: "24px" }),
  });
  const title = { scrollHeight: 1000, clientHeight: 128, scrollTop: 0 };
  let prevented = 0;
  const press = (key) => scrollPlayerTitle({ key, currentTarget: title, preventDefault: () => { prevented++; } });
  press("PageDown"); assert.equal(title.scrollTop, 128);
  press("End"); assert.equal(title.scrollTop, 872);
  press("Home"); assert.equal(title.scrollTop, 0);
  const before = prevented;
  press("Enter"); press(" "); assert.equal(prevented, before);
  title.scrollHeight = 100;
  press("PageDown"); assert.equal(prevented, before);
});

test("Escape dismisses episode menus and restores focus without navigating", () => {
  let focused = false;
  let backs = 0;
  const menu = { open: true, querySelector: () => ({ focus: () => { focused = true; } }) };
  const handleAppBack = appFunction("function handleAppBack", {
    document: { activeElement: { closest: () => menu }, querySelector: () => null },
    wideEpisodeMenus: { matches: false },
    player: null,
    history: { length: 2, back: () => { backs++; } },
  });
  assert.equal(handleAppBack({ navigate: false }), true);
  assert.equal(menu.open, false);
  assert.equal(focused, true);
  assert.equal(backs, 0);
});

test("Escape without overlays preserves the route; Android Back still navigates", () => {
  let backs = 0;
  const handleAppBack = appFunction("function handleAppBack", {
    document: { activeElement: { closest: () => null }, querySelector: () => null },
    wideEpisodeMenus: { matches: false }, player: null,
    history: { length: 2, back: () => { backs++; } },
  });
  assert.equal(handleAppBack({ navigate: false }), false);
  assert.equal(backs, 0);
  assert.equal(handleAppBack(), true);
  assert.equal(backs, 1);
});

test("Android Back replaces a directly opened destination with Home when no history exists", () => {
  const calls = [];
  const location = { href: "https://torah-pod.pages.dev/queue/" };
  const handleAppBack = appFunction("function handleAppBack", {
    document: { activeElement: { closest: () => null }, querySelector: () => null },
    wideEpisodeMenus: { matches: false }, player: null,
    history: { length: 1 }, location, URL,
    siteRootPath: () => "/", isSamePageUrl: (url) => url.href === location.href,
    navigateTo: (url, options) => calls.push([url, options.push, options.replace]),
  });
  assert.equal(handleAppBack(), true);
  assert.deepEqual(calls, [["https://torah-pod.pages.dev/", false, true]]);
  location.href = "https://torah-pod.pages.dev/";
  assert.equal(handleAppBack(), false);
});

test("queue move announces position only for a successful user action", () => {
  let entries = [{ id: "first", title: "First" }, { id: "second", title: "Second" }];
  const announcements = [];
  const moveQueueItem = appFunction("function moveQueueItem", {
    queueEntries: () => entries,
    upcomingQueueEntries: () => entries,
    currentQueueId: () => "",
    saveQueue: (next) => { entries = next; },
    announceQueueStatus: (message) => announcements.push(message),
    t: () => "Queue position",
  });
  moveQueueItem("first", -1);
  assert.equal(announcements.length, 0);
  moveQueueItem("first", 1);
  assert.deepEqual(entries.map((item) => item.id), ["second", "first"]);
  assert.deepEqual(announcements, ["First. Queue position: 2 / 2"]);
});

test("queued audio starts without waiting for episode page navigation", async () => {
  const calls = [];
  const entry = { id: "next", src: "https://example.test/next.mp3", href: "https://example.test/episode" };
  const playQueuedEntry = appFunction("async function playQueuedEntry", {
    nativeAudioBridge: () => null,
    playHtmlState: (state) => calls.push(["play", state]),
    navigateTo: async () => calls.push(["navigate"]),
    document: { querySelectorAll: () => [] },
  });
  await playQueuedEntry(entry);
  assert.deepEqual(calls, [["play", entry]]);
});

test("queue handoff advances once and stops after the last queued item", () => {
  let entries = [{ id: "current" }, { id: "next" }, { id: "last" }];
  const played = [];
  const playNextQueuedAfter = appFunction("function playNextQueuedAfter", {
    finishedQueueId: "",
    queueEntries: () => entries,
    saveQueue: (next) => { entries = next; },
    playQueuedEntry: (entry) => played.push(entry.id),
  });
  playNextQueuedAfter("current");
  assert.deepEqual(entries.map((item) => item.id), ["next", "last"]);
  assert.deepEqual(played, ["next"]);
  entries = [{ id: "last" }];
  playNextQueuedAfter("next");
  assert.deepEqual(played, ["next", "last"]);
  playNextQueuedAfter("last");
  assert.deepEqual(entries, []);
  assert.deepEqual(played, ["next", "last"]);
});

test("starting a queued episode moves it to the front and previous follows history", () => {
  const [a, b, c] = ["a", "b", "c"].map(id => ({ id }));
  let entries = [a, b, c];
  const context = {
    activeState: a, queueHistory: [], historyReplayId: "", finishedQueueId: "",
    queueEntries: () => entries, saveQueue: next => { entries = next; }, updateQueueNavButtons: () => {},
  };
  const include = appFunction("function includePlaybackEntry", context);
  context.playQueuedEntry = entry => { include(entry); context.activeState = entry; };
  context.playQueuedEntry(b);
  assert.deepEqual(Array.from(entries, entry => entry.id), ["b", "a", "c"]);
  context.playQueuedEntry(c);
  const adjacent = appFunction("function playAdjacentQueued", context);
  adjacent(-1);
  assert.equal(context.activeState.id, "b");
  adjacent(-1);
  assert.equal(context.activeState.id, "a");
  assert.equal(context.queueHistory.length, 0);
});

test("autoplay keeps the audio element from the initial user-initiated episode", async () => {
  const entries = ["first", "second", "third"].map((id) => ({ id, src: `https://example.test/${id}.mp3` }));
  const first = entries[0];
  const article = { dataset: { episodeId: first.id } };
  const dock = {};
  const progress = [];
  const played = [];
  const audio = new EventTarget();
  Object.assign(audio, { parentElement: dock, dataset: {}, ended: false, setAttribute() {} });
  Object.defineProperty(audio, "src", {
    set(src) {
      this.url = src;
      this.ended = false;
    },
    get() { return this.url; },
  });
  audio.src = first.src;
  audio.play = async () => { played.push(audio.src); };

  const context = {
    AbortController,
    window: {},
    document: {
      createElement: () => assert.fail("Autoplay should reuse the audio element"),
    },
    audioDock: dock,
    activeAudio: audio,
    activeState: first,
    activeNativeState: null,
    closingAudio: null,
    playerClosed: false,
    finishedQueueId: "",
    nativePlaybackRequestId: 0,
    queueEntries: () => entries,
    saveQueue: (next) => entries.splice(0, entries.length, ...next),
    nativeAudioBridge: () => null,
    episodeState: () => first,
    playbackStartPosition: () => 0,
    saveCurrentProgress: (_audio, row) => progress.push(row.dataset.episodeId),
    saveCurrentStateProgress: (_audio, state) => progress.push(state.id),
    setPlayed: () => {},
    updatePlayerProgress: () => {},
    stopNativeNotification: () => {},
    stopOtherAudio: () => {},
    updateVisibleEpisodeActions: () => {},
    updateVisibleEpisodeProgress: () => {},
    recordPlaybackEvent: () => {},
    clearNativeFallback: () => {},
    loadAudio: () => {},
    rememberCurrentState: () => {},
    includePlaybackEntry: () => {},
    setPendingHtmlPlayerState: (element, state) => {
      assert.equal(element, audio);
      context.activeState = state;
    },
    beginPlaybackAttempt: () => 1,
    isCurrentPlaybackAttempt: () => true,
    completePlaybackAttempt: () => true,
    setPlayerStateForState: () => {},
  };
  for (const [name, declaration] of [
    ["resetAudioListeners", "function resetAudioListeners"],
    ["bindEpisodeAudio", "function bindEpisodeAudio"],
    ["playHtmlState", "function playHtmlState"],
    ["playQueuedEntry", "async function playQueuedEntry"],
    ["playNextQueuedAfter", "function playNextQueuedAfter"],
  ]) {
    context[name] = appFunction(declaration, context);
  }
  context.bindEpisodeAudio(audio, article);

  for (const id of ["second", "third", "third"]) {
    audio.ended = true;
    audio.dispatchEvent(new Event("ended"));
    await Promise.resolve();
    assert.equal(context.activeState.id, id);
  }
  assert.deepEqual(played, ["https://example.test/second.mp3", "https://example.test/third.mp3"]);
  assert.deepEqual(progress, ["first", "second", "third"]);
  assert.equal(entries.length, 0);
});

test("startup resume ignores old episodes outside the queue", () => {
  const now = Date.now();
  let saved = { id: "old", position: 120, duration: 3600, updatedAt: now - 8 * 86400000 };
  let queued = false;
  const resumableEpisode = appFunction("function resumableEpisode", {
    window: {},
    safeGet: () => saved,
    lastKey: "last",
    episodeStateMap: () => ({}),
    isQueued: () => queued,
    Date,
  });
  assert.equal(resumableEpisode(), null);
  queued = true;
  assert.equal(resumableEpisode(), saved);
  queued = false;
  saved = { ...saved, updatedAt: now };
  assert.equal(resumableEpisode(), saved);
  saved = { ...saved, completed: true };
  assert.equal(resumableEpisode(), null);
});

test("startup resume waits for a returning account before reading guest history", () => {
  const saved = { id: "guest", position: 120, duration: 3600, updatedAt: Date.now() };
  let ready = false;
  let reads = 0;
  const resumableEpisode = appFunction("function resumableEpisode", {
    window: { TorahPodStorage: { ready: () => ready } },
    safeGet: () => { reads++; return saved; },
    lastKey: "last",
    episodeStateMap: () => ({}),
    isQueued: () => false,
    Date,
  });
  assert.equal(resumableEpisode(), null);
  assert.equal(reads, 0);
  ready = true;
  assert.equal(resumableEpisode(), saved);
});

test("late progress from a previous episode cannot replace the current resume target", () => {
  const writes = [];
  const saveCurrentStateProgress = appFunction("function saveCurrentStateProgress", {
    activeState: { id: "current" },
    progressKey: (id) => `progress:${id}`,
    lastKey: "last",
    safeSet: (key, value) => writes.push([key, value.id]),
    updateResume: () => {},
    window: {},
    Date,
  });
  saveCurrentStateProgress({ currentTime: 60, duration: 3600 }, { id: "previous", duration: 3600 });
  assert.deepEqual(writes, [["progress:previous", "previous"]]);
});

test("unchanged episode refreshes preserve rows and audio while changes still render", () => {
  let writes = 0, docks = 0, actions = 0, progress = 0;
  const audio = {};
  const list = {
    children: [],
    contains: () => true,
    set innerHTML(markup) { writes++; this.children = [{ markup }]; },
  };
  const context = {
    document: { addEventListener() {} },
    activeAudio: audio, dockActiveAudio: () => { docks++; }, setupEpisodes() {},
    updateVisibleEpisodeActions: () => { actions++; },
    updateVisibleEpisodeProgress: () => { progress++; },
  };
  runInNewContext(readFileSync("podcast_feeds/web/listening-pages.js", "utf8"), context);
  context.replaceEpisodeList(list, "first episode");
  const focusedRow = list.children[0];
  context.replaceEpisodeList(list, "first episode");
  assert.equal(list.children[0], focusedRow);
  assert.equal(writes, 1);assert.equal(docks, 1);
  assert.equal(actions, 2);assert.equal(progress, 2);
  context.replaceEpisodeList(list, "changed episode");
  assert.notEqual(list.children[0], focusedRow);
  assert.equal(writes, 2);assert.equal(docks, 2);
  // A paginated append must still be removable when the original list returns.
  list.children.push({ markup: "older episode" });
  context.replaceEpisodeList(list, "changed episode");
  assert.equal(writes, 3);assert.equal(list.children.length, 1);
});

test("player bundle contains current controls and readiness handoff", () => {
  assert.match(app, /playerVolume/);
  assert.match(app, /nativePrompt\("ready"\)/);
  assert.doesNotMatch(app, /playerSleep|sleepTimer|Set a sleep timer/);
});

test("player controls remain localized after a language change", () => {
  for (const content of [app, source]) {
    assert.match(content, /playerSeek\?\.setAttribute\("aria-label", t\("player_progress"\)\)/);
    assert.match(content, /playerVolume\.setAttribute\("aria-label", t\("volume"\)\)/);
  }
});

test("navigation and player landmarks follow the selected language", () => {
  assert.match(app, /document\.querySelectorAll\("\[data-i18n-aria\]"\)/);
  assert.match(app, /\[document\.querySelector\("\.nav"\), "primary_navigation"\]/);
  assert.match(app, /\[player, "audio_player"\]/);
  assert.match(source, /data-i18n-aria="primary_navigation"/);
  assert.match(source, /data-i18n-aria="app_navigation"/);
  assert.match(source, /data-i18n-aria="audio_player"/);
  const messages = JSON.parse(readFileSync("podcast_feeds/web/messages.v1.json", "utf8"));
  assert.equal(messages.he.audio_player, "נגן שמע");
  assert.equal(messages.en.audio_player, "Audio player");
});

test("the seek control exposes its current playback position", () => {
  for (const content of [app, source]) {
    assert.match(content, /playerSeek\.setAttribute\("aria-valuetext", `\$\{formatTime\(position\)\} \/ \$\{formatTime\(duration\)\}`\)/);
    assert.match(content, /playerSeek\.setAttribute\("aria-valuetext", `\$\{formatTime\(position\)\} \/ \$\{duration \? formatTime\(duration\) : "--"\}`\)/);
  }
});

test("the volume control announces and preserves its current level", () => {
  for (const content of [app, source]) {
    assert.match(content, /function updateVolumeControl\(volume = playbackVolume\(\)\)/);
    assert.match(content, /playerVolume\.setAttribute\("aria-valuetext", `\$\{Math\.round\(normalized \* 100\)\}%`\)/);
    assert.match(content, /updateVolumeControl\(volume\)/);
  }
  for (const content of [css, source]) {
    assert.match(content, /\.player-volume:focus/);
  }
});

test("generated asset source retains current player behavior", () => {
  assert.match(source, /playerVolume/);
  assert.match(source, /nativePrompt\("ready"\)/);
  assert.doesNotMatch(source, /playerSleep|sleepTimer|Set a sleep timer/);
});

test("service worker refreshes scripts and styles from network first", () => {
  assert.match(worker, /request\.destination === "script"/);
  assert.match(worker, /request\.destination === "style"/);
  const networkFirst = worker.indexOf('request.destination === "script"');
  const genericCacheFirst = worker.lastIndexOf("caches.match(request)");
  assert.ok(networkFirst >= 0 && networkFirst < genericCacheFirst);
});

test("service worker refreshes catalog and feed data with offline fallback", () => {
  assert.match(worker, /url\.pathname\.endsWith\("\.json"\)/);
  assert.match(worker, /url\.pathname\.endsWith\("\.xml"\)/);
  assert.match(worker, /const freshData/);
  assert.match(worker, /"\.\/catalog\.json"/);
  assert.match(worker, /"\.\/catalog-meta\.json"/);
  assert.match(worker, /"\.\/status\.json"/);
  assert.match(source, /shell_fingerprint_paths/);
  const fingerprintPaths = source.slice(source.indexOf("shell_fingerprint_paths = ("), source.indexOf("fingerprint = hashlib.sha256", source.indexOf("shell_fingerprint_paths = (")));
  assert.doesNotMatch(fingerprintPaths, /index\.html|latest\.json|catalog\.json|catalog-meta\.json|status\.json/);
  assert.match(fingerprintPaths, /assets \/ "app\.js"/);
  assert.match(source, /image_fingerprint_paths = tuple\(sorted\(/);
  assert.match(source, /_write_security_headers\(\)\s+_write_pwa_assets\(\)/);
});

test("accessibility bootstrap repairs legacy pages and preserves navigation context", () => {
  for (const content of [app, source]) {
    assert.match(content, /setupAccessibility\(\)/);
    assert.match(content, /skip_to_content/);
    assert.match(content, /detailsButton\.dataset\.playerDetails/);
    assert.match(content, /aria-modal/);
    assert.match(content, /restoreFocus/);
    assert.match(content, /navigation_failed/);
    assert.match(content, /showUpdateNotice\(\)/);
    assert.match(content, /controllerchange/);
    assert.match(content, /document\.querySelector\("main"\)\?\.focus/);
  }
  assert.doesNotMatch(app, /catch \{\s*location\.href = url\.href/);
});

test("the full player keeps keyboard focus contained", () => {
  for (const content of [app, source]) {
    assert.match(content, /const focusRoot = player\?\.classList\.contains\("is-expanded"\) \? player : openDrawer/);
    assert.match(content, /event\.key === "Tab" && focusRoot/);
    assert.match(content, /node\.getClientRects\(\)\.length > 0/);
    assert.match(content, /event\.shiftKey && document\.activeElement === first/);
    assert.match(content, /document\.activeElement === last/);
  }
});

test("the redesign exposes Explore and direct Queue access", () => {
  const home = readFileSync("public/index.html", "utf8");
  for (const route of ["/", "/explore/", "/search/", "/subscriptions/", "/queue/"]) {
    assert.match(home, new RegExp(`data-nav-route="${route.replaceAll("/", "\\/")}"`));
  }
  assert.doesNotMatch(home, /data-library-drawer|data-queue-drawer/);
  assert.match(source, /function updateDestinationNavigation\(\)/);
  assert.match(css, /@media \(min-width: 901px\)[\s\S]*\.app-bottom-nav/);
});

test("catalog search is lazy, ranked, bounded, and privacy-safe", () => {
  for (const content of [app, source]) {
    assert.match(content, /function searchScore\(query, title, show, author\)/);
    assert.match(content, /const searchingEpisodes = query\.length >= 2/);
    assert.match(content, /const pageSize = 20/);
    assert.match(content, /searchIndexPromise = fetch\(url\.href\)/);
    assert.match(content, /payload\?\.schema_version !== 1/);
  }
  const index = JSON.parse(readFileSync("public/search-index.json", "utf8"));
  assert.equal(index.schema_version, 1);
  assert.ok(index.episodes.length > 0);
  assert.deepEqual(Object.keys(index.episodes[0]).sort(), ["audio_url", "duration", "id", "page_url", "published", "show_slug", "title"]);
  assert.doesNotMatch(JSON.stringify(index.episodes[0]), /description|email/i);
  const shell = worker.slice(worker.indexOf("const SHELL_ASSETS"), worker.indexOf("];", worker.indexOf("const SHELL_ASSETS")));
  assert.doesNotMatch(shell, /search-index\.json/);
});

test("subscription visits migrate once and calculate capped new counts", () => {
  for (const content of [app, source]) {
    assert.match(content, /const showVisitsKey = "torahpod:v1:show-visits"/);
    assert.match(content, /const uxMigrationKey = "torahpod:v1:ux-0\.4\.0-migrated"/);
    assert.match(content, /function migrateShowVisits\(\)/);
    assert.match(content, /function newEpisodeCount\(card\)/);
    assert.match(content, /count > 99 \? "99\+"/);
    assert.match(content, /visits\[state\.slug\] = Date\.now\(\)/);
  }
});

test("mini player expands into a swipeable modal sheet and restores focus", () => {
  for (const content of [app, source]) {
    assert.match(content, /player\.setAttribute\("role", "dialog"\)/);
    assert.match(content, /player\.setAttribute\("aria-modal", "true"\)/);
    assert.match(content, /!player\.hidden && playerExpandedTrigger\?\.isConnected\) playerExpandedTrigger\.focus/);
    assert.match(content, /element\.inert = expanded/);
    assert.match(content, /deltaY < -60/);
    assert.match(content, /deltaY > 80/);
    assert.match(content, /if \(player\?\.classList\.contains\("is-expanded"\)\) setPlayerExpanded\(false\)/);
  }
});

test("player and episode controls use the polished compact hierarchy", () => {
  const home = readFileSync("public/index.html", "utf8");
  for (const content of [app, source]) {
    assert.match(content, /function setPlayerToggle\(playing = false, buffering = false\)/);
    assert.match(content, /updateMiniProgress\(position, duration\)/);
  }
  assert.match(home, /class="player-primary-controls"/);
  assert.match(home, /data-player-mini-progress/);
  assert.match(home, /class="ui-icon"/);
  assert.match(home, /class="episode-more"/);
  assert.match(source, /data-player-elapsed/);
  assert.match(source, /data-player-remaining/);
  assert.match(source, /data-i18n-aria="player_stop"/);
  assert.match(css, /\/\* 0\.4 player and visual polish \*\//);
  assert.match(css, /\.app-player\.is-expanded \.player-primary-controls/);
  assert.match(css, /\.app-player:not\(\.is-expanded\) \.player-volume/);
  assert.match(app, /player\.querySelector\("\.player-secondary-controls"\)/);
  assert.match(app, /function updatePlayerTime\(position = 0, duration = 0\)/);
  assert.match(app, /function setupPolishedPlayerShell\(\)/);
  assert.match(app, /player\?\.classList\.remove\("is-buffering"\);\s+updateResume\(\);/);
});

test("onboarding accessibility labels follow the selected language", () => {
  assert.match(source, /data-i18n-aria="onboarding_steps"/);
  const messages = JSON.parse(readFileSync("podcast_feeds/web/messages.v1.json", "utf8"));
  assert.equal(messages.he.onboarding_steps, "שלבי צירוף פודקאסט");
  assert.equal(messages.en.onboarding_steps, "Podcast onboarding steps");
  for (const language of ["ru", "fr", "es"]) assert.ok(messages[language].onboarding_steps);
});

test("in-place navigation rejects invalid responses and only the newest request may render", () => {
  for (const content of [app, source]) {
    assert.match(content, /new AbortController\(\)/);
    assert.match(content, /navigationController\?\.abort\(\)/);
    assert.match(content, /signal: controller\.signal/);
    assert.match(content, /response\.headers\.get\("content-type"\)/);
    assert.match(content, /contentType\.includes\("text\/html"\)/);
    assert.match(content, /requestId !== navigationRequestId/);
    assert.match(content, /error\?\.name === "AbortError"/);
    assert.match(content, /if \(requestId === navigationRequestId\)/);
    assert.match(content, /navigationTimeoutMs = 30000/);
    assert.match(content, /navigationTimedOut = true/);
    assert.match(content, /window\.clearTimeout\(navigationTimeout\)/);
    assert.match(content, /error\?\.name === "AbortError" && !navigationTimedOut/);
    assert.match(content, /function showNavigationFailure\(url, push, replace = false\)/);
    assert.match(content, /retry\.textContent = t\("navigation_retry"\)/);
    assert.match(content, /navigateTo\(url, \{ push, replace \}\)/);
    assert.match(content, /showNavigationFailure\(url\.href, push, replace\)/);
  }
});

test("in-place navigation does not retain stale list event listeners", () => {
  for (const content of [app, source]) {
    assert.match(content, /listBindingsAbortController\?\.abort\(\)/);
    assert.match(content, /listBindingsAbortController = new AbortController\(\)/);
    assert.match(content, /\{ signal: listBindingSignal \}/);
  }
});

test("future generated pages avoid nested interactive player controls", () => {
  assert.match(source, /class=\"skip-link\" href=\"#main-content\"/);
  assert.match(source, /<main id=\"main-content\" tabindex=\"-1\">/);
  assert.match(source, /class=\"player-expand\" type=\"button\" data-player-details/);
  assert.match(source, /class=\"player-details\" type=\"button\" data-player-open/);
  assert.match(source, /class=\"player-episode-page\" data-player-episode-link/);
  assert.doesNotMatch(source, /class=\"player-main\" role=\"button\"/);
});

test("episodes have stable detail pages shared by lists, search, and the player", () => {
  const index = JSON.parse(readFileSync("public/search-index.json", "utf8"));
  const episode = index.episodes[0];
  assert.match(episode.page_url, /\/episodes\/episode-[a-f0-9]+\//);
  const page = readFileSync(`public/${episode.page_url}index.html`, "utf8");
  assert.match(page, /class=\"episode episode-detail\"/);
  assert.match(page, /data-episode-href=\"\.\/\"/);
  assert.match(page, /data-episode-play/);
  assert.match(source, /def _episode_page_path/);
  assert.match(source, /def _episode_detail_page/);
  assert.match(source, /data-episode-href=\"\{_escape\(episode_href\)\}\"/);
});

test("Hebrew search normalizes diacritics and common punctuation", () => {
  for (const content of [app, source]) {
    assert.match(content, /function normalizeSearchText\(value\)/);
    assert.match(content, /\\u0591-\\u05C7/);
    assert.match(content, /normalizeSearchText\(item\.dataset\.searchItem\)\.includes\(term\)/);
  }
});

test("searches explain when their filters produce no results", () => {
  for (const content of [app, source]) {
    assert.match(content, /className = "list-empty-state"/);
    assert.match(content, /emptyState\.textContent = t\("no_search_results"\)/);
  }
});

test("show pages offer accessible RSS link copying", () => {
  for (const content of [app, source]) {
    assert.match(content, /function setupFeedCopyButtons\(\)/);
    assert.match(content, /data-copy-feed/);
    assert.match(content, /navigator\.clipboard\.writeText/);
    assert.match(content, /announceAppStatus\(t\("feed_copied"\)\)/);
  }
});

test("episodes offer native sharing with a clipboard fallback", () => {
  for (const content of [app, source]) {
    assert.match(content, /data-share-episode/);
    assert.match(content, /function shareEpisode\(article\)/);
    assert.match(content, /navigator\.share\(payload\)/);
    assert.match(content, /navigator\.clipboard\.writeText\(url\)/);
    assert.match(content, /function episodeShareUrl\(article\)/);
    assert.match(content, /replace\(\/-library-recent\$\/, ""\)/);
  }
});

test("Android notification seek actions reach browser-based playback", () => {
  for (const content of [app, source]) {
    assert.match(content, /command === "seekBy"/);
    assert.match(content, /Number\(payload\?\.seconds\)/);
    assert.match(content, /activeAudio\.currentTime = Math\.max\(0/);
  }
});

test("HTML playback failures offer localized retries without accepting stale events", () => {
  for (const content of [app, source]) {
    assert.match(content, /playbackStartupTimeoutMs = 30000/);
    assert.match(content, /function isCurrentPlaybackAttempt\(audio, attemptId\)/);
    assert.match(content, /activeAudio === audio/);
    assert.match(content, /playbackAttemptId === attemptId/);
    assert.match(content, /audio\.addEventListener\("error"/);
    assert.match(content, /\.catch\(\(\) => failPlaybackAttempt/);
    assert.match(content, /failPlaybackAttempt\(audio, state, article, retry, "stalled"/);
    assert.match(content, /saveCurrentProgress\(audio, article\)/);
    assert.match(content, /saveCurrentStateProgress\(audio, state\)/);
    assert.match(content, /button\.dataset\.i18n = "playback_retry"/);
    assert.match(content, /function resumeHtmlPlayback\(\)/);
  }
});

test("About diagnostics expose only a privacy-safe playback projection", () => {
  for (const content of [app, source]) {
    assert.match(content, /function diagnosticsReport\(\)/);
    assert.match(content, /safeArray\(playbackDebugKey\)\.slice\(-20\)/);
    assert.match(content, /appVersion: appMatch \? appMatch\[1\] : "web"/);
    assert.match(content, /siteVersion/);
    assert.match(content, /online: navigator\.onLine !== false/);
    assert.match(content, /page: location\.pathname/);
    assert.match(content, /type: \/\^\[a-z0-9-\]/);
    assert.match(content, /position: Number\.isFinite\(rawPosition\)/);
    assert.match(content, /data-copy-diagnostics/);

    const diagnosticsStart = content.indexOf("function diagnosticsReport()");
    const diagnosticsEnd = content.indexOf("async function copyDiagnostics()", diagnosticsStart);
    const reportBody = content.slice(diagnosticsStart, diagnosticsEnd);
    assert.doesNotMatch(reportBody, /event\?\.(id|title|page|src|url|email)/);
    assert.doesNotMatch(reportBody, /location\.(href|search|hash)/);
    assert.doesNotMatch(reportBody, /document\.cookie|localStorage\./);
  }
});

test("shared episode links visibly identify their target", () => {
  for (const content of [app, source]) {
    assert.match(content, /function hashTarget\(hash = location\.hash\)/);
    assert.match(content, /decodeURIComponent\(hash\.slice\(1\)\)/);
    assert.match(content, /document\.getElementById\(fragment\)/);
    assert.match(content, /function highlightSharedEpisode\(\)/);
    assert.match(content, /article\.classList\.add\("is-deep-linked"\)/);
  }
  for (const content of [css, source]) {
    assert.match(content, /\.episode\.is-deep-linked/);
  }
});

test("queue supports autoplay handoff, touch reorder, links, and navigation cleanup", () => {
  for (const content of [app, source]) {
    assert.match(content, /command === "ended"/);
    assert.match(content, /function bindQueueDrag\(list\)/);
    assert.match(content, /data-queue-drag-handle/);
    assert.match(content, /queue-meta/);
    assert.match(content, /history\.back\(\)/);
    assert.match(content, /function setupHomeNavButton\(\)/);
    assert.match(content, /appStatus\.hidden = true/);
    assert.match(content, /function upcomingQueueEntries\(\)/);
    assert.match(content, /const next = remaining\[0\]/);
    assert.doesNotMatch(content, /link\.textContent = `⌂ \$\{t\("home"\)\}`/);
  }
});

test("marking an episode unplayed clears completed listening state", () => {
  for (const content of [app, source]) {
    assert.match(content, /if \(!played\) \{/);
    assert.match(content, /progress\?\.completed\) safeRemove\(progressKey\(state\.id\)\)/);
    assert.match(content, /last\?\.id === state\.id && last\.completed\) safeRemove\(lastKey\)/);
    assert.match(content, /updateEpisodeProgress\(article\)/);
  }
});

test("production headers block inline injection and isolate the app safely", () => {
  for (const content of [headers, source]) {
    assert.doesNotMatch(content, /unsafe-inline/);
    assert.match(content, /script-src-attr 'none'/);
    assert.match(content, /style-src 'self'; style-src-attr 'none'/);
    assert.match(content, /Strict-Transport-Security: max-age=31536000/);
    assert.match(content, /X-Frame-Options: DENY/);
    assert.match(content, /X-Permitted-Cross-Domain-Policies: none/);
    assert.match(content, /Cross-Origin-Opener-Policy: same-origin/);
    assert.match(content, /Cross-Origin-Resource-Policy: same-site/);
    assert.match(content, /Origin-Agent-Cluster: \?1/);
  }
  assert.doesNotMatch(app, /\.style\.|cssText|setAttribute\(["']style/);
  assert.doesNotMatch(source, /style=\"/);
});

test("styles do not request third-party fonts that the CSP blocks", () => {
  for (const content of [css, source]) {
    assert.doesNotMatch(content, /fonts\.googleapis\.com/);
  }
});

test("styles honor reduced-motion preferences beyond entrance animations", () => {
  for (const content of [css, source]) {
    assert.match(content, /@media \(prefers-reduced-motion: reduce\)/);
    assert.match(content, /transition-duration: 0\.01ms !important/);
    assert.match(content, /animation-duration: 0\.01ms !important/);
  }
});
