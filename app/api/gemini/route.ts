import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

// Helper for delay in backoff retry
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { systemPrompt, userPrompt, apiKey: requestApiKey, model, temperature, responseMimeType } = body;

    if (!systemPrompt || !userPrompt) {
      return NextResponse.json(
        { error: "Both systemPrompt and userPrompt are required." },
        { status: 400 }
      );
    }

    // Prioritize user's API key passed from localStorage, fallback to server env
    const apiKey = requestApiKey || req.headers.get("x-api-key") || process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY_ICAP;

    if (!apiKey) {
      return NextResponse.json(
        { error: "No Gemini API key provided. Please configure your key in System Settings." },
        { status: 401 }
      );
    }

    const ai = new GoogleGenAI({ 
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
    
    // Prioritize active, highly-available models with automatic multi-model failover
    const requestedModel = model;
    const candidateModels = requestedModel
      ? [requestedModel, "gemini-3.7-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"]
      : ["gemini-3.7-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];
    
    // Deduplicate candidate models
    const fallbackModels = candidateModels.filter((m, idx, arr) => arr.indexOf(m) === idx);
    
    let lastError: any = null;
    let responseText: string | undefined;

    for (const currentModel of fallbackModels) {
      try {
        console.log(`[Gemini Proxy] Requesting model: ${currentModel}...`);
        
        const response = await ai.models.generateContent({
          model: currentModel,
          contents: userPrompt,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: responseMimeType || "application/json",
            temperature: typeof temperature === 'number' ? temperature : 0.7,
          },
        });

        if (response && response.text) {
          responseText = response.text;
          console.log(`[Gemini Proxy] Successfully generated content using ${currentModel}`);
          break; // Success!
        }
      } catch (err: any) {
        lastError = err;
        const errMessage = String(err?.message || '').toLowerCase();
        const errStatus = err?.status || err?.code;
        console.warn(`[Gemini Proxy] Model ${currentModel} returned ${errStatus || 'error'}: ${err?.message || err}. Switching to next candidate model...`);

        // Check if error is due to high demand (503), quota (429), or service unavailable -> try next model in loop immediately
        const isSwitchable = 
          errStatus === 503 ||
          errStatus === 429 ||
          errStatus === 500 ||
          errStatus === 502 ||
          errStatus === 504 ||
          errMessage.includes('503') ||
          errMessage.includes('unavailable') ||
          errMessage.includes('high demand') ||
          errMessage.includes('quota') ||
          errMessage.includes('429') ||
          errMessage.includes('rate limit') ||
          errMessage.includes('resource_exhausted') ||
          errMessage.includes('not found');

        if (isSwitchable) {
          // Immediately try the next model in the fallback chain without stalled delay
          continue;
        }

        // For non-transient bad request errors (e.g. invalid syntax), try next model once just in case, or stop
        continue;
      }
    }

    if (responseText !== undefined) {
      return NextResponse.json({ text: responseText });
    }

    if (lastError) {
      throw lastError;
    }

    return NextResponse.json(
      { error: "No response generated from Gemini API." },
      { status: 500 }
    );
  } catch (error: any) {
    console.error("Gemini API Error in Proxy:", error);
    
    let status = error?.status || error?.code || 500;
    let errorMessage = error?.message || "Internal Server Error";

    // Handle 400 / 429 / 503 authentication and service error patterns
    const errorStr = String(errorMessage).toLowerCase();
    if (errorStr.includes('api_key') || errorStr.includes('invalid') || errorStr.includes('400') || status === 400) {
      status = 400;
      errorMessage = "Invalid API key. Please check your key in System Settings.";
    } else if (errorStr.includes('quota') || errorStr.includes('429') || status === 429) {
      status = 429;
      errorMessage = "Quota limit reached. Please check your key or try again in a moment.";
    } else if (errorStr.includes('503') || errorStr.includes('unavailable') || errorStr.includes('high demand') || status === 503) {
      status = 503;
      errorMessage = "AI service is currently experiencing high demand. Please try again in a moment.";
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: typeof status === 'number' && status >= 400 && status <= 599 ? status : 500 }
    );
  }
}

