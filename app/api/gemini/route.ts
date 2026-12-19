import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

const ALLOWED_MODELS = [
  "gemini-helium",
  "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
] as const;

const DEFAULT_MODEL_CHAIN = ["gemini-helium", "gemini-3.5-flash-lite"] as const;
const MAX_BODY_BYTES = 100 * 1024;
const MAX_SYSTEM_PROMPT_CHARS = 12000;
const MAX_USER_PROMPT_CHARS = 24000;
const UPSTREAM_TIMEOUT_MS = 25000;

/**
 * In-memory per-IP rate limiter (30 requests per 60 seconds).
 * Note: Effective per Node.js server instance; multi-instance serverless deployments
 * should back this limiter with a shared store such as Redis/Upstash.
 */
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function getClientIdentifier(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim() || "unknown";
  }
  return req.headers.get("x-real-ip") || "local-client";
}

function checkRateLimit(clientId: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const entry = rateLimitStore.get(clientId);

  if (!entry || now >= entry.resetAt) {
    rateLimitStore.set(clientId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    if (rateLimitStore.size > 2000) {
      for (const [k, v] of rateLimitStore.entries()) {
        if (now >= v.resetAt) rateLimitStore.delete(k);
      }
    }
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error("Upstream Gemini request timed out.");
      (err as Error & { status?: number }).status = 504;
      reject(err);
    }, ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export async function GET() {
  const serverKey = process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY_ICAP;
  return NextResponse.json({
    ok: true,
    configuredOnServer: Boolean(serverKey && serverKey.trim()),
    allowedModels: ALLOWED_MODELS,
  });
}

export async function POST(req: NextRequest) {
  try {
    const clientId = getClientIdentifier(req);
    const rate = checkRateLimit(clientId);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many AI requests. Please wait a moment before trying again." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const contentLength = Number(req.headers.get("content-length") || "0");
    if (contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request payload exceeds maximum allowed size." },
        { status: 413 }
      );
    }

    const rawText = await req.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Request payload exceeds maximum allowed size." },
        { status: 413 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Request body must be a JSON object." }, { status: 400 });
    }

    const {
      systemPrompt,
      userPrompt,
      apiKey: requestApiKey,
      model,
      temperature,
      responseMimeType,
    } = body;

    if (typeof systemPrompt !== "string" || typeof userPrompt !== "string") {
      return NextResponse.json(
        { error: "Both systemPrompt and userPrompt must be non-empty strings." },
        { status: 400 }
      );
    }

    const trimmedSystem = systemPrompt.trim();
    const trimmedUser = userPrompt.trim();

    if (!trimmedSystem || !trimmedUser) {
      return NextResponse.json(
        { error: "Both systemPrompt and userPrompt are required." },
        { status: 400 }
      );
    }

    if (trimmedSystem.length > MAX_SYSTEM_PROMPT_CHARS || trimmedUser.length > MAX_USER_PROMPT_CHARS) {
      return NextResponse.json(
        { error: "Prompt exceeds maximum allowed character length." },
        { status: 400 }
      );
    }

    if (temperature !== undefined) {
      if (typeof temperature !== "number" || !Number.isFinite(temperature) || temperature < 0 || temperature > 2) {
        return NextResponse.json(
          { error: "temperature must be a finite number between 0 and 2." },
          { status: 400 }
        );
      }
    }

    if (model !== undefined) {
      if (typeof model !== "string" || !ALLOWED_MODELS.includes(model as (typeof ALLOWED_MODELS)[number])) {
        return NextResponse.json(
          { error: "Requested model is not supported." },
          { status: 400 }
        );
      }
    }

    const mimeType =
      responseMimeType === undefined
        ? "application/json"
        : responseMimeType === "application/json" || responseMimeType === "text/plain"
          ? responseMimeType
          : null;

    if (!mimeType) {
      return NextResponse.json(
        { error: "Unsupported responseMimeType." },
        { status: 400 }
      );
    }

    const resolvedClientKey =
      typeof requestApiKey === "string" && requestApiKey.trim()
        ? requestApiKey.trim()
        : (req.headers.get("x-api-key") || "").trim();

    const apiKey =
      resolvedClientKey ||
      (process.env.GEMINI_API_KEY || "").trim() ||
      (process.env.GEMINI_API_KEY_ICAP || "").trim();

    if (!apiKey) {
      return NextResponse.json(
        { error: "No Gemini API key configured. You can continue using Offline Curated Mode or add a key in Settings." },
        { status: 401 }
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });

    const candidateModels = model
      ? [model, ...DEFAULT_MODEL_CHAIN.filter((m) => m !== model)]
      : [...DEFAULT_MODEL_CHAIN];

    let lastError: unknown = null;
    let responseText: string | undefined;

    for (const currentModel of candidateModels) {
      try {
        const useLegacyGenerateContent =
          currentModel === "gemini-2.5-flash" || currentModel === "gemini-2.5-flash-lite";

        if (useLegacyGenerateContent) {
          const result = await withTimeout(
            ai.models.generateContent({
              model: currentModel,
              contents: trimmedUser,
              config: {
                systemInstruction: trimmedSystem,
                responseMimeType: mimeType,
                temperature: typeof temperature === "number" ? temperature : 0.7,
              },
            }),
            UPSTREAM_TIMEOUT_MS
          );
          if (result && typeof result.text === "string" && result.text.trim()) {
            responseText = result.text;
            break;
          }
        } else {
          const interaction = await withTimeout(
            ai.interactions.create({
              model: currentModel,
              input: trimmedUser,
              system_instruction: trimmedSystem,
              store: false,
              response_format:
                mimeType === "application/json"
                  ? { type: "text", mime_type: "application/json" }
                  : { type: "text" },
            }),
            UPSTREAM_TIMEOUT_MS
          );

          if (interaction && typeof interaction.output_text === "string" && interaction.output_text.trim()) {
            responseText = interaction.output_text;
            break;
          }
        }
      } catch (err: unknown) {
        lastError = err;
        const errStatus =
          typeof err === "object" && err !== null && "status" in err
            ? Number((err as { status?: number }).status)
            : 0;
        if (errStatus === 401 || errStatus === 403) {
          break;
        }
      }
    }

    if (responseText !== undefined) {
      return NextResponse.json({ text: responseText });
    }

    if (lastError) {
      throw lastError;
    }

    return NextResponse.json(
      { error: "No response generated from Gemini service." },
      { status: 502 }
    );
  } catch (error: unknown) {
    const rawMsg = error instanceof Error ? error.message : "Internal Server Error";
    const statusCandidate =
      typeof error === "object" && error !== null && "status" in error
        ? Number((error as { status?: number }).status)
        : 500;
    const lower = rawMsg.toLowerCase();

    let status = statusCandidate >= 400 && statusCandidate <= 599 ? statusCandidate : 500;
    let safeMessage = "Unable to complete AI request right now. Please try again shortly.";

    if (status === 504 || lower.includes("timed out")) {
      status = 504;
      safeMessage = "The AI service took too long to respond. Please try again.";
    } else if (lower.includes("api_key") || lower.includes("api key") || status === 400 || status === 401 || status === 403) {
      status = status === 401 || status === 403 ? status : 400;
      safeMessage = "Invalid or unauthorized Gemini API key. Check your key in Settings.";
    } else if (lower.includes("quota") || lower.includes("resource_exhausted") || status === 429) {
      status = 429;
      safeMessage = "AI rate limit or quota reached. Please wait a moment before retrying.";
    } else if (lower.includes("unavailable") || lower.includes("high demand") || status === 503) {
      status = 503;
      safeMessage = "AI service is temporarily busy. Please try again shortly.";
    }

    return NextResponse.json({ error: safeMessage }, { status });
  }
}
