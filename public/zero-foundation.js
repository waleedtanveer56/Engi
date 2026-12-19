/**
 * zero-foundation.js
 * 
 * Expert Pedagogical Engine for Zero-to-Hero English Learners & ICAP CA Students.
 * Multi-Level AI Generator (Easy to Extremely Hard), Local Persistence, and Saved Items Bank.
 * 
 * Core Features:
 *  1. Multi-tier Difficulty Selector (Easy, Medium, Hard, Extremely Hard)
 *  2. High-Quality Dynamic AI & Curated Fallback Vocabulary Generator
 *  3. Casual Roman Urdu Thoughts to Natural Spoken English Expressions
 *  4. Pakistani ESL Spelling & Grammar Error Fixes with Golden Rules
 *  5. 500-600 Word Reading Stories with Roman Urdu Khulasa, Vocab Bank & Audio
 *  6. Save System: One-click local bookmarking for Words, Phrases, Fixes, and Stories
 *  7. Multi-level Adaptive Micro Self-Quiz Engine
 *  8. Web Speech API Speech Synthesis for English Pronunciation
 */

import { callGeminiAPI } from './api-handler.js';
import {
  recordActivity,
  recordTestCompletion,
  getSavedItems,
  saveStudentItem,
  removeSavedItem,
  isItemSaved
} from './progress-engine.js';
import { escapeHtml } from './shared-utils.js';
import { updateHeaderGreetings, showToast } from './onboarding-modal.js';
import { getUserGender, getBestVoice } from './tts-engine.js';

// -------------------------------------------------------------
// 1. ACTIVE DIFFICULTY ENGINE & DESCRIPTIONS
// -------------------------------------------------------------
export const DIFFICULTY_CONFIG = {
  easy: {
    label: "🟢 Easy (A1-A2 Foundation)",
    badgeColor: "bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    description: "🌱 Easy Mode: Everyday conversational English, basic daily expressions, high-frequency words, simple error fixes, and accessible 500-word stories.",
    promptContext: "Level: Beginner (A1-A2). Focus on basic everyday communication, simple vocabulary, high-frequency daily routines, fundamental tenses, and simple sentence structures."
  },
  medium: {
    label: "🟡 Medium (B1-B2 Workplace)",
    badgeColor: "bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    description: "💼 Medium Mode: Professional office communication, workplace dialogue, commercial accounting basics (invoices, ledgers, meetings), and career narrative stories.",
    promptContext: "Level: Intermediate (B1-B2). Focus on professional workplace dialogue, commercial vocabulary, office meetings, email etiquette, common preposition traps, and realistic workplace situations."
  },
  hard: {
    label: "🔴 Hard (ICAP CA Standards)",
    badgeColor: "bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    description: "📊 Hard Mode: Formal ICAP exam standards, Accounting standards (IAS 16, IAS 36, IFRS 15, ISA 320, ISA 570), professional skepticism, and 500-600 word audit case studies.",
    promptContext: "Level: Upper-Intermediate / ICAP CA Standard (B2-C1). Focus on ICAP syllabus terminology (IAS, IFRS, ISA, Companies Act), audit documentation, formal executive memos, subtle grammar nuances, and analytical audit case studies."
  },
  extremely_hard: {
    label: "🟣 Extremely Hard (Assurance & Law)",
    badgeColor: "bg-purple-50 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
    description: "⚖️ Extremely Hard Mode: Advanced statutory compliance, forensic audit assertions, fiduciary obligations, legal indemnity clauses, complex error analyses, and multi-layered case analyses.",
    promptContext: "Level: Advanced / CA Final & Legal Mastery (C2). Focus on intricate corporate governance, forensic audit verification, statutory disclosure requirements, fiduciary liabilities, nuanced idiomatic collocations, and dense technical case narratives."
  }
};

let currentDifficulty = 'easy';
let learningSessionStart = Date.now();
let activeVocabList = [];
let activePhrasesList = [];
let activeErrorsList = [];
let activeStoryObj = null;

function initDifficulty() {
  const saved = localStorage.getItem('engi_zero_difficulty');
  if (saved && DIFFICULTY_CONFIG[saved]) {
    currentDifficulty = saved;
  } else {
    currentDifficulty = 'easy';
  }
  updateDifficultyUI();
}

function setDifficulty(newDifficulty) {
  if (!DIFFICULTY_CONFIG[newDifficulty]) return;
  currentDifficulty = newDifficulty;
  learningSessionStart = Date.now();
  localStorage.setItem('engi_zero_difficulty', newDifficulty);
  updateDifficultyUI();
  showToast(`Switched difficulty to ${DIFFICULTY_CONFIG[newDifficulty].label}`, 'info');

  // Render offline curated baseline content immediately without consuming API quota
  renderCuratedZeroContent();
}

/**
 * Renders the curated baseline content instantly from local pools without calling AI.
 * AI generation is only triggered when the user explicitly clicks a Generate button.
 */
export function renderCuratedZeroContent() {
  const vList = vocabPools[currentDifficulty] || vocabPools.easy;
  const pList = phrasePools[currentDifficulty] || phrasePools.easy;
  const eList = errorPools[currentDifficulty] || errorPools.easy;
  const sObj = (storyPools[currentDifficulty] && storyPools[currentDifficulty][0]) || storyPools.easy[0];

  renderVocabCards(vList);
  renderPhrasesCards(pList);
  renderErrorsCards(eList);
  renderStoryCard(sObj);
  startZeroQuiz();
}

function updateDifficultyUI() {
  const config = DIFFICULTY_CONFIG[currentDifficulty];
  const activeBadge = document.getElementById('activeDifficultyBadge');
  const descText = document.getElementById('difficultyDescriptionText');

  if (activeBadge) {
    activeBadge.textContent = config.label;
    activeBadge.className = `self-start sm:self-center px-3 py-1 text-xs font-black rounded-full border shrink-0 ${config.badgeColor}`;
  }

  if (descText) {
    descText.textContent = config.description;
  }

  const buttons = document.querySelectorAll('.diff-btn');
  buttons.forEach(btn => {
    const diff = btn.getAttribute('data-difficulty');
    if (diff === currentDifficulty) {
      btn.classList.add('border-indigo-600', 'bg-indigo-600', 'text-white', 'shadow-xs');
      btn.classList.remove('border-slate-200', 'dark:border-slate-800', 'bg-slate-50', 'dark:bg-slate-800/60', 'text-slate-700', 'dark:text-slate-300');
    } else {
      btn.classList.remove('border-indigo-600', 'bg-indigo-600', 'text-white', 'shadow-xs');
      btn.classList.add('border-slate-200', 'dark:border-slate-800', 'bg-slate-50', 'dark:bg-slate-800/60', 'text-slate-700', 'dark:text-slate-300');
    }
  });
}

// -------------------------------------------------------------
// 2. SAVED COUNTER BADGE SYNC
// -------------------------------------------------------------
function updateSavedCounterBadges() {
  const items = getSavedItems();
  const count = items.length;

  const headerBadge = document.getElementById('headerSavedCount');
  const dockBadge = document.getElementById('dockSavedCount');

  if (headerBadge) headerBadge.textContent = count;
  if (dockBadge) dockBadge.textContent = count;
}

window.addEventListener('engi_saved_items_change', () => {
  updateSavedCounterBadges();
  // Re-render save button states in the active DOM
  refreshSaveButtonStates();
});

function refreshSaveButtonStates() {
  document.querySelectorAll('[data-save-type]').forEach(btn => {
    const type = btn.getAttribute('data-save-type');
    const identifier = btn.getAttribute('data-save-id');
    const saved = isItemSaved(type, identifier);
    updateSaveButtonUI(btn, saved);
  });
}

function updateSaveButtonUI(btn, isSaved) {
  if (!btn) return;
  if (isSaved) {
    btn.classList.add('bg-amber-100', 'dark:bg-amber-950/80', 'text-amber-800', 'dark:text-amber-300', 'border-amber-300', 'dark:border-amber-700');
    btn.classList.remove('bg-slate-100', 'dark:bg-slate-800', 'text-slate-600', 'dark:text-slate-300', 'border-slate-200', 'dark:border-slate-700');
    btn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-amber-500 fill-amber-400" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
      </svg>
      <span>Saved ✓</span>
    `;
    btn.title = "Click to remove from Dashboard Saved Bank";
  } else {
    btn.classList.remove('bg-amber-100', 'dark:bg-amber-950/80', 'text-amber-800', 'dark:text-amber-300', 'border-amber-300', 'dark:border-amber-700');
    btn.classList.add('bg-slate-100', 'dark:bg-slate-800', 'text-slate-600', 'dark:text-slate-300', 'border-slate-200', 'dark:border-slate-700');
    btn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
      </svg>
      <span>Save</span>
    `;
    btn.title = "Save to your Dashboard Saved Bank";
  }
}

/**
 * Universal toggle save action
 */
export function toggleSaveItem(type, rawData, btnElement) {
  const btn = btnElement && btnElement.target ? btnElement.target.closest('button') : btnElement;
  let identifier = '';
  let title = '';
  let subtitle = '';

  if (type === 'vocab') {
    identifier = rawData.word;
    title = rawData.word;
    subtitle = rawData.category || 'Vocabulary Word';
  } else if (type === 'phrase') {
    identifier = rawData.english || rawData.thought;
    title = rawData.english;
    subtitle = rawData.thought || 'Daily Expression';
  } else if (type === 'error') {
    identifier = rawData.incorrect;
    title = rawData.incorrect;
    subtitle = rawData.rule || 'Grammar Fix';
  } else if (type === 'story') {
    identifier = rawData.title;
    title = rawData.title;
    subtitle = rawData.category || 'Reading Story';
  }

  if (isItemSaved(type, identifier)) {
    removeSavedItem(identifier);
    showToast(`Removed from your Dashboard Saved Bank.`, 'info');
    if (btn) updateSaveButtonUI(btn, false);
  } else {
    saveStudentItem({
      type,
      title,
      subtitle,
      data: rawData,
      difficulty: currentDifficulty
    });
    showToast(`⭐ Saved to your Dashboard! View in Dashboard > Saved Bank.`, 'success');
    if (btn) updateSaveButtonUI(btn, true);
  }
}

if (typeof window !== 'undefined') {
  window.toggleSaveZeroItem = (type, data, btn) => toggleSaveItem(type, data, btn);
}

// -------------------------------------------------------------
// 3. CENTRALIZED AUDIO TOGGLE ON/OFF ENGINE
// -------------------------------------------------------------
let activePlayingBtn = null;
let activePlayingText = null;

