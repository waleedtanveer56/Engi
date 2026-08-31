/**
 * tts-engine.js
 * 
 * Centralized Natural Text-To-Speech Engine for Engi ICAP CA Platform.
 * Features:
 *  - Neural/Natural Voice Selection (Microsoft Online Natural, Google US/UK, Apple Samantha/Daniel)
 *  - Automatic Gender Matching based on student preference (Male 👨 / Female 👩)
 *  - Fine-tuned speech rate (0.95x) and pitch modulation for non-robotic, natural human articulation
 *  - Live Voice Preview capability for Onboarding and Settings modals
 */

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let cachedVoices = [];

function loadVoices() {
  if (!synth) return [];
  cachedVoices = synth.getVoices();
  return cachedVoices;
}

// Ensure voices load asynchronously across all browsers
if (typeof window !== 'undefined' && synth) {
  loadVoices();
  if (synth.onvoiceschanged !== undefined) {
    synth.onvoiceschanged = loadVoices;
  }
}

/**
 * Gets student gender preference from localStorage ('male' | 'female'). Default is 'male'.
 */
export function getUserGender() {
  if (typeof window === 'undefined') return 'male';
  return localStorage.getItem('engi_user_gender') || 'male';
}

/**
 * Selects the best natural/neural voice based on gender
 * @param {'male' | 'female'} gender 
 */
export function getBestVoice(gender = 'male') {
  if (!synth) return null;
  const voices = cachedVoices.length > 0 ? cachedVoices : synth.getVoices();
  if (!voices || voices.length === 0) return null;

  const targetGender = (gender || getUserGender()).toLowerCase();

  // Keyword filters for Male / Female voices
  const maleKeywords = ['male', 'guy', 'david', 'george', 'daniel', 'oliver', 'ryan', 'christopher', 'james', 'alex', 'mark'];
  const femaleKeywords = ['female', 'jenny', 'aria', 'samantha', 'karen', 'victoria', 'zira', 'sonia', 'maisie', 'hazel', 'siri'];

  const englishVoices = voices.filter(v => v.lang.startsWith('en'));

  if (targetGender === 'female') {
    // 1. Natural/Neural Female Voice
    const naturalFemale = englishVoices.find(v => 
      (v.name.includes('Natural') || v.name.includes('Online') || v.name.includes('Google') || v.name.includes('Premium')) &&
      femaleKeywords.some(kw => v.name.toLowerCase().includes(kw))
    );
    if (naturalFemale) return naturalFemale;

    // 2. Any Female Voice
    const femaleVoice = englishVoices.find(v => femaleKeywords.some(kw => v.name.toLowerCase().includes(kw)));
    if (femaleVoice) return femaleVoice;

    // 3. Fallback female-like or standard UK voice
    const ukFemale = englishVoices.find(v => v.lang.includes('en-GB'));
    if (ukFemale) return ukFemale;
  } else {
    // 1. Natural/Neural Male Voice
    const naturalMale = englishVoices.find(v => 
      (v.name.includes('Natural') || v.name.includes('Online') || v.name.includes('Google') || v.name.includes('Premium')) &&
      maleKeywords.some(kw => v.name.toLowerCase().includes(kw))
    );
    if (naturalMale) return naturalMale;

    // 2. Any Male Voice
    const maleVoice = englishVoices.find(v => maleKeywords.some(kw => v.name.toLowerCase().includes(kw)));
    if (maleVoice) return maleVoice;

    // 3. Fallback US male-like voice
    const usMale = englishVoices.find(v => v.lang.includes('en-US'));
    if (usMale) return usMale;
  }

  // Final fallback to first English voice or any available voice
  return englishVoices[0] || voices[0];
}

/**
 * Main Speech Synthesizer Function
 * @param {string} text - Text to speak
 * @param {object} options - { gender, rate, pitch }
 */
export function speakTextWithGender(text, options = {}) {
  if (!synth) return;
  synth.cancel(); // Cancel active speech

  if (!text || !text.trim()) return;

  const gender = options.gender || getUserGender();
  const utterance = new SpeechSynthesisUtterance(text);

  // Fine-tuned rate & pitch for natural cadence
  utterance.rate = options.rate !== undefined ? options.rate : 0.95;
  utterance.pitch = options.pitch !== undefined ? options.pitch : (gender === 'female' ? 1.05 : 0.95);

  const bestVoice = getBestVoice(gender);
  if (bestVoice) {
    utterance.voice = bestVoice;
  }

  synth.speak(utterance);
}

/**
 * Live Voice Preview Function for Onboarding & Settings
 * @param {'male' | 'female'} gender 
 */
export function previewVoice(gender = 'male') {
  if (!synth) return;
  const voice = getBestVoice(gender);
  const sampleText = gender === 'female'
    ? "Hello! This is a preview of your female natural voice reader for Engi ICAP CA learning."
    : "Hello! This is a preview of your male natural voice reader for Engi ICAP CA learning.";

  speakTextWithGender(sampleText, { gender, rate: 0.96 });
}

// Global window handles
if (typeof window !== 'undefined') {
  window.speakTextWithGender = speakTextWithGender;
  window.getUserGender = getUserGender;
  window.previewVoice = previewVoice;
}
