/**
 * listening-hub.js
 * 
 * Audio & Visual Listening Hub Engine for Engi ICAP CA Platform.
 * Fully aligned with listening-hub.html element IDs.
 */

import { callGeminiAPI } from './api-handler.js';
import { recordTestCompletion } from './progress-engine.js';
import { updateHeaderGreetings } from './onboarding-modal.js';
import { getBestVoice, getUserGender, speakTextWithGender } from './tts-engine.js';

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let currentUtterance = null;
let isPlaying = false;
let progressTimer = null;
let elapsedSeconds = 0;
let estimatedDuration = 25; // seconds

// -------------------------------------------------------------
// PRE-SET AUDIT DIALOGUE SCENARIOS
// -------------------------------------------------------------
const auditScenarios = [
  {
    id: "scenario1",
    badge: "Audit Meeting",
    title: "Opening Audit Meeting with CFO",
    category: "Internal Control & Risk",
    dialogue: "Auditor: Good morning. Before we begin the field work, could you walk us through the updated authorization limits for capital expenditures?\n\nCFO: Certainly. Any purchase order above five million PKR now requires joint approval from both the Finance Director and the Managing Director to prevent unauthorized commitments.\n\nAuditor: Thank you. We will perform sample testing on these approvals during our interim testing.",
    vocab: ["authorization limits", "capital expenditures", "purchase order", "unauthorized commitments", "interim testing"],
    questions: [
      {
        id: "s1_q1",
        text: "What is the threshold requiring joint approval for purchase orders?",
        options: ["1 Million PKR", "5 Million PKR", "10 Million PKR", "2.5 Million PKR"],
        correctIndex: 1
      },
      {
        id: "s1_q2",
        text: "Who must approve purchase orders exceeding the authorization limit?",
        options: ["Internal Auditor only", "Finance Director and Managing Director", "Board of Directors", "Senior Accountant"],
        correctIndex: 1
      }
    ],
    dictationPhrase: "Any purchase order above five million PKR now requires joint approval from both directors."
  },
  {
    id: "scenario2",
    badge: "Inventory Audit",
    title: "Physical Inventory Count Discrepancy",
    category: "Inventory & Assets",
    dialogue: "Auditor: During our physical stock count in Warehouse B, we observed a variance between the physical bin cards and the SAP inventory ledger.\n\nWarehouse Manager: We had a major dispatch late yesterday evening that wasn't entered into the ERP system before shift closure.\n\nAuditor: We will need the goods dispatch notes and gate passes to reconcile this variance before certifying the stock balance.",
    vocab: ["stock count", "variance", "inventory ledger", "dispatch notes", "reconcile"],
    questions: [
      {
        id: "s2_q1",
        text: "What caused the variance according to the Warehouse Manager?",
        options: ["Damaged raw materials", "Late dispatch not entered in ERP", "Theft in Warehouse B", "Incorrect unit price"],
        correctIndex: 1
      },
      {
        id: "s2_q2",
        text: "What documentation did the auditor request to reconcile the variance?",
        options: ["Tax invoices", "Goods dispatch notes and gate passes", "Purchase orders", "Bank statements"],
        correctIndex: 1
      }
    ],
    dictationPhrase: "We observed a variance between the physical bin cards and the SAP inventory ledger."
  },
  {
    id: "scenario3",
    badge: "Tax Advisory",
    title: "Corporate Tax Withholding Consultation",
    category: "Taxation & Legal",
    dialogue: "Tax Consultant: Based on the updated Finance Act, payments made to non-resident service providers are subject to a final withholding tax rate of fifteen percent.\n\nClient: Can we claim a double taxation relief under the bilateral tax treaty?\n\nTax Consultant: Yes, provided you obtain a valid tax residency certificate from the non-resident vendor prior to remitting funds.",
    vocab: ["Finance Act", "withholding tax", "double taxation relief", "bilateral tax treaty", "tax residency certificate"],
    questions: [
      {
        id: "s3_q1",
        text: "What is the withholding tax rate for non-resident service providers?",
        options: ["5%", "10%", "15%", "20%"],
        correctIndex: 2
      },
      {
        id: "s3_q2",
        text: "What document is required to claim double taxation relief?",
        options: ["Audit Report", "Tax Residency Certificate", "Bank Guarantee", "CNIC copy"],
        correctIndex: 1
      }
    ],
    dictationPhrase: "Payments made to non-resident service providers are subject to withholding tax."
  },
  {
    id: "scenario4",
    badge: "Fraud Investigation",
    title: "Revenue Cut-off Audit Inquiry",
    category: "Forensic & Fraud",
    dialogue: "Senior Auditor: We noticed a significant surge in sales invoices generated on the final two days of the financial year. Many goods were shipped in January.\n\nAccounting Manager: The sales team was eager to achieve their annual performance targets before December thirty-first.\n\nSenior Auditor: Recognizing revenue before the risks and rewards of ownership pass to the buyer violates IFRS fifteen. We must adjust these sales to the next financial year.",
    vocab: ["revenue cut-off", "performance targets", "risks and rewards", "IFRS 15", "financial year"],
    questions: [
      {
        id: "s4_q1",
        text: "Which accounting standard regulates revenue recognition?",
        options: ["IAS 2", "IFRS 9", "IFRS 15", "IAS 16"],
        correctIndex: 2
      },
      {
        id: "s4_q2",
        text: "What audit issue was identified on the final days of the financial year?",
        options: ["Premature revenue recognition before dispatch", "Understated expenses", "Unrecorded bank fees", "Overstated cash balance"],
        correctIndex: 0
      }
    ],
    dictationPhrase: "Recognizing revenue before risks of ownership pass violates IFRS fifteen."
  }
];

