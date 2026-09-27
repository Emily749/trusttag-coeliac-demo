import { NextResponse } from "next/server";

// ── MOCK AI VERDICT ENDPOINT ────────────────────────────────────────────
// This is the route a retailer partner's product grid would call per card.
// It is deliberately NOT an allergen keyword graph — TrustTag Coeliac's
// whole premise is that a product's safety is decided by a model reading
// the ingredients and "may contain" text in context, not by matching
// against a maintained list of terms.
//
// In production, replace the body of POST() with a real request to a
// language model (e.g. the Claude API), something like:
//
//   "You are a careful coeliac dietitian AI. Given this product's full
//    ingredients list and 'may contain' statement, and the caller's trace
//    sensitivity and oats policy, decide: safe / caution / unsafe, and
//    explain your reasoning in plain English, citing the exact phrase
//    that drove the decision."
//
// The heuristic below exists only so this demo's product grid has
// something believable to render while that integration doesn't exist yet.

type Verdict = "SAFE" | "CAUTION" | "UNSAFE";

interface VerdictRequestBody {
  name?: string;
  ingredients?: string;
  mayContain?: string;
  traceSensitivity?: "strict" | "relaxed";
  oatsPolicy?: "certified-gf-only" | "any-oats-ok";
}

interface VerdictResponseBody {
  status: Verdict;
  headline: string;
  reasoning: string[];
  confidence: number;
  model: string;
}

const GLUTEN_SOURCES = [
  { term: "barley malt", note: "barley is a gluten grain; malt from it carries gluten" },
  { term: "malt vinegar", note: "traditionally distilled from barley" },
  { term: "wheat flour", note: "a direct wheat ingredient" },
  { term: "hydrolysed wheat protein", note: "a wheat-derived additive, not gluten-free" },
  { term: "wholemeal wheat flour", note: "a direct wheat ingredient" },
  { term: "malt extract", note: "usually derived from barley" },
  { term: "beer", note: "brewed from barley malt" },
  { term: "semolina", note: "made from durum wheat" },
  { term: "couscous", note: "a wheat product" },
  { term: "spelt", note: "an ancient wheat variety" },
  { term: "kamut", note: "an ancient wheat variety" },
  { term: "triticale", note: "a wheat-rye hybrid" },
  { term: "rye", note: "a gluten grain" },
  { term: "barley", note: "a gluten grain" },
  { term: "wheat", note: "a gluten grain" },
  { term: "seitan", note: "made almost entirely from wheat gluten" },
];

function decide(body: VerdictRequestBody): VerdictResponseBody {
  const ingredients = (body.ingredients ?? "").toLowerCase();
  const mayContain = (body.mayContain ?? "").toLowerCase();
  const traceSensitivity = body.traceSensitivity ?? "strict";
  const oatsPolicy = body.oatsPolicy ?? "certified-gf-only";
  const certifiedGF = /certified gluten[- ]free|gluten[- ]free certified/.test(ingredients);

  const directHit = GLUTEN_SOURCES.find((g) => ingredients.includes(g.term));
  if (directHit) {
    return {
      status: "UNSAFE",
      headline: `Contains ${directHit.term}.`,
      reasoning: [`"${directHit.term}" appears in the ingredients — ${directHit.note}.`],
      confidence: 95,
      model: "trusttag-coeliac-ai-v1 (mocked)",
    };
  }

  if (ingredients.includes("soy sauce") && !ingredients.includes("gluten-free soy")) {
    return {
      status: "UNSAFE",
      headline: "Soy sauce without a gluten-free qualifier.",
      reasoning: ["Standard soy sauce is usually brewed with wheat unless stated otherwise."],
      confidence: 80,
      model: "trusttag-coeliac-ai-v1 (mocked)",
    };
  }

  if (ingredients.includes("oat")) {
    if (certifiedGF) {
      return {
        status: "SAFE",
        headline: "Certified gluten-free oats.",
        reasoning: ["Carries a gluten-free certification, addressing the usual cross-contamination risk."],
        confidence: 88,
        model: "trusttag-coeliac-ai-v1 (mocked)",
      };
    }
    if (oatsPolicy === "certified-gf-only") {
      return {
        status: "CAUTION",
        headline: "Oats without a gluten-free certification.",
        reasoning: ["Oats are frequently cross-contaminated with wheat, barley or rye unless certified."],
        confidence: 70,
        model: "trusttag-coeliac-ai-v1 (mocked)",
      };
    }
  }

  if (/wheat|barley|rye|gluten|oat/.test(mayContain)) {
    if (traceSensitivity === "strict") {
      return {
        status: "CAUTION",
        headline: "“May contain” trace warning matches gluten.",
        reasoning: [`Precautionary statement: "${body.mayContain}".`],
        confidence: 72,
        model: "trusttag-coeliac-ai-v1 (mocked)",
      };
    }
    return {
      status: "SAFE",
      headline: "Ingredients clear; trace warning relaxed by policy.",
      reasoning: ["No gluten ingredient found, and trace-only warnings are relaxed for this caller."],
      confidence: 60,
      model: "trusttag-coeliac-ai-v1 (mocked)",
    };
  }

  return {
    status: "SAFE",
    headline: "No gluten-containing ingredient or trace warning found.",
    reasoning: ["Checked the full ingredients list, including common hidden aliases, for gluten sources."],
    confidence: 90,
    model: "trusttag-coeliac-ai-v1 (mocked)",
  };
}

// Real, trained model — see the sibling `trusttag-coeliac-model` repo.
// `uvicorn serve:app --port 8000` there starts it; ML_SERVICE_URL below
// points at it. Not required: if it's not running (or too slow), this
// route falls straight back to the mocked heuristic above.
const ML_SERVICE_URL = process.env.ML_SERVICE_URL ?? "http://localhost:8000/predict";
const ML_SERVICE_TIMEOUT_MS = 2000;

interface MlServiceResponse {
  status: Verdict;
  confidence: number;
  top_tokens: string[];
  probabilities: Record<Verdict, number>;
  model: string;
}

async function askTrainedModel(body: VerdictRequestBody): Promise<VerdictResponseBody | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ML_SERVICE_TIMEOUT_MS);

  try {
    const res = await fetch(ML_SERVICE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: body.name,
        ingredients: body.ingredients,
        mayContain: body.mayContain,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const data = (await res.json()) as MlServiceResponse;
    return {
      status: data.status,
      headline: `Neural network prediction: ${data.status.toLowerCase()} (${data.confidence}% confidence).`,
      reasoning: [
        `Ingredient tokens the model attended to most: ${data.top_tokens.join(", ") || "(none)"}.`,
        `Class probabilities — SAFE ${data.probabilities.SAFE}%, CAUTION ${data.probabilities.CAUTION}%, UNSAFE ${data.probabilities.UNSAFE}%.`,
      ],
      confidence: data.confidence,
      model: data.model,
    };
  } catch {
    return null; // service down, slow, or unreachable — fall back to the mock
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  let body: VerdictRequestBody;
  try {
    body = (await request.json()) as VerdictRequestBody;
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  if (!body.ingredients) {
    return NextResponse.json({ error: "ingredients is required." }, { status: 400 });
  }

  const modelResult = await askTrainedModel(body);
  if (modelResult) {
    return NextResponse.json(modelResult);
  }

  // Simulated "model thinking" latency, so the UI's loading state is
  // exercised the same way it does when the real model answers.
  await new Promise((resolve) => setTimeout(resolve, 350 + Math.random() * 500));

  return NextResponse.json(decide(body));
}
