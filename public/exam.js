import { callGeminiAPI } from './api-handler.js';
import { recordTestCompletion } from './progress-engine.js';
import { updateHeaderGreetings, showToast } from './onboarding-modal.js';

// -------------------------------------------------------------
// 1. CURATED BASELINE EXAM BANK (Instant Offline Mock Exam)
// -------------------------------------------------------------
const BASELINE_M1_QUESTIONS = [
  {
    id: "icap_g1",
    text: "Neither the Senior Audit Partner nor the engagement team members ______ willing to sign off on the financial statements without full documentary evidence.",
    options: ["was", "were", "is", "has been"],
    correctIndex: 1,
    explanation_en: "When subjects are joined by 'Neither... nor', the verb must agree in number with the closer subject ('team members' = plural, so 'were' is required).",
    explanation_ur: "Jab 'Neither... nor' istemal ho, toh verb hamesha qareebi subject ke mutabiq lagti hai. Yahan 'team members' plural hai, is liye 'were' aayega."
  },
  {
    id: "icap_g2",
    text: "The Chief Financial Officer insisted that the revised asset impairment schedule ______ presented to the Audit Committee by noon tomorrow.",
    options: ["is", "was", "be", "would be"],
    correctIndex: 2,
    explanation_en: "Verbs of demand, recommendation, or insistence (insist, recommend, require) trigger the Subjunctive Mood, requiring the base form of the verb ('be').",
    explanation_ur: "Hukm ya mutalbe wale alfaaz (insist, recommend) ke baad subjunctive mood aata hai, jis mein verb ki base form (be) use hoti hai."
  },
  {
    id: "icap_g3",
    text: "The statutory auditor asked the management to strictly adhere ______ the disclosure guidelines issued by the Securities and Exchange Commission.",
    options: ["with", "to", "by", "for"],
    correctIndex: 1,
    explanation_en: "The verb 'adhere' is strictly accompanied by the preposition 'to' (adhere to rules/guidelines). Using 'with' is a common error.",
    explanation_ur: "'Adhere' ke sath hamesha preposition 'to' aati hai. 'Adhere with' bolna ghalat hai."
  },
  {
    id: "icap_g4",
    text: "Had the internal audit department performed routine reconciliation tests, the circular billing scheme ______ much earlier.",
    options: ["would detect", "would have been detected", "will be detected", "had been detected"],
    correctIndex: 1,
    explanation_en: "In third conditional sentences with inverted syntax ('Had + past participle'), the main clause requires 'would have been + past participle' for passive voice.",
    explanation_ur: "Third conditional (Mazi ki ghair-haqeeqi shart) mein passive voice ke liye 'would have been + 3rd form' ka formula lagta hai."
  },
  {
    id: "icap_g5",
    text: "Due to a substantial decline in market demand, the carrying amount of the production machinery was ______ below its estimated recoverable value.",
    options: ["impaired", "exonerated", "extrapolated", "repudiated"],
    correctIndex: 0,
    explanation_en: "'Impaired' is the technical accounting collocation under IAS 36 meaning a permanent write-down of an asset below its recoverable amount.",
    explanation_ur: "IAS 36 ke tehat asset ki qeemat mein aane wali aisi kami ko 'impaired' kaha jaata hai."
  }
];

const BASELINE_M2 = {
  passage: "In contemporary corporate governance, the duty of statutory auditors extends far beyond mechanical arithmetic verification. Under International Standards on Auditing (ISA 240 and ISA 315), the engagement team is mandated to maintain an attitude of professional skepticism throughout the planning and execution phases of the audit. Auditors cannot merely accept management representations at face value, particularly when economic turbulence creates heightened pressures to manipulate earnings.\n\nFurthermore, recent corporate collapses have highlighted the critical significance of related-party disclosures under IAS 24. When commercial entities engage in circular transactions with affiliated enterprises without clear commercial substance, the financial statements risk becoming fundamentally misleading. Consequently, the independent auditor's report serves as the primary safeguard for public trust and shareholder capital.",
  questions: [
    {
      id: "icap_r1",
      text: "According to the passage, the modern role of statutory auditors requires:",
      options: [
        "Pure mechanical calculation verification only",
        "Maintaining professional skepticism and critical evaluation beyond face-value representations",
        "Blind reliance on management representations",
        "Eliminating the need for related-party disclosures"
      ],
      correctIndex: 1,
      explanation_en: "The passage explicitly states that auditors must maintain professional skepticism and cannot accept management representations at face value.",
      explanation_ur: "Passage ke pehle paragraph mein wazeh hai ke auditors ko sirf management ki baaton par andha aitbaar nahi karna chahiye balkay professional skepticism baratna chahiye."
    },
    {
      id: "icap_r2",
      text: "What risk arises when companies conduct circular transactions with affiliated entities lacking commercial substance?",
      options: [
        "The financial statements become fundamentally misleading to investors",
        "The audit fee automatically doubles",
        "Tax liabilities are automatically eliminated",
        "Statutory compliance is strengthened"
      ],
      correctIndex: 0,
      explanation_en: "The second paragraph states that circular transactions lacking substance cause financial statements to 'risk becoming fundamentally misleading.'",
      explanation_ur: "Second paragraph mein bayan hai ke aisi ghair-haqeeqi transactions se financial statements gumrah-kun (misleading) ho jaate hain."
    },
    {
      id: "icap_r3",
      text: "The primary purpose of the independent auditor's report, as concluded in the passage, is to:",
      options: [
        "Guarantee 100% business profit for the next fiscal year",
        "Serve as a vital safeguard for public trust and shareholder investment capital",
        "Replace the company's internal board of directors",
        "Provide legal immunity to executive directors"
      ],
      correctIndex: 1,
      explanation_en: "The concluding sentence emphasizes that the audit report 'serves as the primary safeguard for public trust and shareholder capital.'",
      explanation_ur: "Aakhri line mein likha hai ke audit report awami aitemad aur shareholders ke sarmaye ki hifazat ka zariya hai."
    }
  ]
};