let activeScenario = auditScenarios[0];

// -------------------------------------------------------------
// INITIALIZATION & EVENT BINDINGS
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  updateHeaderGreetings();
  setupScriptSelectorGrid();
  loadScenario(activeScenario);
  setupPlayerControls();
  setupDictationEngine();
});

// Render Scenario Cards in Grid
function setupScriptSelectorGrid() {
  const grid = document.getElementById('scriptSelectorGrid');
  if (!grid) return;

  grid.innerHTML = auditScenarios.map(sc => `
    <div id="card_${sc.id}" onclick="window.selectScenario('${sc.id}')" class="p-4 rounded-2xl border ${sc.id === activeScenario.id ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/60 shadow-sm' : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 hover:bg-white dark:hover:bg-slate-900'} cursor-pointer transition-all">
      <span class="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-indigo-100 dark:border-indigo-800">${sc.badge}</span>
      <h4 class="font-bold text-slate-900 dark:text-white text-sm mt-2 line-clamp-1">${sc.title}</h4>
      <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${sc.category}</p>
    </div>
  `).join('');
}

window.selectScenario = (id) => {
  const found = auditScenarios.find(s => s.id === id);
  if (found) {
    activeScenario = found;
    setupScriptSelectorGrid();
    loadScenario(activeScenario);
  }
};

// Load Active Scenario into UI
function loadScenario(scenario) {
  stopSpeech();

  // Header Elements
  const badgeEl = document.getElementById('activeScriptBadge');
  const titleEl = document.getElementById('activeScriptTitle');
  const subtitleEl = document.getElementById('playerSubtitle');
  const statusEl = document.getElementById('playerStatus');

  if (badgeEl) badgeEl.textContent = scenario.badge;
  if (titleEl) titleEl.textContent = scenario.title;
  if (subtitleEl) subtitleEl.textContent = scenario.title;
  if (statusEl) statusEl.textContent = "Ready";

  // Transcript Box
  const transcriptBox = document.getElementById('transcriptBox');
  if (transcriptBox) {
    let text = scenario.dialogue;
    scenario.vocab.forEach(word => {
      const regex = new RegExp(`(${word})`, 'gi');
      text = text.replace(regex, `<span class="bg-indigo-100 dark:bg-indigo-950/80 text-indigo-900 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-semibold px-1 rounded" title="Key Accounting Term">$1</span>`);
    });
    transcriptBox.innerHTML = text.replace(/\n\n/g, '<br><br>');
  }

  // Quiz Engine
  renderQuiz(scenario.questions);

  // Dictation Phrase
  const dictationFeedback = document.getElementById('dictationFeedback');
  const dictationInput = document.getElementById('dictationInput');
  if (dictationFeedback) dictationFeedback.textContent = '';
  if (dictationInput) dictationInput.value = '';

  // Estimate duration
  const words = scenario.dialogue.split(' ').length;
  estimatedDuration = Math.max(15, Math.ceil(words / 2.5));
  updateTimeDisplay(0, estimatedDuration);
}

