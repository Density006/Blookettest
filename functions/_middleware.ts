/**
 * Cloudflare Pages middleware.
 *
 * Cloudflare Pages serves the contents of `Blooket-Cheats-main/` as
 * static assets (see wrangler.toml). This middleware:
 *   1. Maps `/` to /cheats/Bookmarklets.html.
 *   2. Substitutes the literal `__BLOOKET_CHEATS_CDN__` placeholder
 *      with the live deploy origin in any text/HTML/JS response, so
 *      the bookmarklets fetch their autoupdate PNGs from this same
 *      deployment instead of raw.githubusercontent.com.
 */

interface Env {
    ASSETS: { fetch: (req: Request) => Promise<Response> };
}

const PLACEHOLDER = "__BLOOKET_CHEATS_CDN__";

const TEXTY = (ct: string): boolean =>
    ct.includes("text/") ||
    ct.includes("javascript") ||
    ct.includes("json") ||
    ct.includes("xml");

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
    const url = new URL(request.url);
    const baseUrl = `${url.protocol}//${url.host}`;

    if (url.pathname === "/" || url.pathname === "") {
        url.pathname = "/cheats/Bookmarklets.html";
    }

    const response = await env.ASSETS.fetch(new Request(url.toString(), request));
    const contentType = response.headers.get("content-type") || "";

    if (!TEXTY(contentType)) return response;

    const body = await response.text();
    const rewritten = body.split(PLACEHOLDER).join(baseUrl.replace(/\/+$/, ""));

    const headers = new Headers(response.headers);
    headers.set("access-control-allow-origin", "*");

    return new Response(rewritten, {
        status: response.status,
        statusText: response.statusText,
        headers,
    });
};

declare global {
    type PagesFunction<E = unknown> = (ctx: {
        request: Request;
        env: E;
        params: Record<string, string | string[]>;
        next: () => Promise<Response>;
        waitUntil: (p: Promise<unknown>) => void;
    }) => Promise<Response> | Response;
}
