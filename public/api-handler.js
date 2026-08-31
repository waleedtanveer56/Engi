/**
 * api-handler.js
 * 
 * Bulletproof vanilla JavaScript API module for ICAP CA English Learning Website.
 * Connects to the Next.js server route (/api/gemini) passing the user-owned Gemini API key.
 */

import { openOnboardingModal, showToast } from './onboarding-modal.js';

// Simple queue to enforce a minimum delay between requests to avoid rate limits
let lastRequestTime = 0;
const REQUEST_DELAY_MS = 1500;
let requestQueue = Promise.resolve();

/**
 * Helper to delay execution (used for queueing and exponential backoff).
 * @param {number} ms - Milliseconds to wait.
 * @returns {Promise<void>}
 */
const delay = (ms) => new Promise(res => setTimeout(res, ms));

/**
 * Ensures at least REQUEST_DELAY_MS between outgoing API calls from this client.
 * @returns {Promise<void>}
 */
function enqueueRequest() {
  const task = requestQueue.then(async () => {
    const now = Date.now();
    const timeSinceLast = now - lastRequestTime;
    if (timeSinceLast < REQUEST_DELAY_MS) {
      await delay(REQUEST_DELAY_MS - timeSinceLast);
    }
    lastRequestTime = Date.now();
  });
  requestQueue = task;
  return task;
}

/**
 * Strips out accidental Markdown backticks and parses the raw text into JSON.
 * 
 * @param {string} rawText - The raw text from the Gemini API.
 * @returns {object} The parsed JSON object.
 */
function cleanAndParseJSON(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error("Empty response received from API.");
  }

  // 1. First attempt: standard strip of markdown code fences
  try {
    const cleaned = rawText.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (err) {
    // 2. Second attempt: find balanced JSON object {...} or array [...]
    const jsonMatch = rawText.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (jsonMatch && jsonMatch[0]) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch (err2) {
        console.warn("Regex JSON extraction parsing failed:", err2);
      }
    }
    throw new Error("Invalid JSON format returned by API.");
  }
}

/**
 * Calls the secure /api/gemini server proxy with system and user prompts.
 * Dynamically retrieves user-owned API key from localStorage.
 * 
 * @param {string} systemPrompt - The system instructions guiding the model's behavior.
 * @param {string} userPrompt - The user's specific input/request.
 * @param {object} fallbackData - Mock JSON data to return if the API fails entirely.
 * @param {object} [options] - Optional settings (model, temperature, etc.)
 * @returns {Promise<object>} The JSON response or the fallback data.
 */
export async function callGeminiAPI(systemPrompt, userPrompt, fallbackData, options = {}) {
  // Dynamically fetch user-owned API key from localStorage (supporting all key formats)
  let apiKey = localStorage.getItem("engi_user_api_key") || localStorage.getItem("engi_gemini_key");

  // Keep keys in sync if one is set
  if (apiKey) {
    if (!localStorage.getItem("engi_user_api_key")) localStorage.setItem("engi_user_api_key", apiKey);
    if (!localStorage.getItem("engi_gemini_key")) localStorage.setItem("engi_gemini_key", apiKey);
  }

  if (!apiKey || !apiKey.trim()) {
    showToast("Please enter your Gemini API key to proceed.", "warning");
    openOnboardingModal();
    throw new Error("Missing Gemini API Key. Please complete setup in System Settings.");
  }

  const MAX_RETRIES = 2;
  let attempt = 0;
  
  try {
    while (attempt <= MAX_RETRIES) {
      try {
        await enqueueRequest();
        
        console.log("Sending prompt to Gemini...");
        const response = await fetch('/api/gemini', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ 
            systemPrompt, 
            userPrompt, 
            apiKey,
            model: options.model,
            temperature: options.temperature,
            responseMimeType: options.responseMimeType || 'application/json'
          })
        });

        if (!response.ok) {
          const status = response.status;
          
          if (status === 429) {
            console.warn("Gemini API rate limit reached (HTTP 429).");
            if (fallbackData) {
              showToast("AI quota limit reached. Loaded offline study bank while quota resets.", "warning");
              return fallbackData;
            }
            showToast("Gemini quota exceeded. Please wait a moment or check your API key in Settings.", "error");
            throw new Error(`HTTP Error ${status}: Invalid API key or quota exceeded.`);
          }

          if (status === 400) {
            if (fallbackData) {
              showToast("Invalid key or request. Loaded offline study bank.", "warning");
              return fallbackData;
            }
            showToast("Invalid API key. Please check your key in System Settings.", "error");
            throw new Error(`HTTP Error ${status}: Invalid API key or quota exceeded.`);
          }

          // Exponential backoff logic for Server Unavailability (503 / 500 / 502 / 504)
          if ((status === 503 || status === 502 || status === 504 || status === 500) && attempt < MAX_RETRIES) {
            attempt++;
            const waitTime = attempt * 1500;
            console.warn(`API returned status ${status}. Retrying in ${waitTime}ms (Attempt ${attempt}/${MAX_RETRIES})...`);
            await delay(waitTime);
            continue;
          }
          
          if (fallbackData) {
            console.warn(`HTTP status ${status}. Returning verified fallback data.`);
            showToast("AI service experiencing high demand. Loaded offline verified data.", "info");
            return fallbackData;
          }
          throw new Error(`HTTP Error: ${status} ${response.statusText}`);
        }

        const data = await response.json();
        
        if (data.error) {
          if (data.error.includes("Invalid API key") || data.error.includes("invalid")) {
            if (fallbackData) {
              showToast("Invalid key. Loaded offline verified study bank.", "warning");
              return fallbackData;
            }
            showToast("Invalid API key. Please check your key in System Settings.", "error");
          } else if (data.error.includes("Quota") || data.error.includes("quota") || data.error.includes("429")) {
            if (fallbackData) {
              showToast("AI quota limit reached. Loaded offline study bank.", "warning");
              return fallbackData;
            }
            showToast("AI quota limit reached. Please check your key or try again shortly.", "error");
          } else if (data.error.includes("high demand") || data.error.includes("503") || data.error.includes("unavailable")) {
            if (fallbackData) {
              showToast("AI model busy with high demand. Loaded offline verified study bank.", "info");
              return fallbackData;
            }
            showToast("AI model currently experiencing high demand. Please try again shortly.", "warning");
          }
          if (fallbackData) {
            return fallbackData;
          }
          throw new Error(`API Error: ${data.error}`);
        }

        return cleanAndParseJSON(data.text);

      } catch (fetchError) {
        if (fetchError.message && (fetchError.message.includes('400') || fetchError.message.includes('429'))) {
          if (fallbackData) {
            return fallbackData;
          }
          throw fetchError;
        }

        if (attempt >= MAX_RETRIES) {
          if (fallbackData) {
            console.warn("Retries exhausted, using offline fallback data.");
            return fallbackData;
          }
          throw fetchError;
        }
        
        attempt++;
        const waitTime = attempt * 2000;
        console.warn(`Network error: ${fetchError.message}. Retrying in ${waitTime}ms...`);
        await delay(waitTime);
      }
    }
  } catch (error) {
    console.error("Gemini API Error details:", error.message);
    if (fallbackData) {
      return fallbackData;
    }
    if (!error.message.includes("400") && !error.message.includes("429")) {
      showToast(`API Error: ${error.message}`, "error");
    }
    throw error;
  }
}
