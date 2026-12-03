# www.neivio.com

Marketing site for Neivio: cost-save integrated facility management for Singapore condo MCSTs.

- Static pages in `public/` (no build step). Edit `public/index.html`, `public/styles.css`, `public/main.js`.
- `src/worker.js` (Cloudflare Worker, name `neivio-www`):
  - redirects `neivio.com` to `https://www.neivio.com` (301, keeps path and query)
  - `POST /api/lead` saves cost-review requests to KV namespace `neivio-leads` (key `lead:<time>_<id>`)
  - serves everything else from `public/`
- Hostnames: `www.neivio.com` and `neivio.com` (Worker custom domains, DNS created by Cloudflare on deploy).
  `console.neivio.com` and `console-api.neivio.com` belong to the app repo (estateone-command-centre). Don't add them here.

## Deploy

Cloudflare Workers Builds is connected to this repo (Worker `neivio-www`, account ocharles).
Every push to `main` builds and deploys automatically (`npx wrangler deploy`). Build logs:
Cloudflare dashboard → Workers & Pages → neivio-www → Deployments.

## Leads

Cloudflare dashboard → Storage & Databases → KV → `neivio-leads`. Each key is one request (JSON).

## Local

```
npm install
npx wrangler dev   # http://localhost:8787
```