// Render Quiz Questions
function renderQuiz(questions) {
  const container = document.getElementById('quizContainer');
  const scoreBadge = document.getElementById('quizScoreBadge');

  if (scoreBadge) scoreBadge.textContent = `Score: 0 / ${questions.length}`;
  if (!container) return;

  container.innerHTML = questions.map((q, idx) => `
    <div class="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl space-y-3">
      <p class="font-bold text-slate-800 dark:text-slate-100 text-sm">${idx + 1}. ${q.text}</p>
      <div class="space-y-2">
        ${q.options.map((opt, optIdx) => `
          <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-500/50 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors">
            <input type="radio" name="q_${q.id}" value="${optIdx}" onchange="window.checkQuizAnswer('${q.id}', ${optIdx}, ${q.correctIndex})" class="text-indigo-600 dark:text-indigo-400 focus:ring-indigo-500">
            <span>${opt}</span>
          </label>
        `).join('')}
      </div>
      <div id="feedback_${q.id}" class="hidden p-2 rounded-xl text-xs font-bold mt-2"></div>
    </div>
  `).join('');
}

window.checkQuizAnswer = (qId, selectedIdx, correctIdx) => {
  const fb = document.getElementById(`feedback_${qId}`);
  if (!fb) return;
  fb.classList.remove('hidden', 'bg-emerald-50', 'dark:bg-emerald-950/80', 'text-emerald-700', 'dark:text-emerald-300', 'bg-red-50', 'dark:bg-red-950/80', 'text-red-700', 'dark:text-red-300');

  const isCorrect = selectedIdx === correctIdx;
  recordTestCompletion("Audio Comprehension", isCorrect ? 100 : 0, "Listening Practice", 1);

  if (isCorrect) {
    fb.classList.add('bg-emerald-50', 'dark:bg-emerald-950/80', 'text-emerald-700', 'dark:text-emerald-300', 'border', 'border-emerald-200', 'dark:border-emerald-800');
    fb.innerHTML = '✓ Correct! Great listening comprehension.';
  } else {
    fb.classList.add('bg-red-50', 'dark:bg-red-950/80', 'text-red-700', 'dark:text-red-300', 'border', 'border-red-200', 'dark:border-red-800');
    fb.innerHTML = '✗ Incorrect. Listen to the audio again.';
  }
};

// -------------------------------------------------------------
// AUDIO PLAYER CONTROLS & SYNTHESIS
// -------------------------------------------------------------
function setupPlayerControls() {
  const playPauseBtn = document.getElementById('playPauseBtn');
  const speedSelect = document.getElementById('speedSelect');
  const toggleTranscriptBtn = document.getElementById('toggleTranscriptBtn');
  const transcriptBox = document.getElementById('transcriptBox');
  const aiScriptBtn = document.getElementById('aiScriptBtn');

  if (playPauseBtn) {
    playPauseBtn.addEventListener('click', togglePlayPause);
  }

  if (speedSelect) {
    speedSelect.addEventListener('change', () => {
      if (isPlaying) {
        stopSpeech();
        startSpeech();
      }
    });
  }

  if (toggleTranscriptBtn && transcriptBox) {
    toggleTranscriptBtn.addEventListener('click', () => {
      const isHidden = transcriptBox.classList.contains('hidden');
      if (isHidden) {
        transcriptBox.classList.remove('hidden');
        toggleTranscriptBtn.textContent = 'Hide Transcript';
      } else {
        transcriptBox.classList.add('hidden');
        toggleTranscriptBtn.textContent = 'Show Transcript';
      }
    });
  }

  if (aiScriptBtn) {
    aiScriptBtn.addEventListener('click', generateAIScenario);
  }
}

