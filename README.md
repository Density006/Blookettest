# Blookettest

Self-hosted [Blooket-Cheats](https://github.com/Blooket-Council/Blooket-Cheats)
bookmarklet bundle. The original `Blooket-Cheats-main.zip` has been replaced
with the unzipped tree plus a TypeScript module (`bookmarklets.ts`) that
serves the entire bundle from a single Vercel or Cloudflare Pages deployment
— so the bookmarklets no longer need `raw.githubusercontent.com` and no
longer talk to the `gui-logger.onrender.com` telemetry endpoint.

## Layout

```
.
├── bookmarklets.ts          TypeScript module (replaces the .zip)
├── api/serve.ts             Vercel serverless adapter
├── functions/_middleware.ts Cloudflare Pages adapter
├── vercel.json              Vercel routing
├── wrangler.toml            Cloudflare Pages config
├── tsconfig.json
├── package.json
└── Blooket-Cheats-main/     Unzipped sources (cheats/, autoupdate/, tutorial/, …)
```

`bookmarklets.ts` exposes a platform-agnostic `serveAsset(path, baseUrl)`
helper plus a Web-standard `fetchHandler(request)` and a Vercel
`baseUrlFromRequest(req)` utility. It reads sources from
`Blooket-Cheats-main/` and substitutes the placeholder
`__BLOOKET_CHEATS_CDN__` for the live deploy origin in any text response,
which is how the rewritten bookmarklets locate their autoupdate timestamp
PNGs.

## What was changed in the cheats themselves

* The `gui-logger.onrender.com` image-ping telemetry was stripped from
  every `.js` and from `Bookmarklets.html`.
* Every reference to
  `https://raw.githubusercontent.com/Blooket-Council/Blooket-Cheats/main/`
  was rewritten to `__BLOOKET_CHEATS_CDN__/`. The deploy adapter
  substitutes that placeholder with the actual deploy origin at request
  time.

The patched min.js files and `Bookmarklets.html` are otherwise byte-for-byte
the same as upstream — every cheat behaves exactly as before, including
the autoupdate check, except the autoupdate now reads from this deployment.

## Deploying to Vercel

```bash
npm install
npx vercel deploy --prod
```

Then visit `https://<your-deploy>.vercel.app/` to see the bookmarklets
page; drag any entry to your bookmarks bar and it will fetch its updates
from your own deploy rather than from GitHub.

## Deploying to Cloudflare Pages

```bash
npx wrangler pages deploy ./Blooket-Cheats-main
```

Cloudflare Pages will serve the `Blooket-Cheats-main/` directory as static
assets and run `functions/_middleware.ts` for URL substitution.

## Local check

```bash
npm install
npx tsc --noEmit
```

## License

AGPL-3.0, inherited from the upstream
[Blooket-Council/Blooket-Cheats](https://github.com/Blooket-Council/Blooket-Cheats)
project. See `Blooket-Cheats-main/LICENSE`.
