# Five-language release candidate

## Scope and baseline

The candidate starts from `55c5387382d` on origin/main, which had 22 shows and 8,072 tracked public files. The planning revision was `34772f73a42`. The candidate adds the 12 approved linked publisher feeds, bringing the catalog to 34 shows. The existing Hebrew Jacobson show remains separate from English All Classes. Kerem B’Yavneh is excluded.

Hebrew is the default on web and Android. English, Russian, French and Spanish share the versioned message catalog. Discover stores a local selection of one or more languages, including All. An actual interface language change resets the selection. Home suggestions and recent episodes use that selection. Following, search, library and playback remain global.

## Measurements

The initial publisher audit is in `launch-feed-audit.json`. It records raw items, distinct audio URLs and four range requests per feed. The Parsha Podcast has 999 items and 810 distinct audio URLs. All other feeds had distinct audio URLs for every item. Éclairages sur la Paracha returned HTTP 403 for its four sampled audio requests from this environment. A subsequent retry returned 200 for the publisher pages and 403 for both sampled audio URLs. Check playback from a normal client before release. The other 44 initial requests returned HTTP 206.

The candidate has 17,666 indexed episodes and 17,727 episode URLs, including 61 retained URLs outside the search index. The static output has 18,810 files and 403,809,065 bytes. The Cloudflare package has 1,341 files and 424,732,572 bytes, with 256 episode groups. The largest group is 1,723,443 bytes and the largest file is the 7,105,636-byte search index. These figures exclude the target-specific deployment receipt and can change with new episodes.

The static tree remains the GitHub Pages output. Cloudflare receives grouped HTML through a Pages Function, with static assets and original episode URLs preserved. All 17,727 episode bodies were compared byte-for-byte. A local Wrangler preview also checked three routes, repeated GETs, HEAD, a missing route and the home page. The first request took 485 ms and the median of 12 GETs was 100 ms on this machine. Local timings do not establish production latency or CPU usage.

At a conservative 20,000-file Pages allowance, the static tree has 1,190 files of headroom and the grouped tree has 18,659. At a 25 MiB per-file limit, the search index is the largest current asset and could grow to about 3.7 times its current size. Growth is not uniform, and these are capacity estimates. Confirm the actual plan, deployment limits, Functions invocation allowance, traffic and CPU measurements before release. GitHub Pages limits and Cloudflare limits should be checked again at release time.

## Verification and rollout

The fixed-instant offline rebuild reproduced all 18,810 files. The Python suite passed 267 tests and the Node suite passed 119 tests. The browser language regression and axe accessibility checks passed. All 50 scenarios in the five-language 320px text reflow matrix passed with isolated browser state and a range-aware audio fixture. The supplementary short-screen, keyboard and resize experiments passed. Android bridge policy and version checks passed. Both preview and production debug APKs built with Gradle 8.14.3 and JDK 21. Their signatures, package IDs, version 0.6.0 (23), minimum SDK 24 and target SDK 36 were verified. Physical device playback and background controls remain unverified.

Build and validate using `python -m podcast_feeds.build`, `python -m podcast_feeds.validate` and the existing project checks. For a retained release set `TORAH_POD_RELEASE_RENDER=1` and a fixed `TORAH_POD_BUILD_INSTANT` after capturing linked snapshots. The ordinary sync workflow refreshes linked feeds and keeps the last valid snapshot on failure. Linked feeds are excluded from subscriber notification source types. The staging scripts do not submit onboarding requests.

Build the Cloudflare package into a new directory with `python -m podcast_feeds.cloudflare_package public <new-directory>`. For a local preview, run Wrangler Pages dev from that directory with a compatibility date supported by the installed runtime, then run `python scripts/verify_cloudflare_preview.py` from the repository root. The production deployment workflows create the package after adding the target receipt. GitHub Pages continues to deploy the static tree.

Before promotion, verify the isolated preview on web and both Android flavors, including five-language selection, playback, background controls, follow/search/library and 200% text. Confirm publisher permissions and the blocked audio sample, inspect the actual Cloudflare plan and quotas, and retain the previous validated release. No production deployment, notification or purchase was performed for this candidate.

For rollback use the existing deployment workflows with the exact retained revision and release ID and the rollback flag where supported. Verify both hosts’ deployment receipts and a sample of old episode URLs. Older revisions without the packager use their static tree only when it fits the conservative file limit. Revert the source change separately before resuming normal sync so the next scheduled deployment does not reintroduce it.
