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

Every push to `main` deploys via `.github/workflows/deploy.yml`. One-time setup:

1. Repo **Settings → Secrets and variables → Actions**, add:
   - `CLOUDFLARE_API_TOKEN`: token with **Workers Scripts: Edit**, **Workers KV Storage: Edit** (account) and
     **Workers Routes: Edit**, **DNS: Edit**, **Zone: Read** on the `neivio.com` zone.
   - `CLOUDFLARE_ACCOUNT_ID`: the account that holds the `neivio.com` zone.
2. Make sure `www.neivio.com` and `neivio.com` have no existing DNS records (custom domains won't overwrite them).
3. Actions tab → **Deploy www.neivio.com** → Run workflow.

## Leads

Cloudflare dashboard → Storage & Databases → KV → `neivio-leads`. Each key is one request (JSON).

## Local

```
npm install
npx wrangler dev   # http://localhost:8787
```
