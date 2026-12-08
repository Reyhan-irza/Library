// Relay for Indonesia OneSearch (Perpusnas union catalogue) RSS search
// results: onesearch.id sends no CORS headers, so the website cannot read it
// directly. The Android app fetches it natively and does not use this.

const UPSTREAM = "https://onesearch.id/Search/Results";

export async function GET(request: Request): Promise<Response> {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  // ISBN / ISSN only: digits, X and hyphens.
  if (!/^[0-9Xx-]{8,17}$/.test(q)) {
    return new Response("invalid query", { status: 400 });
  }
  const url = `${UPSTREAM}?lookfor=${encodeURIComponent(q)}&type=AllFields&view=rss&limit=20`;
  try {
    const upstream = await fetch(url, {
      headers: { accept: "application/rss+xml, application/xml;q=0.9, */*;q=0.1" },
      signal: AbortSignal.timeout(8000),
    });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.ok ? 200 : 502,
      headers: {
        "content-type": "application/rss+xml; charset=utf-8",
        "cache-control": upstream.ok ? "public, s-maxage=86400, stale-while-revalidate=604800" : "no-store",
      },
    });
  } catch {
    return new Response("upstream unavailable", { status: 504 });
  }
}
