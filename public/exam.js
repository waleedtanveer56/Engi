/**
 * exam.js
 * Official 110-Minute ICAP ECS Exam Engine:
 *  - Pre-start instruction screen (timer does NOT start automatically)
 *  - Persistent timestamp-based countdown across reloads
 *  - Core (25 Grammar 3-opt + 25 Vocab 4 subtypes)
 *  - Reading (Part 1 5x3-opt, Part 2 2x6-sentence cohesion w/ accessible controls + DnD,
 *             Part 3 4 speakers / 7 statements, Part 4 ~750w / 7 paras / 8 headings)
 *  - Writing (Part 1 5 word-level, Part 2 20-30w, Part 3 3x 30-40w, Part 4 informal 40-50w + formal 120-150w)
 *  - Duplicate submission lock, honest AI unavailable handling (never fakes numeric scores),
 *    Practice Estimate disclosure, and Mistake Notebook capture.
 */

import {
  GRAMMAR_BANK,
  VOCAB_EXAM_BANK,
  READING_EXAM_SET,
  WRITING_EXAM_SET
} from './ecs-data.js';
import {
  recordActivity,
  recordMistake
} from './progress-engine.js';
import { callGeminiAPI } from './api-handler.js';
import { updateHeaderGreetings, showToast } from './onboarding-modal.js';
import {
  escapeHtml,
  countWords,
  announceToScreenReader,
  showConfirmModal
} from './shared-utils.js';

const ACTIVE_EXAM_KEY = 'engi_active_exam_v2';
const TOTAL_EXAM_SECONDS = 110 * 60; // 110 minutes
const CORE_QUESTIONS = GRAMMAR_BANK.slice(0, 25);
const VOCAB_QUESTIONS = VOCAB_EXAM_BANK.slice(0, 25);

let examState = null;
let timerIntervalId = null;
let isSubmitting = false;

const instructionView = document.getElementById('examInstructionView');
const activeView = document.getElementById('examActiveView');
const resultsView = document.getElementById('examResultsView');

function createInitialState() {
  const orderA = READING_EXAM_SET.part2.tasks[0].sentences.map((s) => s.id);
  const orderB = READING_EXAM_SET.part2.tasks[1].sentences.map((s) => s.id);

  return {
    examId: `exam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    startedAtMs: Date.now(),
    durationSeconds: TOTAL_EXAM_SECONDS,
    activeComponent: 'core',
    submitted: false,
    answers: {
      grammar: {},
      vocab: {},
      readingP1: {},
      readingP2: {
        [READING_EXAM_SET.part2.tasks[0].id]: orderA,
        [READING_EXAM_SET.part2.tasks[1].id]: orderB
      },
      readingP3: {},
      readingP4: {},
      writingP1: {},
      writingP2: '',
      writingP3: {},
      writingP4Informal: '',
      writingP4Formal: ''
    }
  };
}

function loadSavedSession() {
  try {
    const raw = localStorage.getItem(ACTIVE_EXAM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.submitted || !parsed.startedAtMs) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function persistExamState() {
  if (!examState) return;
  try {
    localStorage.setItem(ACTIVE_EXAM_KEY, JSON.stringify(examState));
    const statusEl = document.getElementById('autosaveStatus');
    if (statusEl) {
      statusEl.textContent = `Saved locally (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
    }
  } catch {
    // ignore quota errors silently
  }
}

function getRemainingSeconds(state) {
  if (!state) return 0;
  const elapsed = Math.floor((Date.now() - state.startedAtMs) / 1000);
  return Math.max(0, state.durationSeconds - elapsed);
}

function formatHHMMSS(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function startTimerLoop() {
  if (timerIntervalId) clearInterval(timerIntervalId);
  const tick = () => {
    if (!examState || examState.submitted) return;
    const rem = getRemainingSeconds(examState);
    const display = document.getElementById('globalTimerDisplay');
    if (display) {
      display.textContent = formatHHMMSS(rem);
      if (rem <= 300) {
        display.classList.remove('text-indigo-600', 'dark:text-indigo-400');
        display.classList.add('text-red-600', 'dark:text-red-400');
      }
    }
    if (rem <= 0) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
      if (!isSubmitting && !examState.submitted) {
        showToast('110-minute timer expired. Submitting your completed responses.', 'warning');
        finalizeExamSubmission(true);
      }
    }
  };
  tick();
  timerIntervalId = setInterval(tick, 1000);
}

