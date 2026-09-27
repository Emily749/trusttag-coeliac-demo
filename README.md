# TrustTag Coeliac — demo

The B2B/embed-facing demo, mirroring the shape of `omnisearch-demo` but for
the coeliac-only, AI-driven product: a product grid that asks an "AI" for a
verdict per card, plus the API route a retailer partner would actually call.

> **Status: UI mockup for the IOT6000 project.** `app/api/verdict/route.ts`
> is a heuristic stand-in with comments marking exactly where a real model
> call would replace it — there is no allergen keyword graph here by design,
> since the whole point of TrustTag Coeliac is not shipping one.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Each product card calls
`POST /api/verdict` on load (a real network call to this app's own mocked
endpoint) and renders whatever comes back, so the loading state and card
layout behave like the eventual real integration will.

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
