/**
 * exam.js
 * 110-Minute ICAP ECS Exam Engine:
 *  - Pre-start instruction screen (timer does NOT start automatically)
 *  - Persistent timestamp-based countdown across reloads with Pause/Resume support
 *  - Balanced non-repeating mock generation (questionSnapshot persisted per session)
 *  - Explicit per-component status & accurate Reading Part 2 completion tracking
 *  - Core (25 Grammar 3-opt + 25 Vocab 4 subtypes)
 *  - Reading (Part 1 5x3-opt, Part 2 2x6-sentence cohesion w/ accessible controls + DnD,
 *             Part 3 4 speakers / 7 statements, Part 4 ~700-750w / 7 paras / 8 headings)
 *  - Writing (Part 1 5 word-level, Part 2 20-30w, Part 3 3x 30-40w, Part 4 informal 40-50w + formal 120-150w)
 *  - Duplicate submission lock, honest AI unavailable handling, Mistake Notebook capture across ALL 6 objective sections
 */

import {
  GRAMMAR_BANK,
  VOCAB_EXAM_BANK,
  READING_SETS,
  WRITING_SETS,
  READING_EXAM_SET,
  WRITING_EXAM_SET,
  buildBalancedMockExam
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
const RECENT_EXAM_QIDS_KEY = 'engi_recent_exam_qids_v1';
const EXAM_SET_CURSOR_KEY = 'engi_exam_set_cursor_v1';
const TOTAL_EXAM_SECONDS = 110 * 60; // 110 minutes

let examState = null;
let timerIntervalId = null;
let isSubmitting = false;

const instructionView = document.getElementById('examInstructionView');
const activeView = document.getElementById('examActiveView');
const resultsView = document.getElementById('examResultsView');

function readRecentQuestionIds() {
  try {
    const raw = localStorage.getItem(RECENT_EXAM_QIDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecentQuestionIds(ids) {
  try {
    const existing = readRecentQuestionIds();
    const combined = [...ids, ...existing.filter((id) => !ids.includes(id))].slice(0, 100);
    localStorage.setItem(RECENT_EXAM_QIDS_KEY, JSON.stringify(combined));
  } catch {
    // ignore storage errors
  }
}

function nextSetCursor() {
  try {
    const current = parseInt(localStorage.getItem(EXAM_SET_CURSOR_KEY) || '0', 10) || 0;
    const next = (current + 1) % READING_SETS.length;
    localStorage.setItem(EXAM_SET_CURSOR_KEY, String(next));
    return current;
  } catch {
    return 0;
  }
}

function getActiveExamPaper(state) {
  const snap = state?.questionSnapshot;
  if (!snap) {
    return {
      grammar: GRAMMAR_BANK.slice(0, 25),
      vocab: VOCAB_EXAM_BANK.slice(0, 25),
      reading: READING_EXAM_SET,
      writing: WRITING_EXAM_SET
    };
  }

  const gramMap = new Map(GRAMMAR_BANK.map((q) => [q.id, q]));
  const vocabMap = new Map(VOCAB_EXAM_BANK.map((q) => [q.id, q]));

  const grammar = Array.isArray(snap.grammarIds)
    ? snap.grammarIds.map((id) => gramMap.get(id)).filter(Boolean)
    : GRAMMAR_BANK.slice(0, 25);
  const vocab = Array.isArray(snap.vocabIds)
    ? snap.vocabIds.map((id) => vocabMap.get(id)).filter(Boolean)
    : VOCAB_EXAM_BANK.slice(0, 25);
  const reading = READING_SETS.find((s) => s.id === snap.readingSetId) || READING_EXAM_SET;
  const writing = WRITING_SETS.find((s) => s.id === snap.writingSetId) || WRITING_EXAM_SET;

  return {
    grammar: grammar.length === 25 ? grammar : GRAMMAR_BANK.slice(0, 25),
    vocab: vocab.length === 25 ? vocab : VOCAB_EXAM_BANK.slice(0, 25),
    reading,
    writing
  };
}

function createInitialState() {
  const cursor = nextSetCursor();
  const recentIds = readRecentQuestionIds();
  const paper = buildBalancedMockExam({ recentQuestionIds: recentIds, preferredSetIndex: cursor });

  const taskA = paper.reading.part2.tasks[0];
  const taskB = paper.reading.part2.tasks[1];
  const orderA = taskA.sentences.map((s) => s.id);
  const orderB = taskB.sentences.map((s) => s.id);

  saveRecentQuestionIds([
    ...paper.grammar.map((q) => q.id),
    ...paper.vocab.map((q) => q.id)
  ]);

  return {
    examId: `exam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    startedAtMs: Date.now(),
    paused: false,
    pausedAtMs: null,
    accumulatedPausedMs: 0,
    durationSeconds: TOTAL_EXAM_SECONDS,
    activeComponent: 'core',
    submitted: false,
    reviewed: false,
    componentStatus: {
      core: 'not_started',
      reading: 'not_started',
      writing: 'not_started'
    },
    questionSnapshot: {
      grammarIds: paper.grammar.map((q) => q.id),
      vocabIds: paper.vocab.map((q) => q.id),
      readingSetId: paper.reading.id || 'read_set_1',
      writingSetId: paper.writing.id || 'write_set_1'
    },
    answers: {
      grammar: {},
      vocab: {},
      readingP1: {},
      readingP2: {
        [taskA.id]: orderA,
        [taskB.id]: orderB
      },
      readingP2Touched: {
        [taskA.id]: false,
        [taskB.id]: false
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
    if (!parsed.answers) return null;
    if (!parsed.answers.readingP2Touched) {
      parsed.answers.readingP2Touched = {};
    }
    if (!parsed.componentStatus) {
      parsed.componentStatus = { core: 'in_progress', reading: 'not_started', writing: 'not_started' };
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
      const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      statusEl.textContent = examState.paused
        ? `Timer paused • Saved (${timeLabel})`
        : `Saved locally (${timeLabel})`;
    }
  } catch {
    // ignore quota errors silently
  }
}

function getElapsedActiveMs(state) {
  if (!state || !state.startedAtMs) return 0;
  const pausedOffset = Number(state.accumulatedPausedMs) || 0;
  const effectiveNow = state.paused && state.pausedAtMs ? state.pausedAtMs : Date.now();
  return Math.max(0, effectiveNow - state.startedAtMs - pausedOffset);
}

function getRemainingSeconds(state) {
  if (!state) return 0;
  const elapsed = Math.floor(getElapsedActiveMs(state) / 1000);
  return Math.max(0, state.durationSeconds - elapsed);
}

function formatHHMMSS(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function syncPauseUI() {
  if (!examState) return;
  const pauseBtn = document.getElementById('pauseExamBtn');
  const pausedBanner = document.getElementById('examPausedBanner');
  const panels = [
    document.getElementById('componentPanelCore'),
    document.getElementById('componentPanelReading'),
    document.getElementById('componentPanelWriting')
  ];

  if (pauseBtn) {
    pauseBtn.textContent = examState.paused ? 'Resume Timer' : 'Pause Timer';
    pauseBtn.setAttribute('aria-pressed', examState.paused ? 'true' : 'false');
  }
  if (pausedBanner) {
    pausedBanner.classList.toggle('hidden', !examState.paused);
  }
  panels.forEach((p) => {
    if (!p) return;
    p.classList.toggle('pointer-events-none', Boolean(examState.paused));
    p.classList.toggle('opacity-50', Boolean(examState.paused));
  });
}

function togglePauseExam() {
  if (!examState || examState.submitted) return;
  if (!examState.paused) {
    examState.paused = true;
    examState.pausedAtMs = Date.now();
    showToast('Exam timer paused. Inputs are locked until you resume.', 'info');
  } else {
    const pausedDuration = examState.pausedAtMs ? Math.max(0, Date.now() - examState.pausedAtMs) : 0;
    examState.accumulatedPausedMs = (Number(examState.accumulatedPausedMs) || 0) + pausedDuration;
    examState.paused = false;
    examState.pausedAtMs = null;
    showToast('Exam timer resumed.', 'success');
  }
  persistExamState();
  syncPauseUI();
}

function startTimerLoop() {
  if (timerIntervalId) clearInterval(timerIntervalId);
  const tick = () => {
    if (!examState || examState.submitted) return;
    const rem = getRemainingSeconds(examState);
    const display = document.getElementById('globalTimerDisplay');
    if (display) {
      display.textContent = examState.paused ? `${formatHHMMSS(rem)} (Paused)` : formatHHMMSS(rem);
      if (rem <= 300) {
        display.classList.remove('text-[#167A68]', 'text-[#172B3A]');
        display.classList.add('text-[#B91C1C]');
      } else {
        display.classList.remove('text-[#B91C1C]');
        display.classList.add('text-[#167A68]');
      }
    }
    if (!examState.paused && rem <= 0) {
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
    btn.classList.toggle('bg-[#167A68]', isTarget);
    btn.classList.toggle('text-white', isTarget);
    btn.classList.toggle('border-[#167A68]', isTarget);
    btn.classList.toggle('bg-white', !isTarget);
    btn.classList.toggle('text-[#172B3A]', !isTarget);
    btn.classList.toggle('border-[#DDE4DF]', !isTarget);
  });

  document.getElementById('componentPanelCore')?.classList.toggle('hidden', comp !== 'core');
  document.getElementById('componentPanelReading')?.classList.toggle('hidden', comp !== 'reading');
  document.getElementById('componentPanelWriting')?.classList.toggle('hidden', comp !== 'writing');

  const pacingEl = document.getElementById('sectionPacingNote');
  if (pacingEl) {
    const paper = getActiveExamPaper(examState);
    if (comp === 'core') pacingEl.textContent = 'Component A: Core — Recommended 25 minutes (25 Grammar + 25 Vocabulary)';
    if (comp === 'reading') pacingEl.textContent = `Component B: Reading (${paper.reading.label || 'Parts 1–4'}) — Recommended 35 minutes`;
    if (comp === 'writing') pacingEl.textContent = `Component C: Writing (${paper.writing.label || 'Parts 1–4'}) — Recommended 50 minutes`;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function computeStatusLabel(done, total) {
  if (done <= 0) return 'not_started';
  if (done >= total) return 'answered';
  return 'in_progress';
}

function updateProgressBadges() {
  if (!examState) return;
  const paper = getActiveExamPaper(examState);
  const a = examState.answers;
  const coreDone = Object.keys(a.grammar).length + Object.keys(a.vocab).length;

  const r1Done = Object.keys(a.readingP1).length;
  const r2Done = paper.reading.part2.tasks.reduce((sum, task) => {
    return sum + (a.readingP2Touched?.[task.id] ? task.sentences.length : 0);
  }, 0);
  const r3Done = Object.keys(a.readingP3).length;
  const r4Done = Object.keys(a.readingP4).length;
  const readingDone = r1Done + r2Done + r3Done + r4Done;

  const w1Done = paper.writing.part1.prompts.filter((p) => countWords(a.writingP1[p.id] || '') > 0).length;
  const w2Done = countWords(a.writingP2 || '') > 0 ? 1 : 0;
  const w3Done = paper.writing.part3.prompts.filter((p) => countWords(a.writingP3[p.id] || '') > 0).length;
  const w4Done = (countWords(a.writingP4Informal || '') > 0 ? 1 : 0) + (countWords(a.writingP4Formal || '') > 0 ? 1 : 0);
  const writingDone = w1Done + w2Done + w3Done + w4Done;

  examState.componentStatus = {
    core: examState.submitted ? 'submitted' : computeStatusLabel(coreDone, 50),
    reading: examState.submitted ? 'submitted' : computeStatusLabel(readingDone, 29),
    writing: examState.submitted ? 'submitted' : computeStatusLabel(writingDone, 11)
  };

  const coreEl = document.getElementById('coreProgressBadge');
  const readEl = document.getElementById('readingProgressBadge');
  const writeEl = document.getElementById('writingProgressBadge');
  if (coreEl) coreEl.textContent = `${coreDone}/50`;
  if (readEl) readEl.textContent = `${readingDone}/29`;
  if (writeEl) writeEl.textContent = `${writingDone}/11`;
}

// -------------------------------------------------------------
// RENDERERS FOR CORE, READING, WRITING (LIGHT ACADEMIC)
// -------------------------------------------------------------
function renderCoreSection() {
  const gramContainer = document.getElementById('examGrammarContainer');
  const vocabContainer = document.getElementById('examVocabContainer');
  if (!gramContainer || !vocabContainer || !examState) return;

  const paper = getActiveExamPaper(examState);

  gramContainer.innerHTML = paper.grammar.map((q, idx) => {
    const selected = examState.answers.grammar[q.id];
    return `
      <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/60 p-4 sm:p-5 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold text-[#167A68] tabular-nums">Grammar Q${idx + 1} of 25</span>
          <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-white border border-[#DDE4DF] text-[#64727D]">${escapeHtml(q.topic)}</span>
        </div>
        <p class="text-sm font-semibold text-[#172B3A] leading-relaxed">${escapeHtml(q.prompt)}</p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          ${q.options.map((opt, optIdx) => {
            const checked = selected === optIdx;
            return `
              <label class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border ${checked ? 'border-[#167A68] bg-[#E8F3F0] text-[#105B50] font-semibold' : 'border-[#DDE4DF] bg-white text-[#172B3A]'} text-xs sm:text-sm cursor-pointer transition-colors">
                <input type="radio" name="gram_${escapeHtml(q.id)}" value="${optIdx}" data-section="grammar" data-qid="${escapeHtml(q.id)}" ${checked ? 'checked' : ''} class="accent-[#167A68]">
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
    const items = paper.vocab.filter((v) => v.subtype === subtype);
    return `
      <div class="space-y-3 pt-2">
        <h3 class="text-xs font-black uppercase tracking-wider text-[#B58A43] border-b border-[#DDE4DF] pb-1.5">${escapeHtml(subtype)}</h3>
        ${items.map((q) => {
          runningIdx += 1;
          const selected = examState.answers.vocab[q.id];
          return `
            <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/60 p-4 sm:p-5 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-extrabold text-[#167A68] tabular-nums">Vocabulary Q${runningIdx} of 25</span>
                <span class="text-[11px] font-semibold text-[#64727D]">${escapeHtml(q.subtype)}</span>
              </div>
              <p class="text-sm font-semibold text-[#172B3A] leading-relaxed">${escapeHtml(q.prompt)}</p>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                ${q.options.map((opt, optIdx) => {
                  const checked = selected === optIdx;
                  return `
                    <label class="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border ${checked ? 'border-[#167A68] bg-[#E8F3F0] text-[#105B50] font-semibold' : 'border-[#DDE4DF] bg-white text-[#172B3A]'} text-xs sm:text-sm cursor-pointer transition-colors">
                      <input type="radio" name="vocab_${escapeHtml(q.id)}" value="${optIdx}" data-section="vocab" data-qid="${escapeHtml(q.id)}" ${checked ? 'checked' : ''} class="accent-[#167A68]">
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
  const isTouched = Boolean(examState.answers.readingP2Touched?.[task.id]);

  return `
    <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/60 p-5 space-y-3" data-cohesion-task="${escapeHtml(task.id)}">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-black text-[#172B3A]">${escapeHtml(task.title)}</h3>
        <div class="flex items-center gap-2">
          <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${isTouched ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]' : 'bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]'}">
            ${isTouched ? 'Sequence Reviewed' : 'Not Reviewed Yet'}
          </span>
          ${!isTouched ? `
            <button type="button" data-confirm-cohesion="${escapeHtml(task.id)}"
              class="px-2.5 py-1 rounded-lg bg-[#167A68] hover:bg-[#105B50] text-white text-[11px] font-bold cursor-pointer">
              Confirm Current Order
            </button>
          ` : ''}
        </div>
      </div>
      <div class="p-3.5 rounded-xl bg-[#E8F3F0] border border-[#167A68]/30 text-xs sm:text-sm font-semibold text-[#105B50]">
        <span class="text-[10px] font-black uppercase tracking-wider text-[#167A68] block mb-0.5">Fixed Sentence 1</span>
        ${escapeHtml(task.fixedFirstSentence)}
      </div>
      <p class="text-[11px] text-[#64727D]">Reorder sentences 2–6 using Move Up / Move Down buttons, keyboard ArrowUp / ArrowDown when focused, or drag-and-drop.</p>
      <ol class="space-y-2 cohesion-list" data-task-id="${escapeHtml(task.id)}">
        ${orderIds.map((sid, idx) => {
          const item = sentenceMap[sid];
          if (!item) return '';
          return `
            <li draggable="true" tabindex="0" data-task-id="${escapeHtml(task.id)}" data-sentence-id="${escapeHtml(sid)}" data-index="${idx}"
              class="cohesion-item flex items-start justify-between gap-3 p-3.5 rounded-xl bg-white border border-[#DDE4DF] cursor-grab focus:outline-none focus:ring-2 focus:ring-[#167A68]">
              <div class="flex items-start gap-3">
                <span class="w-6 h-6 rounded-lg bg-[#EDF1EE] border border-[#DDE4DF] text-[#167A68] text-xs font-black flex items-center justify-center shrink-0 mt-0.5 tabular-nums">${idx + 2}</span>
                <span class="text-xs sm:text-sm text-[#172B3A] leading-relaxed">${escapeHtml(item.text)}</span>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" data-move="up" data-task-id="${escapeHtml(task.id)}" data-index="${idx}" ${idx === 0 ? 'disabled' : ''}
                  aria-label="Move sentence ${idx + 2} up"
                  class="px-2.5 py-1 rounded-lg border border-[#DDE4DF] bg-[#F5F6F2] text-xs font-bold text-[#172B3A] hover:bg-[#EDF1EE] disabled:opacity-40 cursor-pointer">↑</button>
                <button type="button" data-move="down" data-task-id="${escapeHtml(task.id)}" data-index="${idx}" ${idx === orderIds.length - 1 ? 'disabled' : ''}
                  aria-label="Move sentence ${idx + 2} down"
                  class="px-2.5 py-1 rounded-lg border border-[#DDE4DF] bg-[#F5F6F2] text-xs font-bold text-[#172B3A] hover:bg-[#EDF1EE] disabled:opacity-40 cursor-pointer">↓</button>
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
  if (!container || !examState) return;

  const paper = getActiveExamPaper(examState);
  const p1 = paper.reading.part1;
  const p2 = paper.reading.part2;
  const p3 = paper.reading.part3;
  const p4 = paper.reading.part4;

  container.innerHTML = `
    <!-- Reading Part 1 -->
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-4">
      <div>
        <h2 class="text-xl font-black text-[#172B3A]">${escapeHtml(p1.title)}</h2>
        <p class="text-xs text-[#64727D]">${escapeHtml(p1.instructions)}</p>
      </div>
      <div class="space-y-4">
        ${p1.questions.map((q, idx) => {
          const selected = examState.answers.readingP1[q.id];
          return `
            <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/60 p-4 space-y-2.5">
              <p class="text-sm font-semibold text-[#172B3A]">${idx + 1}. ${escapeHtml(q.prompt)}</p>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                ${q.options.map((opt, optIdx) => `
                  <label class="flex items-center gap-2 px-3 py-2 rounded-xl border ${selected === optIdx ? 'border-[#167A68] bg-[#E8F3F0] text-[#105B50] font-semibold' : 'border-[#DDE4DF] bg-white text-[#172B3A]'} text-xs sm:text-sm cursor-pointer">
                    <input type="radio" name="rp1_${escapeHtml(q.id)}" value="${optIdx}" data-section="readingP1" data-qid="${escapeHtml(q.id)}" ${selected === optIdx ? 'checked' : ''} class="accent-[#167A68]">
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
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-5">
      <div>
        <h2 class="text-xl font-black text-[#172B3A]">${escapeHtml(p2.title)}</h2>
        <p class="text-xs text-[#64727D]">${escapeHtml(p2.instructions)}</p>
      </div>
      <div id="readingPart2Wrapper" class="space-y-5">
        ${p2.tasks.map((task) => renderReadingPart2TaskHTML(task)).join('')}
      </div>
    </div>

    <!-- Reading Part 3 -->
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-5">
      <div>
        <h2 class="text-xl font-black text-[#172B3A]">${escapeHtml(p3.title)}</h2>
        <p class="text-xs text-[#64727D]">${escapeHtml(p3.instructions)}</p>
        <p class="text-xs font-bold text-[#167A68] mt-1">${escapeHtml(p3.topic)}</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${p3.people.map((person) => `
          <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/60 p-4 space-y-2">
            <h3 class="text-sm font-black text-[#167A68]">${escapeHtml(person.name)}</h3>
            <p class="text-xs sm:text-sm text-[#172B3A] leading-relaxed">${escapeHtml(person.text)}</p>
          </div>
        `).join('')}
      </div>
      <div class="space-y-3 pt-2">
        <h3 class="text-sm font-black text-[#172B3A]">Match All 7 Statements</h3>
        ${p3.statements.map((st, idx) => {
          const val = examState.answers.readingP3[st.id] || '';
          return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50">
              <span class="text-xs sm:text-sm font-medium text-[#172B3A]">${idx + 1}. ${escapeHtml(st.statement)}</span>
              <select data-section="readingP3" data-qid="${escapeHtml(st.id)}" aria-label="Select speaker for statement ${idx + 1}"
                class="px-3 py-2 rounded-xl border border-[#DDE4DF] bg-white text-xs font-bold text-[#172B3A] shrink-0">
                <option value="">-- Choose Person --</option>
                ${['A', 'B', 'C', 'D'].map((letter) => `<option value="${letter}" ${val === letter ? 'selected' : ''}>Person ${letter}</option>`).join('')}
              </select>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <!-- Reading Part 4 -->
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-5">
      <div>
        <h2 class="text-xl font-black text-[#172B3A]">${escapeHtml(p4.title)}</h2>
        <p class="text-xs text-[#64727D]">${escapeHtml(p4.instructions)}</p>
      </div>

      <div class="rounded-xl border border-[#167A68]/30 bg-[#E8F3F0] p-4 space-y-2">
        <h3 class="text-xs font-black uppercase tracking-wider text-[#167A68]">Available Headings (8 Headings — 1 Is Unused)</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#172B3A]">
          ${p4.headings.map((h) => `<div><strong>${escapeHtml(h.id)}:</strong> ${escapeHtml(h.text)}</div>`).join('')}
        </div>
      </div>

      <div class="space-y-4">
        <h3 class="text-lg font-black text-[#172B3A]">${escapeHtml(p4.passageTitle)}</h3>
        ${p4.paragraphs.map((para) => {
          const val = examState.answers.readingP4[para.num] || '';
          return `
            <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 p-4 sm:p-5 space-y-3">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDE4DF] pb-2.5">
                <span class="text-xs font-black uppercase tracking-wider text-[#172B3A]">Paragraph ${para.num}</span>
                <select data-section="readingP4" data-qid="${para.num}" aria-label="Select heading for Paragraph ${para.num}"
                  class="px-3 py-1.5 rounded-xl border border-[#DDE4DF] bg-white text-xs font-bold text-[#172B3A]">
                  <option value="">-- Choose Heading (H1–H8) --</option>
                  ${p4.headings.map((h) => `<option value="${escapeHtml(h.id)}" ${val === h.id ? 'selected' : ''}>${escapeHtml(h.id)}: ${escapeHtml(h.text)}</option>`).join('')}
                </select>
              </div>
              <p class="text-xs sm:text-sm text-[#172B3A] leading-relaxed">${escapeHtml(para.text)}</p>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function getWordBadgeHTML(words, min, max) {
  if (words === 0) return `<span class="text-[11px] font-bold text-[#64727D] tabular-nums">0 words</span>`;
  if (min !== null && words < min) return `<span class="text-[11px] font-bold text-[#B45309] tabular-nums">${words} words (Min ${min})</span>`;
  if (max !== null && words > max) return `<span class="text-[11px] font-bold text-[#B91C1C] tabular-nums">${words} words (Max ${max})</span>`;
  return `<span class="text-[11px] font-bold text-[#15803D] tabular-nums">${words} words (In range)</span>`;
}

function renderWritingSection() {
  const container = document.getElementById('examWritingContainer');
  if (!container || !examState) return;

  const paper = getActiveExamPaper(examState);
  const w1 = paper.writing.part1;
  const w2 = paper.writing.part2;
  const w3 = paper.writing.part3;
  const w4 = paper.writing.part4;

  container.innerHTML = `
    <!-- Writing Part 1 -->
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-4">
      <div>
        <h2 class="text-xl font-black text-[#172B3A]">${escapeHtml(w1.title)}</h2>
        <p class="text-xs text-[#64727D]">${escapeHtml(w1.instructions)}</p>
      </div>
      <div class="space-y-3">
        ${w1.prompts.map((p, idx) => {
          const val = examState.answers.writingP1[p.id] || '';
          const wc = countWords(val);
          return `
            <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 p-4 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <label for="w1_${escapeHtml(p.id)}" class="text-xs sm:text-sm font-semibold text-[#172B3A]">${idx + 1}. ${escapeHtml(p.prompt)}</label>
                <span id="wc_w1_${escapeHtml(p.id)}">${getWordBadgeHTML(wc, 1, 5)}</span>
              </div>
              <input id="w1_${escapeHtml(p.id)}" type="text" value="${escapeHtml(val)}" data-writing-field="p1" data-qid="${escapeHtml(p.id)}"
                placeholder="1–5 words..." class="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE4DF] bg-white text-sm text-[#172B3A] focus:outline-none focus:border-[#167A68]">
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <!-- Writing Part 2 -->
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-xl font-black text-[#172B3A]">${escapeHtml(w2.title)}</h2>
          <p class="text-xs text-[#64727D]">${escapeHtml(w2.instructions)}</p>
        </div>
        <span id="wc_w2">${getWordBadgeHTML(countWords(examState.answers.writingP2), w2.minWords, w2.maxWords)}</span>
      </div>
      <p class="text-sm font-semibold text-[#172B3A]">${escapeHtml(w2.prompt)}</p>
      <textarea rows="3" data-writing-field="p2" placeholder="Write ${w2.minWords}–${w2.maxWords} words..."
        class="w-full px-4 py-3 rounded-xl border border-[#DDE4DF] bg-[#F5F6F2] text-sm text-[#172B3A] focus:outline-none focus:border-[#167A68]">${escapeHtml(examState.answers.writingP2)}</textarea>
    </div>

    <!-- Writing Part 3 -->
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-4">
      <div>
        <h2 class="text-xl font-black text-[#172B3A]">${escapeHtml(w3.title)}</h2>
        <p class="text-xs text-[#64727D]">${escapeHtml(w3.instructions)}</p>
      </div>
      <div class="space-y-4">
        ${w3.prompts.map((p, idx) => {
          const val = examState.answers.writingP3[p.id] || '';
          return `
            <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 p-4 space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-black text-[#167A68]">Question ${idx + 1} • ${escapeHtml(p.speaker)}</span>
                <span id="wc_w3_${escapeHtml(p.id)}">${getWordBadgeHTML(countWords(val), w3.minWords, w3.maxWords)}</span>
              </div>
              <p class="text-xs sm:text-sm font-semibold text-[#172B3A]">${escapeHtml(p.prompt)}</p>
              <textarea rows="3" data-writing-field="p3" data-qid="${escapeHtml(p.id)}" placeholder="Write ${w3.minWords}–${w3.maxWords} words..."
                class="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE4DF] bg-white text-sm text-[#172B3A] focus:outline-none focus:border-[#167A68]">${escapeHtml(val)}</textarea>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <!-- Writing Part 4 -->
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-5">
      <div>
        <h2 class="text-xl font-black text-[#172B3A]">${escapeHtml(w4.title)}</h2>
        <p class="text-xs text-[#64727D]">${escapeHtml(w4.instructions)}</p>
      </div>

      <div class="rounded-xl border border-[#B58A43]/40 bg-[#FEF9EE] p-4 text-xs sm:text-sm text-[#172B3A] leading-relaxed">
        ${escapeHtml(w4.announcement)}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 p-4 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-black text-[#167A68]">${escapeHtml(w4.informalTask.label)}</span>
            <span id="wc_w4_inf">${getWordBadgeHTML(countWords(examState.answers.writingP4Informal), w4.informalTask.minWords, w4.informalTask.maxWords)}</span>
          </div>
          <div class="text-[11px] font-bold text-[#64727D]">${escapeHtml(w4.informalTask.audience)}</div>
          <p class="text-xs text-[#172B3A]">${escapeHtml(w4.informalTask.prompt)}</p>
          <textarea rows="6" data-writing-field="p4_informal" placeholder="Write informal email (${w4.informalTask.minWords}–${w4.informalTask.maxWords} words)..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE4DF] bg-white text-sm text-[#172B3A] focus:outline-none focus:border-[#167A68]">${escapeHtml(examState.answers.writingP4Informal)}</textarea>
        </div>

        <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 p-4 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-black text-[#B58A43]">${escapeHtml(w4.formalTask.label)}</span>
            <span id="wc_w4_for">${getWordBadgeHTML(countWords(examState.answers.writingP4Formal), w4.formalTask.minWords, w4.formalTask.maxWords)}</span>
          </div>
          <div class="text-[11px] font-bold text-[#64727D]">${escapeHtml(w4.formalTask.audience)}</div>
          <p class="text-xs text-[#172B3A]">${escapeHtml(w4.formalTask.prompt)}</p>
          <textarea rows="9" data-writing-field="p4_formal" placeholder="Write formal email (${w4.formalTask.minWords}–${w4.formalTask.maxWords} words)..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE4DF] bg-white text-sm text-[#172B3A] focus:outline-none focus:border-[#167A68]">${escapeHtml(examState.answers.writingP4Formal)}</textarea>
        </div>
      </div>
    </div>
  `;
}

// -------------------------------------------------------------
// COHESION REORDERING (ACCESSIBLE + DRAG-AND-DROP)
// -------------------------------------------------------------
function moveCohesionSentence(taskId, fromIdx, toIdx) {
  if (!examState || examState.paused) return;
  const arr = examState.answers.readingP2[taskId];
  if (!Array.isArray(arr)) return;
  if (fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length || fromIdx === toIdx) return;

  const [moved] = arr.splice(fromIdx, 1);
  arr.splice(toIdx, 0, moved);
  examState.answers.readingP2Touched[taskId] = true;
  persistExamState();
  updateProgressBadges();

  const paper = getActiveExamPaper(examState);
  const wrapper = document.getElementById('readingPart2Wrapper');
  if (wrapper) {
    wrapper.innerHTML = paper.reading.part2.tasks.map((t) => renderReadingPart2TaskHTML(t)).join('');
    announceToScreenReader(`Moved sentence to position ${toIdx + 2}`);
  }
}

let draggedTaskId = null;
let draggedIndex = null;

function bindActiveWorkspaceEvents() {
  activeView.addEventListener('change', (e) => {
    if (!examState || examState.paused) return;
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
    if (!examState || examState.paused) return;
    const target = e.target;
    const wField = target.getAttribute('data-writing-field');
    if (!wField) return;
    const qid = target.getAttribute('data-qid');
    const val = target.value;
    const paper = getActiveExamPaper(examState);

    if (wField === 'p1' && qid) {
      examState.answers.writingP1[qid] = val;
      const el = document.getElementById(`wc_w1_${qid}`);
      if (el) el.innerHTML = getWordBadgeHTML(countWords(val), 1, 5);
    } else if (wField === 'p2') {
      examState.answers.writingP2 = val;
      const el = document.getElementById('wc_w2');
      if (el) el.innerHTML = getWordBadgeHTML(countWords(val), paper.writing.part2.minWords, paper.writing.part2.maxWords);
    } else if (wField === 'p3' && qid) {
      examState.answers.writingP3[qid] = val;
      const el = document.getElementById(`wc_w3_${qid}`);
      if (el) el.innerHTML = getWordBadgeHTML(countWords(val), paper.writing.part3.minWords, paper.writing.part3.maxWords);
    } else if (wField === 'p4_informal') {
      examState.answers.writingP4Informal = val;
      const el = document.getElementById('wc_w4_inf');
      if (el) el.innerHTML = getWordBadgeHTML(countWords(val), paper.writing.part4.informalTask.minWords, paper.writing.part4.informalTask.maxWords);
    } else if (wField === 'p4_formal') {
      examState.answers.writingP4Formal = val;
      const el = document.getElementById('wc_w4_for');
      if (el) el.innerHTML = getWordBadgeHTML(countWords(val), paper.writing.part4.formalTask.minWords, paper.writing.part4.formalTask.maxWords);
    }

    persistExamState();
    updateProgressBadges();
  });

  activeView.addEventListener('click', (e) => {
    const pauseBtn = e.target.closest('#pauseExamBtn, #resumeFromBannerBtn');
    if (pauseBtn) {
      togglePauseExam();
      return;
    }

    if (examState?.paused) return;

    const confirmCohesionBtn = e.target.closest('button[data-confirm-cohesion]');
    if (confirmCohesionBtn) {
      const taskId = confirmCohesionBtn.getAttribute('data-confirm-cohesion');
      if (taskId) {
        examState.answers.readingP2Touched[taskId] = true;
        persistExamState();
        updateProgressBadges();
        const paper = getActiveExamPaper(examState);
        const wrapper = document.getElementById('readingPart2Wrapper');
        if (wrapper) {
          wrapper.innerHTML = paper.reading.part2.tasks.map((t) => renderReadingPart2TaskHTML(t)).join('');
        }
      }
      return;
    }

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

  activeView.addEventListener('keydown', (e) => {
    if (examState?.paused) return;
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

  activeView.addEventListener('dragstart', (e) => {
    if (examState?.paused) return;
    const li = e.target.closest('.cohesion-item');
    if (!li) return;
    draggedTaskId = li.getAttribute('data-task-id');
    draggedIndex = parseInt(li.getAttribute('data-index'), 10);
    li.classList.add('opacity-50');
  });

  activeView.addEventListener('dragover', (e) => {
    if (examState?.paused) return;
    const li = e.target.closest('.cohesion-item');
    if (li && li.getAttribute('data-task-id') === draggedTaskId) {
      e.preventDefault();
    }
  });

  activeView.addEventListener('drop', (e) => {
    if (examState?.paused) return;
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
// SCORING & SUBMISSION (ALL 6 OBJECTIVE SECTIONS CAPTURED IN MISTAKE NOTEBOOK)
// -------------------------------------------------------------
function gradeObjectiveComponents(state, paper) {
  const topicStats = {};
  const addTopicStat = (topic, isCorrect) => {
    if (!topicStats[topic]) topicStats[topic] = { correct: 0, total: 0 };
    topicStats[topic].total += 1;
    if (isCorrect) topicStats[topic].correct += 1;
  };

  // Core Grammar (25)
  let gramCorrect = 0;
  const gramReview = paper.grammar.map((q, idx) => {
    const sel = state.answers.grammar[q.id];
    const ok = sel === q.correctIndex;
    if (ok) gramCorrect += 1;
    else {
      recordMistake({
        questionId: q.id,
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
  const vocabReview = paper.vocab.map((q, idx) => {
    const sel = state.answers.vocab[q.id];
    const ok = sel === q.correctIndex;
    if (ok) vocabCorrect += 1;
    else {
      recordMistake({
        questionId: q.id,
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
  const r1Review = paper.reading.part1.questions.map((q, idx) => {
    const sel = state.answers.readingP1[q.id];
    const ok = sel === q.correctIndex;
    if (ok) r1Correct += 1;
    else {
      recordMistake({
        questionId: q.id,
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
    return { num: idx + 1, q, sel, ok };
  });

  // Reading Part 2 (2 tasks x 5 movable sentences = 10 positions)
  let r2Correct = 0;
  const r2Review = [];
  paper.reading.part2.tasks.forEach((task) => {
    const order = state.answers.readingP2[task.id] || [];
    const byId = Object.fromEntries(task.sentences.map((s) => [s.id, s]));
    const canonical = [...task.sentences].sort((a, b) => a.correctPosition - b.correctPosition);
    let taskScore = 0;
    order.forEach((sid, idx) => {
      const ok = byId[sid] && byId[sid].correctPosition === idx;
      if (ok) {
        r2Correct += 1;
        taskScore += 1;
      }
      addTopicStat('Reading: Text Cohesion', ok);
    });

    if (taskScore < task.sentences.length) {
      const userOrderSummary = order.map((sid, i) => `${i + 2}. ${byId[sid]?.text || ''}`).join(' | ');
      const correctOrderSummary = canonical.map((s, i) => `${i + 2}. ${s.text}`).join(' | ');
      recordMistake({
        questionId: task.id,
        section: 'Reading Part 2',
        topic: 'Text Cohesion',
        question: `${task.title}: ${task.fixedFirstSentence}`,
        options: canonical.map((s, i) => `Pos ${i + 2}: ${s.text}`),
        selectedAnswer: state.answers.readingP2Touched?.[task.id]
          ? `${taskScore}/5 positions correct — Your order: ${userOrderSummary.slice(0, 180)}`
          : '(Unreviewed / default order kept)',
        correctAnswer: correctOrderSummary,
        explanation: task.explanation,
        source: 'exam-engine'
      });
    }
    r2Review.push({
      task,
      score: taskScore,
      total: task.sentences.length,
      touched: Boolean(state.answers.readingP2Touched?.[task.id])
    });
  });

  // Reading Part 3 (7 statements)
  let r3Correct = 0;
  const r3Review = paper.reading.part3.statements.map((st, idx) => {
    const sel = state.answers.readingP3[st.id] || '';
    const ok = sel === st.correctPerson;
    if (ok) r3Correct += 1;
    else {
      recordMistake({
        questionId: st.id,
        section: 'Reading Part 3',
        topic: 'Opinion Matching',
        question: `${paper.reading.part3.topic || 'Opinion Matching'}: "${st.statement}"`,
        options: ['Person A', 'Person B', 'Person C', 'Person D'],
        selectedAnswer: sel ? `Person ${sel}` : '(Unanswered)',
        correctAnswer: `Person ${st.correctPerson}`,
        explanation: st.explanation,
        source: 'exam-engine'
      });
    }
    addTopicStat('Reading: Opinion Matching', ok);
    return { num: idx + 1, st, sel, ok };
  });

  // Reading Part 4 (7 paragraphs)
  let r4Correct = 0;
  const headingsMap = Object.fromEntries(paper.reading.part4.headings.map((h) => [h.id, `${h.id}: ${h.text}`]));
  const r4Review = paper.reading.part4.paragraphs.map((para) => {
    const sel = state.answers.readingP4[para.num] || '';
    const ok = sel === para.correctHeadingId;
    if (ok) r4Correct += 1;
    else {
      recordMistake({
        questionId: `${paper.reading.id || 'read'}_p${para.num}`,
        section: 'Reading Part 4',
        topic: 'Heading Match',
        question: `${paper.reading.part4.passageTitle} — Paragraph ${para.num}: "${para.text.slice(0, 140)}..."`,
        options: paper.reading.part4.headings.map((h) => `${h.id}: ${h.text}`),
        selectedAnswer: sel ? (headingsMap[sel] || sel) : '(Unanswered)',
        correctAnswer: headingsMap[para.correctHeadingId] || para.correctHeadingId,
        explanation: `Paragraph ${para.num} aligns with ${headingsMap[para.correctHeadingId] || para.correctHeadingId}.`,
        source: 'exam-engine'
      });
    }
    addTopicStat('Reading: Heading Match', ok);
    return { para, sel, selText: headingsMap[sel] || 'Unanswered', correctText: headingsMap[para.correctHeadingId], ok };
  });

  const coreTotal = 50;
  const coreCorrect = gramCorrect + vocabCorrect;
  const readingTotal = 5 + 10 + 7 + 7; // 29 scored reading positions
  const readingCorrect = r1Correct + r2Correct + r3Correct + r4Correct;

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
    readingPct: Math.round((readingCorrect / readingTotal) * 100),
    topicStats,
    gramReview,
    vocabReview,
    r1Review,
    r2Review,
    r3Review,
    r4Review
  };
}

async function evaluateWritingOptional(state, paper) {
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

  const sysPrompt = `You are an ICAP ECS Writing Evaluator assessing a candidate's 4-part Writing mock submission (Educational Practice Estimate Only — not official grading).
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
    writingSetTitle: paper.writing.label || 'Mock Paper',
    part1: state.answers.writingP1,
    part2: { prompt: paper.writing.part2.prompt, response: state.answers.writingP2, wordCount: w2Wc, target: '20-30 words' },
    part3: paper.writing.part3.prompts.map((p) => ({ prompt: p.prompt, response: state.answers.writingP3[p.id] || '' })),
    part4: {
      announcement: paper.writing.part4.announcement,
      informal: { response: state.answers.writingP4Informal, wordCount: w4InfWc, target: '40-50 words' },
      formal: { response: state.answers.writingP4Formal, wordCount: w4ForWc, target: '120-150 words' }
    }
  });

  try {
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
    Math.max(1, Math.round(getElapsedActiveMs(examState) / 1000))
  );

  examState.submitted = true;
  examState.reviewed = true;
  examState.componentStatus = { core: 'reviewed', reading: 'reviewed', writing: 'reviewed' };
  const paper = getActiveExamPaper(examState);
  localStorage.removeItem(ACTIVE_EXAM_KEY);

  const objResults = gradeObjectiveComponents(examState, paper);
  const writingResult = await evaluateWritingOptional(examState, paper);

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
      readingCorrect: objResults.readingCorrect,
      readingTotal: objResults.readingTotal,
      writingEstimate50: writingResult.status === 'evaluated' ? writingResult.scaledWritingScore50 : null,
      questionSnapshot: examState.questionSnapshot
    }
  });

  renderResultsView(objResults, writingResult, elapsedSeconds, paper);
  isSubmitting = false;
}

function renderResultsView(obj, writing, elapsedSeconds, paper) {
  activeView.classList.add('hidden');
  instructionView.classList.add('hidden');
  resultsView.classList.remove('hidden');

  const minsTaken = Math.max(1, Math.round(elapsedSeconds / 60));

  resultsView.innerHTML = `
    <div class="bg-white rounded-2xl border border-[#DDE4DF] shadow-sm p-6 sm:p-8 space-y-6">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DDE4DF] pb-5">
        <div>
          <span class="text-xs font-extrabold uppercase tracking-wider text-[#B58A43]">Raw Practice Score &amp; AI Educational Estimate — Not an Official ICAP Score</span>
          <h1 class="font-display text-2xl sm:text-3xl font-black text-[#172B3A] mt-1">Mock Exam Diagnostic Summary</h1>
          <p class="text-xs text-[#64727D] mt-1">Active time: ${minsTaken} minute${minsTaken === 1 ? '' : 's'} • Incorrect items across Core &amp; Reading Parts 1–4 saved to your Mistake Notebook.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <a href="/practice-centre.html#mistakes" class="px-4 py-2.5 rounded-xl border border-[#DDE4DF] bg-[#EDF1EE] hover:bg-[#DDE4DF] text-[#172B3A] text-xs font-bold">Open Mistake Notebook</a>
          <button type="button" id="retakeExamBtn" class="px-4 py-2.5 rounded-xl bg-[#167A68] hover:bg-[#105B50] text-white text-xs font-bold cursor-pointer">Start New Mock</button>
        </div>
      </div>

      <!-- 3 Component Cards -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/60 p-5 space-y-2">
          <div class="text-xs font-black uppercase text-[#167A68]">A. Core Raw Score</div>
          <div class="text-3xl font-black text-[#172B3A] tabular-nums">${obj.coreCorrect} / 50 <span class="text-sm font-bold text-[#64727D]">(${obj.corePct}%)</span></div>
          <p class="text-xs text-[#64727D] tabular-nums">Grammar: ${obj.gramCorrect}/25 • Vocabulary: ${obj.vocabCorrect}/25</p>
        </div>

        <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/60 p-5 space-y-2">
          <div class="text-xs font-black uppercase text-[#167A68]">B. Reading Objective Accuracy</div>
          <div class="text-3xl font-black text-[#172B3A] tabular-nums">${obj.readingCorrect} / ${obj.readingTotal} <span class="text-sm font-bold text-[#64727D]">(${obj.readingPct}%)</span></div>
          <p class="text-xs text-[#64727D] tabular-nums">
            Part 1: ${obj.r1Correct}/5 • Part 2: ${obj.r2Correct}/10<br>Part 3: ${obj.r3Correct}/7 • Part 4: ${obj.r4Correct}/7
          </p>
        </div>

        <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/60 p-5 space-y-2">
          <div class="text-xs font-black uppercase text-[#B58A43]">C. Writing (Educational Estimate Only)</div>
          ${writing.status === 'evaluated' ? `
            <div class="text-3xl font-black text-[#172B3A] tabular-nums">${writing.scaledWritingScore50} / 50 <span class="text-sm font-bold text-[#64727D]">(${writing.percentEstimate}%)</span></div>
            <p class="text-xs text-[#64727D]">AI rubric feedback for practice guidance only.</p>
          ` : `
            <div class="text-lg font-black text-[#B45309]">AI Evaluation Unavailable</div>
            <p class="text-xs text-[#64727D]">${escapeHtml(writing.message)} No numeric Writing score was fabricated. Review with the rubric checklist below.</p>
          `}
        </div>
      </div>

      <div class="rounded-xl border border-[#DDE4DF] bg-[#F5F6F2] p-4 text-xs text-[#64727D] leading-relaxed">
        <strong class="text-[#172B3A]">Score Reporting Notice:</strong> Core and Reading figures reflect exact item-level accuracy from this practice session. Official ICAP ECS grading applies Aptis CEFR scaling and moderation criteria that cannot be replicated outside the exam board.
      </div>

      <!-- Writing Feedback or Honest Self-Review Checklist -->
      ${writing.status === 'evaluated' && writing.data ? `
        <div class="rounded-xl border border-[#DDE4DF] p-5 space-y-3">
          <h2 class="text-lg font-black text-[#172B3A]">AI Writing Feedback (Parts 1–4)</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[#172B3A]">
            <div class="p-3 rounded-xl bg-[#EDF1EE]/50 border border-[#DDE4DF]"><strong>Part 1:</strong> ${escapeHtml(writing.data.partFeedback?.part1 || '')}</div>
            <div class="p-3 rounded-xl bg-[#EDF1EE]/50 border border-[#DDE4DF]"><strong>Part 2:</strong> ${escapeHtml(writing.data.partFeedback?.part2 || '')}</div>
            <div class="p-3 rounded-xl bg-[#EDF1EE]/50 border border-[#DDE4DF]"><strong>Part 3:</strong> ${escapeHtml(writing.data.partFeedback?.part3 || '')}</div>
            <div class="p-3 rounded-xl bg-[#EDF1EE]/50 border border-[#DDE4DF]"><strong>Part 4 Informal:</strong> ${escapeHtml(writing.data.partFeedback?.part4Informal || '')}</div>
            <div class="md:col-span-2 p-3 rounded-xl bg-[#EDF1EE]/50 border border-[#DDE4DF]"><strong>Part 4 Formal:</strong> ${escapeHtml(writing.data.partFeedback?.part4Formal || '')}</div>
          </div>
        </div>
      ` : `
        <div class="rounded-xl border border-[#DDE4DF] p-5 space-y-3">
          <h2 class="text-lg font-black text-[#172B3A]">Writing Self-Review Checklist &amp; Model Benchmarks</h2>
          <ul class="text-xs text-[#64727D] list-disc pl-5 space-y-1">
            <li>Part 1: Did all 5 replies use brief word-level answers (1–5 words) rather than full sentences/paragraphs?</li>
            <li>Part 2: Did you stay within ${paper.writing.part2.minWords}–${paper.writing.part2.maxWords} words while answering both parts of the prompt?</li>
            <li>Part 3: Were all 3 forum replies between ${paper.writing.part3.minWords}–${paper.writing.part3.maxWords} words with clear reasoning?</li>
            <li>Part 4: Did your informal email (${paper.writing.part4.informalTask.minWords}–${paper.writing.part4.informalTask.maxWords}w) sound friendly and your formal email (${paper.writing.part4.formalTask.minWords}–${paper.writing.part4.formalTask.maxWords}w) maintain respectful register with clear action requests?</li>
          </ul>
          <details class="pt-2">
            <summary class="text-xs font-bold text-[#167A68] cursor-pointer">View Part 4 Model Informal &amp; Formal Emails</summary>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3 text-xs text-[#172B3A]">
              <pre class="whitespace-pre-wrap font-sans p-3.5 rounded-xl bg-[#F5F6F2] border border-[#DDE4DF]">${escapeHtml(paper.writing.part4.informalTask.modelAnswer)}</pre>
              <pre class="whitespace-pre-wrap font-sans p-3.5 rounded-xl bg-[#F5F6F2] border border-[#DDE4DF]">${escapeHtml(paper.writing.part4.formalTask.modelAnswer)}</pre>
            </div>
          </details>
        </div>
      `}

      <!-- Reading & Core Review Accordions -->
      <details class="rounded-xl border border-[#DDE4DF] p-5">
        <summary class="text-sm font-black text-[#172B3A] cursor-pointer">Review All 29 Reading Answers &amp; Explanations</summary>
        <div class="mt-4 space-y-3 text-xs">
          ${obj.r1Review.map((item) => `
            <div class="p-3 rounded-xl border ${item.ok ? 'border-[#86EFAC] bg-[#DCFCE7]/50' : 'border-[#FCA5A5] bg-[#FEE2E2]/50'}">
              <div class="font-bold text-[#172B3A]">Reading P1 Q${item.num}: ${escapeHtml(item.q.prompt)}</div>
              <div class="mt-1">Your answer: <strong>${escapeHtml(item.sel !== undefined ? item.q.options[item.sel] : 'Unanswered')}</strong> • Correct: <strong>${escapeHtml(item.q.options[item.q.correctIndex])}</strong></div>
              <div class="text-[#64727D] mt-0.5">${escapeHtml(item.q.explanation)}</div>
            </div>
          `).join('')}
          ${obj.r2Review.map((item) => `
            <div class="p-3 rounded-xl border ${item.score === item.total ? 'border-[#86EFAC] bg-[#DCFCE7]/50' : 'border-[#FCA5A5] bg-[#FEE2E2]/50'}">
              <div class="font-bold text-[#172B3A]">Reading P2 (${escapeHtml(item.task.title)}): ${item.score}/${item.total} positions matched</div>
              <div class="text-[#64727D] mt-0.5">${escapeHtml(item.task.explanation)}</div>
            </div>
          `).join('')}
          ${obj.r3Review.map((item) => `
            <div class="p-3 rounded-xl border ${item.ok ? 'border-[#86EFAC] bg-[#DCFCE7]/50' : 'border-[#FCA5A5] bg-[#FEE2E2]/50'}">
              <div class="font-bold text-[#172B3A]">Reading P3 S${item.num}: ${escapeHtml(item.st.statement)}</div>
              <div class="mt-1">Your answer: <strong>${escapeHtml(item.sel ? `Person ${item.sel}` : 'Unanswered')}</strong> • Correct: <strong>Person ${escapeHtml(item.st.correctPerson)}</strong></div>
              <div class="text-[#64727D] mt-0.5">${escapeHtml(item.st.explanation)}</div>
            </div>
          `).join('')}
          ${obj.r4Review.map((item) => `
            <div class="p-3 rounded-xl border ${item.ok ? 'border-[#86EFAC] bg-[#DCFCE7]/50' : 'border-[#FCA5A5] bg-[#FEE2E2]/50'}">
              <div class="font-bold text-[#172B3A]">Reading P4 Paragraph ${item.para.num}</div>
              <div class="mt-1">Your answer: <strong>${escapeHtml(item.selText)}</strong> • Correct: <strong>${escapeHtml(item.correctText)}</strong></div>
            </div>
          `).join('')}
        </div>
      </details>

      <details class="rounded-xl border border-[#DDE4DF] p-5">
        <summary class="text-sm font-black text-[#172B3A] cursor-pointer">Review All 50 Core Answers &amp; Explanations</summary>
        <div class="mt-4 space-y-2.5">
          ${obj.gramReview.map((item) => `
            <div class="p-3 rounded-xl border text-xs ${item.ok ? 'border-[#86EFAC] bg-[#DCFCE7]/50' : 'border-[#FCA5A5] bg-[#FEE2E2]/50'}">
              <div class="font-bold text-[#172B3A]">Grammar Q${item.num} (${escapeHtml(item.q.topic)}): ${escapeHtml(item.q.prompt)}</div>
              <div class="mt-1">Your answer: <strong>${escapeHtml(item.sel !== undefined ? item.q.options[item.sel] : 'Unanswered')}</strong> • Correct: <strong>${escapeHtml(item.q.options[item.q.correctIndex])}</strong></div>
              <div class="text-[#64727D] mt-0.5">${escapeHtml(item.q.explanation)}</div>
            </div>
          `).join('')}
          ${obj.vocabReview.map((item) => `
            <div class="p-3 rounded-xl border text-xs ${item.ok ? 'border-[#86EFAC] bg-[#DCFCE7]/50' : 'border-[#FCA5A5] bg-[#FEE2E2]/50'}">
              <div class="font-bold text-[#172B3A]">Vocab Q${item.num} (${escapeHtml(item.q.subtype)}): ${escapeHtml(item.q.prompt)}</div>
              <div class="mt-1">Your answer: <strong>${escapeHtml(item.sel !== undefined ? item.q.options[item.sel] : 'Unanswered')}</strong> • Correct: <strong>${escapeHtml(item.q.options[item.q.correctIndex])}</strong></div>
              <div class="text-[#64727D] mt-0.5">${escapeHtml(item.q.explanation)}</div>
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
  syncPauseUI();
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
        ? `Remaining time: ${formatHHMMSS(rem)}${existing.paused ? ' (Paused)' : ''} • Last active component: ${(existing.activeComponent || 'core').toUpperCase()}`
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
      title: 'Submit Mock Exam?',
      message: 'Once submitted, the timer stops and your Core, Reading, and Writing responses will be evaluated.',
      confirmText: 'Submit Exam'
    });
    if (ok) finalizeExamSubmission(false);
  };

  document.getElementById('submitExamBtn')?.addEventListener('click', handleManualSubmit);
  document.getElementById('submitExamBottomBtn')?.addEventListener('click', handleManualSubmit);
});
