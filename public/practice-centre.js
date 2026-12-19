/**
 * practice-centre.js
 * Implements the 7 workspaces of the ECS Practice Centre:
 *  1. Grammar Practice (13 syllabus topics, 3 options, instant explanations, mistake capture)
 *  2. Vocabulary Practice (4 subtypes + searchable study cards with TTS & bookmarking)
 *  3. Reading Practice (Parts 1-4 with accessible cohesion controls)
 *  4. Writing Practice (Parts 1-4 with live word counters, rubrics, checklists, optional AI, local history)
 *  5. Mistake Notebook (filter, review, mark understood, remove, re-test)
 *  6. Spaced Revision (Again/Hard/Good/Easy SM-2 scheduling across saved items & mistakes)
 *  7. Quick Practice (5m / 10m / 20m drills separate from the Exam Engine)
 */

import {
  GRAMMAR_TOPICS,
  GRAMMAR_BANK,
  VOCAB_EXAM_BANK,
  VOCAB_STUDY_CARDS,
  READING_EXAM_SET,
  READING_PRACTICE_SET,
  WRITING_EXAM_SET
} from './ecs-data.js';
import {
  recordActivity,
  saveStudentItem,
  isItemSaved,
  getSavedItems,
  recordMistake,
  getMistakeNotebook,
  toggleMistakeUnderstood,
  removeMistakeItem,
  getRevisionDeck,
  reviewSrsCard
} from './progress-engine.js';
import { speakTextWithGender } from './tts-engine.js';
import { callGeminiAPI } from './api-handler.js';
import { updateHeaderGreetings, showToast } from './onboarding-modal.js';
import { escapeHtml, countWords, announceToScreenReader } from './shared-utils.js';

const WRITING_HISTORY_KEY = 'engi_practice_writing_history_v1';

let activeWorkspace = 'grammar';
let grammarTopicFilter = 'All';
let grammarAnswers = {};
let grammarSessionStart = Date.now();

let vocabSubTab = 'quiz'; // 'quiz' | 'cards'
let vocabSubtypeFilter = 'All';
let vocabSearch = '';
let vocabAnswers = {};

let readingPartTab = 'part1'; // 'part1' | 'part2' | 'part3' | 'part4'
let readingP1Answers = {};
let readingP2Order = READING_EXAM_SET.part2.tasks[0].sentences.map((s) => s.id);
let readingP3Answers = {};
let readingP4Answers = {};

let writingPartTab = 'part1';

let mistakeFilter = 'pending'; // 'pending' | 'understood' | 'all'
let srsRevealed = false;
let quickSession = null;
let quickTimerId = null;

function updateHeaderCounts() {
  const savedCount = getSavedItems().length;
  const activeMistakes = getMistakeNotebook().filter((m) => !m.understood).length;
  const dueCount = getRevisionDeck().filter((c) => c.isDue).length;

  const sEl = document.getElementById('pcSavedCount');
  const mEl = document.getElementById('pcMistakeCount');
  const dEl = document.getElementById('pcDueCount');
  if (sEl) sEl.textContent = String(savedCount);
  if (mEl) mEl.textContent = String(activeMistakes);
  if (dEl) dEl.textContent = String(dueCount);
}

function setWorkspace(name) {
  const valid = ['grammar', 'vocabulary', 'reading', 'writing', 'mistakes', 'revision', 'quick'];
  activeWorkspace = valid.includes(name) ? name : 'grammar';

  document.querySelectorAll('.pc-tab-btn').forEach((btn) => {
    const isTarget = btn.getAttribute('data-workspace') === activeWorkspace;
    btn.classList.toggle('bg-indigo-600', isTarget);
    btn.classList.toggle('text-white', isTarget);
    btn.classList.toggle('shadow-xs', isTarget);
    btn.classList.toggle('text-slate-600', !isTarget);
    btn.classList.toggle('dark:text-slate-300', !isTarget);
    btn.classList.toggle('hover:bg-slate-100', !isTarget);
    btn.classList.toggle('dark:hover:bg-slate-800', !isTarget);
  });

  renderActiveWorkspace();
}

