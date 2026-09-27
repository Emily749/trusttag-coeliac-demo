"use client";

import { useEffect, useState } from "react";
import productsData from "./data/products.json";

type Product = {
  id: string;
  name: string;
  category: string;
  emoji: string;
  ingredients: string;
  mayContain: string;
};

type Verdict = "SAFE" | "CAUTION" | "UNSAFE";

type VerdictResult = {
  status: Verdict;
  headline: string;
  reasoning: string[];
  confidence: number;
  model: string;
};

type TraceSensitivity = "strict" | "relaxed";
type OatsPolicy = "certified-gf-only" | "any-oats-ok";

const products = productsData as Product[];

const STATUS_STYLES: Record<Verdict, { border: string; badgeBg: string; badgeFg: string; label: string }> = {
  SAFE: { border: "border-emerald-700/60", badgeBg: "bg-emerald-600", badgeFg: "text-white", label: "AI: SAFE" },
  CAUTION: { border: "border-amber-700/60", badgeBg: "bg-amber-600", badgeFg: "text-white", label: "AI: CAUTION" },
  UNSAFE: { border: "border-red-800/60", badgeBg: "bg-red-800", badgeFg: "text-red-100", label: "AI: UNSAFE" },
};

export default function Home() {
  const [traceSensitivity, setTraceSensitivity] = useState<TraceSensitivity>("strict");
  const [oatsPolicy, setOatsPolicy] = useState<OatsPolicy>("certified-gf-only");
  const [results, setResults] = useState<Record<string, VerdictResult | undefined>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    // Kicks off a real fetch per product below — the loading flags can't
    // be derived at render time, they track those in-flight requests.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(Object.fromEntries(products.map((p) => [p.id, true])));

    products.forEach(async (product) => {
      try {
        const res = await fetch("/api/verdict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: product.name,
            ingredients: product.ingredients,
            mayContain: product.mayContain,
            traceSensitivity,
            oatsPolicy,
          }),
        });
        const data = (await res.json()) as VerdictResult;
        if (!cancelled) {
          setResults((prev) => ({ ...prev, [product.id]: data }));
        }
      } finally {
        if (!cancelled) {
          setLoading((prev) => ({ ...prev, [product.id]: false }));
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [traceSensitivity, oatsPolicy]);

  const resolvedCount = Object.values(results).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#0b0f0d] text-emerald-50">
      <header className="border-b border-emerald-900/40 bg-[#0b0f0d]/90 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <p className="font-semibold text-lg text-white">TrustTag Coeliac AI</p>
            <p className="text-xs text-emerald-400">Partner demo — no allergen keyword graph, AI only</p>
          </div>
          <button className="text-sm bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg font-medium">
            Request partner access
          </button>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-6 pt-12 pb-8">
        <h1 className="text-4xl font-bold text-white leading-tight max-w-2xl">
          Every product card asks the AI, live.
        </h1>
        <p className="mt-3 text-emerald-200/70 max-w-2xl">
          This is a mocked partner integration: each card below makes a real request to this
          app&apos;s own <code className="text-emerald-300">/api/verdict</code> route, which
          stands in for a language model reading the ingredients and &ldquo;may
          contain&rdquo; text — coeliac only, nothing else.
        </p>
        <div className="mt-6 max-w-4xl rounded-xl border border-emerald-900/50 bg-emerald-950/30 p-4">
          <p className="text-xs text-emerald-200/60 mb-2">Mocked 1-line embed</p>
          <code className="block text-xs text-emerald-300 break-all">
            {'<script src="https://trusttag-coeliac-demo.example/embed.js" data-endpoint="/api/verdict" data-api-key="YOUR_API_KEY" defer></script>'}
          </code>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 pb-6">
        <div className="bg-emerald-950/20 border border-emerald-900/40 rounded-2xl p-6">
          <p className="text-sm font-semibold text-emerald-100 mb-4">Caller policy (sent with every request)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-emerald-200/60 mb-2">“May contain” trace sensitivity</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setTraceSensitivity("strict")}
                  className={`rounded-lg border px-3 py-2 text-sm text-left ${
                    traceSensitivity === "strict"
                      ? "border-emerald-500 bg-emerald-900/40 text-white"
                      : "border-emerald-900/50 text-emerald-200/70 hover:border-emerald-700"
                  }`}
                >
                  Strict
                </button>
                <button
                  onClick={() => setTraceSensitivity("relaxed")}
                  className={`rounded-lg border px-3 py-2 text-sm text-left ${
                    traceSensitivity === "relaxed"
                      ? "border-emerald-500 bg-emerald-900/40 text-white"
                      : "border-emerald-900/50 text-emerald-200/70 hover:border-emerald-700"
                  }`}
                >
                  Relaxed
                </button>
              </div>
            </div>
            <div>
              <p className="text-xs text-emerald-200/60 mb-2">Oats policy</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setOatsPolicy("certified-gf-only")}
                  className={`rounded-lg border px-3 py-2 text-sm text-left ${
                    oatsPolicy === "certified-gf-only"
                      ? "border-emerald-500 bg-emerald-900/40 text-white"
                      : "border-emerald-900/50 text-emerald-200/70 hover:border-emerald-700"
                  }`}
                >
                  Certified GF only
                </button>
                <button
                  onClick={() => setOatsPolicy("any-oats-ok")}
                  className={`rounded-lg border px-3 py-2 text-sm text-left ${
                    oatsPolicy === "any-oats-ok"
                      ? "border-emerald-500 bg-emerald-900/40 text-white"
                      : "border-emerald-900/50 text-emerald-200/70 hover:border-emerald-700"
                  }`}
                >
                  Any oats OK
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 pb-6">
        <div className="bg-black border border-emerald-900/40 rounded-xl p-4 font-mono text-xs">
          <p className="text-emerald-700 mb-1">ai-verdict.log</p>
          <p className="text-emerald-400">
            {`>`} {resolvedCount}/{products.length} products resolved via /api/verdict — no keyword graph consulted.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 pb-20">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-semibold text-emerald-100">Product grid</p>
          <span className="text-xs text-emerald-200/50">{products.length} SKUs</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((product) => {
            const result = results[product.id];
            const isLoading = loading[product.id];
            const style = result ? STATUS_STYLES[result.status] : null;

            return (
              <div
                key={product.id}
                className={`rounded-2xl border p-5 transition-all duration-300 bg-emerald-950/10 ${
                  style ? style.border : "border-emerald-900/40"
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="text-3xl">{product.emoji}</div>
                  {isLoading ? (
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-300">
                      <span className="ai-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Asking AI…
                    </span>
                  ) : style ? (
                    <span className={`text-[10px] font-semibold ${style.badgeBg} ${style.badgeFg} px-2 py-1 rounded-full`}>
                      {style.label}
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-emerald-200/50 mb-1">{product.category}</p>
                <p className="font-semibold text-white mb-3">{product.name}</p>

                {result && (
                  <div className="border-t border-emerald-900/40 pt-3">
                    <p className="text-xs font-medium text-emerald-100 mb-2">{result.headline}</p>
                    <ul className="space-y-1.5">
                      {result.reasoning.map((line, i) => (
                        <li key={i} className="text-[11px] leading-relaxed text-emerald-200/60">
                          {line}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-[10px] text-emerald-700">
                      {result.model} · confidence {result.confidence}%
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-emerald-900/40 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-emerald-200/40">
          <p>TrustTag Coeliac — IOT6000 project mockup. Verdicts shown are simulated.</p>
          <p>Coeliac only. One diet, reasoned about properly.</p>
        </div>
      </footer>
    </div>
  );
}
