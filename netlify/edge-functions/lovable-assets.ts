// Images uploaded in Lovable (logo, room photos) are referenced as /__l5e/assets-v1/... and only Lovable's
// hosting serves that path. Proxy them from the live site. This has to be an edge function: the app's server
// function claims every path, and Netlify runs functions before netlify.toml rewrites.
const ORIGIN = "https://apod.sg";

export default async (request: Request) => {
  const url = new URL(request.url);
  const upstream = await fetch(`${ORIGIN}${url.pathname}${url.search}`, {
    headers: { accept: request.headers.get("accept") ?? "*/*" },
  });
  // fetch() has already decoded the body, so the upstream encoding and length no longer apply.
  const headers = new Headers(upstream.headers);
  headers.delete("content-encoding");
  headers.delete("content-length");
  return new Response(upstream.body, { status: upstream.status, headers });
};

export const config = { path: "/__l5e/assets-v1/*" };
