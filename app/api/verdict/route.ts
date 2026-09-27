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

  // Simulated "model thinking" latency, so the UI's loading state is
  // exercised the same way it will be once this calls a real model.
  await new Promise((resolve) => setTimeout(resolve, 350 + Math.random() * 500));

  return NextResponse.json(decide(body));
}
