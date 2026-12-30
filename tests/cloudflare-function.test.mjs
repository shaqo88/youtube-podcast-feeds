import test from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../podcast_feeds/cloudflare/episode-function.mjs";

test("episode routes preserve HTML and headers and reject incorrect shows", async () => {
  const html = '<html>שיעור · урок · leçon<audio src="https://publisher.test/audio.mp3"></audio></html>';
  const env = { ASSETS: { async fetch(request) {
    assert.equal(new URL(request.url).pathname, "/_episode-groups/ab.bin");
    return new Response(JSON.stringify({ headers: { "X-Content-Type-Options": "nosniff" },
      pages: { "show/ab0123456789abcd": [2, Buffer.byteLength(html)] } }) + "\nXX" + html + "tail");
  } } };
  const url = "https://example.test/show/episodes/episode-ab0123456789abcd/";
  for (const suffix of ["", "index.html", "?from=share"]) {
    const response = await onRequest({ request: new Request(url + suffix), env });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
    assert.equal(await response.text(), html);
  }
  const head = await onRequest({ request: new Request(url, { method: "HEAD" }), env });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  assert.equal((await onRequest({ request: new Request(url.replace("/show/", "/other/")), env })).status, 404);
  assert.equal((await onRequest({ request: new Request(url, { method: "POST" }), env })).status, 405);
});
