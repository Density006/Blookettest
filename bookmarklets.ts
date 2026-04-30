/**
 * Blooket-Cheats — self-hosted bookmarklet bundle.
 *
 * This TypeScript module replaces the original Blooket-Cheats-main.zip.
 * It exposes the bookmarklet asset tree (HTML index, minified scripts,
 * autoupdate timestamp PNGs, GUI icons, tutorial images) as a single
 * runtime API so the bookmarklets no longer need to talk to
 * raw.githubusercontent.com or gui-logger.onrender.com.
 *
 * The patched scripts contain the literal placeholder string
 *   __BLOOKET_CHEATS_CDN__/
 * everywhere that used to reference
 *   https://raw.githubusercontent.com/Blooket-Council/Blooket-Cheats/main/
 * `serveAsset` resolves that placeholder against the request host so
 * the bookmarklets fetch their autoupdate PNGs from the same Vercel /
 * Cloudflare deployment that served the bookmarklet itself.
 *
 * Telemetry image pings to gui-logger.onrender.com have been stripped
 * from every script and from Bookmarklets.html during repository prep.
 */

import { promises as fs } from "node:fs";
import * as path from "node:path";

export const PLACEHOLDER = "__BLOOKET_CHEATS_CDN__";

const ROOT_DIR = path.join(__dirname, "Blooket-Cheats-main");

const TEXT_EXTENSIONS = new Set([
    ".html", ".js", ".css", ".md", ".txt", ".json", ".yml", ".yaml", ".map",
]);

const CONTENT_TYPES: Record<string, string> = {
    ".html": "text/html; charset=utf-8",
    ".js":   "application/javascript; charset=utf-8",
    ".mjs":  "application/javascript; charset=utf-8",
    ".css":  "text/css; charset=utf-8",
    ".md":   "text/markdown; charset=utf-8",
    ".txt":  "text/plain; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png":  "image/png",
    ".jpg":  "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif":  "image/gif",
    ".svg":  "image/svg+xml",
    ".ico":  "image/x-icon",
    ".webp": "image/webp",
};

export interface AssetResponse {
    status: number;
    headers: Record<string, string>;
    body: Buffer | string;
}

/**
 * Resolve a request path to a file under Blooket-Cheats-main, blocking any
 * traversal outside that subtree.
 */
function resolveAssetPath(requestPath: string): string | null {
    const cleaned = decodeURIComponent(requestPath).replace(/^\/+/, "");
    const resolved = path.resolve(ROOT_DIR, cleaned);
    if (resolved !== ROOT_DIR && !resolved.startsWith(ROOT_DIR + path.sep)) {
        return null;
    }
    return resolved;
}

/** Substitute the CDN placeholder for the live deploy host. */
export function inject(text: string, baseUrl: string): string {
    const trimmed = baseUrl.replace(/\/+$/, "");
    return text.split(PLACEHOLDER).join(trimmed);
}

/** Build the canonical base URL from a Request / VercelRequest. */
export function baseUrlFromRequest(req: {
    headers: Record<string, string | string[] | undefined>;
}): string {
    const host =
        (req.headers["x-forwarded-host"] as string | undefined) ||
        (req.headers["host"] as string | undefined) ||
        "localhost:3000";
    const proto =
        (req.headers["x-forwarded-proto"] as string | undefined) ||
        (host.startsWith("localhost") ? "http" : "https");
    return `${proto}://${host}`;
}

/**
 * Serve a single asset. Text-format files have the CDN placeholder
 * substituted; binary files (PNGs, etc.) are returned untouched.
 *
 * Pass "" or "/" to get the bookmarklet index (Bookmarklets.html).
 */
export async function serveAsset(
    requestPath: string,
    baseUrl: string,
): Promise<AssetResponse> {
    const trimmed = requestPath.replace(/^\/+|\/+$/g, "");
    const target =
        trimmed === "" || trimmed === "index.html"
            ? "cheats/Bookmarklets.html"
            : trimmed;

    const resolved = resolveAssetPath(target);
    if (!resolved) {
        return notFound();
    }

    let stat;
    try {
        stat = await fs.stat(resolved);
    } catch {
        return notFound();
    }

    if (stat.isDirectory()) {
        // Directory listing isn't useful here; clients always know the path.
        return notFound();
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = CONTENT_TYPES[ext] || "application/octet-stream";

    if (TEXT_EXTENSIONS.has(ext)) {
        const raw = await fs.readFile(resolved, "utf8");
        const body = inject(raw, baseUrl);
        return {
            status: 200,
            headers: {
                "content-type": contentType,
                "cache-control": "public, max-age=300",
                "access-control-allow-origin": "*",
            },
            body,
        };
    }

    const buf = await fs.readFile(resolved);
    return {
        status: 200,
        headers: {
            "content-type": contentType,
            "cache-control": "public, max-age=86400",
            "access-control-allow-origin": "*",
        },
        body: buf,
    };
}

function notFound(): AssetResponse {
    return {
        status: 404,
        headers: { "content-type": "text/plain; charset=utf-8" },
        body: "Not found",
    };
}

/**
 * Convenience for hosting platforms (Cloudflare Workers, Deno Deploy, etc.)
 * that speak the Web standard fetch handler API.
 */
export async function fetchHandler(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const baseUrl = `${url.protocol}//${url.host}`;
    const asset = await serveAsset(url.pathname, baseUrl);
    return new Response(asset.body as BodyInit, {
        status: asset.status,
        headers: asset.headers,
    });
}

export default fetchHandler;