// -------------------------------------------------------------
// 1. GRAMMAR PRACTICE (13 TOPICS, 3 OPTIONS)
// -------------------------------------------------------------
function renderGrammarWorkspace(container) {
  const filtered = grammarTopicFilter === 'All'
    ? GRAMMAR_BANK
    : GRAMMAR_BANK.filter((q) => q.topic === grammarTopicFilter);

  const answeredCount = filtered.filter((q) => grammarAnswers[q.id] !== undefined).length;
  const correctCount = filtered.filter((q) => grammarAnswers[q.id] === q.correctIndex).length;

  container.innerHTML = `
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 class="text-xl font-black text-slate-900 dark:text-white">Grammar Practice — 13 Syllabus Topics (3 Options Each)</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">Matches official Core Grammar format. Wrong answers automatically save to your Mistake Notebook.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <select id="pcGrammarTopicSelect" aria-label="Filter Grammar Topic" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-bold">
            <option value="All" ${grammarTopicFilter === 'All' ? 'selected' : ''}>All 13 Topics (${GRAMMAR_BANK.length} Qs)</option>
            ${GRAMMAR_TOPICS.map((t) => `<option value="${escapeHtml(t)}" ${grammarTopicFilter === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
          </select>
          <button type="button" id="pcSaveGrammarDrillBtn" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
            Log Set Progress (${correctCount}/${answeredCount || 0})
          </button>
        </div>
      </div>

      <div class="space-y-4">
        ${filtered.map((q, idx) => {
          const sel = grammarAnswers[q.id];
          const isAnswered = sel !== undefined;
          const isCorrect = sel === q.correctIndex;
          return `
            <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 sm:p-5 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">Q${idx + 1} • ${escapeHtml(q.topic)}</span>
                ${isAnswered ? `<span class="text-xs font-black ${isCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}">${isCorrect ? 'Correct' : 'Needs Review'}</span>` : ''}
              </div>
              <p class="text-sm font-semibold text-slate-900 dark:text-slate-100">${escapeHtml(q.prompt)}</p>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                ${q.options.map((opt, optIdx) => {
                  let cls = 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-indigo-400';
                  if (isAnswered) {
                    if (optIdx === q.correctIndex) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-bold';
                    else if (optIdx === sel) cls = 'border-red-500 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200';
                  }
                  return `
                    <button type="button" data-gram-qid="${escapeHtml(q.id)}" data-opt-idx="${optIdx}"
                      class="pc-gram-opt text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors cursor-pointer ${cls}">
                      ${escapeHtml(opt)}
                    </button>
                  `;
                }).join('')}
              </div>
              ${isAnswered ? `
                <div class="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
                  <span><strong>Explanation:</strong> ${escapeHtml(q.explanation)}</span>
                  <button type="button" data-save-gram-rule="${escapeHtml(q.id)}" class="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold cursor-pointer">Bookmark Rule</button>
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  document.getElementById('pcGrammarTopicSelect')?.addEventListener('change', (e) => {
    grammarTopicFilter = e.target.value;
    renderActiveWorkspace();
  });

  container.querySelectorAll('.pc-gram-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      const qid = btn.getAttribute('data-gram-qid');
      const optIdx = parseInt(btn.getAttribute('data-opt-idx'), 10);
      const q = GRAMMAR_BANK.find((item) => item.id === qid);
      if (!q) return;
      grammarAnswers[qid] = optIdx;
      if (optIdx !== q.correctIndex) {
        recordMistake({
          section: 'Core Grammar',
          topic: q.topic,
          question: q.prompt,
          options: q.options,
          selectedAnswer: q.options[optIdx],
          correctAnswer: q.options[q.correctIndex],
          explanation: q.explanation,
          source: 'practice-centre'
        });
      }
      updateHeaderCounts();
      renderActiveWorkspace();
    });
  });

  container.querySelectorAll('[data-save-gram-rule]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = GRAMMAR_BANK.find((item) => item.id === btn.getAttribute('data-save-gram-rule'));
      if (!q) return;
      saveStudentItem({
        type: 'error',
        title: q.prompt,
        subtitle: q.topic,
        data: { incorrect: q.prompt, correct: q.options[q.correctIndex], rule: q.explanation },
        source: 'practice-centre-grammar'
      });
      showToast('Grammar rule bookmarked to Saved Bank!', 'success');
      updateHeaderCounts();
    });
  });

  document.getElementById('pcSaveGrammarDrillBtn')?.addEventListener('click', () => {
    if (answeredCount === 0) {
      showToast('Answer at least one grammar question first.', 'warning');
      return;
    }
    const topicStats = {};
    filtered.forEach((q) => {
      if (grammarAnswers[q.id] === undefined) return;
      if (!topicStats[q.topic]) topicStats[q.topic] = { correct: 0, total: 0 };
      topicStats[q.topic].total += 1;
      if (grammarAnswers[q.id] === q.correctIndex) topicStats[q.topic].correct += 1;
    });
    const dur = Math.max(10, Math.round((Date.now() - grammarSessionStart) / 1000));
    const pct = Math.round((correctCount / answeredCount) * 100);
    recordActivity({
      kind: 'practice',
      type: 'Practice',
      section: `Grammar Practice (${grammarTopicFilter})`,
      score: pct,
      questionsAttempted: answeredCount,
      correctCount,
      durationSeconds: dur,
      topicStats
    });
    grammarSessionStart = Date.now();
    showToast(`Logged ${correctCount}/${answeredCount} (${pct}%) to Student Dashboard!`, 'success');
  });
}

