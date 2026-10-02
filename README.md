# TrustTag Coeliac — demo

The B2B/embed-facing demo, mirroring the shape of `omnisearch-demo` but for
the coeliac-only, AI-driven product: a product grid that asks an "AI" for a
verdict per card, plus the API route a retailer partner would actually call.

**This is the one to run locally to see products highlighted like the
original TrustTag** — a bold colour border + glow around the whole card
(green/amber/red), not just a small internal badge. The Tesco browser
extension does the same highlighting treatment live on a real retailer
page, but only for one product at a time (see `trusttag-coeliac-extension`);
this page shows a full grid of them at once, since it's using mocked
product data rather than scraping a live site.

> **Status: mostly still a mockup, with one real piece.** `app/api/verdict/
> route.ts` now calls a real trained model — see `trusttag-coeliac-model`
> (the sibling repo) — and only falls back to its heuristic stand-in if
> that service isn't running or doesn't answer within 2 seconds. There is
> no allergen keyword graph by design, in either path.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Each product card calls
`POST /api/verdict` on load — a real network call to this app's own route,
which behaves as follows:

1. Tries the trained model server from `trusttag-coeliac-model`
   (`uvicorn serve:app --port 8000` there first). If it answers within
   2 seconds, its prediction — plus the actual ingredient tokens its
   attention layer weighted most heavily — is what you see.
2. If that service isn't running, unreachable, or slow, falls back to the
   in-file heuristic instead, with a simulated "thinking" delay so the
   loading state behaves the same either way.

Set `ML_SERVICE_URL` (defaults to `http://localhost:8000/predict`) if the
model server runs somewhere other than localhost.

## 1-line embed (mocked)

```html
<script
  src="https://trusttag-coeliac-demo.example/embed.js"
  data-endpoint="https://trusttag-coeliac-demo.example/api/verdict"
  data-api-key="YOUR_API_KEY"
  defer
></script>
```

Add `data-product` to each product card, with `data-name`, `data-ingredients`
and `data-may-contain`. Not implemented yet — this snippet documents the
intended shape only.