const BASELINE_M3_SCENARIO = {
  recipient: "tariq.mehmood@alphatextiles.com.pk",
  subject: "Audit Inquiry: Unreconciled Raw Material Inventory Variance - Q3 Review",
  scenario: "You are the Senior Audit In-Charge for the statutory audit of Alpha Textiles Ltd. During the physical inventory count at Warehouse #3, your team identified an unreconciled shortage of PKR 14.5 million between the physical stock count sheets and the general ledger balance. Write a formal business email to Mr. Tariq Mehmood (Chief Financial Officer), requesting immediate supporting dispatch documentation and scheduling an urgent reconciliation meeting before the audit clearance deadline."
};

// -------------------------------------------------------------
// 2. EXAM ENGINE STATE
// -------------------------------------------------------------
const state = {
  m1: [...BASELINE_M1_QUESTIONS],
  m2: [...BASELINE_M2.questions],
  m2Passage: BASELINE_M2.passage,
  m3Scenario: BASELINE_M3_SCENARIO.scenario,
  timerSeconds: 110 * 60, // 1 hour 50 minutes
  isPaused: false,
  interval: null,
  answers: { m1: {}, m2: {} }
};

// -------------------------------------------------------------
// 3. TIMER CONTROLS
// -------------------------------------------------------------
function startTimer() {
  if (state.interval) clearInterval(state.interval);
  state.interval = setInterval(() => {
    if (state.isPaused) return;
    if (state.timerSeconds <= 0) {
      clearInterval(state.interval);
      submitTest();
      return;
    }
    state.timerSeconds--;
    updateTimerDisplay();
  }, 1000);
}

function updateTimerDisplay() {
  const h = Math.floor(state.timerSeconds / 3600).toString().padStart(2, '0');
  const m = Math.floor((state.timerSeconds % 3600) / 60).toString().padStart(2, '0');
  const s = (state.timerSeconds % 60).toString().padStart(2, '0');
  const display = document.getElementById('timerDisplay');
  if (display) {
    display.textContent = `${h}:${m}:${s}`;
    if (state.timerSeconds < 600) {
      display.classList.remove('text-emerald-600', 'dark:text-emerald-400', 'bg-emerald-50', 'dark:bg-emerald-950/60');
      display.classList.add('text-red-600', 'dark:text-red-400', 'bg-red-50', 'dark:bg-red-950/60');
    }
  }
}

function toggleTimerPause() {
  state.isPaused = !state.isPaused;
  const pauseBtn = document.getElementById('timerPauseBtn');
  if (pauseBtn) {
    pauseBtn.innerHTML = state.isPaused ? '▶️ Resume' : '⏸️ Pause';
    pauseBtn.className = state.isPaused
      ? 'px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-xs font-bold border border-amber-300 cursor-pointer'
      : 'px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold border border-slate-200 dark:border-slate-700 hover:bg-slate-200 cursor-pointer';
  }
  showToast(state.isPaused ? 'Exam timer paused.' : 'Exam timer resumed.', 'info');
}

