# Five-language release candidate

**Decision on 30 December 2026 — go for isolated preview, no-go for production.** This pass stayed local. There was no push, public submission, deployment, notification, paid upgrade or change to a live account. The candidate still needs a real Android playback session, host measurements, publisher review and a rehearsal of both deployment and recovery.

## Candidate and reproducibility

The original baseline was `55c5387382d` with 22 shows and 8,072 tracked public files. This hardening pass continues `0122256d3b6` and `5383ff54cc4` in the existing feature worktree. The tested code and public bytes are at **`523938756e8ac583aacaf6db20d5f19427e84d6f`**. The report is a separate documentation commit. Use the tested revision when reproducing these local IDs.

| Input or output | Verified value |
| --- | --- |
| Python and release environment | Python 3.12, `TORAH_POD_RELEASE_RENDER=1`, `TORAH_POD_BUILD_INSTANT=2026-12-30T12:42:25+02:00` |
| Shared static output | 18,811 files, 404,762,285 bytes |
| Cloudflare input including routing code | 1,343 files, 406,077,470 bytes, 256 groups |
| Largest file on both hosts | `search-index.json`, 7,105,636 bytes |
| Largest group | `c3.bin`, 1,627,521 bytes, 91 pages, 6,304-byte index before the newline |
| Local release ID | `c86e357e49d90208ed3583ffd35dc24e03cf532667b4893f746af7161f3d0e42` |
| Retained ZIP | 135,520,481 bytes, SHA-256 `a53c655d8303900f0c5425fc812a55698c56324ce47c878372ec5bf64e40e552` |
| Cloudflare directory digest from both sources | `d36da05e08c42bac49a7e382cea1d6f1dd204aeb527e689f46b68bb5f89e1bc0` |

Both packages exclude the host-specific deployment receipt, which adds one file and changes the deployed digest. The local bundle is in `tmp/candidate-release`. It is not retained remotely. The ordinary deployment check rejected the feature revision because it is outside main. A merged release needs its own validation and ID.

Use the release environment above and the checked-in snapshots. Run `python -m podcast_feeds.build`, `python scripts/check-public-accounts.py`, `python -m podcast_feeds.validate` and `python scripts/verify_offline_rebuild.py`. The rebuild compared all 18,811 files with zero differences. The verifier now defaults to the checked-out commit time when no instant is supplied. The Windows build normalizes generated text to LF.

## Language and catalog checks

Hebrew remains the default and the only right-to-left interface. The 311 keys per locale cover the same messages and placeholders. The account menu, publisher, deletion and conflict states, onboarding validation and responses, diagnostics language, contact email, list counts, episode labels and network notices use the selected language. Standalone privacy and account deletion documents open in the saved language and keep readable sections without scripts. Review the new policy translations with fluent speakers before publishing.

Onboarding binds once to each form, reads current translations, and preserves the podcast language as the interface changes. Both public and signed-in publisher requests carry `showLanguage`. The approval step accepts supported regional variants, rejects missing or unsupported language for manual review and stops on a conflict with an existing show before adding sources. A French podcast passed through Hebrew menus in both browser fixtures. Local interception prevented actual submissions.

The 34 shows comprise 23 Hebrew, four English, two Russian, two French and three Spanish shows. Both Jacobson subscriptions remain separate. All 17,666 search records and 17,727 episode paths matched the reviewed candidate, including 61 outside search. Every episode page now references the same version of the message asset. Retained pages keep their original playback data. Publisher audio stays at its original URLs.

| Launch show | Snapshot items | Indexed episodes | Edge samples passed |
| --- | ---: | ---: | ---: |
| Rabbi Yoav Akrish | 316 | 316 | 2 |
| Tanya With Rabbi Gordon | 21 | 21 | 2 |
| The Rabbi Sacks Legacy | 500 | 500 | 2 |
| The Parsha Podcast | 999 | 810 | 2 |
| Rabbi YY Jacobson’s All Classes | 1,588 | 1,588 | 2 |
| Тора-каст | 150 | 150 | 2 |
| Недельные главы Торы | 563 | 563 | 2 |
| Éclairages sur la Paracha | 240 | 240 | 2 |
| Un moment de Torah | 545 | 545 | 2 |
| Historias Jasídicas | 762 | 762 | 2 |
| Rabino Amram Anidjar | 1,025 | 1,025 | 2 |
| BEST SHIURIM | 3,654 | 3,654 | 2 |

