// Copied into the matching Pages release as functions/[show]/episodes/[[episode]].js.
export async function onRequest({ request, env }) {
  if (!["GET", "HEAD"].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const url = new URL(request.url);
  const match = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)\/episodes\/episode-([0-9a-f]{16})(?:\/|\/index\.html)?$/.exec(url.pathname);
  if (!match) return new Response("Not found", { status: 404 });
  const group = new URL("/_episode-groups/" + match[2].slice(0, 2) + ".bin", url);
  const response = await env.ASSETS.fetch(new Request(group));
  if (response.status !== 200) return new Response(null, { status: 502 });
  const bytes = new Uint8Array(await response.arrayBuffer());
  const end = bytes.indexOf(10);
  if (end < 0) return new Response(null, { status: 502 });
  const payload = JSON.parse(new TextDecoder().decode(bytes.subarray(0, end)));
  const entry = payload.pages[match[1] + "/" + match[2]];
  if (!entry) return new Response("Not found", { status: 404 });
  const [offset, length] = entry;
  const start = end + 1 + offset;
  if (offset < 0 || length <= 0 || start + length > bytes.length) {
    return new Response(null, { status: 502 });
  }
  const headers = new Headers(payload.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  return new Response(request.method === "HEAD" ? null : bytes.subarray(start, start + length), { status: 200, headers });
}