function togglePlayPause() {
  if (isPlaying) {
    pauseSpeech();
  } else {
    startSpeech();
  }
}

function startSpeech() {
  if (!synth) return;

  synth.cancel();
  const speedSelect = document.getElementById('speedSelect');
  const rate = speedSelect ? parseFloat(speedSelect.value) : 1.0;
  const gender = getUserGender();

  currentUtterance = new SpeechSynthesisUtterance(activeScenario.dialogue);
  currentUtterance.rate = rate;
  currentUtterance.pitch = gender === 'female' ? 1.05 : 0.95;

  const bestVoice = getBestVoice(gender);
  if (bestVoice) currentUtterance.voice = bestVoice;

  currentUtterance.onend = () => {
    stopSpeech();
  };

  synth.speak(currentUtterance);
  isPlaying = true;
  updatePlayerUI(true);
  startProgressTracker();
}

function pauseSpeech() {
  if (!synth) return;
  synth.pause();
  isPlaying = false;
  updatePlayerUI(false);
  clearInterval(progressTimer);
}

function stopSpeech() {
  if (synth) synth.cancel();
  isPlaying = false;
  elapsedSeconds = 0;
  clearInterval(progressTimer);
  updatePlayerUI(false);
  updateProgressBar(0);
  updateTimeDisplay(0, estimatedDuration);
}

function updatePlayerUI(playing) {
  const playIcon = document.getElementById('playIcon');
  const pauseIcon = document.getElementById('pauseIcon');
  const statusEl = document.getElementById('playerStatus');

  if (playIcon) playIcon.classList.toggle('hidden', playing);
  if (pauseIcon) pauseIcon.classList.toggle('hidden', !playing);
  if (statusEl) statusEl.textContent = playing ? "Playing (Neural Voice)" : "Paused";
}

function startProgressTracker() {
  clearInterval(progressTimer);
  progressTimer = setInterval(() => {
    if (isPlaying) {
      elapsedSeconds++;
      const percent = Math.min(100, (elapsedSeconds / estimatedDuration) * 100);
      updateProgressBar(percent);
      updateTimeDisplay(elapsedSeconds, estimatedDuration);
      if (elapsedSeconds >= estimatedDuration) {
        stopSpeech();
      }
    }
  }, 1000);
}

function updateProgressBar(percent) {
  const progressBar = document.getElementById('audioProgressBar');
  if (progressBar) progressBar.style.width = `${percent}%`;
}

function updateTimeDisplay(current, duration) {
  const currentEl = document.getElementById('currentTimeDisplay');
  const durationEl = document.getElementById('durationDisplay');

  const format = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  if (currentEl) currentEl.textContent = format(current);
  if (durationEl) durationEl.textContent = format(duration);
}