export function toggleZeroAudio(text, btnElement) {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  if (!synth) return;

  const btn = btnElement && btnElement.target ? btnElement.target.closest('button') : btnElement;

  // TOGGLE OFF: If currently speaking and user clicked the same active button
  if (synth.speaking && (activePlayingBtn === btn || (btn && btn.getAttribute('data-playing') === 'true'))) {
    synth.cancel();
    if (btn) resetAudioBtnUI(btn);
    if (activePlayingBtn && activePlayingBtn !== btn) resetAudioBtnUI(activePlayingBtn);
    activePlayingBtn = null;
    activePlayingText = null;
    return;
  }

  // STOP PREVIOUS: If another button was playing, stop it first
  if (synth.speaking) {
    synth.cancel();
    if (activePlayingBtn) resetAudioBtnUI(activePlayingBtn);
  }

  if (!text || !text.trim()) return;

  // Set playing state on new button
  activePlayingBtn = btn;
  activePlayingText = text;
  if (btn) setAudioBtnPlayingUI(btn);

  const gender = getUserGender();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.95;
  utterance.pitch = gender === 'female' ? 1.05 : 0.95;

  const bestVoice = getBestVoice(gender);
  if (bestVoice) utterance.voice = bestVoice;

  utterance.onend = () => {
    if (btn) resetAudioBtnUI(btn);
    if (activePlayingBtn === btn) {
      activePlayingBtn = null;
      activePlayingText = null;
    }
  };

  utterance.onerror = () => {
    if (btn) resetAudioBtnUI(btn);
    if (activePlayingBtn === btn) {
      activePlayingBtn = null;
      activePlayingText = null;
    }
  };

  synth.speak(utterance);
}

function setAudioBtnPlayingUI(btn) {
  if (!btn) return;
  btn.setAttribute('data-playing', 'true');
  if (!btn.dataset.originalContent) {
    btn.dataset.originalContent = btn.innerHTML;
  }
  btn.classList.add('ring-2', 'ring-red-400', 'bg-red-50', 'dark:bg-red-950/40');

  const textContent = btn.innerText || '';
  if (textContent.toLowerCase().includes('listen') || textContent.toLowerCase().includes('audio')) {
    btn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-red-500 animate-pulse shrink-0" fill="currentColor" viewBox="0 0 24 24">
        <rect x="6" y="6" width="12" height="12" rx="2" />
      </svg>
      <span class="text-red-600 dark:text-red-400 font-extrabold animate-pulse">⏹️ Stop Audio</span>
    `;
  } else {
    btn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-red-500 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
        <rect x="6" y="6" width="12" height="12" rx="2" />
      </svg>
    `;
  }
}

function resetAudioBtnUI(btn) {
  if (!btn) return;
  btn.removeAttribute('data-playing');
  btn.classList.remove('ring-2', 'ring-red-400', 'bg-red-50', 'dark:bg-red-950/40');
  if (btn.dataset.originalContent) {
    btn.innerHTML = btn.dataset.originalContent;
  }
}

if (typeof window !== 'undefined') {
  window.speakZeroText = (text, btn) => toggleZeroAudio(text, btn);
  window.toggleZeroAudio = toggleZeroAudio;
}

// -------------------------------------------------------------
// 4. MULTI-LEVEL VOCABULARY FALLBACK POOLS
// -------------------------------------------------------------
const vocabPools = {
  easy: [
    { word: "Essential", category: "Daily Basics", definition: "Completely necessary or extremely important.", romanUrdu: "Bohot zaroori ya lazmi cheez.", example: "Drinking clean water is essential for good health." },
    { word: "Courage", category: "Confidence & Character", definition: "The ability to do something that frightens you; bravery.", romanUrdu: "Himat, hosla, aur darr par qaboo paana.", example: "It takes courage to stand up and speak English in front of the class." },
    { word: "Habit", category: "Daily Routine", definition: "A settled or regular tendency or practice.", romanUrdu: "Roz marrah ki aadat.", example: "Reading fifteen minutes daily is a life-changing habit." },
    { word: "Achieve", category: "Success & Goals", definition: "Successfully bring about or reach a goal by effort.", romanUrdu: "Mehnat se kisi maqsad ko haasil karna.", example: "You can achieve high marks with regular revision." },
    { word: "Explain", category: "Communication", definition: "Make an idea or situation clear to someone by describing it.", romanUrdu: "Kisi baat ko wazeh taur par samjhana.", example: "Please explain the rule in simple words." },
    { word: "Improve", category: "Growth & Learning", definition: "Make or become better in quality or skill.", romanUrdu: "Behtar banana ya tarraqqi karna.", example: "Daily practice helps improve your pronunciation." },
    { word: "Mistake", category: "Learning Process", definition: "An action or judgment that is misguided or wrong.", romanUrdu: "Ghalati ya choot.", example: "Do not be afraid of making a mistake while speaking." },
    { word: "Confidence", category: "Mindset", definition: "A feeling of self-assurance arising from one's abilities.", romanUrdu: "Khud par aitemad aur bharosa.", example: "Practice builds natural confidence in speaking." },
    { word: "Patience", category: "Personal Growth", definition: "The capacity to accept delay or trouble without getting angry.", romanUrdu: "Sabar aur tahammul.", example: "Mastering a new language requires patience." },
    { word: "Opportunity", category: "Career & Life", definition: "A set of circumstances that makes it possible to do something.", romanUrdu: "Mawaqa ya moqa.", example: "This exam is a great opportunity for your future." }
  ],
  medium: [
    { word: "Transaction", category: "Commercial Basics", definition: "An instance of buying or selling something; a business deal.", romanUrdu: "Khareed-o-farokht ya karobari len den.", example: "All banking transactions must be recorded in the general ledger." },
    { word: "Ledger", category: "Accounting Fundamentals", definition: "A book or collection of accounts in which financial transactions are recorded.", romanUrdu: "Hisab kitaab ka khata jahan transactions darj ki jaati hain.", example: "The accountant verified the entries in the sales ledger." },
    { word: "Invoice", category: "Business Documentation", definition: "A commercial document issued by a seller to a buyer relating to a sale.", romanUrdu: "Farokht ka bill ya raseed jis mein qeemat likhi hoti hai.", example: "Please attach the purchase invoice to the payment voucher." },
    { word: "Reimburse", category: "Office Finance", definition: "Repay a person who has spent or lost money on company business.", romanUrdu: "Kharch kiye gaye peson ki wapsi ya bharpayi karna.", example: "The company will reimburse travel expenses within three days." },
    { word: "Collaborate", category: "Teamwork & Office", definition: "Work jointly on an activity or project to produce something.", romanUrdu: "Mil jul kar ek sath kaam karna.", example: "The audit team collaborated to finish the quarterly review on time." },
    { word: "Expenditure", category: "Financial Basics", definition: "The action of spending funds; an amount of money spent.", romanUrdu: "Akhrajat ya kharcha.", example: "The firm reduced unnecessary office expenditures this quarter." },
    { word: "Discrepancy", category: "Review & Checks", definition: "A lack of compatibility or similarity between two or more facts or numbers.", romanUrdu: "Do hisab kitaab ke records mein farq ya ghalati.", example: "The auditor found a discrepancy between the cash register and bank statement." },
    { word: "Deadline", category: "Project Management", definition: "The latest time or date by which something should be completed.", romanUrdu: "Kaam mukammal karne ki aakhri tareekh ya waqt.", example: "We must submit the tax file before the statutory deadline." },
    { word: "Feasible", category: "Business Decision", definition: "Possible to do easily or conveniently; workable.", romanUrdu: "Aisa kaam jo aasaani se kiya ja sakay aur faidamand ho.", example: "Opening a new branch in Multan is commercially feasible." },
    { word: "Negotiate", category: "Commercial Dialogue", definition: "Obtain or bring about by discussion on business terms.", romanUrdu: "Baat cheet ke zariye qeemat ya sharaait tay karna.", example: "The manager negotiated a ten percent discount with the supplier." }
  ],
  hard: [
    { word: "Impairment", category: "IAS 36 / Accounting Standards", definition: "A permanent reduction in the carrying value of an asset below its recoverable amount.", romanUrdu: "Asset ki qeemat mein aisi kami jo wapas nahi aa sakti.", example: "The company recognized an impairment loss on its factory machinery due to obsolescence." },
    { word: "Amortization", category: "IAS 38 / Intangible Assets", definition: "The systematic allocation of the depreciable amount of an intangible asset over its useful life.", romanUrdu: "Ghair-mar'i assets ki qeemat ko waqt ke sath aahista aahista kam karna.", example: "Software development license costs are subjected to five-year amortization." },
    { word: "Prudence", category: "Conceptual Framework / ICAP", definition: "Exercising caution when making judgments under uncertainty so that assets/income are not overstated.", romanUrdu: "Ehtiyaat baratna taake aamdani ya assets ko zaroorat se zyada na dikhaya jaye.", example: "Financial statements must reflect prudence when estimating bad debt provisions." },
    { word: "Contingency", category: "IAS 37 / Provisions", definition: "A potential liability whose existence is confirmed only by future uncertain events.", romanUrdu: "Aisi zimmedari jo aane wale ghair-yaqeeni waqiye par munhasir ho.", example: "The pending court litigation represents a contingent liability for the firm." },
    { word: "Materiality", category: "ISA 320 / Auditing Standards", definition: "An omission or misstatement that could influence the economic decisions of financial statement users.", romanUrdu: "Aisi aham raqam ya ghalati jo kisi ke faisle ko badal sakti ho.", example: "Auditors set a materiality threshold before commencing audit sampling procedures." },
    { word: "Skepticism", category: "ISA 200 / Audit Conduct", definition: "An attitude that includes a questioning mind and a critical assessment of audit evidence.", romanUrdu: "Har saboot par tehqeeqi nigaah rakhna aur aasaani se aitbaar na karna.", example: "Professional skepticism requires auditors not to accept client explanations blindly." },
    { word: "Going Concern", category: "ISA 570 / Auditing", definition: "The assumption that an entity will continue operating in business for the foreseeable future.", romanUrdu: "Yeh farz karna ke karobar aane wale kam az kam ek saal tak chalta rahe ga.", example: "Operating cash losses raised significant doubt regarding the entity's going concern status." },
    { word: "Substantive", category: "ISA 330 / Audit Testing", definition: "Audit procedures designed to detect material misstatements at the assertion level.", romanUrdu: "Ghalatiyon aur fraud ko pakadne ke liye kiye jaane wale gehre audit tests.", example: "The team performed substantive procedures on year-end trade receivables." },
    { word: "Derecognition", category: "IFRS 9 / Financial Instruments", definition: "The removal of a previously recognized asset or liability from an entity's balance sheet.", romanUrdu: "Balance sheet se kisi asset ya liability ko muqammal taur par hatana.", example: "Derecognition of the financial asset occurs once cash rights expire." },
    { word: "Assertion", category: "ISA 315 / Audit Evidence", definition: "Representations by management embodied in the financial statements.", romanUrdu: "Management ke wo daawey jo financials mein bayan kiye jaate hain.", example: "Testing completeness ensures all liability assertions are properly recorded." }
  ],
  extremely_hard: [
    { word: "Fiduciary", category: "Corporate Law & Governance", definition: "A legal or ethical relationship of trust between two or more parties regarding financial authority.", romanUrdu: "Amanatdari aur aitemad ka qanooni talaluq.", example: "Company directors owe an unyielding fiduciary duty to safeguard shareholder wealth." },
    { word: "Indemnity", category: "Contract Act / Business Law", definition: "A contractual obligation of one party to compensate the financial loss incurred by another.", romanUrdu: "Nuqsan ka azala karne ya bharpayi karne ka qanooni muahida.", example: "The vendor contract contained an indemnity clause covering third-party IP infringements." },
    { word: "Ultra Vires", category: "Companies Act / Corporate Law", definition: "Acts performed beyond the legal scope or powers granted in a company's Memorandum of Association.", romanUrdu: "Company ke qanooni daairah-e-ikhtiyar se bahar nikal kar kiya gaya kaam.", example: "Executing unauthorized derivative trades was declared ultra vires by the regulatory tribunal." },
    { word: "Forensic", category: "Investigation & Assurance", definition: "Techniques and principles of accounting used in legal cases to investigate corporate fraud.", romanUrdu: "Adalati aur qanooni satah par hisab kitaab ke fraud ki gehri tehqeeq.", example: "The regulatory body commissioned a forensic audit to uncover concealed shell transactions." },
    { word: "Derogation", category: "Statutory Law & Regulation", definition: "An exemption from or relaxation of a law, rule, or statutory duty.", romanUrdu: "Qanooni pabandi ya usool mein mili hui ruiyayat ya chhoot.", example: "The corporate entity requested a statutory derogation regarding annual disclosure timelines." },
    { word: "Pervasive", category: "ISA 705 / Audit Opinions", definition: "Effects of misstatements that are not confined to specific elements or represent a substantial portion of financials.", romanUrdu: "Aisa asar jo poore hisab kitaab ko bunyadi taur par mutasir kare.", example: "A disclaimer of opinion was issued because the lack of records was pervasive." },
    { word: "Qualitative Materiality", category: "ISA 320 / Advanced Audit", definition: "Misstatements that are small in numerical value but critical due to context, regulations, or fraud.", romanUrdu: "Chhoti raqam hone ke bawajood qanooni ya fraud ke lehaaz se nihayat aham ghalati.", example: "An unrecorded related-party loan is qualitatively material regardless of monetary size." },
    { word: "Subrogation", category: "Commercial & Insurance Law", definition: "The substitution of one person or creditor in the place of another in respect of a legal claim.", romanUrdu: "Qanooni daaway ya qarzay mein doosray ki jagah lene ka haq.", example: "Upon paying the claim, the insurer exercised the right of subrogation against the carrier." }
  ]
};