function switchComponent(comp) {
  if (!examState) return;
  examState.activeComponent = comp;
  persistExamState();

  document.querySelectorAll('.exam-tab-btn').forEach((btn) => {
    const isTarget = btn.getAttribute('data-component-tab') === comp;
    btn.classList.toggle('bg-indigo-600', isTarget);
    btn.classList.toggle('text-white', isTarget);
    btn.classList.toggle('shadow-xs', isTarget);
    btn.classList.toggle('bg-slate-100', !isTarget);
    btn.classList.toggle('dark:bg-slate-800', !isTarget);
    btn.classList.toggle('text-slate-700', !isTarget);
    btn.classList.toggle('dark:text-slate-300', !isTarget);
  });

  document.getElementById('componentPanelCore')?.classList.toggle('hidden', comp !== 'core');
  document.getElementById('componentPanelReading')?.classList.toggle('hidden', comp !== 'reading');
  document.getElementById('componentPanelWriting')?.classList.toggle('hidden', comp !== 'writing');

  const pacingEl = document.getElementById('sectionPacingNote');
  if (pacingEl) {
    if (comp === 'core') pacingEl.textContent = 'Component A: Core — Recommended 25 minutes (25 Grammar + 25 Vocabulary)';
    if (comp === 'reading') pacingEl.textContent = 'Component B: Reading — Recommended 35 minutes (Parts 1–4)';
    if (comp === 'writing') pacingEl.textContent = 'Component C: Writing — Recommended 50 minutes (Parts 1–4)';
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateProgressBadges() {
  if (!examState) return;
  const a = examState.answers;
  const coreDone = Object.keys(a.grammar).length + Object.keys(a.vocab).length;
  const r1Done = Object.keys(a.readingP1).length;
  const r2Done = READING_EXAM_SET.part2.tasks.length * 5; // ordered list always initialized (10 slots)
  const r3Done = Object.keys(a.readingP3).length;
  const r4Done = Object.keys(a.readingP4).length;
  const readingDone = r1Done + r2Done + r3Done + r4Done;

  const w1Done = WRITING_EXAM_SET.part1.prompts.filter((p) => countWords(a.writingP1[p.id] || '') > 0).length;
  const w2Done = countWords(a.writingP2 || '') > 0 ? 1 : 0;
  const w3Done = WRITING_EXAM_SET.part3.prompts.filter((p) => countWords(a.writingP3[p.id] || '') > 0).length;
  const w4Done = (countWords(a.writingP4Informal || '') > 0 ? 1 : 0) + (countWords(a.writingP4Formal || '') > 0 ? 1 : 0);
  const writingDone = w1Done + w2Done + w3Done + w4Done;

  const coreEl = document.getElementById('coreProgressBadge');
  const readEl = document.getElementById('readingProgressBadge');
  const writeEl = document.getElementById('writingProgressBadge');
  if (coreEl) coreEl.textContent = `${coreDone}/50`;
  if (readEl) readEl.textContent = `${readingDone}/29`;
  if (writeEl) writeEl.textContent = `${writingDone}/11`;
}

// -------------------------------------------------------------
// RENDERERS FOR CORE, READING, WRITING
// -------------------------------------------------------------
function renderCoreSection() {
  const gramContainer = document.getElementById('examGrammarContainer');
  const vocabContainer = document.getElementById('examVocabContainer');
  if (!gramContainer || !vocabContainer) return;

  gramContainer.innerHTML = CORE_QUESTIONS.map((q, idx) => {
    const selected = examState.answers.grammar[q.id];
    return `
      <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 sm:p-5 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">Grammar Q${idx + 1} of 25</span>
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">${escapeHtml(q.topic)}</span>
        </div>
        <p class="text-sm font-semibold text-slate-900 dark:text-slate-100">${escapeHtml(q.prompt)}</p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          ${q.options.map((opt, optIdx) => {
            const checked = selected === optIdx;
            return `
              <label class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border ${checked ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'} text-xs sm:text-sm font-medium cursor-pointer transition-colors">
                <input type="radio" name="gram_${escapeHtml(q.id)}" value="${optIdx}" data-section="grammar" data-qid="${escapeHtml(q.id)}" ${checked ? 'checked' : ''} class="text-indigo-600 focus:ring-indigo-500">
                <span>${escapeHtml(opt)}</span>
              </label>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }).join('');

  const groupedSubtypes = ['Word Matching', 'Word Definitions', 'Word Usage', 'Collocations & Pairs'];
  let runningIdx = 0;
  vocabContainer.innerHTML = groupedSubtypes.map((subtype) => {
    const items = VOCAB_QUESTIONS.filter((v) => v.subtype === subtype);
    return `
      <div class="space-y-3 pt-2">
        <h3 class="text-sm font-black uppercase tracking-wider text-purple-700 dark:text-purple-400">${escapeHtml(subtype)}</h3>
        ${items.map((q) => {
          runningIdx += 1;
          const selected = examState.answers.vocab[q.id];
          return `
            <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 sm:p-5 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-extrabold text-purple-600 dark:text-purple-400">Vocabulary Q${runningIdx} of 25</span>
                <span class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(q.subtype)}</span>
              </div>
              <p class="text-sm font-semibold text-slate-900 dark:text-slate-100">${escapeHtml(q.prompt)}</p>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                ${q.options.map((opt, optIdx) => {
                  const checked = selected === optIdx;
                  return `
                    <label class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border ${checked ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/60 text-purple-900 dark:text-purple-200' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'} text-xs sm:text-sm font-medium cursor-pointer transition-colors">
                      <input type="radio" name="vocab_${escapeHtml(q.id)}" value="${optIdx}" data-section="vocab" data-qid="${escapeHtml(q.id)}" ${checked ? 'checked' : ''} class="text-purple-600 focus:ring-purple-500">
                      <span>${escapeHtml(opt)}</span>
                    </label>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }).join('');
}

function renderReadingPart2TaskHTML(task) {
  const orderIds = examState.answers.readingP2[task.id] || task.sentences.map((s) => s.id);
  const sentenceMap = Object.fromEntries(task.sentences.map((s) => [s.id, s]));

  return `
    <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 space-y-3" data-cohesion-task="${escapeHtml(task.id)}">
      <h3 class="text-sm font-black text-slate-900 dark:text-white">${escapeHtml(task.title)}</h3>
      <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm font-semibold text-emerald-950 dark:text-emerald-200">
        <span class="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block mb-0.5">Fixed Sentence 1</span>
        ${escapeHtml(task.fixedFirstSentence)}
      </div>
      <p class="text-[11px] text-slate-500 dark:text-slate-400">Reorder sentences 2–6 using Move Up / Move Down buttons, keyboard ArrowUp / ArrowDown when focused, or drag-and-drop.</p>
      <ol class="space-y-2 cohesion-list" data-task-id="${escapeHtml(task.id)}">
        ${orderIds.map((sid, idx) => {
          const item = sentenceMap[sid];
          if (!item) return '';
          return `
            <li draggable="true" tabindex="0" data-task-id="${escapeHtml(task.id)}" data-sentence-id="${escapeHtml(sid)}" data-index="${idx}"
              class="cohesion-item flex items-start justify-between gap-3 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xs cursor-grab focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <div class="flex items-start gap-3">
                <span class="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-black flex items-center justify-center shrink-0 mt-0.5">${idx + 2}</span>
                <span class="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">${escapeHtml(item.text)}</span>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" data-move="up" data-task-id="${escapeHtml(task.id)}" data-index="${idx}" ${idx === 0 ? 'disabled' : ''}
                  aria-label="Move sentence ${idx + 2} up"
                  class="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer">↑</button>
                <button type="button" data-move="down" data-task-id="${escapeHtml(task.id)}" data-index="${idx}" ${idx === orderIds.length - 1 ? 'disabled' : ''}
                  aria-label="Move sentence ${idx + 2} down"
                  class="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer">↓</button>
              </div>
            </li>
          `;
        }).join('')}
      </ol>
    </div>
  `;
}

function renderReadingSection() {
  const container = document.getElementById('examReadingContainer');
  if (!container) return;

  const p1 = READING_EXAM_SET.part1;
  const p2 = READING_EXAM_SET.part2;
  const p3 = READING_EXAM_SET.part3;
  const p4 = READING_EXAM_SET.part4;

  container.innerHTML = `
    <!-- Reading Part 1 -->
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
      <div>
        <h2 class="text-xl font-black text-slate-900 dark:text-white">${escapeHtml(p1.title)}</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(p1.instructions)}</p>
      </div>
      <div class="space-y-4">
        ${p1.questions.map((q, idx) => {
          const selected = examState.answers.readingP1[q.id];
          return `
            <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 space-y-2.5">
              <p class="text-sm font-semibold text-slate-900 dark:text-slate-100">${idx + 1}. ${escapeHtml(q.prompt)}</p>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                ${q.options.map((opt, optIdx) => `
                  <label class="flex items-center gap-2 px-3 py-2 rounded-xl border ${selected === optIdx ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'} text-xs sm:text-sm font-medium cursor-pointer">
                    <input type="radio" name="rp1_${escapeHtml(q.id)}" value="${optIdx}" data-section="readingP1" data-qid="${escapeHtml(q.id)}" ${selected === optIdx ? 'checked' : ''} class="text-emerald-600">
                    <span>${escapeHtml(opt)}</span>
                  </label>
                `).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <!-- Reading Part 2 -->
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div>
        <h2 class="text-xl font-black text-slate-900 dark:text-white">${escapeHtml(p2.title)}</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(p2.instructions)}</p>
      </div>
      <div id="readingPart2Wrapper" class="space-y-5">
        ${p2.tasks.map((task) => renderReadingPart2TaskHTML(task)).join('')}
      </div>
    </div>

    <!-- Reading Part 3 -->
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div>
        <h2 class="text-xl font-black text-slate-900 dark:text-white">${escapeHtml(p3.title)}</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(p3.instructions)}</p>
        <p class="text-xs font-bold text-indigo-600 dark:text-indigo-400 mt-1">${escapeHtml(p3.topic)}</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${p3.people.map((person) => `
          <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2">
            <h3 class="text-sm font-black text-indigo-700 dark:text-indigo-300">${escapeHtml(person.name)}</h3>
            <p class="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">${escapeHtml(person.text)}</p>
          </div>
        `).join('')}
      </div>
      <div class="space-y-3 pt-2">
        <h3 class="text-sm font-black text-slate-900 dark:text-white">Match All 7 Statements</h3>
        ${p3.statements.map((st, idx) => {
          const val = examState.answers.readingP3[st.id] || '';
          return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60">
              <span class="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">${idx + 1}. ${escapeHtml(st.statement)}</span>
              <select data-section="readingP3" data-qid="${escapeHtml(st.id)}" aria-label="Select speaker for statement ${idx + 1}"
                class="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 shrink-0">
                <option value="">-- Choose Person --</option>
                ${['A', 'B', 'C', 'D'].map((letter) => `<option value="${letter}" ${val === letter ? 'selected' : ''}>Person ${letter}</option>`).join('')}
              </select>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <!-- Reading Part 4 -->
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div>
        <h2 class="text-xl font-black text-slate-900 dark:text-white">${escapeHtml(p4.title)}</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(p4.instructions)}</p>
      </div>

      <div class="rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 space-y-2">
        <h3 class="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">Available Headings (8 Headings — 1 Is Unused)</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-800 dark:text-slate-200">
          ${p4.headings.map((h) => `<div><strong>${escapeHtml(h.id)}:</strong> ${escapeHtml(h.text)}</div>`).join('')}
        </div>
      </div>

      <div class="space-y-4">
        <h3 class="text-lg font-black text-slate-900 dark:text-white">${escapeHtml(p4.passageTitle)}</h3>
        ${p4.paragraphs.map((para) => {
          const val = examState.answers.readingP4[para.num] || '';
          return `
            <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 sm:p-5 space-y-3">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/70 dark:border-slate-800 pb-2.5">
                <span class="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">Paragraph ${para.num}</span>
                <select data-section="readingP4" data-qid="${para.num}" aria-label="Select heading for Paragraph ${para.num}"
                  class="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <option value="">-- Choose Heading (H1–H8) --</option>
                  ${p4.headings.map((h) => `<option value="${escapeHtml(h.id)}" ${val === h.id ? 'selected' : ''}>${escapeHtml(h.id)}: ${escapeHtml(h.text)}</option>`).join('')}
                </select>
              </div>
              <p class="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">${escapeHtml(para.text)}</p>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function getWordBadgeHTML(words, min, max) {
  if (words === 0) return `<span class="text-[11px] font-bold text-slate-400">0 words</span>`;
  if (min !== null && words < min) return `<span class="text-[11px] font-bold text-amber-600 dark:text-amber-400">${words} words (Min ${min})</span>`;
  if (max !== null && words > max) return `<span class="text-[11px] font-bold text-red-600 dark:text-red-400">${words} words (Max ${max})</span>`;
  return `<span class="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">${words} words (Within target)</span>`;
}

function renderWritingSection() {
  const container = document.getElementById('examWritingContainer');
  if (!container) return;

  const w1 = WRITING_EXAM_SET.part1;
  const w2 = WRITING_EXAM_SET.part2;
  const w3 = WRITING_EXAM_SET.part3;
  const w4 = WRITING_EXAM_SET.part4;

  container.innerHTML = `
    <!-- Writing Part 1 -->
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
      <div>
        <h2 class="text-xl font-black text-slate-900 dark:text-white">${escapeHtml(w1.title)}</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(w1.instructions)}</p>
      </div>
      <div class="space-y-3">
        ${w1.prompts.map((p, idx) => {
          const val = examState.answers.writingP1[p.id] || '';
          const wc = countWords(val);
          return `
            <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <label for="w1_${escapeHtml(p.id)}" class="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">${idx + 1}. ${escapeHtml(p.prompt)}</label>
                <span id="wc_w1_${escapeHtml(p.id)}">${getWordBadgeHTML(wc, 1, 5)}</span>
              </div>
              <input id="w1_${escapeHtml(p.id)}" type="text" value="${escapeHtml(val)}" data-writing-field="p1" data-qid="${escapeHtml(p.id)}"
                placeholder="1–5 words..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100">
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <!-- Writing Part 2 -->
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-xl font-black text-slate-900 dark:text-white">${escapeHtml(w2.title)}</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(w2.instructions)}</p>
        </div>
        <span id="wc_w2">${getWordBadgeHTML(countWords(examState.answers.writingP2), w2.minWords, w2.maxWords)}</span>
      </div>
      <p class="text-sm font-semibold text-slate-800 dark:text-slate-200">${escapeHtml(w2.prompt)}</p>
      <textarea rows="3" data-writing-field="p2" placeholder="Write 20–30 words..."
        class="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100">${escapeHtml(examState.answers.writingP2)}</textarea>
    </div>

    <!-- Writing Part 3 -->
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
      <div>
        <h2 class="text-xl font-black text-slate-900 dark:text-white">${escapeHtml(w3.title)}</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(w3.instructions)}</p>
      </div>
      <div class="space-y-4">
        ${w3.prompts.map((p, idx) => {
          const val = examState.answers.writingP3[p.id] || '';
          return `
            <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-black text-indigo-600 dark:text-indigo-400">Question ${idx + 1} • ${escapeHtml(p.speaker)}</span>
                <span id="wc_w3_${escapeHtml(p.id)}">${getWordBadgeHTML(countWords(val), w3.minWords, w3.maxWords)}</span>
              </div>
              <p class="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">${escapeHtml(p.prompt)}</p>
              <textarea rows="3" data-writing-field="p3" data-qid="${escapeHtml(p.id)}" placeholder="Write 30–40 words..."
                class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100">${escapeHtml(val)}</textarea>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <!-- Writing Part 4 -->
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div>
        <h2 class="text-xl font-black text-slate-900 dark:text-white">${escapeHtml(w4.title)}</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(w4.instructions)}</p>
      </div>

      <div class="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-xs sm:text-sm text-amber-950 dark:text-amber-200 leading-relaxed">
        ${escapeHtml(w4.announcement)}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-black text-indigo-600 dark:text-indigo-400">${escapeHtml(w4.informalTask.label)}</span>
            <span id="wc_w4_inf">${getWordBadgeHTML(countWords(examState.answers.writingP4Informal), w4.informalTask.minWords, w4.informalTask.maxWords)}</span>
          </div>
          <div class="text-[11px] font-bold text-slate-500 dark:text-slate-400">${escapeHtml(w4.informalTask.audience)}</div>
          <p class="text-xs text-slate-700 dark:text-slate-300">${escapeHtml(w4.informalTask.prompt)}</p>
          <textarea rows="6" data-writing-field="p4_informal" placeholder="Write informal email (40–50 words)..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100">${escapeHtml(examState.answers.writingP4Informal)}</textarea>
        </div>

        <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-black text-purple-600 dark:text-purple-400">${escapeHtml(w4.formalTask.label)}</span>
            <span id="wc_w4_for">${getWordBadgeHTML(countWords(examState.answers.writingP4Formal), w4.formalTask.minWords, w4.formalTask.maxWords)}</span>
          </div>
          <div class="text-[11px] font-bold text-slate-500 dark:text-slate-400">${escapeHtml(w4.formalTask.audience)}</div>
          <p class="text-xs text-slate-700 dark:text-slate-300">${escapeHtml(w4.formalTask.prompt)}</p>
          <textarea rows="9" data-writing-field="p4_formal" placeholder="Write formal email (120–150 words)..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100">${escapeHtml(examState.answers.writingP4Formal)}</textarea>
        </div>
      </div>
    </div>
  `;
}

// -------------------------------------------------------------
// COHESION REORDERING (ACCESSIBLE + DRAG-AND-DROP)
// -------------------------------------------------------------
function moveCohesionSentence(taskId, fromIdx, toIdx) {
  const arr = examState.answers.readingP2[taskId];
  if (!Array.isArray(arr)) return;
  if (fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length || fromIdx === toIdx) return;

  const [moved] = arr.splice(fromIdx, 1);
  arr.splice(toIdx, 0, moved);
  persistExamState();

  const wrapper = document.getElementById('readingPart2Wrapper');
  if (wrapper) {
    wrapper.innerHTML = READING_EXAM_SET.part2.tasks.map((t) => renderReadingPart2TaskHTML(t)).join('');
    announceToScreenReader(`Moved sentence to position ${toIdx + 2}`);
  }
}

let draggedTaskId = null;
let draggedIndex = null;

function bindActiveWorkspaceEvents() {
  activeView.addEventListener('change', (e) => {
    if (!examState) return;
    const target = e.target;
    const section = target.getAttribute('data-section');
    const qid = target.getAttribute('data-qid');
    if (!section || !qid) return;

    if (section === 'grammar') {
      examState.answers.grammar[qid] = parseInt(target.value, 10);
      renderCoreSection();
    } else if (section === 'vocab') {
      examState.answers.vocab[qid] = parseInt(target.value, 10);
      renderCoreSection();
    } else if (section === 'readingP1') {
      examState.answers.readingP1[qid] = parseInt(target.value, 10);
      renderReadingSection();
    } else if (section === 'readingP3') {
      examState.answers.readingP3[qid] = target.value;
    } else if (section === 'readingP4') {
      examState.answers.readingP4[qid] = target.value;
    }
    persistExamState();
    updateProgressBadges();
  });

  activeView.addEventListener('input', (e) => {
    if (!examState) return;
    const target = e.target;
    const wField = target.getAttribute('data-writing-field');
    if (!wField) return;
    const qid = target.getAttribute('data-qid');
    const val = target.value;

    if (wField === 'p1' && qid) {
      examState.answers.writingP1[qid] = val;
      const el = document.getElementById(`wc_w1_${qid}`);
      if (el) el.innerHTML = getWordBadgeHTML(countWords(val), 1, 5);
    } else if (wField === 'p2') {
      examState.answers.writingP2 = val;
      const el = document.getElementById('wc_w2');
      if (el) el.innerHTML = getWordBadgeHTML(countWords(val), 20, 30);
    } else if (wField === 'p3' && qid) {
      examState.answers.writingP3[qid] = val;
      const el = document.getElementById(`wc_w3_${qid}`);
      if (el) el.innerHTML = getWordBadgeHTML(countWords(val), 30, 40);
    } else if (wField === 'p4_informal') {
      examState.answers.writingP4Informal = val;
      const el = document.getElementById('wc_w4_inf');
      if (el) el.innerHTML = getWordBadgeHTML(countWords(val), 40, 50);
    } else if (wField === 'p4_formal') {
      examState.answers.writingP4Formal = val;
      const el = document.getElementById('wc_w4_for');
      if (el) el.innerHTML = getWordBadgeHTML(countWords(val), 120, 150);
    }

    persistExamState();
    updateProgressBadges();
  });

  // Up/Down button click handling for Reading Part 2
  activeView.addEventListener('click', (e) => {
    const moveBtn = e.target.closest('button[data-move]');
    if (moveBtn) {
      const taskId = moveBtn.getAttribute('data-task-id');
      const idx = parseInt(moveBtn.getAttribute('data-index'), 10);
      const dir = moveBtn.getAttribute('data-move');
      moveCohesionSentence(taskId, idx, dir === 'up' ? idx - 1 : idx + 1);
      return;
    }

    const tabBtn = e.target.closest('button[data-component-tab]');
    if (tabBtn) {
      switchComponent(tabBtn.getAttribute('data-component-tab'));
      return;
    }

    const nextBtn = e.target.closest('button[data-next-component]');
    if (nextBtn) {
      switchComponent(nextBtn.getAttribute('data-next-component'));
    }
  });

  // Keyboard ArrowUp / ArrowDown support on cohesion list items
  activeView.addEventListener('keydown', (e) => {
    const li = e.target.closest('.cohesion-item');
    if (!li) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const taskId = li.getAttribute('data-task-id');
      const idx = parseInt(li.getAttribute('data-index'), 10);
      const nextIdx = e.key === 'ArrowUp' ? idx - 1 : idx + 1;
      moveCohesionSentence(taskId, idx, nextIdx);
      setTimeout(() => {
        const refocused = document.querySelector(`.cohesion-item[data-task-id="${taskId}"][data-index="${nextIdx}"]`);
        if (refocused) refocused.focus();
      }, 20);
    }
  });

  // Drag & Drop support on cohesion items
  activeView.addEventListener('dragstart', (e) => {
    const li = e.target.closest('.cohesion-item');
    if (!li) return;
    draggedTaskId = li.getAttribute('data-task-id');
    draggedIndex = parseInt(li.getAttribute('data-index'), 10);
    li.classList.add('opacity-50');
  });

  activeView.addEventListener('dragover', (e) => {
    const li = e.target.closest('.cohesion-item');
    if (li && li.getAttribute('data-task-id') === draggedTaskId) {
      e.preventDefault();
    }
  });

  activeView.addEventListener('drop', (e) => {
    const li = e.target.closest('.cohesion-item');
    if (!li || draggedTaskId === null) return;
    e.preventDefault();
    const targetTaskId = li.getAttribute('data-task-id');
    const targetIdx = parseInt(li.getAttribute('data-index'), 10);
    if (targetTaskId === draggedTaskId && targetIdx !== draggedIndex) {
      moveCohesionSentence(draggedTaskId, draggedIndex, targetIdx);
    }
    draggedTaskId = null;
    draggedIndex = null;
  });

  activeView.addEventListener('dragend', () => {
    draggedTaskId = null;
    draggedIndex = null;
  });
}

// -------------------------------------------------------------
// SCORING & SUBMISSION (NO FABRICATED SCORES)
// -------------------------------------------------------------
function gradeObjectiveComponents(state) {
  const topicStats = {};
  const addTopicStat = (topic, isCorrect) => {
    if (!topicStats[topic]) topicStats[topic] = { correct: 0, total: 0 };
    topicStats[topic].total += 1;
    if (isCorrect) topicStats[topic].correct += 1;
  };

  // Core Grammar (25)
  let gramCorrect = 0;
  const gramReview = CORE_QUESTIONS.map((q, idx) => {
    const sel = state.answers.grammar[q.id];
    const ok = sel === q.correctIndex;
    if (ok) gramCorrect += 1;
    else {
      recordMistake({
        section: 'Core Grammar',
        topic: q.topic,
        question: q.prompt,
        options: q.options,
        selectedAnswer: sel !== undefined ? q.options[sel] : '(Unanswered)',
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        source: 'exam-engine'
      });
    }
    addTopicStat(q.topic, ok);
    return { num: idx + 1, q, sel, ok };
  });

  // Core Vocabulary (25)
  let vocabCorrect = 0;
  const vocabReview = VOCAB_QUESTIONS.map((q, idx) => {
    const sel = state.answers.vocab[q.id];
    const ok = sel === q.correctIndex;
    if (ok) vocabCorrect += 1;
    else {
      recordMistake({
        section: 'Core Vocabulary',
        topic: q.subtype,
        question: q.prompt,
        options: q.options,
        selectedAnswer: sel !== undefined ? q.options[sel] : '(Unanswered)',
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        source: 'exam-engine'
      });
    }
    addTopicStat(`Vocabulary: ${q.subtype}`, ok);
    return { num: idx + 1, q, sel, ok };
  });

  // Reading Part 1 (5)
  let r1Correct = 0;
  READING_EXAM_SET.part1.questions.forEach((q) => {
    const sel = state.answers.readingP1[q.id];
    const ok = sel === q.correctIndex;
    if (ok) r1Correct += 1;
    else {
      recordMistake({
        section: 'Reading Part 1',
        topic: 'Sentence Comprehension',
        question: q.prompt,
        options: q.options,
        selectedAnswer: sel !== undefined ? q.options[sel] : '(Unanswered)',
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        source: 'exam-engine'
      });
    }
    addTopicStat('Reading: Sentence Comprehension', ok);
  });

  // Reading Part 2 (2 tasks x 5 movable sentences = 10 positions)
  let r2Correct = 0;
  READING_EXAM_SET.part2.tasks.forEach((task) => {
    const order = state.answers.readingP2[task.id] || [];
    const byId = Object.fromEntries(task.sentences.map((s) => [s.id, s]));
    order.forEach((sid, idx) => {
      const ok = byId[sid] && byId[sid].correctPosition === idx;
      if (ok) r2Correct += 1;
      addTopicStat('Reading: Text Cohesion', ok);
    });
  });

  // Reading Part 3 (7 statements)
  let r3Correct = 0;
  READING_EXAM_SET.part3.statements.forEach((st) => {
    const ok = state.answers.readingP3[st.id] === st.correctPerson;
    if (ok) r3Correct += 1;
    addTopicStat('Reading: Opinion Matching', ok);
  });

  // Reading Part 4 (7 paragraphs)
  let r4Correct = 0;
  READING_EXAM_SET.part4.paragraphs.forEach((para) => {
    const ok = state.answers.readingP4[para.num] === para.correctHeadingId;
    if (ok) r4Correct += 1;
    addTopicStat('Reading: Heading Match', ok);
  });

  const coreTotal = 50;
  const coreCorrect = gramCorrect + vocabCorrect;
  const readingTotal = 5 + 10 + 7 + 7; // 29 scored reading positions
  const readingCorrect = r1Correct + r2Correct + r3Correct + r4Correct;
  const readingScaled50 = Math.round((readingCorrect / readingTotal) * 50);

  return {
    gramCorrect,
    vocabCorrect,
    coreCorrect,
    coreTotal,
    corePct: Math.round((coreCorrect / coreTotal) * 100),
    r1Correct,
    r2Correct,
    r3Correct,
    r4Correct,
    readingCorrect,
    readingTotal,
    readingScaled50,
    readingPct: Math.round((readingCorrect / readingTotal) * 100),
    topicStats,
    gramReview,
    vocabReview
  };
}

async function evaluateWritingOptional(state) {
  const w4InfWc = countWords(state.answers.writingP4Informal);
  const w4ForWc = countWords(state.answers.writingP4Formal);
  const w2Wc = countWords(state.answers.writingP2);
  const hasAnyWriting =
    w2Wc > 0 ||
    w4InfWc > 0 ||
    w4ForWc > 0 ||
    Object.values(state.answers.writingP1).some((v) => countWords(v) > 0) ||
    Object.values(state.answers.writingP3).some((v) => countWords(v) > 0);

  if (!hasAnyWriting) {
    return { status: 'empty', message: 'No writing responses were submitted.' };
  }

  const sysPrompt = `You are an ICAP ECS Writing Evaluator assessing a candidate's 4-part Writing mock submission (Practice Estimate only).
Evaluate Parts 1-4 strictly against word targets, task achievement, register shift (informal 40-50w vs formal 120-150w), lexical range, and grammatical accuracy.
Return strictly JSON:
{
  "scaledWritingScore50": <integer 0-50>,
  "percentEstimate": <integer 0-100>,
  "partFeedback": {
    "part1": "Feedback on word-level replies",
    "part2": "Feedback on 20-30w short text",
    "part3": "Feedback on 3x 30-40w responses",
    "part4Informal": "Tone & word-count feedback on informal email",
    "part4Formal": "Register, structure & clarity feedback on formal email"
  },
  "strengths": ["..."],
  "priorities": ["..."]
}`;

  const userPrompt = JSON.stringify({
    part1: state.answers.writingP1,
    part2: { response: state.answers.writingP2, wordCount: w2Wc, target: '20-30 words' },
    part3: state.answers.writingP3,
    part4: {
      informal: { response: state.answers.writingP4Informal, wordCount: w4InfWc, target: '40-50 words' },
      formal: { response: state.answers.writingP4Formal, wordCount: w4ForWc, target: '120-150 words' }
    }
  });

  try {
    // Pass fallbackData = null so API unavailability is NEVER masked by a fabricated score
    const aiRes = await callGeminiAPI(sysPrompt, userPrompt, null, { temperature: 0.25 });
    const raw50 = Number(aiRes?.scaledWritingScore50);
    if (!Number.isFinite(raw50)) {
      return { status: 'unavailable', message: 'AI response did not include a valid writing rubric score.' };
    }
    const clamped50 = Math.max(0, Math.min(50, Math.round(raw50)));
    return {
      status: 'evaluated',
      scaledWritingScore50: clamped50,
      percentEstimate: Math.round((clamped50 / 50) * 100),
      data: aiRes
    };
  } catch (err) {
    return {
      status: 'unavailable',
      message: err?.message || 'AI evaluation is unavailable right now.'
    };
  }
}

async function finalizeExamSubmission(isAutoExpired = false) {
  if (!examState || examState.submitted || isSubmitting) return;
  isSubmitting = true;

  const submitBtn = document.getElementById('submitExamBtn');
  const bottomBtn = document.getElementById('submitExamBottomBtn');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Grading...'; }
  if (bottomBtn) { bottomBtn.disabled = true; bottomBtn.textContent = 'Grading...'; }

  if (timerIntervalId) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }

  const elapsedSeconds = Math.min(
    TOTAL_EXAM_SECONDS,
    Math.max(1, Math.round((Date.now() - examState.startedAtMs) / 1000))
  );

  examState.submitted = true;
  localStorage.removeItem(ACTIVE_EXAM_KEY);

  const objResults = gradeObjectiveComponents(examState);
  const writingResult = await evaluateWritingOptional(examState);

  const objectivePct = Math.round(((objResults.coreCorrect + objResults.readingCorrect) / (objResults.coreTotal + objResults.readingTotal)) * 100);
  const recordedPct = writingResult.status === 'evaluated'
    ? Math.round((objResults.corePct + objResults.readingPct + writingResult.percentEstimate) / 3)
    : objectivePct;

  recordActivity({
    kind: 'assessment',
    type: 'Exam',
    section: writingResult.status === 'evaluated'
      ? 'Full 110-Min ICAP ECS Mock (Core + Reading + Writing)'
      : 'ICAP ECS Mock (Objective Core + Reading Scored)',
    score: recordedPct,
    questionsAttempted: objResults.coreTotal + objResults.readingTotal + (writingResult.status === 'evaluated' ? 11 : 0),
    correctCount: objResults.coreCorrect + objResults.readingCorrect,
    durationSeconds: elapsedSeconds,
    topicStats: objResults.topicStats,
    metadata: {
      examId: examState.examId,
      autoExpired: isAutoExpired,
      writingStatus: writingResult.status,
      readingScaled50: objResults.readingScaled50,
      writingScaled50: writingResult.status === 'evaluated' ? writingResult.scaledWritingScore50 : null
    }
  });

  renderResultsView(objResults, writingResult, elapsedSeconds);
  isSubmitting = false;
}

function renderResultsView(obj, writing, elapsedSeconds) {
  activeView.classList.add('hidden');
  instructionView.classList.add('hidden');
  resultsView.classList.remove('hidden');

  const minsTaken = Math.max(1, Math.round(elapsedSeconds / 60));
  const readingThresholdMet = obj.readingScaled50 >= 38;
  const writingThresholdMet = writing.status === 'evaluated' ? writing.scaledWritingScore50 >= 40 : null;

  resultsView.innerHTML = `
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-8 space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
        <div>
          <span class="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Practice Estimate Only — Not an Official ICAP Result</span>
          <h1 class="font-display text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">Mock Exam Diagnostic Summary</h1>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Completed in ${minsTaken} minute${minsTaken === 1 ? '' : 's'} • Incorrect Core &amp; Reading items added to your Mistake Notebook.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <a href="/practice-centre.html#mistakes" class="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold">Open Mistake Notebook</a>
          <button type="button" id="retakeExamBtn" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">Start New Mock</button>
        </div>
      </div>

      <!-- 3 Component Cards -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 space-y-2">
          <div class="text-xs font-black uppercase text-indigo-600 dark:text-indigo-400">A. Core (Grammar + Vocab)</div>
          <div class="text-3xl font-black text-slate-900 dark:text-white">${obj.coreCorrect} / 50 <span class="text-sm font-bold text-slate-500">(${obj.corePct}%)</span></div>
          <p class="text-xs text-slate-600 dark:text-slate-400">Grammar: ${obj.gramCorrect}/25 • Vocabulary: ${obj.vocabCorrect}/25</p>
        </div>

        <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 space-y-2">
          <div class="text-xs font-black uppercase text-emerald-600 dark:text-emerald-400">B. Reading (Practice Estimate)</div>
          <div class="text-3xl font-black text-slate-900 dark:text-white">${obj.readingScaled50} / 50 <span class="text-sm font-bold text-slate-500">(${obj.readingCorrect}/${obj.readingTotal} items)</span></div>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            P1: ${obj.r1Correct}/5 • P2: ${obj.r2Correct}/10 • P3: ${obj.r3Correct}/7 • P4: ${obj.r4Correct}/7
            <br><span class="font-semibold ${readingThresholdMet ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}">Practice Benchmark vs ICAP Reading B2 (38/50): ${readingThresholdMet ? 'At/Above 38' : 'Below 38'}</span>
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 space-y-2">
          <div class="text-xs font-black uppercase text-purple-600 dark:text-purple-400">C. Writing (Practice Estimate)</div>
          ${writing.status === 'evaluated' ? `
            <div class="text-3xl font-black text-slate-900 dark:text-white">${writing.scaledWritingScore50} / 50 <span class="text-sm font-bold text-slate-500">(${writing.percentEstimate}%)</span></div>
            <p class="text-xs ${writingThresholdMet ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'} font-semibold">
              Practice Benchmark vs ICAP Writing B2 (40/50): ${writingThresholdMet ? 'At/Above 40' : 'Below 40'}
            </p>
          ` : `
            <div class="text-lg font-black text-amber-700 dark:text-amber-400">AI Evaluation Unavailable</div>
            <p class="text-xs text-slate-600 dark:text-slate-400">${escapeHtml(writing.message)} No numeric Writing score was fabricated. Use the self-review checklist below or add a Gemini key in Settings.</p>
          `}
        </div>
      </div>

      <!-- ICAP Score Rule Note -->
      <div class="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
        <strong>ICAP Official Score-Calculation Reference:</strong> Official ICAP ECS pass decisions use Aptis CEFR grading where Reading B2 = 38 and Writing B2 = 40 (with ICAP's conditional rule allowing one B2 + one B1 when the combined average meets the official threshold). Engi displays Practice Estimates only for self-diagnosis.
      </div>

      <!-- Writing Feedback or Honest Self-Review Checklist -->
      ${writing.status === 'evaluated' && writing.data ? `
        <div class="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 class="text-lg font-black text-slate-900 dark:text-white">AI Writing Feedback (Parts 1–4)</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700 dark:text-slate-300">
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"><strong>Part 1:</strong> ${escapeHtml(writing.data.partFeedback?.part1 || '')}</div>
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"><strong>Part 2:</strong> ${escapeHtml(writing.data.partFeedback?.part2 || '')}</div>
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"><strong>Part 3:</strong> ${escapeHtml(writing.data.partFeedback?.part3 || '')}</div>
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"><strong>Part 4 Informal:</strong> ${escapeHtml(writing.data.partFeedback?.part4Informal || '')}</div>
            <div class="md:col-span-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"><strong>Part 4 Formal:</strong> ${escapeHtml(writing.data.partFeedback?.part4Formal || '')}</div>
          </div>
        </div>
      ` : `
        <div class="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 class="text-lg font-black text-slate-900 dark:text-white">Writing Self-Review Checklist &amp; Model Benchmarks</h2>
          <ul class="text-xs text-slate-700 dark:text-slate-300 list-disc pl-5 space-y-1">
            <li>Part 1: Did all 5 replies use brief word-level answers (1–5 words) rather than full paragraphs?</li>
            <li>Part 2: Did you stay strictly within 20–30 words while answering both parts of the prompt?</li>
            <li>Part 3: Were all 3 forum replies between 30–40 words with clear reasoning?</li>
            <li>Part 4: Did your informal email (40–50w) sound warm/friendly and your formal email (120–150w) maintain objective, respectful register with clear action requests?</li>
          </ul>
          <details class="pt-2">
            <summary class="text-xs font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer">View Part 4 Model Informal &amp; Formal Emails</summary>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3 text-xs">
              <pre class="whitespace-pre-wrap font-sans p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">${escapeHtml(WRITING_EXAM_SET.part4.informalTask.modelAnswer)}</pre>
              <pre class="whitespace-pre-wrap font-sans p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">${escapeHtml(WRITING_EXAM_SET.part4.formalTask.modelAnswer)}</pre>
            </div>
          </details>
        </div>
      `}

      <!-- Question Review Accordion -->
      <details class="rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        <summary class="text-sm font-black text-slate-900 dark:text-white cursor-pointer">Review All 50 Core Answers &amp; Explanations</summary>
        <div class="mt-4 space-y-2.5">
          ${obj.gramReview.map((item) => `
            <div class="p-3 rounded-xl border text-xs ${item.ok ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20' : 'border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20'}">
              <div class="font-bold">Grammar Q${item.num} (${escapeHtml(item.q.topic)}): ${escapeHtml(item.q.prompt)}</div>
              <div class="mt-1">Your answer: <strong>${escapeHtml(item.sel !== undefined ? item.q.options[item.sel] : 'Unanswered')}</strong> • Correct: <strong>${escapeHtml(item.q.options[item.q.correctIndex])}</strong></div>
              <div class="text-slate-600 dark:text-slate-400 mt-0.5">${escapeHtml(item.q.explanation)}</div>
            </div>
          `).join('')}
          ${obj.vocabReview.map((item) => `
            <div class="p-3 rounded-xl border text-xs ${item.ok ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20' : 'border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20'}">
              <div class="font-bold">Vocab Q${item.num} (${escapeHtml(item.q.subtype)}): ${escapeHtml(item.q.prompt)}</div>
              <div class="mt-1">Your answer: <strong>${escapeHtml(item.sel !== undefined ? item.q.options[item.sel] : 'Unanswered')}</strong> • Correct: <strong>${escapeHtml(item.q.options[item.q.correctIndex])}</strong></div>
              <div class="text-slate-600 dark:text-slate-400 mt-0.5">${escapeHtml(item.q.explanation)}</div>
            </div>
          `).join('')}
        </div>
      </details>
    </div>
  `;

  document.getElementById('retakeExamBtn')?.addEventListener('click', () => {
    resultsView.classList.add('hidden');
    instructionView.classList.remove('hidden');
    checkResumeState();
  });
}

function enterActiveExam(state) {
  examState = state;
  instructionView.classList.add('hidden');
  resultsView.classList.add('hidden');
  activeView.classList.remove('hidden');

  renderCoreSection();
  renderReadingSection();
  renderWritingSection();
  updateProgressBadges();
  switchComponent(examState.activeComponent || 'core');
  startTimerLoop();
}

function checkResumeState() {
  const existing = loadSavedSession();
  const banner = document.getElementById('resumeSessionBanner');
  const meta = document.getElementById('resumeSessionMeta');
  if (!banner) return;

  if (existing) {
    const rem = getRemainingSeconds(existing);
    banner.classList.remove('hidden');
    if (meta) {
      meta.textContent = rem > 0
        ? `Remaining time: ${formatHHMMSS(rem)} • Last active component: ${(existing.activeComponent || 'core').toUpperCase()}`
        : 'Time on your previous attempt expired — resume to submit and review your answers.';
    }
  } else {
    banner.classList.add('hidden');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  updateHeaderGreetings();
  bindActiveWorkspaceEvents();
  checkResumeState();

  document.getElementById('startExamBtn')?.addEventListener('click', async () => {
    const existing = loadSavedSession();
    if (existing) {
      const ok = await showConfirmModal({
        title: 'Start New Mock Exam?',
        message: 'Starting a fresh mock exam will replace your saved in-progress attempt.',
        confirmText: 'Start Fresh Exam',
        danger: true
      });
      if (!ok) return;
    }
    const fresh = createInitialState();
    localStorage.setItem(ACTIVE_EXAM_KEY, JSON.stringify(fresh));
    enterActiveExam(fresh);
  });

  document.getElementById('resumeExamBtn')?.addEventListener('click', () => {
    const saved = loadSavedSession();
    if (saved) enterActiveExam(saved);
  });

  document.getElementById('discardExamBtn')?.addEventListener('click', async () => {
    const ok = await showConfirmModal({
      title: 'Discard Saved Exam?',
      message: 'All unanswered/answered items in your saved exam session will be cleared.',
      confirmText: 'Discard Session',
      danger: true
    });
    if (ok) {
      localStorage.removeItem(ACTIVE_EXAM_KEY);
      checkResumeState();
      showToast('Saved exam session discarded.', 'info');
    }
  });

  const handleManualSubmit = async () => {
    const ok = await showConfirmModal({
      title: 'Submit Official Mock Exam?',
      message: 'Once submitted, the timer stops and your Core, Reading, and Writing components will be evaluated.',
      confirmText: 'Submit Exam'
    });
    if (ok) finalizeExamSubmission(false);
  };

  document.getElementById('submitExamBtn')?.addEventListener('click', handleManualSubmit);
  document.getElementById('submitExamBottomBtn')?.addEventListener('click', handleManualSubmit);
});