// -------------------------------------------------------------
// 2. VOCABULARY PRACTICE (4 SUBTYPES + STUDY CARDS)
// -------------------------------------------------------------
function renderVocabularyWorkspace(container) {
  const subtypes = ['All', 'Word Matching', 'Word Definitions', 'Word Usage', 'Collocations & Pairs'];
  const filteredQuiz = vocabSubtypeFilter === 'All'
    ? VOCAB_EXAM_BANK
    : VOCAB_EXAM_BANK.filter((v) => v.subtype === vocabSubtypeFilter);

  const filteredCards = VOCAB_STUDY_CARDS.filter((c) => {
    if (!vocabSearch.trim()) return true;
    const q = vocabSearch.toLowerCase();
    return c.word.toLowerCase().includes(q) || c.definition.toLowerCase().includes(q) || c.romanUrdu.toLowerCase().includes(q) || c.category.toLowerCase().includes(q);
  });

  container.innerHTML = `
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 class="text-xl font-black text-slate-900 dark:text-white">Vocabulary Practice (4 Official Subtypes + Audio Cards)</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">Practice Word Matching, Definitions, Usage, and Collocations, or browse Roman Urdu study cards with TTS.</p>
        </div>
        <div class="flex gap-2">
          <button type="button" data-vtab="quiz" class="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${vocabSubTab === 'quiz' ? 'bg-purple-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}">4-Subtype Quiz</button>
          <button type="button" data-vtab="cards" class="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${vocabSubTab === 'cards' ? 'bg-purple-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}">Study Cards &amp; TTS</button>
        </div>
      </div>

      ${vocabSubTab === 'quiz' ? `
        <div class="flex flex-wrap gap-2">
          ${subtypes.map((st) => `
            <button type="button" data-vsub="${escapeHtml(st)}" class="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${vocabSubtypeFilter === st ? 'bg-purple-600 text-white border-purple-600' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}">${escapeHtml(st)}</button>
          `).join('')}
        </div>
        <div class="space-y-4">
          ${filteredQuiz.map((q, idx) => {
            const sel = vocabAnswers[q.id];
            const isAns = sel !== undefined;
            return `
              <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3">
                <div class="flex justify-between text-xs font-bold text-purple-600 dark:text-purple-400">
                  <span>Q${idx + 1} • ${escapeHtml(q.subtype)}</span>
                  ${isAns ? `<span>${sel === q.correctIndex ? 'Correct' : 'Incorrect'}</span>` : ''}
                </div>
                <p class="text-sm font-semibold text-slate-900 dark:text-slate-100">${escapeHtml(q.prompt)}</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  ${q.options.map((opt, oIdx) => {
                    let cls = 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-purple-400';
                    if (isAns) {
                      if (oIdx === q.correctIndex) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-bold';
                      else if (oIdx === sel) cls = 'border-red-500 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200';
                    }
                    return `<button type="button" data-voc-qid="${escapeHtml(q.id)}" data-opt-idx="${oIdx}" class="pc-voc-opt text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm cursor-pointer ${cls}">${escapeHtml(opt)}</button>`;
                  }).join('')}
                </div>
                ${isAns ? `<p class="text-xs text-slate-600 dark:text-slate-300"><strong>Note:</strong> ${escapeHtml(q.explanation)} (${escapeHtml(q.romanUrdu)})</p>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div>
          <input id="pcVocabSearch" type="search" value="${escapeHtml(vocabSearch)}" placeholder="Search word, category, or Roman Urdu..."
            class="w-full sm:w-96 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm">
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${filteredCards.map((c) => {
            const saved = isItemSaved('vocab', c.word);
            return `
              <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-5 space-y-3">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <span class="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">${escapeHtml(c.category)}</span>
                    <h3 class="text-xl font-black text-slate-900 dark:text-white">${escapeHtml(c.word)}</h3>
                  </div>
                  <div class="flex gap-1.5">
                    <button type="button" data-speak-word="${escapeHtml(c.audioText)}" class="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer">Listen</button>
                    <button type="button" data-save-vocab="${escapeHtml(c.word)}" class="px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${saved ? 'bg-amber-100 dark:bg-amber-950 border-amber-300 text-amber-800 dark:text-amber-300' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'}">${saved ? 'Saved' : 'Bookmark'}</button>
                  </div>
                </div>
                <p class="text-xs text-slate-700 dark:text-slate-300">${escapeHtml(c.definition)}</p>
                <p class="text-xs font-semibold text-indigo-700 dark:text-indigo-300">Roman Urdu: ${escapeHtml(c.romanUrdu)}</p>
                <p class="text-xs italic text-slate-500 dark:text-slate-400">"${escapeHtml(c.example)}"</p>
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;

  container.querySelectorAll('[data-vtab]').forEach((b) => {
    b.addEventListener('click', () => { vocabSubTab = b.getAttribute('data-vtab'); renderActiveWorkspace(); });
  });
  container.querySelectorAll('[data-vsub]').forEach((b) => {
    b.addEventListener('click', () => { vocabSubtypeFilter = b.getAttribute('data-vsub'); renderActiveWorkspace(); });
  });
  container.querySelectorAll('.pc-voc-opt').forEach((b) => {
    b.addEventListener('click', () => {
      const qid = b.getAttribute('data-voc-qid');
      const idx = parseInt(b.getAttribute('data-opt-idx'), 10);
      const q = VOCAB_EXAM_BANK.find((x) => x.id === qid);
      if (!q) return;
      vocabAnswers[qid] = idx;
      if (idx !== q.correctIndex) {
        recordMistake({
          section: 'Core Vocabulary',
          topic: q.subtype,
          question: q.prompt,
          options: q.options,
          selectedAnswer: q.options[idx],
          correctAnswer: q.options[q.correctIndex],
          explanation: q.explanation,
          source: 'practice-centre-vocab'
        });
      }
      updateHeaderCounts();
      renderActiveWorkspace();
    });
  });
  document.getElementById('pcVocabSearch')?.addEventListener('input', (e) => {
    vocabSearch = e.target.value;
    renderActiveWorkspace();
  });
  container.querySelectorAll('[data-speak-word]').forEach((b) => {
    b.addEventListener('click', () => speakTextWithGender(b.getAttribute('data-speak-word')));
  });
  container.querySelectorAll('[data-save-vocab]').forEach((b) => {
    b.addEventListener('click', () => {
      const word = b.getAttribute('data-save-vocab');
      const card = VOCAB_STUDY_CARDS.find((c) => c.word === word);
      if (!card) return;
      saveStudentItem({
        type: 'vocab',
        title: card.word,
        subtitle: card.category,
        data: card,
        source: 'practice-centre-vocab'
      });
      showToast(`Saved "${card.word}" to your Saved Bank!`, 'success');
      updateHeaderCounts();
      renderActiveWorkspace();
    });
  });
}

// -------------------------------------------------------------
// 3. READING PRACTICE (PARTS 1-4)
// -------------------------------------------------------------
function renderReadingWorkspace(container) {
  const p1 = READING_PRACTICE_SET.part1;
  const p2Task = READING_EXAM_SET.part2.tasks[0];
  const p3 = READING_EXAM_SET.part3;
  const p4 = READING_EXAM_SET.part4;
  const sentenceMap = Object.fromEntries(p2Task.sentences.map((s) => [s.id, s]));

  container.innerHTML = `
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 class="text-xl font-black text-slate-900 dark:text-white">Reading Practice (All 4 ICAP ECS Formats)</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">Practice Sentence Completion, Text Cohesion, Opinion Matching, and Long-Text Headings at your own pace.</p>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${[['part1', 'Part 1: Sentences'], ['part2', 'Part 2: Cohesion'], ['part3', 'Part 3: Opinions'], ['part4', 'Part 4: Headings']].map(([k, lbl]) => `
            <button type="button" data-rpart="${k}" class="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${readingPartTab === k ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}">${lbl}</button>
          `).join('')}
        </div>
      </div>

      ${readingPartTab === 'part1' ? `
        <div class="space-y-4">
          ${p1.map((q, idx) => {
            const sel = readingP1Answers[q.id];
            const isAns = sel !== undefined;
            return `
              <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 space-y-2.5">
                <p class="text-sm font-semibold">${idx + 1}. ${escapeHtml(q.prompt)}</p>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  ${q.options.map((o, oi) => `
                    <button type="button" data-rp1-qid="${escapeHtml(q.id)}" data-opt-idx="${oi}"
                      class="pc-rp1-opt px-3 py-2 rounded-xl border text-xs sm:text-sm text-left cursor-pointer ${isAns ? (oi === q.correctIndex ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 font-bold' : oi === sel ? 'border-red-500 bg-red-50 dark:bg-red-950/50' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900') : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-400'}">${escapeHtml(o)}</button>
                  `).join('')}
                </div>
                ${isAns ? `<p class="text-xs text-slate-600 dark:text-slate-300">${escapeHtml(q.explanation)}</p>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}

      ${readingPartTab === 'part2' ? `
        <div class="space-y-3">
          <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm font-semibold">
            ${escapeHtml(p2Task.fixedFirstSentence)}
          </div>
          <ol class="space-y-2">
            ${readingP2Order.map((sid, idx) => `
              <li class="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <div class="flex gap-3">
                  <span class="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-black flex items-center justify-center shrink-0">${idx + 2}</span>
                  <span class="text-xs sm:text-sm">${escapeHtml(sentenceMap[sid]?.text || '')}</span>
                </div>
                <div class="flex gap-1 shrink-0">
                  <button type="button" data-pc-move="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} class="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer">↑</button>
                  <button type="button" data-pc-move="down" data-idx="${idx}" ${idx === readingP2Order.length - 1 ? 'disabled' : ''} class="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer">↓</button>
                </div>
              </li>
            `).join('')}
          </ol>
          <button type="button" id="pcCheckCohesionBtn" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">Check Cohesion Sequence</button>
          <div id="pcCohesionFeedback" class="hidden text-xs p-3.5 rounded-xl border"></div>
        </div>
      ` : ''}

      ${readingPartTab === 'part3' ? `
        <div class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            ${p3.people.map((person) => `
              <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-1.5">
                <h3 class="text-xs font-black text-indigo-600 dark:text-indigo-400">${escapeHtml(person.name)}</h3>
                <p class="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">${escapeHtml(person.text)}</p>
              </div>
            `).join('')}
          </div>
          <div class="space-y-2.5">
            ${p3.statements.map((st, idx) => {
              const val = readingP3Answers[st.id] || '';
              return `
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span class="text-xs font-medium">${idx + 1}. ${escapeHtml(st.statement)}</span>
                  <div class="flex items-center gap-2">
                    <select data-rp3-id="${escapeHtml(st.id)}" class="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold">
                      <option value="">-- Person --</option>
                      ${['A', 'B', 'C', 'D'].map((l) => `<option value="${l}" ${val === l ? 'selected' : ''}>Person ${l}</option>`).join('')}
                    </select>
                    ${val ? `<span class="text-xs font-bold ${val === st.correctPerson ? 'text-emerald-600' : 'text-red-600'}">${val === st.correctPerson ? 'Correct' : `Ans: ${st.correctPerson}`}</span>` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${readingPartTab === 'part4' ? `
        <div class="space-y-4">
          <div class="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 text-xs space-y-1">
            <div class="font-black uppercase text-indigo-700 dark:text-indigo-300">8 Headings (7 Match, 1 Unused)</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1">${p4.headings.map((h) => `<div><strong>${escapeHtml(h.id)}:</strong> ${escapeHtml(h.text)}</div>`).join('')}</div>
          </div>
          ${p4.paragraphs.map((para) => {
            const val = readingP4Answers[para.num] || '';
            return `
              <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                <div class="flex flex-wrap justify-between items-center gap-2">
                  <span class="text-xs font-black">Paragraph ${para.num}</span>
                  <div class="flex items-center gap-2">
                    <select data-rp4-num="${para.num}" class="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold">
                      <option value="">-- Heading --</option>
                      ${p4.headings.map((h) => `<option value="${escapeHtml(h.id)}" ${val === h.id ? 'selected' : ''}>${escapeHtml(h.id)}</option>`).join('')}
                    </select>
                    ${val ? `<span class="text-xs font-bold ${val === para.correctHeadingId ? 'text-emerald-600' : 'text-red-600'}">${val === para.correctHeadingId ? 'Correct' : `Ans: ${para.correctHeadingId}`}</span>` : ''}
                  </div>
                </div>
                <p class="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">${escapeHtml(para.text)}</p>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}
    </div>
  `;

  container.querySelectorAll('[data-rpart]').forEach((b) => {
    b.addEventListener('click', () => { readingPartTab = b.getAttribute('data-rpart'); renderActiveWorkspace(); });
  });
  container.querySelectorAll('.pc-rp1-opt').forEach((b) => {
    b.addEventListener('click', () => {
      const qid = b.getAttribute('data-rp1-qid');
      const idx = parseInt(b.getAttribute('data-opt-idx'), 10);
      const q = p1.questions ? p1.questions : p1;
      const item = q.find((x) => x.id === qid);
      readingP1Answers[qid] = idx;
      if (item && idx !== item.correctIndex) {
        recordMistake({
          section: 'Reading Part 1',
          topic: 'Sentence Comprehension',
          question: item.prompt,
          options: item.options,
          selectedAnswer: item.options[idx],
          correctAnswer: item.options[item.correctIndex],
          explanation: item.explanation,
          source: 'practice-centre-reading'
        });
      }
      updateHeaderCounts();
      renderActiveWorkspace();
    });
  });
  container.querySelectorAll('[data-pc-move]').forEach((b) => {
    b.addEventListener('click', () => {
      const idx = parseInt(b.getAttribute('data-idx'), 10);
      const dir = b.getAttribute('data-pc-move');
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= readingP2Order.length) return;
      const [m] = readingP2Order.splice(idx, 1);
      readingP2Order.splice(target, 0, m);
      announceToScreenReader(`Moved sentence to position ${target + 2}`);
      renderActiveWorkspace();
    });
  });
  document.getElementById('pcCheckCohesionBtn')?.addEventListener('click', () => {
    const correctPositions = readingP2Order.filter((sid, idx) => sentenceMap[sid]?.correctPosition === idx).length;
    const fb = document.getElementById('pcCohesionFeedback');
    if (fb) {
      fb.classList.remove('hidden');
      fb.className = `text-xs p-3.5 rounded-xl border ${correctPositions === 5 ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200' : 'border-amber-300 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'}`;
      fb.textContent = `${correctPositions} of 5 sentences in the optimal position. Guide: ${p2Task.explanation}`;
    }
  });
  container.querySelectorAll('[data-rp3-id]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      readingP3Answers[sel.getAttribute('data-rp3-id')] = e.target.value;
      renderActiveWorkspace();
    });
  });
  container.querySelectorAll('[data-rp4-num]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      readingP4Answers[sel.getAttribute('data-rp4-num')] = e.target.value;
      renderActiveWorkspace();
    });
  });
}

// -------------------------------------------------------------
// 4. WRITING PRACTICE (PARTS 1-4 + CHECKLISTS + HISTORY)
// -------------------------------------------------------------
function getPracticeWritingHistory() {
  try {
    const raw = localStorage.getItem(WRITING_HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function savePracticeWritingEntry(entry) {
  const list = getPracticeWritingHistory();
  list.unshift({ id: `pw_${Date.now()}`, date: new Date().toLocaleDateString(), ...entry });
  localStorage.setItem(WRITING_HISTORY_KEY, JSON.stringify(list.slice(0, 20)));
}

function renderWritingWorkspace(container) {
  const w1 = WRITING_EXAM_SET.part1;
  const w2 = WRITING_EXAM_SET.part2;
  const w3 = WRITING_EXAM_SET.part3;
  const w4 = WRITING_EXAM_SET.part4;
  const history = getPracticeWritingHistory();

  let promptBlock = '';
  if (writingPartTab === 'part1') {
    promptBlock = `
      <div class="space-y-3">
        <p class="text-xs text-slate-600 dark:text-slate-300">${escapeHtml(w1.instructions)}</p>
        ${w1.prompts.map((p, i) => `
          <div class="space-y-1">
            <label class="text-xs font-bold block">${i + 1}. ${escapeHtml(p.prompt)}</label>
            <input type="text" data-pcw-input="p1_${i}" placeholder="1–5 words (e.g. ${escapeHtml(p.sample)})"
              class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm">
          </div>
        `).join('')}
      </div>
    `;
  } else if (writingPartTab === 'part2') {
    promptBlock = `
      <div class="space-y-2">
        <p class="text-sm font-semibold">${escapeHtml(w2.prompt)}</p>
        <div class="flex justify-between text-xs"><span class="text-slate-500">Target: 20–30 words</span><span id="pcwWc" class="font-bold">0 words</span></div>
        <textarea id="pcwSingleText" rows="4" placeholder="Write 20–30 words..." class="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"></textarea>
        <details class="text-xs"><summary class="font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer">View Model Answer</summary><p class="mt-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950">${escapeHtml(w2.modelAnswer)}</p></details>
      </div>
    `;
  } else if (writingPartTab === 'part3') {
    promptBlock = `
      <div class="space-y-4">
        <p class="text-xs text-slate-600 dark:text-slate-300">${escapeHtml(w3.instructions)}</p>
        ${w3.prompts.map((p, i) => `
          <div class="space-y-1.5">
            <div class="flex justify-between text-xs font-bold"><span>Q${i + 1} (${escapeHtml(p.speaker)})</span><span id="pcw3Wc_${i}">0 words</span></div>
            <p class="text-xs">${escapeHtml(p.prompt)}</p>
            <textarea rows="3" data-pcw3="${i}" placeholder="30–40 words..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"></textarea>
          </div>
        `).join('')}
      </div>
    `;
  } else {
    promptBlock = `
      <div class="space-y-4">
        <div class="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs">${escapeHtml(w4.announcement)}</div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-1.5">
            <div class="flex justify-between text-xs font-bold"><span>Informal Email (40–50w)</span><span id="pcw4InfWc">0 words</span></div>
            <textarea id="pcw4Inf" rows="6" placeholder="${escapeHtml(w4.informalTask.prompt)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"></textarea>
          </div>
          <div class="space-y-1.5">
            <div class="flex justify-between text-xs font-bold"><span>Formal Email (120–150w)</span><span id="pcw4ForWc">0 words</span></div>
            <textarea id="pcw4For" rows="8" placeholder="${escapeHtml(w4.formalTask.prompt)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"></textarea>
          </div>
        </div>
        <details class="text-xs"><summary class="font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer">View Informal &amp; Formal Model Responses</summary>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
            <pre class="whitespace-pre-wrap font-sans p-3 rounded-xl bg-slate-50 dark:bg-slate-950">${escapeHtml(w4.informalTask.modelAnswer)}</pre>
            <pre class="whitespace-pre-wrap font-sans p-3 rounded-xl bg-slate-50 dark:bg-slate-950">${escapeHtml(w4.formalTask.modelAnswer)}</pre>
          </div>
        </details>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 class="text-xl font-black text-slate-900 dark:text-white">Writing Practice (Parts 1–4)</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">Targeted register, length, and rubric practice. AI grading runs when configured; never fabricates scores.</p>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${[['part1', 'Part 1 (Word)'], ['part2', 'Part 2 (20–30w)'], ['part3', 'Part 3 (3×30–40w)'], ['part4', 'Part 4 (Inf + For)']].map(([k, l]) => `
            <button type="button" data-wtab="${k}" class="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${writingPartTab === k ? 'bg-purple-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}">${l}</button>
          `).join('')}
        </div>
      </div>

      ${promptBlock}

      <div class="flex flex-wrap gap-3 pt-2">
        <button type="button" id="pcwEvaluateBtn" class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">Save &amp; Request AI Critique</button>
        <a href="/writing-lab.html" class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold">Open Full Business Writing Lab →</a>
      </div>
      <div id="pcwEvalResult" class="hidden p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs space-y-2"></div>

      ${history.length > 0 ? `
        <div class="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <h3 class="text-xs font-black uppercase tracking-wider text-slate-500">Recent Writing Practice Logs</h3>
          ${history.slice(0, 5).map((h) => `
            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex justify-between">
              <span><strong>${escapeHtml(h.part)}</strong> — ${escapeHtml(h.preview)}</span>
              <span class="text-slate-500">${escapeHtml(h.date)} • ${escapeHtml(h.statusLabel)}</span>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;

  container.querySelectorAll('[data-wtab]').forEach((b) => {
    b.addEventListener('click', () => { writingPartTab = b.getAttribute('data-wtab'); renderActiveWorkspace(); });
  });

  document.getElementById('pcwSingleText')?.addEventListener('input', (e) => {
    const el = document.getElementById('pcwWc');
    if (el) el.textContent = `${countWords(e.target.value)} words`;
  });
  container.querySelectorAll('[data-pcw3]').forEach((ta) => {
    ta.addEventListener('input', (e) => {
      const idx = ta.getAttribute('data-pcw3');
      const el = document.getElementById(`pcw3Wc_${idx}`);
      if (el) el.textContent = `${countWords(e.target.value)} words`;
    });
  });
  document.getElementById('pcw4Inf')?.addEventListener('input', (e) => {
    const el = document.getElementById('pcw4InfWc');
    if (el) el.textContent = `${countWords(e.target.value)} words`;
  });
  document.getElementById('pcw4For')?.addEventListener('input', (e) => {
    const el = document.getElementById('pcw4ForWc');
    if (el) el.textContent = `${countWords(e.target.value)} words`;
  });

  document.getElementById('pcwEvaluateBtn')?.addEventListener('click', async () => {
    let payload = '';
    if (writingPartTab === 'part1') {
      payload = Array.from(container.querySelectorAll('[data-pcw-input]')).map((el) => el.value.trim()).filter(Boolean).join(' | ');
    } else if (writingPartTab === 'part2') {
      payload = document.getElementById('pcwSingleText')?.value.trim() || '';
    } else if (writingPartTab === 'part3') {
      payload = Array.from(container.querySelectorAll('[data-pcw3]')).map((el) => el.value.trim()).filter(Boolean).join('\n---\n');
    } else {
      const inf = document.getElementById('pcw4Inf')?.value.trim() || '';
      const forM = document.getElementById('pcw4For')?.value.trim() || '';
      payload = `Informal (${countWords(inf)}w): ${inf}\n\nFormal (${countWords(forM)}w): ${forM}`;
    }

    if (!payload.trim()) {
      showToast('Please write a response before saving or requesting AI feedback.', 'warning');
      return;
    }

    const resBox = document.getElementById('pcwEvalResult');
    if (resBox) {
      resBox.classList.remove('hidden');
      resBox.textContent = 'Checking AI feedback availability...';
    }

    try {
      const feedback = await callGeminiAPI(
        'You are an ICAP ECS writing coach. Give constructive JSON feedback: { "summary": "...", "strengths": ["..."], "improvements": ["..."] }.',
        `Evaluate this ${writingPartTab} draft:\n${payload}`,
        null,
        { temperature: 0.3 }
      );
      savePracticeWritingEntry({ part: writingPartTab.toUpperCase(), preview: payload.slice(0, 60), statusLabel: 'AI Reviewed' });
      if (resBox) {
        resBox.innerHTML = `
          <div class="font-bold text-emerald-700 dark:text-emerald-400">AI Critique Ready</div>
          <p>${escapeHtml(feedback.summary || '')}</p>
          <ul class="list-disc pl-4">${(feedback.improvements || []).map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
        `;
      }
    } catch (err) {
      savePracticeWritingEntry({ part: writingPartTab.toUpperCase(), preview: payload.slice(0, 60), statusLabel: 'Self-Review Saved' });
      if (resBox) {
        resBox.innerHTML = `
          <div class="font-bold text-amber-700 dark:text-amber-400">AI Critique Unavailable — Saved for Self-Review</div>
          <p>${escapeHtml(err?.message || 'No API key configured.')} Compare your draft against the model answer and word-count target above.</p>
        `;
      }
    }
    renderActiveWorkspace();
  });
}

// -------------------------------------------------------------
// 5. MISTAKE NOTEBOOK
// -------------------------------------------------------------
function renderMistakesWorkspace(container) {
  const all = getMistakeNotebook();
  const filtered = all.filter((m) => {
    if (mistakeFilter === 'pending') return !m.understood;
    if (mistakeFilter === 'understood') return m.understood;
    return true;
  });

  container.innerHTML = `
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 class="text-xl font-black text-slate-900 dark:text-white">Mistake Notebook</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">Every missed Core, Reading, or Quick Drill question is captured here until you mark it understood.</p>
        </div>
        <div class="flex gap-1.5">
          ${[['pending', 'Needs Review'], ['understood', 'Understood'], ['all', 'All']].map(([k, l]) => `
            <button type="button" data-mfilter="${k}" class="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${mistakeFilter === k ? 'bg-amber-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}">${l}</button>
          `).join('')}
        </div>
      </div>

      ${filtered.length === 0 ? `
        <div class="text-center py-10 text-xs text-slate-500 dark:text-slate-400">
          No mistakes in this view. Missed questions from Practice Centre and Exam Engine will appear here automatically.
        </div>
      ` : `
        <div class="space-y-3">
          ${filtered.map((m) => `
            <div class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2">
              <div class="flex flex-wrap justify-between items-center gap-2">
                <span class="text-[11px] font-black uppercase text-amber-600 dark:text-amber-400">${escapeHtml(m.section)} • ${escapeHtml(m.topic)}</span>
                <div class="flex gap-2">
                  <button type="button" data-toggle-understood="${escapeHtml(m.id)}" data-next-val="${m.understood ? '0' : '1'}" class="px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${m.understood ? 'border-emerald-300 text-emerald-700 dark:text-emerald-300' : 'border-indigo-300 text-indigo-700 dark:text-indigo-300'}">
                    ${m.understood ? 'Re-open' : 'Mark Understood'}
                  </button>
                  <button type="button" data-del-mistake="${escapeHtml(m.id)}" class="px-2.5 py-1 rounded-lg border border-red-200 dark:border-red-900 text-xs font-bold text-red-600 cursor-pointer">Delete</button>
                </div>
              </div>
              <p class="text-sm font-semibold text-slate-900 dark:text-slate-100">${escapeHtml(m.question)}</p>
              <div class="text-xs text-slate-600 dark:text-slate-300">
                Your choice: <span class="text-red-600 dark:text-red-400 font-semibold">${escapeHtml(m.selectedAnswer)}</span> •
                Correct: <span class="text-emerald-600 dark:text-emerald-400 font-bold">${escapeHtml(m.correctAnswer)}</span>
              </div>
              ${m.explanation ? `<p class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(m.explanation)}</p>` : ''}
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;

  container.querySelectorAll('[data-mfilter]').forEach((b) => {
    b.addEventListener('click', () => { mistakeFilter = b.getAttribute('data-mfilter'); renderActiveWorkspace(); });
  });
  container.querySelectorAll('[data-toggle-understood]').forEach((b) => {
    b.addEventListener('click', () => {
      toggleMistakeUnderstood(b.getAttribute('data-toggle-understood'), b.getAttribute('data-next-val') === '1');
      updateHeaderCounts();
      renderActiveWorkspace();
    });
  });
  container.querySelectorAll('[data-del-mistake]').forEach((b) => {
    b.addEventListener('click', () => {
      removeMistakeItem(b.getAttribute('data-del-mistake'));
      updateHeaderCounts();
      renderActiveWorkspace();
    });
  });
}

// -------------------------------------------------------------
// 6. SPACED REVISION (AGAIN / HARD / GOOD / EASY)
// -------------------------------------------------------------
function renderRevisionWorkspace(container) {
  const deck = getRevisionDeck();
  const dueCards = deck.filter((c) => c.isDue);
  const mastered = deck.filter((c) => c.status === 'mastered').length;
  const needsWork = deck.filter((c) => c.status === 'needs_work').length;
  const activeCard = dueCards[0] || null;

  container.innerHTML = `
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 class="text-xl font-black text-slate-900 dark:text-white">Spaced Revision Deck</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">Pulls from your Unified Saved Bank and unresolved Mistake Notebook items.</p>
        </div>
        <div class="flex flex-wrap gap-2 text-xs font-bold">
          <span class="px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">Due Today: ${dueCards.length}</span>
          <span class="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300">Needs Work: ${needsWork}</span>
          <span class="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">Mastered: ${mastered}</span>
        </div>
      </div>

      ${!activeCard ? `
        <div class="text-center py-12 space-y-3">
          <h3 class="text-lg font-black text-slate-900 dark:text-white">${deck.length === 0 ? 'Your Revision Deck Is Empty' : 'All Due Cards Reviewed Today'}</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">Bookmark vocabulary words, grammar rules, or answer practice questions to grow your Spaced Revision queue.</p>
        </div>
      ` : `
        <div class="max-w-xl mx-auto rounded-3xl border border-indigo-200 dark:border-indigo-900 bg-slate-50 dark:bg-slate-950 p-6 sm:p-8 space-y-5 text-center">
          <div class="text-[11px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">${escapeHtml(activeCard.category)} • ${escapeHtml(activeCard.sourceType)}</div>
          <div class="text-xl font-black text-slate-900 dark:text-white">${escapeHtml(activeCard.front)}</div>

          ${srsRevealed ? `
            <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200">
              ${escapeHtml(activeCard.back)}
            </div>
            <div class="grid grid-cols-4 gap-2">
              <button type="button" data-srs-grade="again" class="py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer">Again (Now)</button>
              <button type="button" data-srs-grade="hard" class="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer">Hard (1d)</button>
              <button type="button" data-srs-grade="good" class="py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">Good</button>
              <button type="button" data-srs-grade="easy" class="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">Easy</button>
            </div>
          ` : `
            <button type="button" id="pcSrsRevealBtn" class="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer">Reveal Answer</button>
          `}
        </div>
      `}
    </div>
  `;

  document.getElementById('pcSrsRevealBtn')?.addEventListener('click', () => {
    srsRevealed = true;
    renderActiveWorkspace();
  });
  container.querySelectorAll('[data-srs-grade]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!activeCard) return;
      reviewSrsCard(activeCard.id, b.getAttribute('data-srs-grade'));
      recordActivity({ kind: 'revision', type: 'Revision', section: 'Spaced Revision', questionsAttempted: 1, durationSeconds: 20 });
      srsRevealed = false;
      updateHeaderCounts();
      renderActiveWorkspace();
    });
  });
}

// -------------------------------------------------------------
// 7. QUICK PRACTICE (5 / 10 / 20 MIN DRILLS)
// -------------------------------------------------------------
function startQuickDrill(minutes) {
  const count = minutes === 5 ? 10 : minutes === 10 ? 20 : 35;
  const pool = [
    ...GRAMMAR_BANK.map((g) => ({ ...g, qKind: 'Grammar', topicLabel: g.topic })),
    ...VOCAB_EXAM_BANK.map((v) => ({ ...v, qKind: 'Vocabulary', topicLabel: `Vocab: ${v.subtype}` })),
    ...READING_PRACTICE_SET.part1.map((r) => ({ ...r, qKind: 'Reading', topicLabel: 'Reading: Sentence Comprehension' }))
  ];
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, count);

  quickSession = {
    minutes,
    questions: shuffled,
    answers: {},
    startedAtMs: Date.now(),
    durationSeconds: minutes * 60,
    submitted: false,
    result: null
  };

  if (quickTimerId) clearInterval(quickTimerId);
  quickTimerId = setInterval(() => {
    if (!quickSession || quickSession.submitted) return;
    const rem = Math.max(0, quickSession.durationSeconds - Math.floor((Date.now() - quickSession.startedAtMs) / 1000));
    const el = document.getElementById('pcQuickTimer');
    if (el) el.textContent = `${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;
    if (rem <= 0) submitQuickDrill();
  }, 1000);

  renderActiveWorkspace();
}

function submitQuickDrill() {
  if (!quickSession || quickSession.submitted) return;
  if (quickTimerId) { clearInterval(quickTimerId); quickTimerId = null; }
  quickSession.submitted = true;

  let correct = 0;
  const topicStats = {};
  quickSession.questions.forEach((q) => {
    const sel = quickSession.answers[q.id];
    const ok = sel === q.correctIndex;
    if (ok) correct += 1;
    else {
      recordMistake({
        section: `Quick Practice (${quickSession.minutes}m)`,
        topic: q.topicLabel,
        question: q.prompt,
        options: q.options,
        selectedAnswer: sel !== undefined ? q.options[sel] : '(Unanswered)',
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        source: 'quick-practice'
      });
    }
    if (!topicStats[q.topicLabel]) topicStats[q.topicLabel] = { correct: 0, total: 0 };
    topicStats[q.topicLabel].total += 1;
    if (ok) topicStats[q.topicLabel].correct += 1;
  });

  const total = quickSession.questions.length;
  const pct = Math.round((correct / total) * 100);
  const elapsed = Math.max(5, Math.round((Date.now() - quickSession.startedAtMs) / 1000));

  recordActivity({
    kind: 'practice',
    type: 'Practice',
    section: `Quick Drill (${quickSession.minutes}m)`,
    score: pct,
    questionsAttempted: total,
    correctCount: correct,
    durationSeconds: elapsed,
    topicStats
  });

  quickSession.result = { correct, total, pct, elapsed };
  updateHeaderCounts();
  renderActiveWorkspace();
}

function renderQuickWorkspace(container) {
  if (!quickSession) {
    container.innerHTML = `
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5">
        <div>
          <h2 class="text-xl font-black text-slate-900 dark:text-white">Quick Practice — Timed Focused Drills</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">Separate from the 110-minute Exam Engine. Choose a compact drill to test Grammar, Vocabulary, and Sentence Comprehension speed.</p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button type="button" data-quick-min="5" class="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-indigo-500 text-left space-y-1 cursor-pointer">
            <div class="text-lg font-black text-indigo-600 dark:text-indigo-400">5-Minute Sprint</div>
            <div class="text-xs text-slate-600 dark:text-slate-300">10 mixed Core &amp; Reading items</div>
          </button>
          <button type="button" data-quick-min="10" class="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-indigo-500 text-left space-y-1 cursor-pointer">
            <div class="text-lg font-black text-emerald-600 dark:text-emerald-400">10-Minute Drill</div>
            <div class="text-xs text-slate-600 dark:text-slate-300">20 mixed Core &amp; Reading items</div>
          </button>
          <button type="button" data-quick-min="20" class="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-indigo-500 text-left space-y-1 cursor-pointer">
            <div class="text-lg font-black text-purple-600 dark:text-purple-400">20-Minute Marathon</div>
            <div class="text-xs text-slate-600 dark:text-slate-300">35 mixed Core &amp; Reading items</div>
          </button>
        </div>
      </div>
    `;
    container.querySelectorAll('[data-quick-min]').forEach((b) => {
      b.addEventListener('click', () => startQuickDrill(parseInt(b.getAttribute('data-quick-min'), 10)));
    });
    return;
  }

  if (quickSession.submitted && quickSession.result) {
    const r = quickSession.result;
    container.innerHTML = `
      <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span class="text-xs font-black uppercase text-indigo-600 dark:text-indigo-400">Quick Drill Complete (Practice Score)</span>
            <h2 class="text-2xl font-black text-slate-900 dark:text-white">${r.correct} / ${r.total} (${r.pct}%)</h2>
            <p class="text-xs text-slate-500">Time spent: ${r.elapsed}s • Missed questions added to Mistake Notebook.</p>
          </div>
          <button type="button" id="pcQuickResetBtn" class="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer">Start Another Drill</button>
        </div>
      </div>
    `;
    document.getElementById('pcQuickResetBtn')?.addEventListener('click', () => {
      quickSession = null;
      renderActiveWorkspace();
    });
    return;
  }

  const rem = Math.max(0, quickSession.durationSeconds - Math.floor((Date.now() - quickSession.startedAtMs) / 1000));
  container.innerHTML = `
    <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <h2 class="text-lg font-black text-slate-900 dark:text-white">${quickSession.minutes}-Minute Quick Practice (${quickSession.questions.length} Qs)</h2>
        <div class="flex items-center gap-3">
          <span id="pcQuickTimer" class="font-mono text-lg font-black text-indigo-600 dark:text-indigo-400">${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}</span>
          <button type="button" id="pcQuickSubmitBtn" class="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">Finish Drill</button>
        </div>
      </div>
      <div class="space-y-4">
        ${quickSession.questions.map((q, idx) => {
          const sel = quickSession.answers[q.id];
          return `
            <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5">
              <div class="text-xs font-bold text-indigo-600 dark:text-indigo-400">Q${idx + 1} • ${escapeHtml(q.topicLabel)}</div>
              <p class="text-sm font-semibold">${escapeHtml(q.prompt)}</p>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${q.options.map((opt, oi) => `
                  <label class="flex items-center gap-2 px-3 py-2 rounded-xl border ${sel === oi ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'} text-xs sm:text-sm cursor-pointer">
                    <input type="radio" name="quick_${escapeHtml(q.id)}" value="${oi}" data-qdrill-id="${escapeHtml(q.id)}" ${sel === oi ? 'checked' : ''}>
                    <span>${escapeHtml(opt)}</span>
                  </label>
                `).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  container.querySelectorAll('[data-qdrill-id]').forEach((inp) => {
    inp.addEventListener('change', (e) => {
      quickSession.answers[inp.getAttribute('data-qdrill-id')] = parseInt(e.target.value, 10);
      renderActiveWorkspace();
    });
  });
  document.getElementById('pcQuickSubmitBtn')?.addEventListener('click', submitQuickDrill);
}

function renderActiveWorkspace() {
  const container = document.getElementById('pcWorkspaceContainer');
  if (!container) return;

  if (activeWorkspace === 'grammar') renderGrammarWorkspace(container);
  else if (activeWorkspace === 'vocabulary') renderVocabularyWorkspace(container);
  else if (activeWorkspace === 'reading') renderReadingWorkspace(container);
  else if (activeWorkspace === 'writing') renderWritingWorkspace(container);
  else if (activeWorkspace === 'mistakes') renderMistakesWorkspace(container);
  else if (activeWorkspace === 'revision') renderRevisionWorkspace(container);
  else if (activeWorkspace === 'quick') renderQuickWorkspace(container);
}

document.addEventListener('DOMContentLoaded', () => {
  updateHeaderGreetings();
  updateHeaderCounts();

  document.querySelectorAll('.pc-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setWorkspace(btn.getAttribute('data-workspace'));
    });
  });

  window.addEventListener('engi_saved_items_change', updateHeaderCounts);
  window.addEventListener('engi_mistakes_change', updateHeaderCounts);

  const hash = (window.location.hash || '').replace('#', '');
  setWorkspace(hash || 'grammar');
});