The Parsha Podcast has 189 repeated audio URL occurrences in the [initial audit](../launch-feed-audit.json). The other 11 feeds have distinct audio URLs for each entry. No launch feed was removed or substituted.

### Playback evidence

The original Python audit returned 206 on 44 probes and 403 on four Ausha probes. A repeat using the original Python range request on the latest and oldest Éclairages entries returned HTML 403 from Cloudflare at `audio.ausha.co` before redirection. Through the local Torah Pod player, headless Edge received 302 redirects to the publisher’s audio hosts followed by 206 responses, including at the midpoint. The 27 December 2026 and 8 January 2022 entries resumed beyond 1,906 and 1,809 seconds respectively. The earlier .NET 206 results are consistent with client-dependent behavior. The exact filtering rule is unknown. No proxy, URL change or access workaround was used.

The most recent and oldest indexed entry of each launch feed advanced, paused, sought to the midpoint and resumed in Edge, 24 of 24. The checks observed real media time and seek completion, not audible quality. Local evidence is in `tmp/render-audio.log`. The final changes after playback were sign-in copy and standalone documents. Audio URLs and player logic stayed unchanged. Android networking and device playback remain open.

## Delivery, updates and capacity

GitHub Pages keeps every static episode file. The Cloudflare workflow checks out the requested revision, uses either its public tree or a verified retained extraction, adds the target receipt and packages with that revision’s Function. Pull-request validation exercises the grouped build. Each group begins with one JSON line of response headers and byte offsets, followed by unescaped static HTML. The Function fetches one same-release asset and parses only the index. It still reads the entire group. GET and HEAD reapply the security headers and require revalidation. Missing keys return 404, and asset failures return an upstream error. An explicit Cloudflare 404 page prevents unknown shows from resolving to the home page.

