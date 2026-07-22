# NOVAGE AI — deploy

Statisk WebGL-sajt som serveras av en egen Node-server (ingen build behövs).

## Kör

```bash
node scripts/server.mjs        # port 8787 (PORT=xxxx för annan port)
```

Servern måste användas — den gör tre saker som statisk filservning inte klarar:

1. **SPA-fallback** — extensionslösa routes (`/work`, `/work/novage-0`, `/contact`) → `index.html`
2. **Extern-host-rewrite** — skriver om `storage.googleapis.com`-URL:er i JS/HTML till lokala `/__ext/...`-sökvägar (assets ligger i `mirror/storage.googleapis.com/`)
3. **Lättviktsvideo** — `/assets/video/reel.mp4` (18 MB original) serveras alltid som `reel-novage.mp4` (16 KB stillbild). Skicka ALDRIG originalet.

## Struktur

- `mirror/activetheory.net/` — sajten (index.html + assets)
- `mirror/storage.googleapis.com/.../cms/` — innehåll: projekt-kort, metadata, kontakt (JSON)
- `scripts/server.mjs` — servern (enda som behövs i drift)
- `scripts/novage-content.mjs` — skript som skriver om CMS-innehåll + bundle-strängar (kör `node scripts/novage-content.mjs` från repo-roten om innehåll ska ändras)
- `mirror/activetheory.net/assets/data/uil-mobile.*.json` — mobil scenkonfig (mindre kort), väljs av index.html vid skärmbredd < 768px
- Next.js-filerna i roten (`app/`, `package.json` m.m.) är oanvänt skal — ignorera

## Bakom reverse proxy (Cloudflare tunnel etc.)

Peka proxyn på `http://localhost:8787`. Servern läser inga env-variabler utom `PORT`.
Cache-headers är `no-cache` — sätt gärna cache på proxyn för `/assets/*` (immutable, filnamnen är cache-bustade).

## Kvarvarande platshållare

- Telefonnummer: `+46 70 000 00 00` (index.html + CMS contact)
- `Org.nr kommer` i footern (index.html)
- E-post: `jonas@novageai.se` (riktig)