// -------------------------------------------------------------
// 4. PROGRESS & STATUS TRACKING
// -------------------------------------------------------------
function updateProgress() {
  const totalMCQs = state.m1.length + state.m2.length;
  const baseTotal = totalMCQs + 1; // +1 for Module 3 Writing
  
  const m1AnsCount = Object.keys(state.answers.m1).length;
  const m2AnsCount = Object.keys(state.answers.m2).length;
  
  const m3El = document.getElementById('m3Answer');
  const m3Text = m3El ? (m3El.innerText || '').trim() : '';
  const m3Answered = m3Text.length > 25 ? 1 : 0;
  
  const answeredTotal = m1AnsCount + m2AnsCount + m3Answered;
  const pct = Math.min(100, Math.round((answeredTotal / baseTotal) * 100));
  
  const pBar = document.getElementById('progressBar');
  if (pBar) pBar.style.width = `${pct}%`;

  // Update tab status badges
  const m1Badge = document.getElementById('m1TabBadge');
  if (m1Badge) m1Badge.textContent = `${m1AnsCount}/${state.m1.length}`;

  const m2Badge = document.getElementById('m2TabBadge');
  if (m2Badge) m2Badge.textContent = `${m2AnsCount}/${state.m2.length}`;

  const m3Badge = document.getElementById('m3TabBadge');
  if (m3Badge) m3Badge.textContent = m3Answered ? 'Drafted ✓' : 'Pending';
}