The generated [Pages routing rules](https://developers.cloudflare.com/pages/functions/routing/) include exactly 34 per-show episode prefixes, longest 68 characters. Episode navigations, HEAD, bots and invalid paths under those prefixes can each consume an invocation. Home, Discover, show roots, feeds, metadata, artwork, scripts and group assets fall outside those prefixes. The rule list and Function bytes are checked during packaging. The package fails on the conservative count, route or file size limits. The scope follows the generated rules. Verify invocation counters on a hosted preview.

Both checkout and retained extraction passed byte-for-byte comparison for **all 17,727 routes**. Retained validation also checks indexed IDs and audio URLs against each static page, linked snapshots, account assets and Git provenance. Local Wrangler 4.113.0 tested five routes including a retained link and a page in the heaviest group. GET, HEAD, slashless, explicit index, query, wrong-show and unknown-show cases passed. The first GET took 170.4 ms and the median of 20 GETs was 38.1 ms. Five static control requests took 23–60 ms. The initial candidate’s local median was 100 ms on a different sample. These local observations do not predict edge latency.

On this Windows host a 100-iteration Node benchmark spent about 5.8 ms of process CPU per parse of the previous largest group. The new format avoids parsing 91 HTML strings per request. A separate 500-request Node run with an in-memory asset binding, response construction and body reads averaged about 6.0 ms of process CPU per request. These measurements cover different work and cannot certify a Workers CPU budget.

The service worker fingerprints shared messages and account scripts. It handles both document and internal navigation network-first, caches successful HTML, excludes account configuration and authenticated requests, and only removes old Torah Pod shell caches. Registration also works after the load event. A changed controller offers a localized refresh without forcing a listening session to reload. Offline reopening passed for a visited episode and Discover. Test replacement of a previously deployed worker with active playback on a real preview, including old wrappers and cached pages.

[Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/) list 20,000 files on Free and 25 MiB per asset. With the receipt, grouped delivery leaves 18,656 files of headroom and a static Cloudflare rollback would leave 1,188. The [GitHub Pages site limit](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) is 1 GB. The current static output uses about 40.5% of a decimal GB. The search index has roughly 3.7 times its present size available in total before reaching the asset cap.

The last 30 and 90 complete days in this snapshot contain 490 and 1,442 indexed episodes. At 16–16.3 new episodes per day plus one metadata file per 20 entries, the static Cloudflare fallback could reach 20,000 files around 9–10 March 2027. This assumes net additions and no new shows. At about 17.9 KB of HTML and an illustrative extra 1 KB per episode, the static backup could approach 1 GB in spring 2032. At current bytes per search record the index could reach 25 MiB around 2035. Recalculate each release because archives, removals, artwork and page size can change these estimates.

[Pages Functions share the Workers allowance](https://developers.cloudflare.com/pages/functions/pricing/). [Workers Free limits](https://developers.cloudflare.com/workers/platform/limits/) list 100,000 requests per day and 10 ms CPU per HTTP invocation. For illustration, 10,000 daily listeners opening four episode pages plus 20,000 crawler requests would consume 60,000 requests before other Workers. No account tier, production bot mix, traffic, cache behavior or edge CPU telemetry was available. Check combined daily usage, CPU percentiles, errors and latency under representative traffic before promotion.

## Verification and remaining gates

- Python passed 268 tests. Node passed 120 across site, discovery, listening, history, search, accounts, both Workers and the Pages Function. All 34 local feed validations and the public accounts check passed.
- Chromium and Edge passed the language browser suite. It checks visible text, accessible names, direction, saved selection, diagnostics, direct loads, internal navigation, form validity, localized failure, the signed-in publisher fixture, policy pages, mixed follows and offline revisits. The offline test verifies network failure and dispatches an offline event if the browser still reports a connected interface. Discover passed the 4 → 27 → 27 → 2 sequence and All showed 34. French suggestions stayed French with Hebrew and Russian follows.
- Chromium passed 50 cases at 320 pixels across five views, five languages and two text sizes, plus 12 short-screen cases and 17 supplementary observations. Four axe scans reported no violations. Color contrast in the Hebrew mobile queue and compact-player search scans needs manual review. Local screenshots and results are in `tmp/text-reflow` and `tmp/accessibility`.
- Android passed 20 trusted-bridge checks and the version check. JDK 21 and Gradle 8.14.3 built both debug variants. APK v2 signatures, package IDs `com.torahpod.app` and `com.torahpod.app.preview`, version 0.6.0 (23), minimum SDK 24 and target SDK 36 were verified. Startup, refresh, offline, retry, notification channels and playback actions use resources selected from the saved interface language. No device was attached and the SDK lacked an emulator executable.
- Before release, confirm publisher rights, attribution, artwork and language assignments. Check live authentication, sync, account deletion, global search, queue, history and saved playback in an isolated preview. Check Android deep links, recent and older clips, seeking, audio focus, background and lock-screen controls, language changes during playback, offline startup and both old/new app-site combinations. Verify real sharing previews, reported contrast gaps, the next linked refresh and notification suppression. Do not send subscriber alerts for the archive.

## Recovery rehearsal

Record the actual current revision, retained release ID and deployment receipt for each host first. Rehearse both hosts in isolation. With artifact mode enabled, use the exact earlier main revision and its matching release ID with the workflow rollback flag. The preflight still requires main ancestry. The flag skips newer-main reconciliation during recovery. Redeploy the Function, routes and groups from the same checkout together. A release predating the packager uses its static output only after count and size checks. Keep GitHub Pages independently recoverable. Check both receipts, representative indexed and retained URLs, static feeds, playback and library state. Revert the source change separately before ordinary sync resumes. Live recovery, hosted preview and remote artifact retrieval were outside this local pass.