// -------------------------------------------------------------
// 5. LOCAL STORAGE TRACKING
// -------------------------------------------------------------
const LOCAL_STORAGE_KEYS = {
  VOCAB: 'engi_seen_vocab_words_v3',
  PHRASES: 'engi_seen_phrases_v3',
  ERRORS: 'engi_seen_errors_v3',
  STORY: 'engi_seen_stories_v3'
};

function getSeenList(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveSeenItem(key, itemIdentifier) {
  if (!itemIdentifier) return;
  const list = getSeenList(key);
  if (!list.includes(itemIdentifier)) {
    list.push(itemIdentifier);
    localStorage.setItem(key, JSON.stringify(list));
  }
}

function clearSeenList(key) {
  localStorage.removeItem(key);
}

function shuffleArray(arr) {
  const array = [...arr];
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function renderLoadingSpinner(container, message) {
  if (!container) return;
  container.innerHTML = `
    <div class="col-span-full flex flex-col items-center justify-center p-12 bg-white/60 dark:bg-slate-900/60 rounded-3xl border border-dashed border-indigo-200 dark:border-indigo-800/60">
      <div class="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
      <p class="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 animate-pulse text-center">${escapeHtml(message)}</p>
      <span class="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Applying difficulty level: ${escapeHtml(DIFFICULTY_CONFIG[currentDifficulty].label)}</span>
    </div>
  `;
}

// -------------------------------------------------------------
// 6. GENERATOR 1: VOCABULARY
// -------------------------------------------------------------
export async function generateZeroVocab() {
  const container = document.getElementById('vocab-container');
  const btn = document.getElementById('genVocabBtn');
  const secBtn = document.getElementById('vocabSectionGenBtn');

  if (btn) btn.disabled = true;
  if (secBtn) secBtn.disabled = true;
  renderLoadingSpinner(container, "Generating high-quality vocabulary words with AI...");

  let pool = vocabPools[currentDifficulty] || vocabPools.easy;
  let seenWords = getSeenList(LOCAL_STORAGE_KEYS.VOCAB);
  let unseenFallbackPool = pool.filter(item => !seenWords.includes(item.word));

  if (unseenFallbackPool.length < 6) {
    clearSeenList(LOCAL_STORAGE_KEYS.VOCAB);
    seenWords = [];
    unseenFallbackPool = [...pool];
  }

  const randomSeed = Math.floor(Math.random() * 100000);
  const excludeStr = seenWords.slice(-15).join(', ');
  const diffConfig = DIFFICULTY_CONFIG[currentDifficulty];

  const systemPrompt = `You are a master English lexicographer and ICAP English communication teacher in Pakistan. You provide practical, pedagogical vocabulary tailored to specific proficiency tiers.`;
  const userPrompt = `[Seed: ${randomSeed}] Generate 10 distinct English vocabulary words tailored strictly for: ${diffConfig.promptContext}
${excludeStr ? `Do NOT repeat these words: [${excludeStr}]` : ''}

For each word provide:
1. word
2. category (e.g. IAS 16, Business Dialogue, Daily Basics)
3. definition (clear, concise English definition)
4. romanUrdu (Urdu meaning in Roman Urdu script for Pakistani students)
5. example (a realistic, natural sentence illustrating usage)

Return strictly JSON in this format:
{
  "vocabulary": [
    {
      "word": "Impairment",
      "category": "IAS 36 / Financial Standards",
      "definition": "A permanent reduction in the carrying value of an asset.",
      "romanUrdu": "Asset ki qeemat mein kami jo wapas nahi aa sakti.",
      "example": "The plant recognized an impairment loss on old machinery."
    }
  ]
}`;

  try {
    const fallbackSlice = shuffleArray(unseenFallbackPool).slice(0, 10);
    const data = await callGeminiAPI(systemPrompt, userPrompt, { vocabulary: fallbackSlice }, { temperature: 0.7 });

    let list = data && Array.isArray(data.vocabulary) ? data.vocabulary : (Array.isArray(data) ? data : fallbackSlice);

    list.forEach(item => {
      if (item && item.word) saveSeenItem(LOCAL_STORAGE_KEYS.VOCAB, item.word);
    });

    renderVocabCards(list);
    const durationSeconds = Math.max(10, Math.round((Date.now() - learningSessionStart) / 1000));
    learningSessionStart = Date.now();
    recordActivity({
      kind: 'learning',
      type: 'Zero Foundation',
      section: `Vocabulary (${currentDifficulty})`,
      questionsAttempted: list.length,
      durationSeconds
    });
  } catch (error) {
    console.warn("Using fallback vocabulary pool:", error.message);
    const fallbackSlice = shuffleArray(unseenFallbackPool).slice(0, 10);
    fallbackSlice.forEach(item => saveSeenItem(LOCAL_STORAGE_KEYS.VOCAB, item.word));
    renderVocabCards(fallbackSlice);
  } finally {
    if (btn) btn.disabled = false;
    if (secBtn) secBtn.disabled = false;
  }
}

function renderVocabCards(items) {
  const container = document.getElementById('vocab-container');
  if (!container || !items) return;
  activeVocabList = Array.isArray(items) ? items : [];

  container.innerHTML = activeVocabList.map((item, index) => {
    const saved = isItemSaved('vocab', item.word);

    return `
      <div class="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/40 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between group fade-in">
        <div>
          <!-- Card Header & Actions -->
          <div class="flex items-start justify-between gap-2 mb-3">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 px-2.5 py-1 rounded-full">
              ${escapeHtml(item.category || 'Vocab Word')}
            </span>
            
            <div class="flex items-center gap-1.5 shrink-0">
              <!-- Save Button -->
              <button type="button" 
                data-save-type="vocab" 
                data-save-id="${escapeHtml(item.word)}"
                data-zf-action="save"
                data-zf-kind="vocab"
                data-index="${index}"
                class="save-btn px-2.5 py-1 rounded-xl text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer ${saved ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'}">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 ${saved ? 'text-amber-500 fill-amber-400' : 'text-slate-400'}" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
                <span>${saved ? 'Saved ✓' : 'Save'}</span>
              </button>

              <!-- Audio Button -->
              <button type="button" data-zf-action="audio" data-zf-kind="vocab" data-index="${index}" class="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-slate-600 dark:text-slate-300 hover:text-indigo-600 transition-colors cursor-pointer" title="Listen to word and example">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
              </button>
            </div>
          </div>

          <h3 class="text-xl font-black text-slate-900 dark:text-white tracking-tight mb-2 flex items-center gap-2">
            ${escapeHtml(item.word)}
          </h3>

          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
            ${escapeHtml(item.definition)}
          </p>

          <!-- Roman Urdu Meaning -->
          <div class="bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-500/20 rounded-2xl p-3 mb-3">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 block mb-0.5">🇵🇰 Roman Urdu Meaning:</span>
            <p class="text-xs font-semibold text-indigo-950 dark:text-indigo-200">${escapeHtml(item.romanUrdu)}</p>
          </div>
        </div>

        <!-- Example Sentence -->
        <div class="pt-2 border-t border-slate-100 dark:border-slate-800">
          <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-0.5">Example Usage:</span>
          <p class="text-xs italic text-slate-700 dark:text-slate-300">"${escapeHtml(item.example)}"</p>
        </div>
      </div>
    `;
  }).join('');
}

// -------------------------------------------------------------
// 7. GENERATOR 2: CASUAL SPOKEN PHRASES
// -------------------------------------------------------------
const phrasePools = {
  easy: [
    { thought: "Mujhe yeh baat samajh nahi aayi.", english: "I didn't understand this point.", tip: "Use 'point' or 'concept' instead of 'thing'." },
    { thought: "Kia aap is ko dobara samjha sakte hain?", english: "Could you please explain this again?", tip: "'Could you please' is gentle and polite." },
    { thought: "Main kal subah class mein aaoon ga.", english: "I will attend the class tomorrow morning.", tip: "Use 'attend' instead of 'come in class'." },
    { thought: "Mera dost mujhe call kar raha hai.", english: "My friend is calling me right now.", tip: "Present continuous tense for ongoing actions." },
    { thought: "Kia hum ek chhota break le sakte hain?", english: "Can we take a short break?", tip: "'Take a break' is natural English." }
  ],
  medium: [
    { thought: "Aapka is audit report key barey mein kia khayal hai?", english: "What is your opinion regarding this audit report?", tip: "Use 'regarding' instead of 'about' in office." },
    { thought: "Main is financial statement se muttafiq hoon.", english: "I agree with this financial statement.", tip: "Never say 'I am agree'; 'agree' is a verb." },
    { thought: "Hum kal client meeting schedule kar lein ge.", english: "We will schedule the client meeting tomorrow.", tip: "Use 'schedule' for arranging professional sessions." },
    { thought: "Is voucher mein calculation ki ghalti nazar aa rahi hai.", english: "There appears to be a calculation discrepancy in this voucher.", tip: "Use 'discrepancy' for financial mismatches." },
    { thought: "Mujhe senior manager ko draft email bhejna hai.", english: "I need to send the draft email to the senior manager.", tip: "'Draft' indicates a preliminary version." }
  ],
  hard: [
    { thought: "Client ne inventory valuation ke documents abhi tak provide nahi kiye.", english: "The client has not yet provided the inventory valuation documentation.", tip: "Use 'documentation' rather than 'papers'." },
    { thought: "Humein risk of material misstatement ko evaluate karna pare ga.", english: "We must evaluate the risk of material misstatement across key assertions.", tip: "ICAP audit assertion standard terminology." },
    { thought: "Kia yeh expenditure capital nature ka hai ya revenue nature ka?", english: "Does this expenditure qualify as capital or revenue in nature?", tip: "IAS 16 vs IAS 38 classification phrasing." },
    { thought: "Auditors ko management explanations par andha aitbaar nahi karna chahiye.", english: "Auditors must exercise professional skepticism and verify documentary evidence.", tip: "ISA 200 fundamental core requirement." },
    { thought: "Agar company ne debt covenants breach kiye hain to going concern affect ho sakta hai.", english: "If the company has breached debt covenants, it could jeopardize its going concern status.", tip: "ISA 570 going concern warning signs." }
  ],
  extremely_hard: [
    { thought: "Board of Directors par fiduciary duty banti hai ke wo minority shareholders ka khayal rakhein.", english: "The board of directors is bound by fiduciary duty to protect minority shareholder interests.", tip: "Companies Act statutory obligation." },
    { thought: "Forensic investigation ne third-party transactions mein circular billing pakri.", english: "The forensic investigation uncovered circular billing schemes across related parties.", tip: "Fraud detection and regulatory phrasing." },
    { thought: "Court ne contract ko ultra vires qarar de diya kyunke memo mein authorization nahi thi.", english: "The court declared the transaction ultra vires due to lack of constitutional authorization.", tip: "Corporate ultra vires legal doctrine." },
    { thought: "Hum qualify opinion issue karein ge kyunke disagreement material hai lekin pervasive nahi.", english: "We will issue a qualified audit opinion as the disagreement is material but not pervasive.", tip: "ISA 705 audit report modifications." }
  ]
};

export async function generateZeroPhrases() {
  const container = document.getElementById('phrases-container');
  const btn = document.getElementById('genPhrasesBtn');
  const secBtn = document.getElementById('phrasesSectionGenBtn');

  if (btn) btn.disabled = true;
  if (secBtn) secBtn.disabled = true;
  renderLoadingSpinner(container, "Generating natural spoken expressions with AI...");

  let pool = phrasePools[currentDifficulty] || phrasePools.easy;
  let seenPhrases = getSeenList(LOCAL_STORAGE_KEYS.PHRASES);
  let unseenFallbackPool = pool.filter(item => !seenPhrases.includes(item.english));

  if (unseenFallbackPool.length < 4) {
    clearSeenList(LOCAL_STORAGE_KEYS.PHRASES);
    seenPhrases = [];
    unseenFallbackPool = [...pool];
  }

  const randomSeed = Math.floor(Math.random() * 100000);
  const excludeStr = seenPhrases.slice(-10).join(', ');
  const diffConfig = DIFFICULTY_CONFIG[currentDifficulty];

  const systemPrompt = "You are a bilingual English-Urdu communications coach in Pakistan. You bridge Roman Urdu daily thoughts into clean, natural English expressions.";
  const userPrompt = `[Seed: ${randomSeed}] Generate 5 natural spoken English expressions from Roman Urdu thoughts tailored for: ${diffConfig.promptContext}
${excludeStr ? `Do NOT repeat these phrases: [${excludeStr}]` : ''}

Provide:
1. thought (Roman Urdu daily sentence/thought)
2. english (Natural, polite spoken English)
3. tip (Short 1-line guidance on natural phrasing)

Return strictly JSON in this format:
{
  "phrases": [
    {
      "thought": "Main is bat se muttafiq hoon.",
      "english": "I agree with this statement.",
      "tip": "Never say 'I am agree'."
    }
  ]
}`;

  try {
    const fallbackSlice = shuffleArray(unseenFallbackPool).slice(0, 5);
    const data = await callGeminiAPI(systemPrompt, userPrompt, { phrases: fallbackSlice }, { temperature: 0.7 });

    let list = data && Array.isArray(data.phrases) ? data.phrases : (Array.isArray(data) ? data : fallbackSlice);

    list.forEach(item => {
      if (item && item.english) saveSeenItem(LOCAL_STORAGE_KEYS.PHRASES, item.english);
    });

    renderPhrasesCards(list);
    const durationSeconds = Math.max(10, Math.round((Date.now() - learningSessionStart) / 1000));
    learningSessionStart = Date.now();
    recordActivity({
      kind: 'learning',
      type: 'Zero Foundation',
      section: `Spoken Expressions (${currentDifficulty})`,
      questionsAttempted: list.length,
      durationSeconds
    });
  } catch (error) {
    console.warn("Using fallback phrase pool:", error.message);
    const fallbackSlice = shuffleArray(unseenFallbackPool).slice(0, 5);
    fallbackSlice.forEach(item => saveSeenItem(LOCAL_STORAGE_KEYS.PHRASES, item.english));
    renderPhrasesCards(fallbackSlice);
  } finally {
    if (btn) btn.disabled = false;
    if (secBtn) secBtn.disabled = false;
  }
}

function renderPhrasesCards(items) {
  const container = document.getElementById('phrases-container');
  if (!container || !items) return;
  activePhrasesList = Array.isArray(items) ? items : [];

  container.innerHTML = activePhrasesList.map((item, index) => {
    const saved = isItemSaved('phrase', item.english);

    return `
      <div class="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-500/40 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between space-y-4 fade-in">
        <div>
          <!-- Header Actions -->
          <div class="flex items-center justify-between mb-3">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/80 border border-purple-200 dark:border-purple-800 px-3 py-1 rounded-full">
              🇵🇰 Roman Urdu Thought #${index + 1}
            </span>

            <div class="flex items-center gap-1.5 shrink-0">
              <!-- Save Button -->
              <button type="button" 
                data-save-type="phrase" 
                data-save-id="${escapeHtml(item.english)}"
                data-zf-action="save"
                data-zf-kind="phrase"
                data-index="${index}"
                class="save-btn px-2.5 py-1 rounded-xl text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer ${saved ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'}">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 ${saved ? 'text-amber-500 fill-amber-400' : 'text-slate-400'}" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
                <span>${saved ? 'Saved ✓' : 'Save'}</span>
              </button>

              <!-- Audio Button -->
              <button type="button" data-zf-action="audio" data-zf-kind="phrase" data-index="${index}" class="p-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 hover:bg-purple-100 transition-colors cursor-pointer" title="Listen to English Expression">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
              </button>
            </div>
          </div>

          <!-- Thought Box -->
          <div class="bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-3.5 mb-3">
            <span class="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-0.5">What you think in Urdu:</span>
            <p class="text-sm font-bold text-slate-800 dark:text-slate-200">"${escapeHtml(item.thought)}"</p>
          </div>

          <!-- Natural English Output -->
          <div class="bg-purple-50/70 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-500/20 rounded-2xl p-4">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-400 block mb-1">🗣️ Natural Spoken English:</span>
            <p class="text-base font-black text-purple-950 dark:text-purple-100 tracking-tight leading-snug">
              "${escapeHtml(item.english)}"
            </p>
          </div>
        </div>

        ${item.tip ? `
          <div class="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
            <span>💡</span> <span>${escapeHtml(item.tip)}</span>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

// -------------------------------------------------------------
// 8. GENERATOR 3: COMMON SPELLING & GRAMMAR FIXES
// -------------------------------------------------------------
const errorPools = {
  easy: [
    { incorrect: "I am agree with you.", correct: "I agree with you.", rule: "'Agree' is a verb, not an adjective. Never say 'am agree'.", explanationUrdu: "'Agree' khud ek verb hai, is ke sath 'am' lagana ghalat hai." },
    { incorrect: "She don't know the answer.", correct: "She doesn't know the answer.", rule: "With singular subjects (He/She/It), always use 'does not' or 'doesn't'.", explanationUrdu: "Wahid (singular) subject ke sath 'does' istemal hota hai, 'do' nahi." },
    { incorrect: "I am having two brothers.", correct: "I have two brothers.", rule: "Do not use continuous tense (-ing) for permanent possession.", explanationUrdu: "Bhai ya rishte batane ke liye 'have' istemal hota hai, 'having' nahi." },
    { incorrect: "He went to home yesterday.", correct: "He went home yesterday.", rule: "Do not use the preposition 'to' before 'home'.", explanationUrdu: "'Home' se pehle 'to' ka istemal nahi hota." },
    { incorrect: "Can you please repeat again?", correct: "Can you please repeat?", rule: "'Repeat' already means say again; using 'again' is redundant.", explanationUrdu: "'Repeat' ka matlab hi dobara kehna hai, is liye 'again' lagana fuzool hai." }
  ],
  medium: [
    { incorrect: "We will discuss about the financial report.", correct: "We will discuss the financial report.", rule: "'Discuss' already means 'talk about'. Do not use 'about' after it.", explanationUrdu: "'Discuss' ke sath 'about' lagana ghalat hai kyunke iska matlab hi baat karna hai." },
    { incorrect: "The manager gave me many advices.", correct: "The manager gave me a lot of advice (or pieces of advice).", rule: "'Advice' is an uncountable noun and has no plural form 'advices'.", explanationUrdu: "'Advice' uncountable noun hai, is ke aage 's' nahi lagaya jaata." },
    { incorrect: "I am looking forward to meet you.", correct: "I am looking forward to meeting you.", rule: "The phrase 'looking forward to' takes a gerund (-ing verb).", explanationUrdu: "'Looking forward to' ke baad hamesha '-ing' verb lagti hai." },
    { incorrect: "Despite of the heavy rain, we reached on time.", correct: "Despite the heavy rain, we reached on time (or In spite of).", rule: "'Despite' never takes 'of'; only 'in spite of' takes 'of'.", explanationUrdu: "'Despite' ke baad 'of' nahi lagta; sirf 'in spite of' mein lagta hai." },
    { incorrect: "He is senior than me in the accounting department.", correct: "He is senior to me in the accounting department.", rule: "Adjectives ending in '-ior' (senior, junior, superior) take 'to', not 'than'.", explanationUrdu: "Senior, junior, superior ke baad 'than' nahi 'to' aata hai." }
  ],
  hard: [
    { incorrect: "The financial statements was approved by the board.", correct: "The financial statements were approved by the board.", rule: "Plural subject 'statements' requires the plural auxiliary verb 'were'.", explanationUrdu: "Jam'a subject ke sath 'were' aayega 'was' nahi." },
    { incorrect: "Neither the auditor nor the directors was present.", correct: "Neither the auditor nor the directors were present.", rule: "With 'Neither... nor', the verb agrees with the closer subject ('directors' = plural).", explanationUrdu: "'Neither... nor' mein verb hamesha qareebi subject ke mutabiq hoti hai." },
    { incorrect: "The balance sheet has been completed by myself.", correct: "I have completed the balance sheet (or It was completed by me).", rule: "Avoid reflexive pronouns (myself) as substitutes for subject or object pronouns.", explanationUrdu: "'Myself' ko 'I' ya 'me' ki jagah akele istemal na karein." },
    { incorrect: "The firm comprises of five senior audit partners.", correct: "The firm comprises five senior audit partners (or is composed of).", rule: "'Comprise' does not take 'of'. Use 'comprise' directly or 'is composed of'.", explanationUrdu: "'Comprise' ke sath 'of' lagana ICAP exam mein ghalati shumar hota hai." }
  ],
  extremely_hard: [
    { incorrect: "The directors failed to adhere with statutory compliance.", correct: "The directors failed to adhere to statutory compliance.", rule: "The preposition for 'adhere' is strictly 'to', never 'with'.", explanationUrdu: "'Adhere' ke sath hamesha 'to' aata hai." },
    { incorrect: "The agreement is void ab initio due to lack of consideration between parties.", correct: "The agreement is void ab initio due to lack of consideration between the parties.", rule: "Ensure legal Latin phrases (void ab initio) maintain precise syntax and article placement.", explanationUrdu: "Qanooni istelahat mein articles aur prepositions ki ghalati se bachein." },
    { incorrect: "Had the company performed the impairment test, they would have identified the loss.", correct: "Had the company performed the impairment test, it would have identified the loss.", rule: "An entity/company is singular neuter ('it'), not plural ('they').", explanationUrdu: "Company ek wahid idarah hai, is ke liye 'it' istemal karein." }
  ]
};

export async function generateZeroErrors() {
  const container = document.getElementById('errors-container');
  const btn = document.getElementById('genErrorsBtn');
  const secBtn = document.getElementById('errorsSectionGenBtn');

  if (btn) btn.disabled = true;
  if (secBtn) secBtn.disabled = true;
  renderLoadingSpinner(container, "Analyzing and generating grammar error fixes with AI...");

  let pool = errorPools[currentDifficulty] || errorPools.easy;
  let seenErrors = getSeenList(LOCAL_STORAGE_KEYS.ERRORS);
  let unseenFallbackPool = pool.filter(item => !seenErrors.includes(item.incorrect));

  if (unseenFallbackPool.length < 4) {
    clearSeenList(LOCAL_STORAGE_KEYS.ERRORS);
    seenErrors = [];
    unseenFallbackPool = [...pool];
  }

  const randomSeed = Math.floor(Math.random() * 100000);
  const excludeStr = seenErrors.slice(-10).join(', ');
  const diffConfig = DIFFICULTY_CONFIG[currentDifficulty];

  const systemPrompt = "You are an expert English examiner in Pakistan. Identify frequent grammar, spelling, and preposition mistakes made by Pakistani ESL learners and CA students.";
  const userPrompt = `[Seed: ${randomSeed}] Generate 5 common spelling and grammar errors made by Pakistani students tailored for: ${diffConfig.promptContext}
${excludeStr ? `Do NOT repeat these error patterns: [${excludeStr}]` : ''}

Provide:
1. incorrect sentence
2. correct sentence
3. 1-line golden rule
4. Roman Urdu explanation of why it is incorrect.

Return strictly JSON in this format:
{
  "errors": [
    {
      "incorrect": "I am agree with you.",
      "correct": "I agree with you.",
      "rule": "'Agree' is a verb; do not use 'am' before it.",
      "explanationUrdu": "'Agree' khud ek verb hai, is ke sath 'am' lagana ghalat hai."
    }
  ]
}`;

  try {
    const fallbackSlice = shuffleArray(unseenFallbackPool).slice(0, 5);
    const data = await callGeminiAPI(systemPrompt, userPrompt, { errors: fallbackSlice }, { temperature: 0.7 });

    let list = data && Array.isArray(data.errors) ? data.errors : (Array.isArray(data) ? data : fallbackSlice);

    list.forEach(item => {
      if (item && item.incorrect) saveSeenItem(LOCAL_STORAGE_KEYS.ERRORS, item.incorrect);
    });

    renderErrorsCards(list);
    const durationSeconds = Math.max(10, Math.round((Date.now() - learningSessionStart) / 1000));
    learningSessionStart = Date.now();
    recordActivity({
      kind: 'learning',
      type: 'Zero Foundation',
      section: `Grammar Fixes (${currentDifficulty})`,
      questionsAttempted: list.length,
      durationSeconds
    });
  } catch (error) {
    console.warn("Using fallback error pool:", error.message);
    const fallbackSlice = shuffleArray(unseenFallbackPool).slice(0, 5);
    fallbackSlice.forEach(item => saveSeenItem(LOCAL_STORAGE_KEYS.ERRORS, item.incorrect));
    renderErrorsCards(fallbackSlice);
  } finally {
    if (btn) btn.disabled = false;
    if (secBtn) secBtn.disabled = false;
  }
}

function renderErrorsCards(items) {
  const container = document.getElementById('errors-container');
  if (!container || !items) return;
  activeErrorsList = Array.isArray(items) ? items : [];

  container.innerHTML = activeErrorsList.map((item, index) => {
    const saved = isItemSaved('error', item.incorrect);

    return `
      <div class="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-500/40 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between space-y-4 fade-in">
        <div>
          <!-- Header Actions -->
          <div class="flex items-center justify-between mb-3">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 px-3 py-1 rounded-full">
              💡 Error Trap #${index + 1}
            </span>

            <div class="flex items-center gap-1.5 shrink-0">
              <!-- Save Button -->
              <button type="button" 
                data-save-type="error" 
                data-save-id="${escapeHtml(item.incorrect)}"
                data-zf-action="save"
                data-zf-kind="error"
                data-index="${index}"
                class="save-btn px-2.5 py-1 rounded-xl text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer ${saved ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'}">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 ${saved ? 'text-amber-500 fill-amber-400' : 'text-slate-400'}" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
                <span>${saved ? 'Saved ✓' : 'Save'}</span>
              </button>

              <!-- Audio Button -->
              <button type="button" data-zf-action="audio" data-zf-kind="error" data-index="${index}" class="p-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 transition-colors cursor-pointer" title="Listen to Correct Sentence">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
              </button>
            </div>
          </div>

          <!-- Comparison Grid -->
          <div class="space-y-2 mb-3">
            <div class="bg-red-50/80 dark:bg-red-950/30 border border-red-200 dark:border-red-500/30 rounded-2xl p-3 flex items-start gap-2">
              <span class="text-red-500 font-bold text-sm shrink-0">❌</span>
              <div>
                <span class="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase block">Common Mistake:</span>
                <p class="text-xs sm:text-sm font-semibold text-red-950 dark:text-red-200 line-through">"${escapeHtml(item.incorrect)}"</p>
              </div>
            </div>

            <div class="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl p-3 flex items-start gap-2">
              <span class="text-emerald-500 font-bold text-sm shrink-0">✅</span>
              <div>
                <span class="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase block">Correct English:</span>
                <p class="text-xs sm:text-sm font-bold text-emerald-950 dark:text-emerald-200">"${escapeHtml(item.correct)}"</p>
              </div>
            </div>
          </div>

          <!-- Roman Urdu Rule -->
          <div class="bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-3 mb-2">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-0.5">🇵🇰 Roman Urdu Wajah (Why):</span>
            <p class="text-xs font-semibold text-slate-800 dark:text-slate-200">${escapeHtml(item.explanationUrdu)}</p>
          </div>
        </div>

        <div class="text-xs text-indigo-700 dark:text-indigo-400 font-bold pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5">
          <span>✨</span> <span>${escapeHtml(item.rule)}</span>
        </div>
      </div>
    `;
  }).join('');
}

// -------------------------------------------------------------
// 9. GENERATOR 4: 500-600 WORD READING STORIES
// -------------------------------------------------------------
const storyPools = {
  easy: [
    {
      title: "The Power of Fifteen Daily Minutes",
      category: "Growth & Daily Habits",
      wordCount: 520,
      readTime: "3 min read",
      paragraphs: [
        "Sara grew up in a lively neighborhood in Faisalabad with a big dream of excelling in her studies, but whenever she opened an English book, the long sentences felt intimidating. In her school years, most classes were conducted in Urdu, so reading long English stories caused her to feel hesitant and slow.",
        "Instead of feeling discouraged, Sara made a simple promise to herself. She decided to dedicate just fifteen minutes every single day to reading English out loud. She kept a small pocket diary on her study table to write down five new words every morning along with their Roman Urdu meanings and simple everyday examples.",
        "In the beginning, progress seemed small. She stumbled over words like 'confidence', 'practice', and 'courage'. But Sara stayed committed. Whenever she read a sentence she did not understand, she first thought about the meaning in Roman Urdu, and then read the English sentence three times until it sounded natural to her ears.",
        "After four weeks of daily practice, something wonderful happened. Her reading speed improved noticeably, and she no longer felt nervous when speaking in front of her classmates. Her teacher noticed her positive attitude and praised her in class, encouraging other students to follow Sara's fifteen-minute habit.",
        "Sara's journey proves that nobody needs to be perfect to start. With small, consistent daily steps and genuine patience, any student can turn self-doubt into lasting success and speak English with true confidence."
      ],
      romanUrduSummary: "Sara ko English parhne mein shuru mein mushkil hoti thi. Usne rozana sirf 15 minute aawaz se parhne aur Roman Urdu mein samajhne ka aadat banaya. Chand hafton mein us ki reading speed aur bolne ka hosla bohot behtar ho gaya.",
      keyVocab: [
        { word: "Intimidating", meaning: "Dara dene wala ya mushkil lagne wala (Frightening or overwhelming)." },
        { word: "Committed", meaning: "Pura paband aur mehnati (Dedicated and loyal to a goal)." },
        { word: "Stumbled", meaning: "Parhne mein atkana ya hichkichana (Hesitated or tripped over words)." },
        { word: "Noticeably", meaning: "Wazeh taur par nazar aane wala (Clearly visible or apparent)." },
        { word: "Self-doubt", meaning: "Apni salahiyat par shukba karna (Lack of faith in oneself)." }
      ],
      moral: "Small daily steps lead to massive confidence. Consistency always wins!"
    }
  ],
  medium: [
    {
      title: "The Meeting That Changed Everything",
      category: "Workplace & Communication",
      wordCount: 535,
      readTime: "3 min read",
      paragraphs: [
        "Hamza was a dedicated junior accounts associate at a commercial textile firm in Karachi. While his calculation skills were second to none, he often felt anxious during weekly departmental meetings whenever senior managers spoke in formal English. He frequently worried that his English was not sophisticated enough.",
        "One Monday morning, his manager asked Hamza to present the quarterly office expense summary to the general manager. Instead of panicking, Hamza remembered his training on clear, concise communication: avoid unnecessary jargon, keep the structure direct, and focus on delivering accurate facts with calm composure.",
        "He prepared five structured bullet points highlighting the variance between budgeted expenditures and actual vendor invoices. When his turn arrived, Hamza took a deep breath and spoke clearly: 'Good morning everyone. I have reviewed our quarterly expenses. By reconciling vendor invoices early, we managed to identify duplicate bills and save seven percent of our total budget.'",
        "The general manager smiled and nodded in approval. He appreciated Hamza's direct, professional tone and commended his structured explanation. That afternoon, Hamza was offered a leadership role on the upcoming enterprise audit project.",
        "That memorable day taught Hamza an invaluable workplace lesson: effective business communication is never about using complicated, intimidating words; it is about clarity, structured thinking, and speaking with quiet confidence."
      ],
      romanUrduSummary: "Hamza ek accounts associate tha jo office meetings mein English bolte waqt nervous hota tha. Jab usne aasan, saaf aur structured English mein report di to General Manager bohot mutasir hua. Is se sabq milta hai ke business mein saaf aur mukhtasar baat karna sab se ahem hai.",
      keyVocab: [
        { word: "Anxious", meaning: "Pareshan ya ghabraya hua (Feeling worried or uneasy)." },
        { word: "Reconciling", meaning: "Do hisab kitaab ko mila kar farq door karna (Comparing accounts to ensure consistency)." },
        { word: "Variance", meaning: "Budget aur asil kharche ka farq (The difference between planned and actual figures)." },
        { word: "Commended", meaning: "Tareef ki aur saraha (Praised formally or officially)." },
        { word: "Invaluable", meaning: "Bohot qeemti aur faidamand (Extremely useful or priceless)." }
      ],
      moral: "In professional life, clarity of thought and simple words beat complicated jargon every time."
    }
  ],
  hard: [
    {
      title: "The Auditor's Analytical Breakthrough",
      category: "ICAP Audit & Assurance",
      wordCount: 550,
      readTime: "3 min read",
      paragraphs: [
        "Waleed had always aspired to excel in his chartered accountancy journey. During his initial training at an audit firm in Lahore, he encountered a delicate audit challenge during the year-end statutory audit of a prominent manufacturing client. While inspecting the property, plant, and equipment schedule under IAS 16, he observed that several heavy machinery units had remained idle for over eighteen months following a major production shutdown.",
        "Although the client had continued to record standard straight-line depreciation, Waleed recalled the core requirements of IAS 36 regarding Impairment of Assets. The extended idle status represented an undeniable internal indicator of impairment. The carrying amount of the machinery appeared significantly higher than its estimated recoverable amount.",
        "Recognizing his responsibility to exercise professional skepticism under ISA 200, Waleed prepared an audit working paper documenting the condition, technological obsolescence factors, and potential valuation misstatements. Instead of expressing vague hesitations, he drafted an articulate memorandum summarizing the financial materiality threshold and recommended performing a formal discounted cash flow test.",
        "During the audit clearance meeting with the partner and the client's Chief Financial Officer, Waleed presented his findings with measured confidence: 'Our substantive procedures indicate that the carrying value of idle plant units exceeds their recoverable amount. In accordance with IAS 36 and ISA 540 on accounting estimates, an impairment provision is necessary to prevent material misstatement in the statement of financial position.'",
        "The audit partner was thoroughly impressed by Waleed's technical rigor and articulate English delivery. The client conceded and recorded an impairment adjustment of twenty-five million rupees. Waleed realized that mastering professional English communication is the ultimate catalyst for technical excellence in the accounting profession."
      ],
      romanUrduSummary: "Waleed ne audit ke dauran IAS 16 aur IAS 36 ke tehat machine ke band hone par impairment ka nuqsan pakra. Usne ISA 200 ke tehat professional skepticism ka muzahira karte hue saaf memo likha aur partner ke samne daleel di. Client ne 25 million ka adjustment manzoor kiya.",
      keyVocab: [
        { word: "Obsolescence", meaning: "Purana ya bekar ho jana (The process of becoming outdated or obsolete)." },
        { word: "Substantive", meaning: "Ghalati pakadne ke liye kiye gaye gehre audit tests (Direct evidence-based procedures)." },
        { word: "Materiality", meaning: "Faisle badal dene wali ahem raqam (Threshold affecting economic decisions)." },
        { word: "Conceded", meaning: "Tasleem kiya ya maan liya (Admitted or agreed after hesitation)." },
        { word: "Catalyst", meaning: "Kamyabi ko taiz karne wala ahem zariya (An agent that accelerates positive change)." }
      ],
      moral: "Technical knowledge combined with articulate English communication commands instant professional respect."
    }
  ],
  extremely_hard: [
    {
      title: "The Forensic Verification & Fiduciary Dilemma",
      category: "Corporate Law & Forensic Audit",
      wordCount: 565,
      readTime: "4 min read",
      paragraphs: [
        "In the intricate corridors of corporate governance, statutory auditors are frequently tasked with untangling convoluted multi-jurisdictional transactions. During a special forensic audit mandated by the regulatory commission, senior auditor Maryam examined the annual disclosures of an unlisted public entity undergoing restructuring. Beneath the veneer of standard commercial transactions, her team detected a web of circular payments routed through offshore intermediary entities.",
        "The transactions lacked genuine economic substance and had been utilized to inflate recognized turnover under IFRS 15 while simultaneously concealing liabilities via off-balance-sheet vehicles. When cross-referenced against board meeting minutes, Maryam discovered that key directors had executed these transactions without formal shareholder ratification, raising grave concerns regarding breaches of statutory fiduciary duties under the Companies Act.",
        "Maintaining rigorous professional skepticism under ISA 240, Maryam spearheaded the drafting of a comprehensive forensic dossier. She meticulously categorized the findings under legal assertions of completeness, rights and obligations, and valuation. Her memo rigorously outlined why standard management representations were insufficient to mitigate the risk of pervasive fraud.",
        "At the formal governance confrontation with the audit committee, Maryam articulated the findings with uncompromising legal precision: 'The documentation reveals that the entity entered into non-arm's length contracts that constitute ultra vires acts by management. Given the pervasive nature of these unrecorded related-party obligations, the financial statements fail to provide a true and fair view in accordance with applicable statutory frameworks.'",
        "The board was compelled to initiate immediate remedial action, restate prior-year financials, and remove the non-compliant executives. Maryam's unyielding adherence to ethical standards and mastery of complex legal English established a benchmark for forensic accountability across the profession."
      ],
      romanUrduSummary: "Maryam ne forensic audit ke dauran off-balance sheet circular transactions aur IFRS 15 ke ghalat revenue ko pakra. Directors ne baghair board ijazat ke ultra vires contracts kiye the. Maryam ne ISA 240 ke tehat audit committee ke samne mazboot daleel de kar balance sheet theek karwayi.",
      keyVocab: [
        { word: "Convoluted", meaning: "Bohot uljha hua aur pechida (Extremely complex and intricate)." },
        { word: "Fiduciary", meaning: "Amanatdari aur aitemad ka qanooni farz (Legal duty of utmost good faith)." },
        { word: "Substance", meaning: "Asil haqeeqi maliyati wajood (Genuine commercial reality over legal form)." },
        { word: "Ultra Vires", meaning: "Qanooni ikhtiyar se bahar ka amal (Beyond the legal powers of the entity)." },
        { word: "Pervasive", meaning: "Tamam hisab kitaab ko bunyadi taur par mutasir karne wala (Affecting the entire financial reporting system)." }
      ],
      moral: "Integrity and uncompromising mastery of technical language safeguard corporate transparency and justice."
    }
  ]
};

export async function generateZeroStory() {
  const container = document.getElementById('story-container');
  const btn = document.getElementById('genStoryBtn');
  const secBtn = document.getElementById('storySectionGenBtn');

  if (btn) btn.disabled = true;
  if (secBtn) secBtn.disabled = true;
  renderLoadingSpinner(container, "Crafting an engaging 500–600 word reading story with AI...");

  let pool = storyPools[currentDifficulty] || storyPools.easy;
  let seenStories = getSeenList(LOCAL_STORAGE_KEYS.STORY);
  let unseenFallbackPool = pool.filter(item => !seenStories.includes(item.title));

  if (unseenFallbackPool.length < 1) {
    clearSeenList(LOCAL_STORAGE_KEYS.STORY);
    seenStories = [];
    unseenFallbackPool = [...pool];
  }

  const diffConfig = DIFFICULTY_CONFIG[currentDifficulty];
  const randomSeed = Math.floor(Math.random() * 100000);
  const excludeStr = seenStories.join(', ');

  const systemPrompt = `You are a master storyteller and English literature educator specializing in professional communication for Pakistani CA and business students.`;
  const userPrompt = `[Seed: ${randomSeed}] Generate an inspiring, educational reading story containing STRICTLY 500 TO 600 WORDS total tailored for: ${diffConfig.promptContext}
${excludeStr ? `Do NOT repeat these story titles: [${excludeStr}]` : ''}

Structure the story into 4-5 well-formed paragraphs with generous vocabulary, dialogue, and clear narrative progression.
Also provide:
1. title
2. category (e.g. ICAP Audit, Workplace Dialogue, Daily Growth)
3. wordCount (must be between 500 and 600 words)
4. readTime (e.g. "3 min read")
5. romanUrduSummary (A 3-line Roman Urdu summary explaining the main lesson)
6. keyVocab (5 important words used in the story with simple English definition and Roman Urdu meaning)
7. moral (1 sentence key takeaway)
8. quizQuestion: { question: "Comprehension question based on story", options: ["A", "B", "C", "D"], correctIndex: 0, explanation: "Why this is correct" }

Return strictly JSON in this format:
{
  "story": {
    "title": "The Breakthrough",
    "category": "Workplace",
    "wordCount": 540,
    "readTime": "3 min read",
    "paragraphs": [
      "Paragraph 1 text...",
      "Paragraph 2 text...",
      "Paragraph 3 text...",
      "Paragraph 4 text...",
      "Paragraph 5 text..."
    ],
    "romanUrduSummary": "Roman Urdu summary...",
    "keyVocab": [
      { "word": "Discrepancy", "meaning": "Do records ke darmayan farq (A mismatch)." }
    ],
    "moral": "Consistency and simple speech lead to great success.",
    "quizQuestion": {
      "question": "What was the main lesson learned in the story?",
      "options": ["Speak fast", "Clear structured communication", "Avoid meetings", "Memorize dictionary"],
      "correctIndex": 1,
      "explanation": "Structured clarity is the cornerstone of professional communication."
    }
  }
}`;

  try {
    const fallbackObj = shuffleArray(unseenFallbackPool)[0] || pool[0];
    const data = await callGeminiAPI(systemPrompt, userPrompt, { story: fallbackObj }, { temperature: 0.7 });

    let story = data && data.story ? data.story : fallbackObj;

    if (story && story.title) saveSeenItem(LOCAL_STORAGE_KEYS.STORY, story.title);

    renderStoryCard(story);
    const durationSeconds = Math.max(10, Math.round((Date.now() - learningSessionStart) / 1000));
    learningSessionStart = Date.now();
    recordActivity({
      kind: 'learning',
      type: 'Zero Foundation',
      section: `Reading Story (${currentDifficulty})`,
      questionsAttempted: 1,
      durationSeconds
    });
  } catch (error) {
    console.warn("Using fallback story pool:", error.message);
    const fallbackObj = shuffleArray(unseenFallbackPool)[0] || pool[0];
    saveSeenItem(LOCAL_STORAGE_KEYS.STORY, fallbackObj.title);
    renderStoryCard(fallbackObj);
  } finally {
    if (btn) btn.disabled = false;
    if (secBtn) secBtn.disabled = false;
  }
}

function renderStoryCard(story) {
  const container = document.getElementById('story-container');
  if (!container || !story) return;
  activeStoryObj = story;

  const saved = isItemSaved('story', story.title);
  const diffConfig = DIFFICULTY_CONFIG[currentDifficulty];
  const paragraphs = Array.isArray(story.paragraphs) ? story.paragraphs : [];

  container.innerHTML = `
    <div class="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/40 rounded-3xl p-6 sm:p-8 shadow-sm hover:shadow-md transition-all duration-300 space-y-6 fade-in">
      
      <!-- Story Header & Metadata -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
        <div class="space-y-1.5">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-800 px-3 py-1 rounded-full uppercase tracking-wider">
              ${escapeHtml(story.category || 'Reading Story')}
            </span>
            <span class="text-xs font-bold px-3 py-1 rounded-full border ${diffConfig.badgeColor}">
              ${escapeHtml(diffConfig.label)}
            </span>
            <span class="text-xs font-semibold text-slate-400 dark:text-slate-500">• ${escapeHtml(String(story.wordCount || 540))} Words</span>
            <span class="text-xs font-semibold text-slate-400 dark:text-slate-500">• ${escapeHtml(story.readTime || '3 min read')}</span>
          </div>
          <h3 class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-snug">
            ${escapeHtml(story.title)}
          </h3>
        </div>

        <!-- Story Top Actions (Save & Full Audio) -->
        <div class="flex items-center gap-2.5 shrink-0 flex-wrap">
          <!-- Save Story Button -->
          <button type="button" 
            data-save-type="story" 
            data-save-id="${escapeHtml(story.title)}"
            data-zf-action="save"
            data-zf-kind="story"
            data-index="0"
            class="save-btn px-4 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${saved ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-amber-50'}">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 ${saved ? 'text-amber-500 fill-amber-400' : 'text-slate-400'}" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
            <span>${saved ? '⭐ Saved in Dashboard' : '⭐ Save Story'}</span>
          </button>

          <!-- Audio Button -->
          <button type="button" data-zf-action="audio" data-zf-kind="story-full" data-index="0" class="bg-amber-500 hover:bg-amber-600 text-white font-bold px-4 py-2.5 rounded-2xl transition-colors shadow-2xs flex items-center gap-2 text-xs cursor-pointer">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
            <span>🔊 Listen Full Story</span>
          </button>
        </div>
      </div>

      <!-- Story Paragraphs with Individual Audio Pronunciation -->
      <div class="space-y-4 text-slate-700 dark:text-slate-300 text-sm sm:text-base leading-relaxed font-sans">
        ${paragraphs.map((p, pIdx) => `
          <div class="group/p bg-slate-50/70 dark:bg-slate-950/40 p-4 sm:p-5 rounded-2xl border border-slate-100 dark:border-slate-800/80 flex items-start justify-between gap-3 hover:border-indigo-200 dark:hover:border-indigo-800/50 transition-all">
            <div class="space-y-1">
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">Paragraph ${pIdx + 1}</span>
              <p class="leading-relaxed font-normal">${escapeHtml(p)}</p>
            </div>
            <button type="button" data-zf-action="audio" data-zf-kind="story-para" data-index="${pIdx}" class="shrink-0 p-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/60 text-slate-400 hover:text-indigo-600 border border-slate-200 dark:border-slate-700 transition-colors opacity-80 group-hover/p:opacity-100 cursor-pointer" title="Listen to this paragraph">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            </button>
          </div>
        `).join('')}
      </div>

      <!-- Roman Urdu Summary Box -->
      ${story.romanUrduSummary ? `
        <div class="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 rounded-2xl p-5 space-y-1.5">
          <span class="text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
            🇵🇰 Story Ka Khulasa (Roman Urdu Summary)
          </span>
          <p class="text-sm font-semibold text-amber-950 dark:text-amber-200 leading-relaxed">
            "${escapeHtml(story.romanUrduSummary)}"
          </p>
        </div>
      ` : ''}

      <!-- Vocabulary Highlights Grid -->
      ${Array.isArray(story.keyVocab) && story.keyVocab.length > 0 ? `
        <div class="space-y-3 pt-2">
          <h4 class="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
            💡 Key Vocabulary Words Used in This Story
          </h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            ${story.keyVocab.map((v, vIdx) => `
              <div class="bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-500/20 rounded-2xl p-3.5 text-xs flex flex-col justify-between space-y-2">
                <div class="flex items-center justify-between">
                  <span class="font-extrabold text-indigo-900 dark:text-indigo-200 text-sm">${escapeHtml(v.word)}</span>
                  <button type="button" data-zf-action="audio" data-zf-kind="story-vocab" data-index="${vIdx}" class="p-1 text-indigo-600 hover:text-indigo-800 cursor-pointer" title="Listen to word">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                    </svg>
                  </button>
                </div>
                <p class="text-indigo-800 dark:text-indigo-300 font-medium">${escapeHtml(v.meaning)}</p>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Key Moral Takeaway -->
      ${story.moral ? `
        <div class="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl p-4 flex items-start gap-3">
          <div class="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">🌟</div>
          <div>
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-400 block">Key Learning Takeaway</span>
            <p class="text-xs sm:text-sm font-bold text-emerald-950 dark:text-emerald-200">${escapeHtml(story.moral)}</p>
          </div>
        </div>
      ` : ''}

      <!-- Interactive Story Comprehension Check -->
      ${story.quizQuestion && Array.isArray(story.quizQuestion.options) ? `
        <div class="bg-gradient-to-r from-indigo-900 to-purple-950 text-white rounded-2xl p-5 border border-indigo-500/30 space-y-3">
          <div class="flex items-center gap-2">
            <span class="text-xs font-black uppercase tracking-wider text-indigo-300 bg-white/10 px-2.5 py-0.5 rounded-full">🧠 Comprehension Check</span>
            <span class="text-xs text-indigo-200">Test your understanding of this story</span>
          </div>
          <p class="text-sm sm:text-base font-bold">${escapeHtml(story.quizQuestion.question)}</p>
          
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1" id="storyQuizOptions">
            ${story.quizQuestion.options.map((opt, idx) => `
              <button type="button" data-zf-action="story-quiz" data-index="${idx}"
                class="story-quiz-btn text-left p-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-semibold transition-all cursor-pointer">
                ${String.fromCharCode(65 + idx)}. ${escapeHtml(opt)}
              </button>
            `).join('')}
          </div>
          <div id="storyQuizFeedback" class="hidden p-3 rounded-xl text-xs font-bold"></div>
        </div>
      ` : ''}

    </div>
  `;
}

function checkStoryQuizAnswer(selectedIdx, correctIdx, explanation) {
  const feedback = document.getElementById('storyQuizFeedback');
  const buttons = document.querySelectorAll('.story-quiz-btn');
  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === correctIdx) {
      b.classList.add('bg-emerald-600', 'border-emerald-400', 'text-white');
    } else if (i === selectedIdx) {
      b.classList.add('bg-red-600', 'border-red-400', 'text-white');
    }
  });

  if (feedback) {
    feedback.classList.remove('hidden');
    if (selectedIdx === correctIdx) {
      feedback.className = 'p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold';
      feedback.textContent = `🎉 Correct! ${explanation || ''}`;
    } else {
      feedback.className = 'p-3 rounded-xl bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-bold';
      feedback.textContent = `❌ Not quite. ${explanation || ''}`;
    }
  }
}

// -------------------------------------------------------------
// 10. INTERACTIVE MULTI-LEVEL MICRO QUIZ ENGINE
// -------------------------------------------------------------
let quizQuestions = [];
let currentQuizIdx = 0;
let userQuizScore = 0;

function buildQuizPool() {
  const vPool = vocabPools[currentDifficulty] || vocabPools.easy;
  const pPool = phrasePools[currentDifficulty] || phrasePools.easy;
  const ePool = errorPools[currentDifficulty] || errorPools.easy;

  const questions = [];

  // 1. Vocab Question
  if (vPool.length > 0) {
    const v = shuffleArray(vPool)[0];
    const wrongV = shuffleArray(vPool.filter(x => x.word !== v.word)).slice(0, 3);
    const options = shuffleArray([v.definition, ...wrongV.map(x => x.definition)]);
    questions.push({
      type: "Vocabulary Meaning",
      prompt: `What is the correct definition of the word: "${v.word}"?`,
      urduHint: `Roman Urdu: ${v.romanUrdu}`,
      options,
      correct: v.definition,
      explanation: `"${v.word}" means: ${v.definition}`
    });
  }

  // 2. Phrase Translation Question
  if (pPool.length > 0) {
    const p = shuffleArray(pPool)[0];
    const wrongP = shuffleArray(pPool.filter(x => x.english !== p.english)).slice(0, 3);
    const options = shuffleArray([p.english, ...wrongP.map(x => x.english)]);
    questions.push({
      type: "Urdu to English Translation",
      prompt: `How do you express: "${p.thought}" in natural English?`,
      urduHint: p.tip || "Choose the most natural English expression.",
      options,
      correct: p.english,
      explanation: `Correct expression: "${p.english}"`
    });
  }

  // 3. Grammar Correction Question
  if (ePool.length > 0) {
    const e = shuffleArray(ePool)[0];
    const wrongE = [
      e.incorrect,
      e.incorrect.replace('agree', 'agreed'),
      e.incorrect.replace('is', 'are')
    ].filter(x => x !== e.correct).slice(0, 3);
    const options = shuffleArray([e.correct, ...wrongE]);
    questions.push({
      type: "Grammar & Error Correction",
      prompt: `Which of the following is the grammatically correct sentence?`,
      urduHint: `Rule Hint: ${e.explanationUrdu}`,
      options,
      correct: e.correct,
      explanation: `Golden Rule: ${e.rule}`
    });
  }

  return questions;
}

let quizStartTime = Date.now();

export function startZeroQuiz() {
  quizQuestions = buildQuizPool();
  currentQuizIdx = 0;
  userQuizScore = 0;
  quizStartTime = Date.now();
  renderQuizCard();
}

function renderQuizCard() {
  const quizBox = document.getElementById('quiz-box');
  if (!quizBox) return;

  if (currentQuizIdx >= quizQuestions.length) {
    const finalPercentage = Math.round((userQuizScore / quizQuestions.length) * 100);
    const durationSeconds = Math.max(10, Math.round((Date.now() - quizStartTime) / 1000));
    recordTestCompletion("Zero Foundation", finalPercentage, `Micro Quiz (${currentDifficulty})`, quizQuestions.length, {
      kind: 'practice',
      durationSeconds,
      topicStats: {
        [`Zero Foundation (${currentDifficulty})`]: {
          correct: userQuizScore,
          total: quizQuestions.length
        }
      }
    });

    quizBox.innerHTML = `
      <div class="text-center py-6 space-y-4 fade-in">
        <div class="text-5xl animate-bounce">
          ${finalPercentage >= 70 ? '🏆' : '🌱'}
        </div>
        <h3 class="text-2xl font-black text-white">Quiz Completed!</h3>
        <p class="text-indigo-200 text-sm font-medium">
          You scored <strong class="text-amber-300 font-extrabold text-xl">${userQuizScore} / ${quizQuestions.length}</strong> (${finalPercentage}%)
          on ${escapeHtml(DIFFICULTY_CONFIG[currentDifficulty].label)}.
        </p>
        <div class="flex items-center justify-center gap-3 pt-2">
          <button type="button" data-zf-action="retake-quiz" class="bg-indigo-500 hover:bg-indigo-600 text-white font-bold px-6 py-2.5 rounded-xl transition-all text-xs cursor-pointer shadow-lg">
            🔄 Retake Quiz
          </button>
          <a href="/dashboard.html" class="bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-2.5 rounded-xl transition-all text-xs border border-white/20">
            📊 View in Dashboard
          </a>
        </div>
      </div>
    `;
    return;
  }

  const q = quizQuestions[currentQuizIdx];

  quizBox.innerHTML = `
    <div class="space-y-4 fade-in">
      <div class="flex justify-between items-center text-xs text-indigo-300 font-bold border-b border-white/10 pb-2">
        <span class="bg-white/10 px-2.5 py-0.5 rounded-full">${escapeHtml(q.type)}</span>
        <span>Question ${currentQuizIdx + 1} of ${quizQuestions.length}</span>
      </div>

      <div>
        <h4 class="text-base sm:text-lg font-black text-white leading-snug">${escapeHtml(q.prompt)}</h4>
        ${q.urduHint ? `<p class="text-xs text-indigo-200 mt-1 font-medium italic">${escapeHtml(q.urduHint)}</p>` : ''}
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        ${q.options.map((opt, idx) => `
          <button type="button" data-zf-action="micro-quiz" data-index="${idx}" class="quiz-opt-btn text-left p-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-xs sm:text-sm font-semibold transition-all cursor-pointer text-slate-100 hover:text-white flex items-start gap-2">
            <span class="font-mono text-indigo-300 font-bold">${String.fromCharCode(65 + idx)}.</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `).join('')}
      </div>

      <div id="quizQuestionFeedback" class="hidden p-3.5 rounded-xl text-xs font-bold"></div>
    </div>
  `;
}

function handleQuizSelect(selectedIdx, btnElement) {
  const q = quizQuestions[currentQuizIdx];
  if (!q) return;
  const selectedOpt = q.options[selectedIdx];
  const isCorrect = selectedOpt === q.correct;

  const feedback = document.getElementById('quizQuestionFeedback');
  const buttons = document.querySelectorAll('.quiz-opt-btn');

  buttons.forEach(b => {
    b.disabled = true;
    const idx = Number(b.getAttribute('data-index'));
    if (q.options[idx] === q.correct) {
      b.classList.add('bg-emerald-600', 'border-emerald-400', 'text-white');
    } else if (b === btnElement && !isCorrect) {
      b.classList.add('bg-red-600', 'border-red-400', 'text-white');
    }
  });

  if (isCorrect) userQuizScore++;

  if (feedback) {
    feedback.classList.remove('hidden');
    if (isCorrect) {
      feedback.className = 'p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold';
      feedback.textContent = `🎉 Correct! ${q.explanation}`;
    } else {
      feedback.className = 'p-3.5 rounded-xl bg-red-500/20 border border-red-400/40 text-red-200 text-xs font-bold';
      feedback.textContent = `❌ Incorrect. ${q.explanation}`;
    }
  }

  setTimeout(() => {
    currentQuizIdx++;
    renderQuizCard();
  }, 1600);
}

function handleDelegatedAction(e) {
  const trigger = e.target.closest('[data-zf-action]');
  if (!trigger) return;
  const action = trigger.getAttribute('data-zf-action');
  const kind = trigger.getAttribute('data-zf-kind');
  const index = Number(trigger.getAttribute('data-index'));

  if (action === 'save') {
    if (kind === 'vocab' && activeVocabList[index]) toggleSaveItem('vocab', activeVocabList[index], trigger);
    else if (kind === 'phrase' && activePhrasesList[index]) toggleSaveItem('phrase', activePhrasesList[index], trigger);
    else if (kind === 'error' && activeErrorsList[index]) toggleSaveItem('error', activeErrorsList[index], trigger);
    else if (kind === 'story' && activeStoryObj) toggleSaveItem('story', activeStoryObj, trigger);
    return;
  }

  if (action === 'audio') {
    let text = '';
    if (kind === 'vocab' && activeVocabList[index]) {
      text = `${activeVocabList[index].word}. ${activeVocabList[index].example || ''}`;
    } else if (kind === 'phrase' && activePhrasesList[index]) {
      text = activePhrasesList[index].english;
    } else if (kind === 'error' && activeErrorsList[index]) {
      text = activeErrorsList[index].correct;
    } else if (kind === 'story-full' && activeStoryObj && Array.isArray(activeStoryObj.paragraphs)) {
      text = activeStoryObj.paragraphs.join(' ');
    } else if (kind === 'story-para' && activeStoryObj && Array.isArray(activeStoryObj.paragraphs)) {
      text = activeStoryObj.paragraphs[index] || '';
    } else if (kind === 'story-vocab' && activeStoryObj && Array.isArray(activeStoryObj.keyVocab)) {
      text = activeStoryObj.keyVocab[index]?.word || '';
    }
    if (text) toggleZeroAudio(text, trigger);
    return;
  }

  if (action === 'story-quiz' && activeStoryObj?.quizQuestion) {
    const q = activeStoryObj.quizQuestion;
    checkStoryQuizAnswer(index, q.correctIndex, q.explanation);
    return;
  }

  if (action === 'micro-quiz') {
    handleQuizSelect(index, trigger);
    return;
  }

  if (action === 'retake-quiz') {
    startZeroQuiz();
  }
}

// -------------------------------------------------------------
// 11. INITIALIZATION & EVENT LISTENERS
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  updateHeaderGreetings();
  initDifficulty();
  updateSavedCounterBadges();

  // Delegated handlers for dynamically rendered sections
  ['vocab-container', 'phrases-container', 'errors-container', 'story-container', 'quiz-box'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', handleDelegatedAction);
  });

  const shuffleBtn = document.getElementById('shuffleZeroQuizBtn');
  if (shuffleBtn) shuffleBtn.addEventListener('click', startZeroQuiz);

  const scrollTopBtn = document.getElementById('scrollTopDockBtn');
  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  // Difficulty button listeners
  const diffButtons = document.querySelectorAll('.diff-btn');
  diffButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetDiff = btn.getAttribute('data-difficulty');
      if (targetDiff && targetDiff !== currentDifficulty) {
        setDifficulty(targetDiff);
      }
    });
  });

  // Generator Button Bindings
  const genVocabBtn = document.getElementById('genVocabBtn');
  const vocabSecBtn = document.getElementById('vocabSectionGenBtn');
  if (genVocabBtn) genVocabBtn.addEventListener('click', generateZeroVocab);
  if (vocabSecBtn) vocabSecBtn.addEventListener('click', generateZeroVocab);

  const genPhrasesBtn = document.getElementById('genPhrasesBtn');
  const phrasesSecBtn = document.getElementById('phrasesSectionGenBtn');
  if (genPhrasesBtn) genPhrasesBtn.addEventListener('click', generateZeroPhrases);
  if (phrasesSecBtn) phrasesSecBtn.addEventListener('click', generateZeroPhrases);

  const genErrorsBtn = document.getElementById('genErrorsBtn');
  const errorsSecBtn = document.getElementById('errorsSectionGenBtn');
  if (genErrorsBtn) genErrorsBtn.addEventListener('click', generateZeroErrors);
  if (errorsSecBtn) errorsSecBtn.addEventListener('click', generateZeroErrors);

  const genStoryBtn = document.getElementById('genStoryBtn');
  const storySecBtn = document.getElementById('storySectionGenBtn');
  if (genStoryBtn) genStoryBtn.addEventListener('click', generateZeroStory);
  if (storySecBtn) storySecBtn.addEventListener('click', generateZeroStory);

  // Initial Content Population on Page Load: Render offline curated content instantly without making AI API calls
  renderCuratedZeroContent();

  const genAllBtn = document.getElementById('genAllZeroBtn');
  if (genAllBtn) {
    genAllBtn.addEventListener('click', () => {
      generateZeroVocab();
      generateZeroPhrases();
      generateZeroErrors();
      generateZeroStory();
    });
  }
});

if (typeof window !== 'undefined') {
  window.generateZeroVocab = generateZeroVocab;
  window.generateZeroPhrases = generateZeroPhrases;
  window.generateZeroErrors = generateZeroErrors;
  window.generateZeroStory = generateZeroStory;
  window.renderCuratedZeroContent = renderCuratedZeroContent;
  window.setDifficulty = setDifficulty;
  window.startZeroQuiz = startZeroQuiz;
}
