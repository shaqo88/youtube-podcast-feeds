// Copied into the matching Pages release as functions/[show]/episodes/[[episode]].js.
export async function onRequest({ request, env }) {
  if (!["GET", "HEAD"].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const url = new URL(request.url);
  const match = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)\/episodes\/episode-([0-9a-f]{16})(?:\/|\/index\.html)?$/.exec(url.pathname);
  if (!match) return new Response("Not found", { status: 404 });
  const group = new URL("/_episode-groups/" + match[2].slice(0, 2) + ".json", url);
  const response = await env.ASSETS.fetch(new Request(group));
  if (!response.ok) return new Response("Not found", { status: 404 });
  const payload = await response.json();
  const page = payload.pages[match[1] + "/" + match[2]];
  if (typeof page !== "string") return new Response("Not found", { status: 404 });
  const headers = new Headers(payload.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  return new Response(request.method === "HEAD" ? null : page, { status: 200, headers });
}