// -------------------------------------------------------------
// 5. MODULE 1: GRAMMAR & VOCABULARY GENERATOR
// -------------------------------------------------------------
async function generateM1Batch() {
  const btn = document.getElementById('loadM1Btn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `
      <span class="inline-block w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mr-1"></span>
      Generating 5 ICAP MCQs...
    `;
  }

  const sysPrompt = `You are a Chief Examiner for ICAP English Communication Skills (CAF/AFC levels). 
Generate 5 challenging Multiple Choice Questions testing Grammar, Vocabulary, Subjunctive Mood, Prepositions, and IAS/ISA Collocations.
Distribute correct answers across indices 0, 1, 2, 3 (A, B, C, D) evenly.`;

  const userPrompt = `Return strictly JSON in this exact structure:
{
  "questions": [
    {
      "id": "m1_${Date.now()}_1",
      "text": "The sentence with the blank testing an ICAP grammar rule...",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation_en": "Precise English grammar/lexical explanation.",
      "explanation_ur": "Roman Urdu explanation tailored for Pakistani students."
    }
  ]
}`;

  const fallbackQuestions = [
    {
      id: `fb_m1_${Date.now()}_1`,
      text: "The Board of Directors requested that each departmental head ______ their quarterly budget variance report by Friday.",
      options: ["submits", "submit", "submitted", "is submitting"],
      correctIndex: 1,
      explanation_en: "Verbs expressing requests or mandates (request that...) trigger the subjunctive mood, requiring the base verb form 'submit'.",
      explanation_ur: "Request that ke baad subjunctive mood aata hai, is liye singular subject hone ke bawajood 'submit' lagega ('submits' nahi)."
    },
    {
      id: `fb_m1_${Date.now()}_2`,
      text: "The auditor was hesitant to certify the financial statements because the company's internal controls were thoroughly ______.",
      options: ["deficient", "scrupulous", "meticulous", "placid"],
      correctIndex: 0,
      explanation_en: "'Deficient' means lacking necessary quality or completeness, matching the negative context of internal control weaknesses.",
      explanation_ur: "'Deficient' ka matlab naqis ya kamzor hona hai. Internal controls kamzor hone ki wajah se auditor certificate nahi de raha tha."
    }
  ];

  try {
    const res = await callGeminiAPI(sysPrompt, userPrompt, { questions: fallbackQuestions }, { temperature: 0.7 });
    const questions = res && Array.isArray(res.questions) ? res.questions : fallbackQuestions;
    
    // Add new questions to state
    state.m1.push(...questions);
    renderMCQs('m1Container', state.m1, 'm1');
    updateProgress();
    showToast(`Loaded ${questions.length} new ICAP Grammar & Vocab questions!`, 'success');
  } catch (err) {
    console.warn("M1 generation fallback:", err);
    state.m1.push(...fallbackQuestions);
    renderMCQs('m1Container', state.m1, 'm1');
    updateProgress();
    showToast("Loaded offline ICAP question batch.", 'info');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '✨ Generate 5 More MCQs (AI)';
    }
  }
}

// -------------------------------------------------------------
// 6. MODULE 2: READING & COHESION GENERATOR
// -------------------------------------------------------------
async function generateM2Passage() {
  const btn = document.getElementById('loadM2Btn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `
      <span class="inline-block w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mr-1"></span>
      Generating Corporate Case Study...
    `;
  }

  const sysPrompt = `You are an ICAP English Examiner. Generate a 2-paragraph corporate reading case study (topics: ESG Audit, Going Concern Risk, Cyber Fraud, or Revenue Cut-off) with 3 critical comprehension and sentence cohesion MCQs.`;
  const userPrompt = `Return strictly JSON in this format:
{
  "passage": "Full 2-paragraph reading passage text...",
  "questions": [
    {
      "id": "m2_${Date.now()}_1",
      "text": "Comprehension question text...",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation_en": "English explanation referencing the passage.",
      "explanation_ur": "Roman Urdu explanation."
    }
  ]
}`;

  const fallback = {
    passage: "During the recent statutory audit of a leading commercial bank, external examiners identified multiple deficiencies in the automated credit appraisal system. Non-performing loan classifications were systematically overridden by branch personnel to understate the necessary provisioning required under IFRS 9. This unauthorized practice distorted the bank's reported capital adequacy ratios.\n\nThe regulatory authorities intervened following a whistleblower report, enforcing a comprehensive asset quality review. The incident underscores the vital necessity for robust IT governance and independent oversight in financial institutions.",
    questions: [
      {
        id: `fb_m2_${Date.now()}_1`,
        text: "What was the primary motive for branch personnel overriding loan classifications?",
        options: [
          "To understate loan provisioning required under IFRS 9 and inflate capital ratios",
          "To speed up loan processing for small farmers",
          "To comply with new central bank directives",
          "To test the bank's automated cyber defense systems"
        ],
        correctIndex: 0,
        explanation_en: "The passage notes that loan classifications were overridden 'to understate the necessary provisioning required under IFRS 9.'",
        explanation_ur: "Passage mein wazeh hai ke IFRS 9 ke tehat provision kam dikhane aur capital ratio barhane ke liye aisa kiya gaya tha."
      }
    ]
  };

  try {
    const res = await callGeminiAPI(sysPrompt, userPrompt, fallback, { temperature: 0.7 });
    if (res && res.passage && res.questions) {
      state.m2Passage = res.passage;
      state.m2 = res.questions;
      
      const pContainer = document.getElementById('m2PassageContainer');
      const pText = document.getElementById('m2PassageText');
      if (pContainer) pContainer.classList.remove('hidden');
      if (pText) pText.textContent = res.passage;
      
      renderMCQs('m2Container', state.m2, 'm2');
      updateProgress();
      showToast("Generated new Corporate Reading Case Study!", 'success');
    }
  } catch (err) {
    console.warn("M2 generation fallback:", err);
    state.m2Passage = fallback.passage;
    state.m2 = fallback.questions;
    
    document.getElementById('m2PassageText').textContent = fallback.passage;
    renderMCQs('m2Container', state.m2, 'm2');
    updateProgress();
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '✨ Generate New Reading Case (AI)';
    }
  }
}

// -------------------------------------------------------------
// 7. MODULE 3: BUSINESS WRITING SCENARIO GENERATOR
// -------------------------------------------------------------
async function generateM3Scenario() {
  const btn = document.getElementById('generateM3Btn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `
      <span class="inline-block w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mr-1"></span>
      Generating Scenario...
    `;
  }

  const sysPrompt = "You are an ICAP English Examiner. Generate an authentic corporate scenario requiring a formal business email from an auditor or accountant.";
  const userPrompt = `Return strictly JSON:
{
  "scenario": "A 2-3 sentence business scenario detailing client, issue, and specific required actions (e.g. audit delay, inventory shortfall, management letter observation).",
  "recipient": "client.contact@company.com",
  "suggestedSubject": "Urgent: Audit Inquiry regarding..."
}`;

  const fallback = {
    scenario: "You are the Senior Auditor at KPMG Pakistan auditing Indus Motors. During physical verification of fixed assets, your team discovered that high-value computer servers worth PKR 8.2 million have been relocated to an unapproved subsidiary facility without asset register updates. Write a formal email to Mr. Bilal Qureshi (Finance Director), detailing the internal control finding and requesting authorization logs by 5:00 PM today.",
    recipient: "bilal.qureshi@indusmotors.com.pk",
    suggestedSubject: "Audit Finding: Unrecorded Relocation of Fixed Assets - IT Infrastructure"
  };

  try {
    const res = await callGeminiAPI(sysPrompt, userPrompt, fallback, { temperature: 0.7 });
    if (res && res.scenario) {
      state.m3Scenario = res.scenario;
      document.getElementById('m3Scenario').textContent = res.scenario;
      
      const toInput = document.getElementById('m3To');
      if (toInput && res.recipient) toInput.value = res.recipient;
      
      const subjInput = document.getElementById('m3Subject');
      if (subjInput && res.suggestedSubject) subjInput.placeholder = res.suggestedSubject;
      
      updateProgress();
      showToast("Generated new Business Email Scenario!", 'success');
    }
  } catch (err) {
    console.warn("M3 scenario generation fallback:", err);
    document.getElementById('m3Scenario').textContent = fallback.scenario;
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '✨ Generate New Scenario (AI)';
    }
  }
}

// -------------------------------------------------------------
// 8. MASTER GENERATOR: FULL MOCK EXAM
// -------------------------------------------------------------
async function generateFullMockExamAI() {
  const masterBtn = document.getElementById('genFullMockBtn');
  if (masterBtn) {
    masterBtn.disabled = true;
    masterBtn.innerHTML = `
      <span class="inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin mr-1"></span>
      Generating Complete Mock Exam...
    `;
  }

  showToast("Generating custom 3-Module ICAP Mock Exam with AI...", "info");
  
  // Clear existing answers & reset
  state.answers = { m1: {}, m2: {} };
  state.m1 = [];
  state.m2 = [];
  
  try {
    await Promise.all([
      generateM1Batch(),
      generateM2Passage(),
      generateM3Scenario()
    ]);
    showToast("Full Mock Exam generated successfully!", "success");
  } catch (e) {
    console.error("Full mock exam generation error:", e);
  } finally {
    if (masterBtn) {
      masterBtn.disabled = false;
      masterBtn.innerHTML = `🎲 Generate Full Mock Exam with AI`;
    }
  }
}

// -------------------------------------------------------------
// 9. RENDER MCQs & INTERACTIVE CARDS
// -------------------------------------------------------------
function renderMCQs(containerId, questionArray, moduleKey) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!questionArray || questionArray.length === 0) {
    container.innerHTML = `
      <div class="text-center py-12 bg-white dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 border-dashed">
        <p class="text-slate-500 dark:text-slate-400 font-medium">Click 'Generate Batch' to load dynamic questions powered by Gemini AI.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = questionArray.map((q, i) => {
    const selectedAns = state.answers[moduleKey] ? state.answers[moduleKey][q.id] : undefined;

    return `
      <div class="bg-white dark:bg-slate-900/80 p-6 border border-slate-200 dark:border-slate-800/80 rounded-2xl shadow-sm hover:shadow-md transition-all space-y-4" id="q_${q.id}">
        
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-start gap-3">
            <span class="w-7 h-7 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
              ${i + 1}
            </span>
            <p class="font-bold text-base sm:text-lg text-slate-900 dark:text-slate-100 leading-snug">
              ${q.text}
            </p>
          </div>
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 shrink-0">
            2.0 Marks
          </span>
        </div>

        <!-- Options Grid -->
        <div class="space-y-2.5 pt-1">
          ${q.options.map((opt, oIdx) => {
            const isChecked = selectedAns === oIdx;
            const letter = String.fromCharCode(65 + oIdx);

            return `
              <label class="flex items-center gap-3.5 cursor-pointer p-3.5 rounded-xl border transition-all ${isChecked ? 'bg-indigo-50/80 dark:bg-indigo-950/60 border-indigo-400 dark:border-indigo-600 shadow-2xs' : 'bg-slate-50/60 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800/80 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/30'}">
                <input type="radio" name="${moduleKey}_${q.id}" value="${oIdx}" ${isChecked ? 'checked' : ''} class="w-4 h-4 text-indigo-600 focus:ring-indigo-500 cursor-pointer" onchange="window.saveAnswer('${moduleKey}', '${q.id}', ${oIdx})">
                <span class="w-6 h-6 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center shrink-0">
                  ${letter}
                </span>
                <span class="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                  ${opt}
                </span>
              </label>
            `;
          }).join('')}
        </div>

        <!-- Explanation Container (Revealed after submission) -->
        <div id="exp_container_${q.id}" class="hidden mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-4 rounded-xl space-y-3">
          <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <span class="font-extrabold text-xs px-3 py-1 rounded-full inline-block" id="status_${q.id}"></span>
            <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1 inline-flex shadow-2xs">
              <button type="button" onclick="window.toggleLang('${q.id}', 'en')" class="text-[11px] font-bold px-2.5 py-1 rounded bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 transition-colors" id="btn_en_${q.id}">English Explanation</button>
              <button type="button" onclick="window.toggleLang('${q.id}', 'ur')" class="text-[11px] font-bold px-2.5 py-1 rounded text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors" id="btn_ur_${q.id}">🇵🇰 Urdu / Easy</button>
            </div>
          </div>
          <p id="exp_text_${q.id}" class="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
            ${q.explanation_en}
          </p>
        </div>

      </div>
    `;
  }).join('');
}

// -------------------------------------------------------------
// 10. GLOBAL HELPERS (Inline Handlers)
// -------------------------------------------------------------
if (typeof window !== 'undefined') {
  window.saveAnswer = (mod, qId, val) => {
    state.answers[mod][qId] = parseInt(val, 10);
    updateProgress();
  };

  window.toggleLang = (qId, lang) => {
    const q = [...state.m1, ...state.m2].find(x => x.id === qId);
    if (!q) return;

    const expText = document.getElementById(`exp_text_${qId}`);
    if (expText) expText.textContent = lang === 'en' ? q.explanation_en : q.explanation_ur;

    const btnEn = document.getElementById(`btn_en_${qId}`);
    const btnUr = document.getElementById(`btn_ur_${qId}`);

    if (btnEn && btnUr) {
      if (lang === 'en') {
        btnEn.className = "text-[11px] font-bold px-2.5 py-1 rounded bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 transition-colors";
        btnUr.className = "text-[11px] font-bold px-2.5 py-1 rounded text-slate-600 dark:text-slate-400 hover:bg-emerald-50 transition-colors";
      } else {
        btnUr.className = "text-[11px] font-bold px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 transition-colors";
        btnEn.className = "text-[11px] font-bold px-2.5 py-1 rounded text-slate-600 dark:text-slate-400 hover:bg-indigo-50 transition-colors";
      }
    }
  };
}

// -------------------------------------------------------------
// 11. SUBMISSION & HIGH-QUALITY AI EVALUATION
// -------------------------------------------------------------
async function submitTest() {
  clearInterval(state.interval);
  const submitBtn = document.getElementById('submitBtn');
  if (submitBtn) {
    submitBtn.textContent = 'Evaluating with AI Examiner...';
    submitBtn.disabled = true;
  }

  let correctMCQs = 0;
  const allMCQs = [...state.m1, ...state.m2];
  const totalMCQ = allMCQs.length;

  // 1. Grade Objective MCQs Locally
  allMCQs.forEach(q => {
    const mod = state.m1.some(x => x.id === q.id) ? 'm1' : 'm2';
    const userAns = state.answers[mod][q.id];
    const isCorrect = userAns === q.correctIndex;
    if (isCorrect) correctMCQs++;

    const expCont = document.getElementById(`exp_container_${q.id}`);
    const statEl = document.getElementById(`status_${q.id}`);
    if (expCont) expCont.classList.remove('hidden');

    if (statEl) {
      if (isCorrect) {
        statEl.innerHTML = `✓ Correct (+2.0 Marks)`;
        statEl.className = 'font-black text-xs px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700';
      } else {
        const correctText = q.options[q.correctIndex];
        statEl.innerHTML = `✗ Incorrect (Correct Answer: ${correctText})`;
        statEl.className = 'font-black text-xs px-3 py-1 rounded-full bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-700';
      }
    }
  });

  // 2. Multi-Dimensional Evaluation for Module 3 (Writing) via Gemini
  const m3El = document.getElementById('m3Answer');
  const emailBody = m3El ? (m3El.innerText || '').trim() : '';
  const subjectText = document.getElementById('m3Subject') ? document.getElementById('m3Subject').value.trim() : "";
  const recipientTo = document.getElementById('m3To') ? document.getElementById('m3To').value.trim() : "client@company.com";
  const scenario = document.getElementById('m3Scenario') ? document.getElementById('m3Scenario').textContent : "";

  let m3Score = 0;
  let subjectFeedback = "No subject provided.";
  let bodyFeedback = "No body provided.";
  let toneFeedback = "Tone could not be evaluated.";
  let exemplarAnswer = "Dear Mr. Mehmood,\n\nI am writing to formally communicate an audit observation regarding the physical inventory verification conducted at Warehouse #3.\n\nDuring our procedures, our team noted an unreconciled variance of PKR 14.5 million between the physical stock sheets and the general ledger balance. In accordance with ISA 501, please provide the corresponding dispatch notes and gate passes by 5:00 PM today.\n\nSincerely,\nSenior Audit In-Charge\nICAP Reg #108422";
  let overallSummary = "Your exam has been graded.";

  if (emailBody.length > 10 || subjectText.length > 3) {
    const sysPrompt = `You are a Senior ICAP English Examiner evaluating a formal business email in an ICAP communication skills exam.
Evaluate across 4 distinct dimensions:
1. Subject Line & Relevance (2.5 pts)
2. Corporate Tone, Etiquette & Salutation (2.5 pts)
3. Accounting/Audit Technical Collocations & Nuance (2.5 pts)
4. Grammar, Cohesion & Professional Sign-off (2.5 pts)
Total possible marks: 10.0. Be strict, academic, and encouraging.`;

    const userPrompt = `Scenario: ${scenario}
Recipient: ${recipientTo}
Subject Line: "${subjectText}"
Student Body Submission:
${emailBody}

Return strictly JSON in this exact structure:
{
  "totalScore": 8.5,
  "subjectDiagnostic": "Detailed feedback on the subject line conciseness, urgency, and formatting.",
  "toneDiagnostic": "Evaluation of corporate tone, formality, and courtesy.",
  "grammarDiagnostic": "Evaluation of sentence mechanics, tenses, and accounting collocations.",
  "overallSummary": "Overall synthesis and specific advice for ICAP exam day.",
  "exemplarModelAnswer": "A pristine gold-standard email response as written by an ICAP Audit Partner."
}`;

    const fallbackEval = {
      totalScore: 7.0,
      subjectDiagnostic: subjectText ? "Subject line clearly identifies the matter. Ensure reference numbers are included for audit trail." : "Subject line was missing or too brief.",
      toneDiagnostic: "Appropriate formal register maintained. Salutation and sign-off follow ICAP professional standards.",
      grammarDiagnostic: "Sentence structure is cohesive. Maintain active voice when stating audit requests.",
      overallSummary: "Good demonstration of business English communication. Continue practicing precise ISA/IAS collocations.",
      exemplarModelAnswer: exemplarAnswer
    };

    try {
      const evalRes = await callGeminiAPI(sysPrompt, userPrompt, fallbackEval, { temperature: 0.5 });
      m3Score = typeof evalRes.totalScore === 'number' ? evalRes.totalScore : 7.0;
      subjectFeedback = evalRes.subjectDiagnostic || fallbackEval.subjectDiagnostic;
      toneFeedback = evalRes.toneDiagnostic || fallbackEval.toneDiagnostic;
      bodyFeedback = evalRes.grammarDiagnostic || fallbackEval.grammarDiagnostic;
      overallSummary = evalRes.overallSummary || fallbackEval.overallSummary;
      if (evalRes.exemplarModelAnswer) exemplarAnswer = evalRes.exemplarModelAnswer;
    } catch (e) {
      console.warn("AI grading error, using fallback rubric:", e);
      m3Score = emailBody.length > 50 ? 7.0 : 4.0;
      subjectFeedback = fallbackEval.subjectDiagnostic;
      toneFeedback = fallbackEval.toneDiagnostic;
      bodyFeedback = fallbackEval.grammarDiagnostic;
      overallSummary = fallbackEval.overallSummary;
    }
  }

  // 3. Compute Final Weighted Score
  // MCQs count for 50%, Writing counts for 50%
  const mcqPercentage = totalMCQ > 0 ? (correctMCQs / totalMCQ) * 50 : 0;
  const writingPercentage = (m3Score / 10) * 50;
  const totalScore = Math.round(mcqPercentage + writingPercentage);
  const isPass = totalScore >= 50;

  // Record completion in progress engine
  recordTestCompletion("Exam Simulator", totalScore, "Full ICAP Communication Mock", totalMCQ + 1);

  // 4. Populate & Open Results Modal
  const scoreDisplay = document.getElementById('scoreDisplay');
  if (scoreDisplay) {
    scoreDisplay.textContent = `${totalScore}%`;
    scoreDisplay.className = `text-6xl font-black mb-3 ${isPass ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`;
  }

  const passFailDisplay = document.getElementById('passFailDisplay');
  if (passFailDisplay) {
    passFailDisplay.textContent = isPass ? 'PASS - Meets ICAP Benchmark' : 'NEEDS REVISION - Below 50% Threshold';
    passFailDisplay.className = `text-sm font-black uppercase tracking-widest px-4 py-1.5 rounded-full inline-block ${isPass ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700' : 'bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-700'}`;
  }

  const evalDetails = document.getElementById('evalDetails');
  if (evalDetails) {
    evalDetails.innerHTML = `
      <!-- Objective Score Bar -->
      <div class="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3">
        <div class="flex justify-between items-center">
          <div>
            <h4 class="font-black text-sm text-slate-900 dark:text-white">Module 1 & 2: Objective Sections</h4>
            <span class="text-xs text-slate-500 dark:text-slate-400 font-medium">Grammar, Vocabulary & Reading Cohesion</span>
          </div>
          <span class="font-mono bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 px-3 py-1 rounded-xl text-xs font-bold">
            ${correctMCQs} / ${totalMCQ} Correct (${Math.round((correctMCQs/totalMCQ)*100)}%)
          </span>
        </div>
        <div class="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
          <div class="bg-indigo-600 dark:bg-indigo-500 h-full rounded-full transition-all duration-500" style="width: ${totalMCQ > 0 ? (correctMCQs/totalMCQ)*100 : 0}%"></div>
        </div>
      </div>

      <!-- Business Writing Evaluation Diagnostics -->
      <div class="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
        <div class="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h4 class="font-black text-sm text-slate-900 dark:text-white">Module 3: Business Email AI Grading</h4>
            <span class="text-xs text-slate-500 dark:text-slate-400 font-medium">Evaluated against ICAP Examiner Standards</span>
          </div>
          <span class="font-mono bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-3 py-1 rounded-xl text-xs font-extrabold">
            ${m3Score} / 10.0 Marks
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <!-- Subject Diagnostic -->
          <div class="p-4 bg-purple-50/70 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-800/60 rounded-2xl space-y-1">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 dark:text-purple-300 block">📌 Subject Line:</span>
            <p class="text-xs text-purple-950 dark:text-purple-200 font-medium">${subjectFeedback}</p>
          </div>

          <!-- Tone Diagnostic -->
          <div class="p-4 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-800/60 rounded-2xl space-y-1">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300 block">👔 Corporate Tone & Register:</span>
            <p class="text-xs text-blue-950 dark:text-blue-200 font-medium">${toneFeedback}</p>
          </div>
        </div>

        <!-- Grammar & Cohesion Diagnostic -->
        <div class="p-4 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800/60 rounded-2xl space-y-1">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block">✍️ Grammar & Vocabulary Mechanics:</span>
          <p class="text-xs text-indigo-950 dark:text-indigo-200 font-medium">${bodyFeedback}</p>
        </div>

        <!-- Overall Summary -->
        <div class="p-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs leading-relaxed">
          <strong class="text-slate-900 dark:text-white block mb-1">Examiner Synthesis:</strong>
          <p class="text-slate-600 dark:text-slate-300">${overallSummary}</p>
        </div>

        <!-- Gold Standard Exemplar -->
        <div class="p-5 bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-amber-950/40 dark:to-amber-900/20 border border-amber-200 dark:border-amber-700/60 rounded-2xl space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-black text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
              ⭐ ICAP Gold Standard Model Response
            </span>
            <span class="text-[10px] font-bold text-amber-800 dark:text-amber-400 bg-amber-200/60 dark:bg-amber-900/60 px-2 py-0.5 rounded-md">Partner Benchmark</span>
          </div>
          <pre class="text-xs font-mono text-amber-950 dark:text-amber-100 whitespace-pre-wrap leading-relaxed bg-white/70 dark:bg-slate-900/70 p-3.5 rounded-xl border border-amber-200/60 dark:border-amber-800/40">${exemplarAnswer}</pre>
        </div>
      </div>
    `;
  }

  const resultsModal = document.getElementById('resultsModal');
  if (resultsModal) resultsModal.classList.remove('hidden');

  if (submitBtn) {
    submitBtn.textContent = 'Test Evaluated ✓';
    submitBtn.disabled = false;
  }
}

// -------------------------------------------------------------
// 12. INITIALIZATION ON DOM LOAD
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  updateHeaderGreetings();
  startTimer();

  // Tab Switching
  const tabsContainer = document.getElementById('tabs');
  if (tabsContainer) {
    tabsContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn || !btn.dataset.target) return;

      document.querySelectorAll('#tabs button').forEach(b => {
        b.classList.remove('tab-active', 'text-indigo-600', 'dark:text-indigo-400', 'border-indigo-600');
        b.classList.add('text-slate-500', 'dark:text-slate-400');
      });

      btn.classList.add('tab-active', 'text-indigo-600', 'dark:text-indigo-400');
      btn.classList.remove('text-slate-500', 'dark:text-slate-400');

      document.querySelectorAll('.tab-content').forEach(tc => tc.classList.add('hidden'));
      const targetSec = document.getElementById(btn.dataset.target);
      if (targetSec) targetSec.classList.remove('hidden');
    });
  }

  // Pre-load Baseline Questions into the DOM instantly without waiting or API calls
  renderMCQs('m1Container', state.m1, 'm1');
  
  const m2PassageCont = document.getElementById('m2PassageContainer');
  const m2PassageText = document.getElementById('m2PassageText');
  if (m2PassageCont) m2PassageCont.classList.remove('hidden');
  if (m2PassageText) m2PassageText.textContent = state.m2Passage;
  renderMCQs('m2Container', state.m2, 'm2');

  const m3ScenEl = document.getElementById('m3Scenario');
  if (m3ScenEl) m3ScenEl.textContent = state.m3Scenario;

  const m3To = document.getElementById('m3To');
  if (m3To) m3To.value = BASELINE_M3_SCENARIO.recipient;

  const m3Subj = document.getElementById('m3Subject');
  if (m3Subj) m3Subj.value = BASELINE_M3_SCENARIO.subject;

  // Listeners for Interactive Generation
  const loadM1Btn = document.getElementById('loadM1Btn');
  if (loadM1Btn) loadM1Btn.addEventListener('click', generateM1Batch);

  const loadM2Btn = document.getElementById('loadM2Btn');
  if (loadM2Btn) loadM2Btn.addEventListener('click', generateM2Passage);

  const genM3Btn = document.getElementById('generateM3Btn');
  if (genM3Btn) genM3Btn.addEventListener('click', generateM3Scenario);

  const genFullMockBtn = document.getElementById('genFullMockBtn');
  if (genFullMockBtn) genFullMockBtn.addEventListener('click', generateFullMockExamAI);

  const timerPauseBtn = document.getElementById('timerPauseBtn');
  if (timerPauseBtn) timerPauseBtn.addEventListener('click', toggleTimerPause);

  const submitBtn = document.getElementById('submitBtn');
  if (submitBtn) submitBtn.addEventListener('click', submitTest);

  const closeResults = document.getElementById('closeResults');
  if (closeResults) {
    closeResults.addEventListener('click', () => {
      document.getElementById('resultsModal').classList.add('hidden');
    });
  }

  // Live progress updates
  const m3Ans = document.getElementById('m3Answer');
  if (m3Ans) m3Ans.addEventListener('input', updateProgress);

  updateProgress();
});
