/**
 * Vercel serverless adapter — delegates to bookmarklets.ts.
 *
 * vercel.json rewrites every incoming request to this single function
 * with the original path forwarded in the `path` query parameter, so
 * one deployment serves the entire bookmarklet bundle.
 */

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { baseUrlFromRequest, serveAsset } from "../bookmarklets";

function pathFromRequest(req: VercelRequest): string {
    const q = req.query.path;
    if (typeof q === "string" && q.length) return q.startsWith("/") ? q : "/" + q;
    if (Array.isArray(q) && q.length) return "/" + q.join("/");

    // Fallback: take the request URL but strip a leading "/api/serve".
    const raw = (req.url || "/").split("?")[0];
    return raw.replace(/^\/api\/serve/, "") || "/";
}

export default async function handler(
    req: VercelRequest,
    res: VercelResponse,
): Promise<void> {
    const baseUrl = baseUrlFromRequest(req);
    const requestPath = pathFromRequest(req);

    const asset = await serveAsset(requestPath, baseUrl);

    for (const [k, v] of Object.entries(asset.headers)) {
        res.setHeader(k, v);
    }
    res.status(asset.status);

    if (Buffer.isBuffer(asset.body)) {
        res.end(asset.body);
    } else {
        res.send(asset.body);
    }
}
