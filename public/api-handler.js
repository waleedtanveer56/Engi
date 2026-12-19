/**
 * api-handler.js
 * Resilient Gemini API client wrapper supporting optional user keys, server env keys,
 * and clean Offline Curated Mode without fabricating evaluation scores.
 */

import { showToast } from './onboarding-modal.js';

let lastRequestTime = 0;
const REQUEST_DELAY_MS = 1200;
let requestQueue = Promise.resolve();
let cachedServerConfigured = null;

const delay = (ms) => new Promise((res) => setTimeout(res, ms));

function enqueueRequest() {
  const task = requestQueue.then(async () => {
    const now = Date.now();
    const elapsed = now - lastRequestTime;
    if (elapsed < REQUEST_DELAY_MS) {
      await delay(REQUEST_DELAY_MS - elapsed);
    }
    lastRequestTime = Date.now();
  });
  requestQueue = task;
  return task;
}

export function getStoredGeminiApiKey() {
  if (typeof localStorage === 'undefined') return '';
  const primary = localStorage.getItem('engi_user_api_key') || '';
  const alt = localStorage.getItem('engi_gemini_key') || '';
  const resolved = (primary || alt).trim();
  if (resolved) {
    if (!primary) localStorage.setItem('engi_user_api_key', resolved);
    if (!alt) localStorage.setItem('engi_gemini_key', resolved);
  }
  return resolved;
}

export async function isServerAiConfigured() {
  if (cachedServerConfigured !== null) return cachedServerConfigured;
  try {
    const res = await fetch('/api/gemini', { method: 'GET' });
    if (!res.ok) return false;
    const data = await res.json();
    cachedServerConfigured = Boolean(data && data.configuredOnServer);
    return cachedServerConfigured;
  } catch {
    return false;
  }
}

function cleanAndParseJSON(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty response received from AI service.');
  }
  try {
    const cleaned = rawText.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    const jsonMatch = rawText.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (jsonMatch && jsonMatch[0]) {
      return JSON.parse(jsonMatch[0]);
    }
    throw new Error('Invalid JSON format returned by AI service.');
  }
}

export class AiUnavailableError extends Error {
  constructor(message, code = 'AI_UNAVAILABLE') {
    super(message);
    this.name = 'AiUnavailableError';
    this.code = code;
  }
}

/**
 * Calls /api/gemini cleanly.
 * - If fallbackData is provided and no AI key exists / upstream fails, returns fallbackData with a notice.
 * - If fallbackData is null/undefined (e.g. writing evaluation), throws AiUnavailableError instead of faking scores.
 */
export async function callGeminiAPI(systemPrompt, userPrompt, fallbackData = null, options = {}) {
  const apiKey = getStoredGeminiApiKey();

  if (!apiKey) {
    const serverReady = await isServerAiConfigured();
    if (!serverReady) {
      if (fallbackData) {
        if (!options.silentFallback) {
          showToast('Offline Curated Mode active. Add a Gemini API key in Settings anytime for AI generation.', 'info');
        }
        return fallbackData;
      }
      throw new AiUnavailableError('No Gemini API key configured. Add a key in Settings to run AI evaluation.', 'NO_API_KEY');
    }
  }

  const MAX_RETRIES = 2;
  let attempt = 0;

  while (attempt <= MAX_RETRIES) {
    try {
      await enqueueRequest();

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 28000);

      let response;
      try {
        response = await fetch('/api/gemini', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            systemPrompt,
            userPrompt,
            apiKey: apiKey || undefined,
            model: options.model,
            temperature: options.temperature,
            responseMimeType: options.responseMimeType || 'application/json'
          })
        });
      } finally {
        clearTimeout(timeoutId);
      }

      if (!response.ok) {
        const status = response.status;
        let errMsg = `AI service returned status ${status}.`;
        try {
          const errJson = await response.json();
          if (errJson && errJson.error) errMsg = errJson.error;
        } catch {
          // ignore non-json error body
        }

        if ((status === 503 || status === 502 || status === 504 || status === 500) && attempt < MAX_RETRIES) {
          attempt++;
          await delay(attempt * 1500);
          continue;
        }

        if (fallbackData) {
          if (!options.silentFallback) {
            showToast('AI service unavailable right now. Loaded verified offline content.', 'info');
          }
          return fallbackData;
        }
        throw new AiUnavailableError(errMsg, `HTTP_${status}`);
      }

      const data = await response.json();
      if (data && data.error) {
        if (fallbackData) return fallbackData;
        throw new AiUnavailableError(data.error, 'API_ERROR');
      }

      if (options.responseMimeType === 'text/plain') {
        return data.text;
      }
      return cleanAndParseJSON(data.text);
    } catch (err) {
      if (err instanceof AiUnavailableError) {
        throw err;
      }
      if (attempt >= MAX_RETRIES) {
        if (fallbackData) {
          if (!options.silentFallback) {
            showToast('Network issue reaching AI service. Loaded curated offline content.', 'info');
          }
          return fallbackData;
        }
        throw new AiUnavailableError(err?.message || 'AI evaluation request failed.', 'NETWORK_ERROR');
      }
      attempt++;
      await delay(attempt * 1500);
    }
  }
}