// -------------------------------------------------------------
// AI SCENARIO GENERATOR (Gemini API)
// -------------------------------------------------------------
async function generateAIScenario() {
  const aiBtn = document.getElementById('aiScriptBtn');
  if (!aiBtn) return;

  stopSpeech();
  aiBtn.disabled = true;
  aiBtn.textContent = '✨ Generating Audio Scenario...';

  const sysPrompt = "You are a senior ICAP English examiner and Big Four Audit Partner. Generate a new realistic audit conversation dialogue for Pakistani CA students.";
  const userPrompt = `Return strictly valid JSON without markdown wrapping:
{
  "badge": "AI Audit Meeting",
  "title": "Generated Audit Discussion",
  "category": "Corporate Audit Practice",
  "dialogue": "Partner: ...\\nAuditor: ...",
  "vocab": ["term1", "term2", "term3"],
  "questions": [
    {
      "id": "gen_1",
      "text": "Question 1?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0
    },
    {
      "id": "gen_2",
      "text": "Question 2?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 1
    }
  ],
  "dictationPhrase": "Key sentence to practice dictation."
}`;

  try {
    const rawRes = await callGeminiAPI(sysPrompt, userPrompt);
    let parsed;
    try {
      const cleanJSON = rawRes.replace(/```json/gi, '').replace(/```/g, '').trim();
      parsed = JSON.parse(cleanJSON);
    } catch {
      parsed = {
        badge: "AI Dialogue",
        title: "Audit Inventory Valuation Meeting",
        category: "Internal Audit",
        dialogue: "Auditor: We have identified an overstatement in raw material costs.\n\nManager: We will post an adjusting journal entry prior to audit sign-off.",
        vocab: ["overstatement", "journal entry", "sign-off"],
        questions: [
          { id: "gen_1", text: "What did the auditor identify?", options: ["Overstatement", "Understatement", "Tax error", "No error"], correctIndex: 0 }
        ],
        dictationPhrase: "We will post an adjusting journal entry prior to audit sign-off."
      };
    }

    const newScenario = {
      id: `ai_${Date.now()}`,
      badge: parsed.badge || "AI Meeting",
      title: parsed.title || "AI Generated Dialogue",
      category: parsed.category || "Audit & Finance",
      dialogue: parsed.dialogue,
      vocab: parsed.vocab || [],
      questions: parsed.questions || [],
      dictationPhrase: parsed.dictationPhrase || parsed.dialogue.split('.')[0]
    };

    auditScenarios.unshift(newScenario);
    activeScenario = newScenario;
    setupScriptSelectorGrid();
    loadScenario(activeScenario);
  } catch (err) {
    console.error("AI Generation Error:", err);
  } finally {
    aiBtn.disabled = false;
    aiBtn.textContent = '✨ Generate AI Audio Scenario';
  }
}

// -------------------------------------------------------------
// DICTATION PRACTICE ENGINE
// -------------------------------------------------------------
function setupDictationEngine() {
  const playDictBtn = document.getElementById('playDictationBtn');
  const checkDictBtn = document.getElementById('checkDictationBtn');

  if (playDictBtn) {
    playDictBtn.addEventListener('click', () => {
      if (activeScenario && activeScenario.dictationPhrase) {
        speakTextWithGender(activeScenario.dictationPhrase, { rate: 0.88 });
      }
    });
  }

  if (checkDictBtn) {
    checkDictBtn.addEventListener('click', () => {
      const inputEl = document.getElementById('dictationInput');
      const feedbackEl = document.getElementById('dictationFeedback');
      if (!inputEl || !feedbackEl) return;

      const userText = inputEl.value.trim().toLowerCase().replace(/[^\w\s]/gi, '');
      const targetText = (activeScenario.dictationPhrase || '').toLowerCase().replace(/[^\w\s]/gi, '');

      if (!userText) {
        feedbackEl.className = 'text-xs font-bold text-amber-600 dark:text-amber-400';
        feedbackEl.textContent = 'Please type what you hear first.';
        return;
      }

      if (userText === targetText) {
        feedbackEl.className = 'text-xs font-bold text-emerald-600 dark:text-emerald-400';
        feedbackEl.textContent = '✓ Perfect Dictation Match!';
        recordTestCompletion("Audio Dictation", 100, "Dictation Skill", 1);
      } else {
        feedbackEl.className = 'text-xs font-bold text-red-600 dark:text-red-400';
        feedbackEl.textContent = `✗ Close! Target: "${activeScenario.dictationPhrase}"`;
        recordTestCompletion("Audio Dictation", 50, "Dictation Skill", 1);
      }
    });
  }
}
