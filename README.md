# NxtUpdate website

Static website and Docs7 documentation for [NxtUpdate](https://github.com/scorpion7slayer/NxtUpdate), a universal package updater for macOS.

## Run locally

```sh
bun install
bun run dev
```

The Cloudflare Worker serves the landing page from `public/` and reverse-proxies
`/docs` and `/docs/*` to Docs7. Every other request stays on the static site.

## Validate

```sh
bun run check
```

This runs the Worker tests, TypeScript checks, HTML validation, and a dry-run
Cloudflare deployment.

## Deploy

Production (`nxtupdate.nxtaigen.com`) is updated by Wrangler. After merging to
`main`, GitHub Actions runs `bun run deploy` when these repository secrets are
set:

- `CLOUDFLARE_API_TOKEN` — token with **Workers Scripts Edit** and **Account**
  read access for the account that owns the worker.
- `CLOUDFLARE_ACCOUNT_ID` — Cloudflare account id.

Until a merge triggers that workflow (or you run `bun run deploy` locally with
the same credentials), static assets such as `public/index.html` stay on the
previous deployment. The Worker injects the same Rybbit snippet into proxied
`/docs` HTML; that injection also only updates on deploy.

Analytics snippet (also in `worker/rybbit-snippet.ts` for docs injection):

```html
<script src="https://rybbit.nxtaigen.com/api/script.js" data-site-id="8662d73ab409" defer></script>
```

If you add a Content-Security-Policy, allow `https://rybbit.nxtaigen.com` in
`script-src` and `connect-src`. With session replay enabled in Rybbit, you may
also need `worker-src blob:` (and related directives per
[Rybbit troubleshooting](https://rybbit.com/docs/script-troubleshooting)).

## Preview the Docs7 documentation

```sh
bunx @upstash/docs7@latest dev ./docs
```

The Docs7 source lives in [`docs/`](docs/). In production, Docs7 serves it at
[`nxtupdate.nxtaigen.com/docs`](https://nxtupdate.nxtaigen.com/docs), while the
static landing page stays at the domain root.
