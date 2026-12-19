/**
 * practice-centre.js
 * Implements the 7 workspaces of the ECS Practice Centre:
 *  1. Grammar Practice (13 syllabus topics, 3 options, instant explanations, mistake capture)
 *  2. Vocabulary Practice (4 subtypes + searchable study cards with TTS & bookmarking)
 *  3. Reading Practice (Multi-paper Parts 1-4 w/ Submit & Review, Mistake capture & Dashboard sync)
 *  4. Writing Practice (Multi-paper Parts 1-4 w/ persistent live drafts, task-specific AI rubrics, full history)
 *  5. Mistake Notebook (filter, review, mark understood, remove)
 *  6. Spaced Revision (Again/Hard/Good/Easy SM-2 scheduling with genuine active duration)
 *  7. Quick Practice (5m / 10m / 20m timed drills separate from the Exam Engine)
 */

import {
  GRAMMAR_TOPICS,
  GRAMMAR_BANK,
  VOCAB_EXAM_BANK,
  VOCAB_STUDY_CARDS,
  READING_SETS,
  WRITING_SETS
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
  reviewSrsCard,
  getWritingPracticeHistory,
  saveWritingPracticeRecord,
  getWritingDrafts,
  saveWritingDraft,
  clearWritingDraft
} from './progress-engine.js';
import { speakTextWithGender } from './tts-engine.js';
import { callGeminiAPI } from './api-handler.js';
import { updateHeaderGreetings, showToast } from './onboarding-modal.js';
import { escapeHtml, countWords, announceToScreenReader } from './shared-utils.js';

let activeWorkspace = 'grammar';
let grammarTopicFilter = 'All';
let grammarAnswers = {};
let grammarFirstInteractionMs = null;

let vocabSubTab = 'quiz';
let vocabSubtypeFilter = 'All';
let vocabSearch = '';
let vocabAnswers = {};
let vocabFirstInteractionMs = null;

let readingSetIdx = 1; // Default to Practice Set B (distinct from Mock Paper A)
let readingPartTab = 'part1';
let readingState = createReadingState(readingSetIdx);
let readingPartStartedAt = {};

let writingSetIdx = 1; // Default to Practice Set B (distinct from Mock Set A)
let writingPartTab = 'part1';
let writingFirstInputMs = null;
let lastWritingResult = null;
let isEvaluatingWriting = false;

let mistakeFilter = 'pending';
let srsRevealed = false;
let srsCardPresentedAt = Date.now();
let quickSession = null;
let quickTimerId = null;

function createReadingState(setIdx) {
  const set = READING_SETS[setIdx] || READING_SETS[0];
  return {
    p1Answers: {},
    p1Submitted: false,
    p2Orders: Object.fromEntries(
      set.part2.tasks.map((task) => [task.id, task.sentences.map((s) => s.id)])
    ),
    p2Submitted: false,
    p3Answers: {},
    p3Submitted: false,
    p4Answers: {},
    p4Submitted: false
  };
}

function measureActiveSeconds(startedAtMs, maxSeconds = 2400) {
  if (!startedAtMs) return 0;
  const diff = Math.round((Date.now() - startedAtMs) / 1000);
  return Math.max(1, Math.min(maxSeconds, diff));
}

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
    btn.classList.toggle('bg-[#167A68]', isTarget);
    btn.classList.toggle('text-white', isTarget);
    btn.classList.toggle('border-[#167A68]', isTarget);
    btn.classList.toggle('text-[#172B3A]', !isTarget);
    btn.classList.toggle('hover:bg-[#EDF1EE]', !isTarget);
  });

  if (activeWorkspace === 'revision') {
    srsCardPresentedAt = Date.now();
  }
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
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-5">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DDE4DF] pb-4">
        <div>
          <h2 class="text-xl font-black text-[#172B3A]">Grammar Practice — 13 Syllabus Topics (${GRAMMAR_BANK.length} Qs)</h2>
          <p class="text-xs text-[#64727D]">Matches official Core Grammar format (3 options). Wrong answers automatically save to your Mistake Notebook.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <select id="pcGrammarTopicSelect" aria-label="Filter Grammar Topic" class="px-3.5 py-2 rounded-xl border border-[#DDE4DF] bg-[#F5F6F2] text-xs font-bold text-[#172B3A]">
            <option value="All" ${grammarTopicFilter === 'All' ? 'selected' : ''}>All 13 Topics (${GRAMMAR_BANK.length} Qs)</option>
            ${GRAMMAR_TOPICS.map((t) => `<option value="${escapeHtml(t)}" ${grammarTopicFilter === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
          </select>
          <button type="button" id="pcSaveGrammarDrillBtn" class="px-4 py-2 rounded-xl bg-[#167A68] hover:bg-[#105B50] text-white text-xs font-bold cursor-pointer tabular-nums">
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
            <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 p-4 sm:p-5 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-[#167A68] tabular-nums">Q${idx + 1} • ${escapeHtml(q.topic)}</span>
                ${isAnswered ? `<span class="text-xs font-black ${isCorrect ? 'text-[#15803D]' : 'text-[#B91C1C]'}">${isCorrect ? '✓ Correct' : '✕ Needs Review'}</span>` : ''}
              </div>
              <p class="text-sm font-semibold text-[#172B3A]">${escapeHtml(q.prompt)}</p>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                ${q.options.map((opt, optIdx) => {
                  let cls = 'border-[#DDE4DF] bg-white text-[#172B3A] hover:border-[#167A68]';
                  if (isAnswered) {
                    if (optIdx === q.correctIndex) cls = 'border-[#15803D] bg-[#DCFCE7] text-[#15803D] font-bold';
                    else if (optIdx === sel) cls = 'border-[#B91C1C] bg-[#FEE2E2] text-[#B91C1C]';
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
                <div class="p-3 rounded-xl bg-white border border-[#DDE4DF] text-xs text-[#64727D] flex flex-wrap items-center justify-between gap-2">
                  <span><strong class="text-[#172B3A]">Explanation:</strong> ${escapeHtml(q.explanation)}</span>
                  <button type="button" data-save-gram-rule="${escapeHtml(q.id)}" class="px-2.5 py-1 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-bold cursor-pointer">Bookmark Rule</button>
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
      if (!grammarFirstInteractionMs) grammarFirstInteractionMs = Date.now();
      const qid = btn.getAttribute('data-gram-qid');
      const optIdx = parseInt(btn.getAttribute('data-opt-idx'), 10);
      const q = GRAMMAR_BANK.find((item) => item.id === qid);
      if (!q) return;
      grammarAnswers[qid] = optIdx;
      if (optIdx !== q.correctIndex) {
        recordMistake({
          questionId: q.id,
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
    const dur = measureActiveSeconds(grammarFirstInteractionMs);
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
    grammarFirstInteractionMs = null;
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

  const answeredCount = filteredQuiz.filter((q) => vocabAnswers[q.id] !== undefined).length;
  const correctCount = filteredQuiz.filter((q) => vocabAnswers[q.id] === q.correctIndex).length;

  const filteredCards = VOCAB_STUDY_CARDS.filter((c) => {
    if (!vocabSearch.trim()) return true;
    const q = vocabSearch.toLowerCase();
    return c.word.toLowerCase().includes(q) || c.definition.toLowerCase().includes(q) || c.romanUrdu.toLowerCase().includes(q) || c.category.toLowerCase().includes(q);
  });

  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE4DF] pb-4">
        <div>
          <h2 class="text-xl font-black text-[#172B3A]">Vocabulary Practice (${VOCAB_EXAM_BANK.length} Items + ${VOCAB_STUDY_CARDS.length} Study Cards)</h2>
          <p class="text-xs text-[#64727D]">Practice Word Matching, Definitions, Usage, and Collocations, or browse Roman Urdu study cards with speech synthesis.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" data-vtab="quiz" class="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer border ${vocabSubTab === 'quiz' ? 'bg-[#167A68] text-white border-[#167A68]' : 'bg-[#EDF1EE] text-[#172B3A] border-[#DDE4DF]'}">4-Subtype Quiz</button>
          <button type="button" data-vtab="cards" class="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer border ${vocabSubTab === 'cards' ? 'bg-[#167A68] text-white border-[#167A68]' : 'bg-[#EDF1EE] text-[#172B3A] border-[#DDE4DF]'}">Study Cards &amp; Audio</button>
        </div>
      </div>

      ${vocabSubTab === 'quiz' ? `
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap gap-2">
            ${subtypes.map((st) => `
              <button type="button" data-vsub="${escapeHtml(st)}" class="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${vocabSubtypeFilter === st ? 'bg-[#167A68] text-white border-[#167A68]' : 'bg-white border-[#DDE4DF] text-[#64727D] hover:text-[#172B3A]'}">${escapeHtml(st)}</button>
            `).join('')}
          </div>
          <button type="button" id="pcSaveVocabDrillBtn" class="px-4 py-2 rounded-xl bg-[#B58A43] hover:opacity-90 text-white text-xs font-bold cursor-pointer tabular-nums">
            Log Vocab Progress (${correctCount}/${answeredCount || 0})
          </button>
        </div>
        <div class="space-y-4">
          ${filteredQuiz.map((q, idx) => {
            const sel = vocabAnswers[q.id];
            const isAns = sel !== undefined;
            return `
              <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 p-4 space-y-3">
                <div class="flex justify-between text-xs font-bold text-[#167A68]">
                  <span class="tabular-nums">Q${idx + 1} • ${escapeHtml(q.subtype)}</span>
                  ${isAns ? `<span class="${sel === q.correctIndex ? 'text-[#15803D]' : 'text-[#B91C1C]'}">${sel === q.correctIndex ? '✓ Correct' : '✕ Incorrect'}</span>` : ''}
                </div>
                <p class="text-sm font-semibold text-[#172B3A]">${escapeHtml(q.prompt)}</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  ${q.options.map((opt, oIdx) => {
                    let cls = 'border-[#DDE4DF] bg-white text-[#172B3A] hover:border-[#167A68]';
                    if (isAns) {
                      if (oIdx === q.correctIndex) cls = 'border-[#15803D] bg-[#DCFCE7] text-[#15803D] font-bold';
                      else if (oIdx === sel) cls = 'border-[#B91C1C] bg-[#FEE2E2] text-[#B91C1C]';
                    }
                    return `<button type="button" data-voc-qid="${escapeHtml(q.id)}" data-opt-idx="${oIdx}" class="pc-voc-opt text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm cursor-pointer ${cls}">${escapeHtml(opt)}</button>`;
                  }).join('')}
                </div>
                ${isAns ? `<p class="text-xs text-[#64727D]"><strong class="text-[#172B3A]">Note:</strong> ${escapeHtml(q.explanation)} (${escapeHtml(q.romanUrdu)})</p>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div>
          <input id="pcVocabSearch" type="search" value="${escapeHtml(vocabSearch)}" placeholder="Search word, category, or Roman Urdu..."
            class="w-full sm:w-96 px-4 py-2.5 rounded-xl border border-[#DDE4DF] bg-[#F5F6F2] text-sm text-[#172B3A]">
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${filteredCards.map((c) => {
            const saved = isItemSaved('vocab', c.word);
            return `
              <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 p-5 space-y-3">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <span class="text-[10px] font-black uppercase tracking-wider text-[#B58A43]">${escapeHtml(c.category)}</span>
                    <h3 class="text-xl font-black text-[#172B3A]">${escapeHtml(c.word)}</h3>
                  </div>
                  <div class="flex gap-1.5">
                    <button type="button" data-speak-word="${escapeHtml(c.audioText)}" class="px-2.5 py-1.5 rounded-xl bg-white border border-[#DDE4DF] text-xs font-bold text-[#172B3A] hover:bg-[#F5F6F2] cursor-pointer">Listen</button>
                    <button type="button" data-save-vocab="${escapeHtml(c.word)}" class="px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${saved ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]' : 'bg-white border-[#DDE4DF] text-[#172B3A]'}">${saved ? '✓ Saved' : 'Bookmark'}</button>
                  </div>
                </div>
                <p class="text-xs text-[#172B3A]">${escapeHtml(c.definition)}</p>
                <p class="text-xs font-semibold text-[#167A68]">Roman Urdu: ${escapeHtml(c.romanUrdu)}</p>
                <p class="text-xs italic text-[#64727D]">"${escapeHtml(c.example)}"</p>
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
      if (!vocabFirstInteractionMs) vocabFirstInteractionMs = Date.now();
      const qid = b.getAttribute('data-voc-qid');
      const idx = parseInt(b.getAttribute('data-opt-idx'), 10);
      const q = VOCAB_EXAM_BANK.find((x) => x.id === qid);
      if (!q) return;
      vocabAnswers[qid] = idx;
      if (idx !== q.correctIndex) {
        recordMistake({
          questionId: q.id,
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

  document.getElementById('pcSaveVocabDrillBtn')?.addEventListener('click', () => {
    if (answeredCount === 0) {
      showToast('Answer at least one vocabulary item first.', 'warning');
      return;
    }
    const topicStats = {};
    filteredQuiz.forEach((q) => {
      if (vocabAnswers[q.id] === undefined) return;
      const t = `Vocabulary: ${q.subtype}`;
      if (!topicStats[t]) topicStats[t] = { correct: 0, total: 0 };
      topicStats[t].total += 1;
      if (vocabAnswers[q.id] === q.correctIndex) topicStats[t].correct += 1;
    });
    const dur = measureActiveSeconds(vocabFirstInteractionMs);
    const pct = Math.round((correctCount / answeredCount) * 100);
    recordActivity({
      kind: 'practice',
      type: 'Practice',
      section: `Vocabulary Practice (${vocabSubtypeFilter})`,
      score: pct,
      questionsAttempted: answeredCount,
      correctCount,
      durationSeconds: dur,
      topicStats
    });
    vocabFirstInteractionMs = null;
    showToast(`Logged ${correctCount}/${answeredCount} (${pct}%) to Student Dashboard!`, 'success');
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
// 3. READING PRACTICE (MULTI-PAPER PARTS 1-4 W/ SUBMIT & REVIEW)
// -------------------------------------------------------------
function markReadingStarted(partKey) {
  if (!readingPartStartedAt[partKey]) {
    readingPartStartedAt[partKey] = Date.now();
  }
}

function renderReadingWorkspace(container) {
  const activeSet = READING_SETS[readingSetIdx] || READING_SETS[0];
  const p1Questions = activeSet.part1.questions;
  const p2Tasks = activeSet.part2.tasks;
  const p3 = activeSet.part3;
  const p4 = activeSet.part4;

  const p1Score = p1Questions.filter((q) => readingState.p1Answers[q.id] === q.correctIndex).length;
  const p2Score = p2Tasks.reduce((sum, task) => {
    const order = readingState.p2Orders[task.id] || [];
    const sMap = Object.fromEntries(task.sentences.map((s) => [s.id, s]));
    return sum + order.filter((sid, idx) => sMap[sid]?.correctPosition === idx).length;
  }, 0);
  const p2Total = p2Tasks.reduce((sum, t) => sum + t.sentences.length, 0);
  const p3Score = p3.statements.filter((st) => readingState.p3Answers[st.id] === st.correctPerson).length;
  const p4Score = p4.paragraphs.filter((para) => readingState.p4Answers[para.num] === para.correctHeadingId).length;

  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-5">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#DDE4DF] pb-4">
        <div>
          <h2 class="text-xl font-black text-[#172B3A]">Reading Practice (All 4 ICAP ECS Formats)</h2>
          <p class="text-xs text-[#64727D]">Select a reading paper, complete all items in a part, and submit to record accuracy &amp; capture mistakes.</p>
        </div>
        <select id="pcReadingSetSelect" aria-label="Choose Reading Practice Paper"
          class="px-3.5 py-2 rounded-xl border border-[#DDE4DF] bg-[#F5F6F2] text-xs font-bold text-[#172B3A]">
          ${READING_SETS.map((s, idx) => `<option value="${idx}" ${readingSetIdx === idx ? 'selected' : ''}>${escapeHtml(s.label)}</option>`).join('')}
        </select>
      </div>

      <div class="flex flex-wrap gap-1.5">
        ${[['part1', 'Part 1: Sentences (5)'], ['part2', 'Part 2: Cohesion (2 Tasks)'], ['part3', 'Part 3: Opinions (7)'], ['part4', 'Part 4: Headings (7)']].map(([k, lbl]) => `
          <button type="button" data-rpart="${k}" class="px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${readingPartTab === k ? 'bg-[#167A68] text-white border-[#167A68]' : 'bg-[#EDF1EE] text-[#172B3A] border-[#DDE4DF]'}">${lbl}</button>
        `).join('')}
      </div>

      ${readingPartTab === 'part1' ? `
        <div class="space-y-4">
          ${p1Questions.map((q, idx) => {
            const sel = readingState.p1Answers[q.id];
            const showReview = readingState.p1Submitted;
            return `
              <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 p-4 space-y-2.5">
                <p class="text-sm font-semibold text-[#172B3A]">${idx + 1}. ${escapeHtml(q.prompt)}</p>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  ${q.options.map((o, oi) => {
                    let cls = sel === oi ? 'border-[#167A68] bg-[#E8F3F0] text-[#105B50] font-bold' : 'border-[#DDE4DF] bg-white text-[#172B3A] hover:border-[#167A68]';
                    if (showReview) {
                      if (oi === q.correctIndex) cls = 'border-[#15803D] bg-[#DCFCE7] text-[#15803D] font-bold';
                      else if (oi === sel) cls = 'border-[#B91C1C] bg-[#FEE2E2] text-[#B91C1C]';
                    }
                    return `<button type="button" data-rp1-qid="${escapeHtml(q.id)}" data-opt-idx="${oi}" ${showReview ? 'disabled' : ''} class="pc-rp1-opt px-3 py-2 rounded-xl border text-xs sm:text-sm text-left cursor-pointer disabled:cursor-default ${cls}">${escapeHtml(o)}</button>`;
                  }).join('')}
                </div>
                ${showReview ? `<p class="text-xs text-[#64727D]"><strong class="text-[#172B3A]">Note:</strong> ${escapeHtml(q.explanation)}</p>` : ''}
              </div>
            `;
          }).join('')}
          <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
            ${readingState.p1Submitted ? `
              <div class="text-xs font-bold text-[#15803D] bg-[#DCFCE7] border border-[#86EFAC] px-4 py-2 rounded-xl tabular-nums">
                Part 1 Score: ${p1Score}/${p1Questions.length} (${Math.round((p1Score / p1Questions.length) * 100)}%) — Saved to Dashboard &amp; Mistakes Captured
              </div>
              <button type="button" data-reset-reading="part1" class="px-4 py-2 rounded-xl border border-[#DDE4DF] bg-[#EDF1EE] text-xs font-bold text-[#172B3A] cursor-pointer">Retry Part 1</button>
            ` : `
              <button type="button" id="pcSubmitRP1Btn" class="px-5 py-2.5 rounded-xl bg-[#167A68] hover:bg-[#105B50] text-white text-xs font-bold cursor-pointer">Submit Part 1 &amp; Check Answers</button>
            `}
          </div>
        </div>
      ` : ''}

      ${readingPartTab === 'part2' ? `
        <div class="space-y-5">
          ${p2Tasks.map((task, tIdx) => {
            const order = readingState.p2Orders[task.id] || [];
            const sMap = Object.fromEntries(task.sentences.map((s) => [s.id, s]));
            const taskCorrect = order.filter((sid, idx) => sMap[sid]?.correctPosition === idx).length;
            return `
              <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 p-4 sm:p-5 space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <h3 class="text-sm font-black text-[#172B3A]">${escapeHtml(task.title)}</h3>
                  ${readingState.p2Submitted ? `<span class="text-xs font-bold px-2.5 py-1 rounded-md border ${taskCorrect === 5 ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]' : 'bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]'} tabular-nums">${taskCorrect}/5 Matched</span>` : ''}
                </div>
                <div class="p-3.5 rounded-xl bg-[#E8F3F0] border border-[#167A68]/30 text-xs sm:text-sm font-semibold text-[#105B50]">
                  ${escapeHtml(task.fixedFirstSentence)}
                </div>
                <ol class="space-y-2">
                  ${order.map((sid, idx) => {
                    const isPosOk = readingState.p2Submitted && sMap[sid]?.correctPosition === idx;
                    const isPosWrong = readingState.p2Submitted && !isPosOk;
                    return `
                      <li class="flex items-start justify-between gap-3 p-3.5 rounded-xl border ${isPosOk ? 'border-[#15803D] bg-[#DCFCE7]/50' : isPosWrong ? 'border-[#B91C1C] bg-[#FEE2E2]/50' : 'border-[#DDE4DF] bg-white'}">
                        <div class="flex gap-3">
                          <span class="w-6 h-6 rounded-lg bg-[#EDF1EE] border border-[#DDE4DF] text-[#167A68] text-xs font-black flex items-center justify-center shrink-0 tabular-nums">${idx + 2}</span>
                          <span class="text-xs sm:text-sm text-[#172B3A]">${escapeHtml(sMap[sid]?.text || '')}</span>
                        </div>
                        <div class="flex gap-1 shrink-0">
                          <button type="button" data-pc-move="up" data-task-id="${escapeHtml(task.id)}" data-idx="${idx}" ${idx === 0 || readingState.p2Submitted ? 'disabled' : ''} class="px-2 py-1 rounded-lg border border-[#DDE4DF] bg-[#F5F6F2] text-xs font-bold disabled:opacity-40 cursor-pointer">↑</button>
                          <button type="button" data-pc-move="down" data-task-id="${escapeHtml(task.id)}" data-idx="${idx}" ${idx === order.length - 1 || readingState.p2Submitted ? 'disabled' : ''} class="px-2 py-1 rounded-lg border border-[#DDE4DF] bg-[#F5F6F2] text-xs font-bold disabled:opacity-40 cursor-pointer">↓</button>
                        </div>
                      </li>
                    `;
                  }).join('')}
                </ol>
                ${readingState.p2Submitted ? `<p class="text-xs text-[#64727D]"><strong class="text-[#172B3A]">Task ${tIdx + 1} Guide:</strong> ${escapeHtml(task.explanation)}</p>` : ''}
              </div>
            `;
          }).join('')}
          <div class="flex flex-wrap items-center justify-between gap-3">
            ${readingState.p2Submitted ? `
              <div class="text-xs font-bold text-[#15803D] bg-[#DCFCE7] border border-[#86EFAC] px-4 py-2 rounded-xl tabular-nums">
                Part 2 Combined Score: ${p2Score}/${p2Total} (${Math.round((p2Score / p2Total) * 100)}%) — Logged to Dashboard
              </div>
              <button type="button" data-reset-reading="part2" class="px-4 py-2 rounded-xl border border-[#DDE4DF] bg-[#EDF1EE] text-xs font-bold text-[#172B3A] cursor-pointer">Retry Part 2</button>
            ` : `
              <button type="button" id="pcSubmitRP2Btn" class="px-5 py-2.5 rounded-xl bg-[#167A68] hover:bg-[#105B50] text-white text-xs font-bold cursor-pointer">Submit Both Part 2 Tasks</button>
            `}
          </div>
        </div>
      ` : ''}

      ${readingPartTab === 'part3' ? `
        <div class="space-y-4">
          <div class="text-xs font-bold text-[#167A68]">${escapeHtml(p3.topic)}</div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            ${p3.people.map((person) => `
              <div class="p-4 rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 space-y-1.5">
                <h3 class="text-xs font-black text-[#167A68]">${escapeHtml(person.name)}</h3>
                <p class="text-xs text-[#172B3A] leading-relaxed">${escapeHtml(person.text)}</p>
              </div>
            `).join('')}
          </div>
          <div class="space-y-2.5">
            ${p3.statements.map((st, idx) => {
              const val = readingState.p3Answers[st.id] || '';
              const showReview = readingState.p3Submitted;
              const isOk = val === st.correctPerson;
              return `
                <div class="p-3.5 rounded-xl border ${showReview ? (isOk ? 'border-[#86EFAC] bg-[#DCFCE7]/40' : 'border-[#FCA5A5] bg-[#FEE2E2]/40') : 'border-[#DDE4DF] bg-white'} space-y-1.5">
                  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span class="text-xs font-medium text-[#172B3A]">${idx + 1}. ${escapeHtml(st.statement)}</span>
                    <div class="flex items-center gap-2 shrink-0">
                      <select data-rp3-id="${escapeHtml(st.id)}" ${showReview ? 'disabled' : ''} class="px-3 py-1.5 rounded-xl border border-[#DDE4DF] bg-[#F5F6F2] text-xs font-bold text-[#172B3A]">
                        <option value="">-- Person --</option>
                        ${['A', 'B', 'C', 'D'].map((l) => `<option value="${l}" ${val === l ? 'selected' : ''}>Person ${l}</option>`).join('')}
                      </select>
                      ${showReview ? `<span class="text-xs font-bold ${isOk ? 'text-[#15803D]' : 'text-[#B91C1C]'}">${isOk ? '✓' : `Ans: Person ${st.correctPerson}`}</span>` : ''}
                    </div>
                  </div>
                  ${showReview ? `<p class="text-[11px] text-[#64727D]">${escapeHtml(st.explanation)}</p>` : ''}
                </div>
              `;
            }).join('')}
          </div>
          <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
            ${readingState.p3Submitted ? `
              <div class="text-xs font-bold text-[#15803D] bg-[#DCFCE7] border border-[#86EFAC] px-4 py-2 rounded-xl tabular-nums">
                Part 3 Score: ${p3Score}/${p3.statements.length} (${Math.round((p3Score / p3.statements.length) * 100)}%) — Logged to Dashboard
              </div>
              <button type="button" data-reset-reading="part3" class="px-4 py-2 rounded-xl border border-[#DDE4DF] bg-[#EDF1EE] text-xs font-bold text-[#172B3A] cursor-pointer">Retry Part 3</button>
            ` : `
              <button type="button" id="pcSubmitRP3Btn" class="px-5 py-2.5 rounded-xl bg-[#167A68] hover:bg-[#105B50] text-white text-xs font-bold cursor-pointer">Submit Part 3 &amp; Check Answers</button>
            `}
          </div>
        </div>
      ` : ''}

      ${readingPartTab === 'part4' ? `
        <div class="space-y-4">
          <div class="p-4 rounded-xl bg-[#E8F3F0] border border-[#167A68]/30 text-xs space-y-1.5">
            <div class="font-black uppercase text-[#167A68]">${escapeHtml(p4.passageTitle)} — 8 Headings (7 Match, 1 Unused)</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[#172B3A]">${p4.headings.map((h) => `<div><strong>${escapeHtml(h.id)}:</strong> ${escapeHtml(h.text)}</div>`).join('')}</div>
          </div>
          ${p4.paragraphs.map((para) => {
            const val = readingState.p4Answers[para.num] || '';
            const showReview = readingState.p4Submitted;
            const isOk = val === para.correctHeadingId;
            return `
              <div class="p-4 rounded-xl border ${showReview ? (isOk ? 'border-[#86EFAC] bg-[#DCFCE7]/40' : 'border-[#FCA5A5] bg-[#FEE2E2]/40') : 'border-[#DDE4DF] bg-[#EDF1EE]/40'} space-y-2">
                <div class="flex flex-wrap justify-between items-center gap-2">
                  <span class="text-xs font-black text-[#172B3A]">Paragraph ${para.num}</span>
                  <div class="flex items-center gap-2">
                    <select data-rp4-num="${para.num}" ${showReview ? 'disabled' : ''} class="px-3 py-1.5 rounded-xl border border-[#DDE4DF] bg-white text-xs font-bold text-[#172B3A]">
                      <option value="">-- Heading --</option>
                      ${p4.headings.map((h) => `<option value="${escapeHtml(h.id)}" ${val === h.id ? 'selected' : ''}>${escapeHtml(h.id)}</option>`).join('')}
                    </select>
                    ${showReview ? `<span class="text-xs font-bold ${isOk ? 'text-[#15803D]' : 'text-[#B91C1C]'}">${isOk ? '✓' : `Ans: ${para.correctHeadingId}`}</span>` : ''}
                  </div>
                </div>
                <p class="text-xs sm:text-sm text-[#172B3A] leading-relaxed">${escapeHtml(para.text)}</p>
              </div>
            `;
          }).join('')}
          <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
            ${readingState.p4Submitted ? `
              <div class="text-xs font-bold text-[#15803D] bg-[#DCFCE7] border border-[#86EFAC] px-4 py-2 rounded-xl tabular-nums">
                Part 4 Score: ${p4Score}/${p4.paragraphs.length} (${Math.round((p4Score / p4.paragraphs.length) * 100)}%) — Logged to Dashboard
              </div>
              <button type="button" data-reset-reading="part4" class="px-4 py-2 rounded-xl border border-[#DDE4DF] bg-[#EDF1EE] text-xs font-bold text-[#172B3A] cursor-pointer">Retry Part 4</button>
            ` : `
              <button type="button" id="pcSubmitRP4Btn" class="px-5 py-2.5 rounded-xl bg-[#167A68] hover:bg-[#105B50] text-white text-xs font-bold cursor-pointer">Submit Part 4 &amp; Check Answers</button>
            `}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  document.getElementById('pcReadingSetSelect')?.addEventListener('change', (e) => {
    readingSetIdx = parseInt(e.target.value, 10) || 0;
    readingState = createReadingState(readingSetIdx);
    readingPartStartedAt = {};
    renderActiveWorkspace();
  });

  container.querySelectorAll('[data-rpart]').forEach((b) => {
    b.addEventListener('click', () => { readingPartTab = b.getAttribute('data-rpart'); renderActiveWorkspace(); });
  });

  container.querySelectorAll('.pc-rp1-opt').forEach((b) => {
    b.addEventListener('click', () => {
      if (readingState.p1Submitted) return;
      markReadingStarted('part1');
      readingState.p1Answers[b.getAttribute('data-rp1-qid')] = parseInt(b.getAttribute('data-opt-idx'), 10);
      renderActiveWorkspace();
    });
  });

  document.getElementById('pcSubmitRP1Btn')?.addEventListener('click', () => {
    readingState.p1Submitted = true;
    p1Questions.forEach((item) => {
      const sel = readingState.p1Answers[item.id];
      if (sel !== item.correctIndex) {
        recordMistake({
          questionId: item.id,
          section: 'Reading Part 1',
          topic: 'Sentence Comprehension',
          question: item.prompt,
          options: item.options,
          selectedAnswer: sel !== undefined ? item.options[sel] : '(Unanswered)',
          correctAnswer: item.options[item.correctIndex],
          explanation: item.explanation,
          source: 'practice-centre-reading'
        });
      }
    });
    const correct = p1Questions.filter((q) => readingState.p1Answers[q.id] === q.correctIndex).length;
    const pct = Math.round((correct / p1Questions.length) * 100);
    recordActivity({
      kind: 'practice',
      type: 'Reading',
      section: `Reading Part 1 (${activeSet.label})`,
      score: pct,
      questionsAttempted: p1Questions.length,
      correctCount: correct,
      durationSeconds: measureActiveSeconds(readingPartStartedAt.part1),
      topicStats: { 'Reading: Sentence Comprehension': { correct, total: p1Questions.length } }
    });
    updateHeaderCounts();
    renderActiveWorkspace();
  });

  container.querySelectorAll('[data-pc-move]').forEach((b) => {
    b.addEventListener('click', () => {
      if (readingState.p2Submitted) return;
      markReadingStarted('part2');
      const taskId = b.getAttribute('data-task-id');
      const idx = parseInt(b.getAttribute('data-idx'), 10);
      const dir = b.getAttribute('data-pc-move');
      const arr = readingState.p2Orders[taskId];
      if (!Array.isArray(arr)) return;
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= arr.length) return;
      const [m] = arr.splice(idx, 1);
      arr.splice(target, 0, m);
      announceToScreenReader(`Moved sentence to position ${target + 2}`);
      renderActiveWorkspace();
    });
  });

  document.getElementById('pcSubmitRP2Btn')?.addEventListener('click', () => {
    readingState.p2Submitted = true;
    let totalCorrect = 0;
    let totalPositions = 0;
    p2Tasks.forEach((task) => {
      const order = readingState.p2Orders[task.id] || [];
      const sMap = Object.fromEntries(task.sentences.map((s) => [s.id, s]));
      const canonical = [...task.sentences].sort((a, b) => a.correctPosition - b.correctPosition);
      const okCount = order.filter((sid, idx) => sMap[sid]?.correctPosition === idx).length;
      totalCorrect += okCount;
      totalPositions += task.sentences.length;
      if (okCount < task.sentences.length) {
        recordMistake({
          questionId: task.id,
          section: 'Reading Part 2',
          topic: 'Text Cohesion',
          question: `${task.title}: ${task.fixedFirstSentence}`,
          options: canonical.map((s, i) => `Pos ${i + 2}: ${s.text}`),
          selectedAnswer: `${okCount}/5 matched`,
          correctAnswer: canonical.map((s, i) => `${i + 2}. ${s.text}`).join(' | '),
          explanation: task.explanation,
          source: 'practice-centre-reading'
        });
      }
    });
    const pct = Math.round((totalCorrect / Math.max(1, totalPositions)) * 100);
    recordActivity({
      kind: 'practice',
      type: 'Reading',
      section: `Reading Part 2 (${activeSet.label})`,
      score: pct,
      questionsAttempted: totalPositions,
      correctCount: totalCorrect,
      durationSeconds: measureActiveSeconds(readingPartStartedAt.part2),
      topicStats: { 'Reading: Text Cohesion': { correct: totalCorrect, total: totalPositions } }
    });
    updateHeaderCounts();
    renderActiveWorkspace();
  });

  container.querySelectorAll('[data-rp3-id]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      if (readingState.p3Submitted) return;
      markReadingStarted('part3');
      readingState.p3Answers[sel.getAttribute('data-rp3-id')] = e.target.value;
    });
  });

  document.getElementById('pcSubmitRP3Btn')?.addEventListener('click', () => {
    readingState.p3Submitted = true;
    let correct = 0;
    p3.statements.forEach((st) => {
      const sel = readingState.p3Answers[st.id] || '';
      if (sel === st.correctPerson) correct += 1;
      else {
        recordMistake({
          questionId: st.id,
          section: 'Reading Part 3',
          topic: 'Opinion Matching',
          question: `${p3.topic}: "${st.statement}"`,
          options: ['Person A', 'Person B', 'Person C', 'Person D'],
          selectedAnswer: sel ? `Person ${sel}` : '(Unanswered)',
          correctAnswer: `Person ${st.correctPerson}`,
          explanation: st.explanation,
          source: 'practice-centre-reading'
        });
      }
    });
    const pct = Math.round((correct / p3.statements.length) * 100);
    recordActivity({
      kind: 'practice',
      type: 'Reading',
      section: `Reading Part 3 (${activeSet.label})`,
      score: pct,
      questionsAttempted: p3.statements.length,
      correctCount: correct,
      durationSeconds: measureActiveSeconds(readingPartStartedAt.part3),
      topicStats: { 'Reading: Opinion Matching': { correct, total: p3.statements.length } }
    });
    updateHeaderCounts();
    renderActiveWorkspace();
  });

  container.querySelectorAll('[data-rp4-num]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      if (readingState.p4Submitted) return;
      markReadingStarted('part4');
      readingState.p4Answers[sel.getAttribute('data-rp4-num')] = e.target.value;
    });
  });

  document.getElementById('pcSubmitRP4Btn')?.addEventListener('click', () => {
    readingState.p4Submitted = true;
    const hMap = Object.fromEntries(p4.headings.map((h) => [h.id, `${h.id}: ${h.text}`]));
    let correct = 0;
    p4.paragraphs.forEach((para) => {
      const sel = readingState.p4Answers[para.num] || '';
      if (sel === para.correctHeadingId) correct += 1;
      else {
        recordMistake({
          questionId: `${activeSet.id}_p${para.num}`,
          section: 'Reading Part 4',
          topic: 'Heading Match',
          question: `${p4.passageTitle} — Paragraph ${para.num}: "${para.text.slice(0, 140)}..."`,
          options: p4.headings.map((h) => `${h.id}: ${h.text}`),
          selectedAnswer: sel ? (hMap[sel] || sel) : '(Unanswered)',
          correctAnswer: hMap[para.correctHeadingId] || para.correctHeadingId,
          explanation: `Paragraph ${para.num} matches ${hMap[para.correctHeadingId] || para.correctHeadingId}.`,
          source: 'practice-centre-reading'
        });
      }
    });
    const pct = Math.round((correct / p4.paragraphs.length) * 100);
    recordActivity({
      kind: 'practice',
      type: 'Reading',
      section: `Reading Part 4 (${activeSet.label})`,
      score: pct,
      questionsAttempted: p4.paragraphs.length,
      correctCount: correct,
      durationSeconds: measureActiveSeconds(readingPartStartedAt.part4),
      topicStats: { 'Reading: Heading Match': { correct, total: p4.paragraphs.length } }
    });
    updateHeaderCounts();
    renderActiveWorkspace();
  });

  container.querySelectorAll('[data-reset-reading]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const part = btn.getAttribute('data-reset-reading');
      if (part === 'part1') { readingState.p1Answers = {}; readingState.p1Submitted = false; delete readingPartStartedAt.part1; }
      if (part === 'part2') {
        p2Tasks.forEach((t) => { readingState.p2Orders[t.id] = t.sentences.map((s) => s.id); });
        readingState.p2Submitted = false;
        delete readingPartStartedAt.part2;
      }
      if (part === 'part3') { readingState.p3Answers = {}; readingState.p3Submitted = false; delete readingPartStartedAt.part3; }
      if (part === 'part4') { readingState.p4Answers = {}; readingState.p4Submitted = false; delete readingPartStartedAt.part4; }
      renderActiveWorkspace();
    });
  });
}

// -------------------------------------------------------------
// 4. WRITING PRACTICE (MULTI-SET, STATEFUL DRAFTS, TASK-SPECIFIC AI, FULL LOGS)
// -------------------------------------------------------------
function getDraftKey(setId, partTab) {
  return `${setId}:${partTab}`;
}

function getCurrentDraftObj(setId, partTab) {
  const drafts = getWritingDrafts();
  return drafts[getDraftKey(setId, partTab)] || {};
}

function renderWritingWorkspace(container) {
  const activeSet = WRITING_SETS[writingSetIdx] || WRITING_SETS[0];
  const w1 = activeSet.part1;
  const w2 = activeSet.part2;
  const w3 = activeSet.part3;
  const w4 = activeSet.part4;
  const draft = getCurrentDraftObj(activeSet.id, writingPartTab);
  const history = getWritingPracticeHistory();

  let promptBlock = '';
  if (writingPartTab === 'part1') {
    const p1Vals = draft.p1 || {};
    promptBlock = `
      <div class="space-y-3">
        <p class="text-xs text-[#64727D]">${escapeHtml(w1.instructions)}</p>
        ${w1.prompts.map((p, i) => `
          <div class="space-y-1">
            <label for="pcw1_${i}" class="text-xs font-bold text-[#172B3A] block">${i + 1}. ${escapeHtml(p.prompt)}</label>
            <input id="pcw1_${i}" type="text" value="${escapeHtml(p1Vals[i] || '')}" data-pcw-input="${i}" placeholder="1–5 words (e.g. ${escapeHtml(p.sample)})"
              class="w-full px-3.5 py-2 rounded-xl border border-[#DDE4DF] bg-[#F5F6F2] text-sm text-[#172B3A]">
          </div>
        `).join('')}
      </div>
    `;
  } else if (writingPartTab === 'part2') {
    const val = draft.text || '';
    promptBlock = `
      <div class="space-y-2">
        <p class="text-sm font-semibold text-[#172B3A]">${escapeHtml(w2.prompt)}</p>
        <div class="flex justify-between text-xs"><span class="text-[#64727D]">Target: ${w2.minWords}–${w2.maxWords} words</span><span id="pcwWc" class="font-bold text-[#167A68] tabular-nums">${countWords(val)} words</span></div>
        <textarea id="pcwSingleText" rows="4" placeholder="Write ${w2.minWords}–${w2.maxWords} words..." class="w-full px-4 py-3 rounded-xl border border-[#DDE4DF] bg-[#F5F6F2] text-sm text-[#172B3A]">${escapeHtml(val)}</textarea>
        <details class="text-xs"><summary class="font-bold text-[#167A68] cursor-pointer">View Model Answer</summary><p class="mt-2 p-3 rounded-xl bg-[#EDF1EE] text-[#172B3A]">${escapeHtml(w2.modelAnswer)}</p></details>
      </div>
    `;
  } else if (writingPartTab === 'part3') {
    const p3Vals = draft.p3 || {};
    promptBlock = `
      <div class="space-y-4">
        <p class="text-xs text-[#64727D]">${escapeHtml(w3.instructions)}</p>
        ${w3.prompts.map((p, i) => {
          const val = p3Vals[i] || '';
          return `
            <div class="space-y-1.5">
              <div class="flex justify-between text-xs font-bold text-[#172B3A]"><span>Q${i + 1} (${escapeHtml(p.speaker)})</span><span id="pcw3Wc_${i}" class="text-[#167A68] tabular-nums">${countWords(val)} words</span></div>
              <p class="text-xs text-[#172B3A]">${escapeHtml(p.prompt)}</p>
              <textarea rows="3" data-pcw3="${i}" placeholder="${w3.minWords}–${w3.maxWords} words..." class="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE4DF] bg-[#F5F6F2] text-sm text-[#172B3A]">${escapeHtml(val)}</textarea>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else {
    const infVal = draft.informal || '';
    const forVal = draft.formal || '';
    promptBlock = `
      <div class="space-y-4">
        <div class="p-4 rounded-xl bg-[#FEF9EE] border border-[#B58A43]/40 text-xs text-[#172B3A]">${escapeHtml(w4.announcement)}</div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-1.5">
            <div class="flex justify-between text-xs font-bold text-[#172B3A]"><span>${escapeHtml(w4.informalTask.label)}</span><span id="pcw4InfWc" class="text-[#167A68] tabular-nums">${countWords(infVal)} words</span></div>
            <p class="text-[11px] text-[#64727D]">${escapeHtml(w4.informalTask.audience)} — ${escapeHtml(w4.informalTask.prompt)}</p>
            <textarea id="pcw4Inf" rows="6" placeholder="Write informal email (${w4.informalTask.minWords}–${w4.informalTask.maxWords}w)..." class="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE4DF] bg-[#F5F6F2] text-sm text-[#172B3A]">${escapeHtml(infVal)}</textarea>
          </div>
          <div class="space-y-1.5">
            <div class="flex justify-between text-xs font-bold text-[#172B3A]"><span>${escapeHtml(w4.formalTask.label)}</span><span id="pcw4ForWc" class="text-[#167A68] tabular-nums">${countWords(forVal)} words</span></div>
            <p class="text-[11px] text-[#64727D]">${escapeHtml(w4.formalTask.audience)} — ${escapeHtml(w4.formalTask.prompt)}</p>
            <textarea id="pcw4For" rows="8" placeholder="Write formal email (${w4.formalTask.minWords}–${w4.formalTask.maxWords}w)..." class="w-full px-3.5 py-2.5 rounded-xl border border-[#DDE4DF] bg-[#F5F6F2] text-sm text-[#172B3A]">${escapeHtml(forVal)}</textarea>
          </div>
        </div>
        <details class="text-xs"><summary class="font-bold text-[#167A68] cursor-pointer">View Informal &amp; Formal Model Responses</summary>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2 text-[#172B3A]">
            <pre class="whitespace-pre-wrap font-sans p-3 rounded-xl bg-[#EDF1EE] border border-[#DDE4DF]">${escapeHtml(w4.informalTask.modelAnswer)}</pre>
            <pre class="whitespace-pre-wrap font-sans p-3 rounded-xl bg-[#EDF1EE] border border-[#DDE4DF]">${escapeHtml(w4.formalTask.modelAnswer)}</pre>
          </div>
        </details>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-5">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#DDE4DF] pb-4">
        <div>
          <h2 class="text-xl font-black text-[#172B3A]">Writing Practice (Parts 1–4)</h2>
          <p class="text-xs text-[#64727D]">Drafts auto-save as you type. AI rubric evaluation runs when configured and never fabricates numeric scores.</p>
        </div>
        <select id="pcWritingSetSelect" aria-label="Choose Writing Practice Set"
          class="px-3.5 py-2 rounded-xl border border-[#DDE4DF] bg-[#F5F6F2] text-xs font-bold text-[#172B3A]">
          ${WRITING_SETS.map((s, idx) => `<option value="${idx}" ${writingSetIdx === idx ? 'selected' : ''}>${escapeHtml(s.label)}</option>`).join('')}
        </select>
      </div>

      <div class="flex flex-wrap gap-1.5">
        ${[['part1', 'Part 1 (Word)'], ['part2', 'Part 2 (20–30w)'], ['part3', 'Part 3 (3×30–40w)'], ['part4', 'Part 4 (Inf + For)']].map(([k, l]) => `
          <button type="button" data-wtab="${k}" class="px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${writingPartTab === k ? 'bg-[#167A68] text-white border-[#167A68]' : 'bg-[#EDF1EE] text-[#172B3A] border-[#DDE4DF]'}">${l}</button>
        `).join('')}
      </div>

      ${promptBlock}

      <div class="flex flex-wrap items-center gap-3 pt-2">
        <button type="button" id="pcwEvaluateBtn" ${isEvaluatingWriting ? 'disabled' : ''} class="px-5 py-2.5 rounded-xl bg-[#167A68] hover:bg-[#105B50] disabled:opacity-50 text-white text-xs font-bold cursor-pointer">
          ${isEvaluatingWriting ? 'Evaluating...' : 'Save & Request AI Critique'}
        </button>
        <button type="button" id="pcwClearDraftBtn" class="px-4 py-2.5 rounded-xl border border-[#DDE4DF] bg-[#EDF1EE] text-xs font-bold text-[#172B3A] cursor-pointer">Clear Current Draft</button>
        <a href="/writing-lab.html" class="px-4 py-2.5 rounded-xl border border-[#DDE4DF] text-xs font-bold text-[#167A68] hover:bg-[#EDF1EE]">Open Full Business Writing Lab →</a>
      </div>

      ${lastWritingResult ? `
        <div id="pcwEvalResult" class="p-4 rounded-xl border ${lastWritingResult.ok ? 'border-[#86EFAC] bg-[#DCFCE7]/40' : 'border-[#FDE68A] bg-[#FEF3C7]/40'} text-xs space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold ${lastWritingResult.ok ? 'text-[#15803D]' : 'text-[#B45309]'}">${escapeHtml(lastWritingResult.title)}</span>
            ${typeof lastWritingResult.score === 'number' ? `<span class="font-black text-[#172B3A] tabular-nums">Educational Estimate: ${lastWritingResult.score}%</span>` : ''}
          </div>
          <p class="text-[#172B3A]">${escapeHtml(lastWritingResult.summary)}</p>
          ${Array.isArray(lastWritingResult.improvements) && lastWritingResult.improvements.length > 0 ? `
            <ul class="list-disc pl-4 text-[#64727D]">${lastWritingResult.improvements.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
          ` : ''}
        </div>
      ` : '<div id="pcwEvalResult" class="hidden"></div>'}

      ${history.length > 0 ? `
        <div class="pt-4 border-t border-[#DDE4DF] space-y-2">
          <h3 class="text-xs font-black uppercase tracking-wider text-[#64727D]">Saved Writing Practice History</h3>
          ${history.slice(0, 6).map((h) => `
            <details class="p-3 rounded-xl bg-[#EDF1EE]/50 border border-[#DDE4DF] text-xs">
              <summary class="flex flex-wrap justify-between gap-2 cursor-pointer font-semibold text-[#172B3A]">
                <span><strong>${escapeHtml(h.part)}</strong> (${h.wordCount || 0}w) — ${escapeHtml(h.preview)}</span>
                <span class="text-[#64727D] tabular-nums">${escapeHtml(h.date)} • ${escapeHtml(h.aiMode === 'ai-reviewed' && typeof h.score === 'number' ? `AI Est: ${h.score}%` : 'Self-Review Saved')}</span>
              </summary>
              <div class="mt-2 pt-2 border-t border-[#DDE4DF] space-y-1.5 text-[#172B3A]">
                <pre class="whitespace-pre-wrap font-sans bg-white p-2.5 rounded-lg border border-[#DDE4DF]">${escapeHtml(h.responseText || h.preview)}</pre>
                ${h.feedback ? `<p class="text-[#64727D]"><strong>Feedback:</strong> ${escapeHtml(h.feedback)}</p>` : ''}
              </div>
            </details>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;

  const draftKey = getDraftKey(activeSet.id, writingPartTab);

  document.getElementById('pcWritingSetSelect')?.addEventListener('change', (e) => {
    writingSetIdx = parseInt(e.target.value, 10) || 0;
    lastWritingResult = null;
    writingFirstInputMs = null;
    renderActiveWorkspace();
  });

  container.querySelectorAll('[data-wtab]').forEach((b) => {
    b.addEventListener('click', () => {
      writingPartTab = b.getAttribute('data-wtab');
      lastWritingResult = null;
      renderActiveWorkspace();
    });
  });

  const persistDraftState = () => {
    if (!writingFirstInputMs) writingFirstInputMs = Date.now();
    if (writingPartTab === 'part1') {
      const p1 = {};
      container.querySelectorAll('[data-pcw-input]').forEach((el) => {
        p1[el.getAttribute('data-pcw-input')] = el.value;
      });
      saveWritingDraft(draftKey, { p1 });
    } else if (writingPartTab === 'part2') {
      const text = document.getElementById('pcwSingleText')?.value || '';
      saveWritingDraft(draftKey, { text });
    } else if (writingPartTab === 'part3') {
      const p3 = {};
      container.querySelectorAll('[data-pcw3]').forEach((el) => {
        p3[el.getAttribute('data-pcw3')] = el.value;
      });
      saveWritingDraft(draftKey, { p3 });
    } else {
      const informal = document.getElementById('pcw4Inf')?.value || '';
      const formal = document.getElementById('pcw4For')?.value || '';
      saveWritingDraft(draftKey, { informal, formal });
    }
  };

  container.querySelectorAll('[data-pcw-input]').forEach((inp) => {
    inp.addEventListener('input', persistDraftState);
  });

  document.getElementById('pcwSingleText')?.addEventListener('input', (e) => {
    const el = document.getElementById('pcwWc');
    if (el) el.textContent = `${countWords(e.target.value)} words`;
    persistDraftState();
  });

  container.querySelectorAll('[data-pcw3]').forEach((ta) => {
    ta.addEventListener('input', (e) => {
      const idx = ta.getAttribute('data-pcw3');
      const el = document.getElementById(`pcw3Wc_${idx}`);
      if (el) el.textContent = `${countWords(e.target.value)} words`;
      persistDraftState();
    });
  });

  document.getElementById('pcw4Inf')?.addEventListener('input', (e) => {
    const el = document.getElementById('pcw4InfWc');
    if (el) el.textContent = `${countWords(e.target.value)} words`;
    persistDraftState();
  });

  document.getElementById('pcw4For')?.addEventListener('input', (e) => {
    const el = document.getElementById('pcw4ForWc');
    if (el) el.textContent = `${countWords(e.target.value)} words`;
    persistDraftState();
  });

  document.getElementById('pcwClearDraftBtn')?.addEventListener('click', () => {
    clearWritingDraft(draftKey);
    lastWritingResult = null;
    writingFirstInputMs = null;
    renderActiveWorkspace();
    showToast('Current draft cleared.', 'info');
  });

  document.getElementById('pcwEvaluateBtn')?.addEventListener('click', async () => {
    if (isEvaluatingWriting) return;
    let payload = '';
    let promptContext = '';
    let wordLimitNote = '';
    let totalWords = 0;

    if (writingPartTab === 'part1') {
      const vals = Array.from(container.querySelectorAll('[data-pcw-input]')).map((el) => el.value.trim());
      payload = vals.map((v, i) => `${i + 1}. ${w1.prompts[i].prompt} -> ${v || '(Blank)'}`).join('\n');
      totalWords = vals.reduce((s, v) => s + countWords(v), 0);
      promptContext = w1.instructions;
      wordLimitNote = '1-5 words per prompt';
    } else if (writingPartTab === 'part2') {
      payload = document.getElementById('pcwSingleText')?.value.trim() || '';
      totalWords = countWords(payload);
      promptContext = w2.prompt;
      wordLimitNote = `${w2.minWords}-${w2.maxWords} words`;
    } else if (writingPartTab === 'part3') {
      const vals = Array.from(container.querySelectorAll('[data-pcw3]')).map((el) => el.value.trim());
      payload = vals.map((v, i) => `Q${i + 1} (${w3.prompts[i].prompt}): ${v || '(Blank)'}`).join('\n---\n');
      totalWords = vals.reduce((s, v) => s + countWords(v), 0);
      promptContext = w3.instructions;
      wordLimitNote = `${w3.minWords}-${w3.maxWords} words per reply`;
    } else {
      const inf = document.getElementById('pcw4Inf')?.value.trim() || '';
      const forM = document.getElementById('pcw4For')?.value.trim() || '';
      totalWords = countWords(inf) + countWords(forM);
      payload = `Informal Email (${countWords(inf)}w, Target ${w4.informalTask.minWords}-${w4.informalTask.maxWords}w):\n${inf}\n\nFormal Email (${countWords(forM)}w, Target ${w4.formalTask.minWords}-${w4.formalTask.maxWords}w):\n${forM}`;
      promptContext = `Announcement: ${w4.announcement}\nInformal Task (${w4.informalTask.audience}): ${w4.informalTask.prompt}\nFormal Task (${w4.formalTask.audience}): ${w4.formalTask.prompt}`;
      wordLimitNote = `Informal ${w4.informalTask.minWords}-${w4.informalTask.maxWords}w; Formal ${w4.formalTask.minWords}-${w4.formalTask.maxWords}w`;
    }

    if (totalWords === 0) {
      showToast('Please write a response before saving or requesting AI feedback.', 'warning');
      return;
    }

    isEvaluatingWriting = true;
    renderActiveWorkspace();

    const activeDur = measureActiveSeconds(writingFirstInputMs);
    const sysPrompt = `You are an ICAP ECS writing coach evaluating a practice submission (Educational Estimate only).
Respond strictly in JSON:
{
  "scorePercent": <integer 0-100>,
  "rubric": {
    "taskAchievement": <integer 0-25>,
    "registerTone": <integer 0-25>,
    "grammarAccuracy": <integer 0-25>,
    "wordLimitAdherence": <integer 0-25>
  },
  "summary": "2-3 concise constructive sentences",
  "strengths": ["..."],
  "improvements": ["..."]
}`;

    const userPrompt = JSON.stringify({
      setLabel: activeSet.label,
      part: writingPartTab,
      promptContext,
      wordLimitNote,
      totalWords,
      studentResponse: payload
    });

    try {
      const feedback = await callGeminiAPI(sysPrompt, userPrompt, null, { temperature: 0.25 });
      const rawScore = Number(feedback?.scorePercent);
      const validScore = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : null;

      saveWritingPracticeRecord({
        part: `${activeSet.id}:${writingPartTab.toUpperCase()}`,
        taskTitle: `${activeSet.label} (${writingPartTab.toUpperCase()})`,
        promptText: promptContext,
        responseText: payload,
        wordCount: totalWords,
        score: validScore,
        rubric: feedback?.rubric || null,
        feedback: feedback?.summary || '',
        aiMode: 'ai-reviewed'
      });

      recordActivity({
        kind: 'practice',
        type: 'Writing',
        section: `Writing Practice (${writingPartTab.toUpperCase()})`,
        score: validScore,
        questionsAttempted: 1,
        durationSeconds: activeDur,
        topicStats: validScore !== null ? { [`Writing: ${writingPartTab.toUpperCase()}`]: { correct: validScore >= 60 ? 1 : 0, total: 1 } } : {}
      });

      lastWritingResult = {
        ok: true,
        title: 'AI Critique Saved & Logged',
        score: validScore,
        summary: feedback?.summary || 'Evaluation saved to your writing history.',
        improvements: Array.isArray(feedback?.improvements) ? feedback.improvements : []
      };
    } catch (err) {
      saveWritingPracticeRecord({
        part: `${activeSet.id}:${writingPartTab.toUpperCase()}`,
        taskTitle: `${activeSet.label} (${writingPartTab.toUpperCase()})`,
        promptText: promptContext,
        responseText: payload,
        wordCount: totalWords,
        score: null,
        feedback: err?.message || 'Saved offline for self-review.',
        aiMode: 'self-check'
      });

      recordActivity({
        kind: 'practice',
        type: 'Writing',
        section: `Writing Practice (${writingPartTab.toUpperCase()} — Draft Saved)`,
        score: null,
        questionsAttempted: 1,
        durationSeconds: activeDur
      });

      lastWritingResult = {
        ok: false,
        title: 'AI Critique Unavailable — Draft Saved for Self-Review',
        score: null,
        summary: `${err?.message || 'No API key configured.'} Your full draft is preserved and logged without fabricating a numeric score.`,
        improvements: []
      };
    } finally {
      isEvaluatingWriting = false;
      writingFirstInputMs = null;
      renderActiveWorkspace();
    }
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
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE4DF] pb-4">
        <div>
          <h2 class="text-xl font-black text-[#172B3A]">Mistake Notebook</h2>
          <p class="text-xs text-[#64727D]">Missed Core, Reading (Parts 1–4), and Quick Drill items are captured here until marked understood.</p>
        </div>
        <div class="flex gap-1.5">
          ${[['pending', 'Needs Review'], ['understood', 'Understood'], ['all', 'All']].map(([k, l]) => `
            <button type="button" data-mfilter="${k}" class="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${mistakeFilter === k ? 'bg-[#B58A43] text-white border-[#B58A43]' : 'bg-[#EDF1EE] text-[#172B3A] border-[#DDE4DF]'}">${l}</button>
          `).join('')}
        </div>
      </div>

      ${filtered.length === 0 ? `
        <div class="text-center py-10 text-xs text-[#64727D]">
          No mistakes in this view. Missed questions from Practice Centre and Exam Engine will appear here automatically.
        </div>
      ` : `
        <div class="space-y-3">
          ${filtered.map((m) => `
            <div class="rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 p-4 space-y-2">
              <div class="flex flex-wrap justify-between items-center gap-2">
                <span class="text-[11px] font-black uppercase text-[#B58A43]">${escapeHtml(m.section)} • ${escapeHtml(m.topic)}</span>
                <div class="flex gap-2">
                  <button type="button" data-toggle-understood="${escapeHtml(m.id)}" data-next-val="${m.understood ? '0' : '1'}" class="px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${m.understood ? 'border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]' : 'border-[#167A68] bg-white text-[#167A68]'}">
                    ${m.understood ? 'Re-open' : 'Mark Understood'}
                  </button>
                  <button type="button" data-del-mistake="${escapeHtml(m.id)}" class="px-2.5 py-1 rounded-lg border border-[#FCA5A5] bg-white text-xs font-bold text-[#B91C1C] cursor-pointer">Delete</button>
                </div>
              </div>
              <p class="text-sm font-semibold text-[#172B3A]">${escapeHtml(m.question)}</p>
              <div class="text-xs text-[#64727D]">
                Your choice: <span class="text-[#B91C1C] font-semibold">${escapeHtml(m.selectedAnswer)}</span> •
                Correct: <span class="text-[#15803D] font-bold">${escapeHtml(m.correctAnswer)}</span>
              </div>
              ${m.explanation ? `<p class="text-xs text-[#64727D]">${escapeHtml(m.explanation)}</p>` : ''}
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
// 6. SPACED REVISION (AGAIN / HARD / GOOD / EASY — GENUINE DURATION)
// -------------------------------------------------------------
function renderRevisionWorkspace(container) {
  const deck = getRevisionDeck();
  const dueCards = deck.filter((c) => c.isDue);
  const mastered = deck.filter((c) => c.status === 'mastered').length;
  const needsWork = deck.filter((c) => c.status === 'needs_work').length;
  const activeCard = dueCards[0] || null;

  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE4DF] pb-4">
        <div>
          <h2 class="text-xl font-black text-[#172B3A]">Spaced Revision Deck</h2>
          <p class="text-xs text-[#64727D]">Pulls from your Unified Saved Bank and unresolved Mistake Notebook items.</p>
        </div>
        <div class="flex flex-wrap gap-2 text-xs font-bold tabular-nums">
          <span class="px-3 py-1 rounded-md border border-[#167A68]/30 bg-[#E8F3F0] text-[#105B50]">Due Today: ${dueCards.length}</span>
          <span class="px-3 py-1 rounded-md border border-[#FDE68A] bg-[#FEF3C7] text-[#B45309]">Needs Work: ${needsWork}</span>
          <span class="px-3 py-1 rounded-md border border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]">Mastered: ${mastered}</span>
        </div>
      </div>

      ${!activeCard ? `
        <div class="text-center py-12 space-y-3">
          <h3 class="text-lg font-black text-[#172B3A]">${deck.length === 0 ? 'Your Revision Deck Is Empty' : 'All Due Cards Reviewed Today'}</h3>
          <p class="text-xs text-[#64727D] max-w-md mx-auto">Bookmark vocabulary words, grammar rules, or answer practice questions to grow your Spaced Revision queue.</p>
        </div>
      ` : `
        <div class="max-w-xl mx-auto rounded-2xl border border-[#DDE4DF] bg-[#EDF1EE]/70 p-6 sm:p-8 space-y-5 text-center">
          <div class="text-[11px] font-black uppercase tracking-wider text-[#167A68]">${escapeHtml(activeCard.category)} • ${escapeHtml(activeCard.sourceType)}</div>
          <div class="text-xl font-black text-[#172B3A]">${escapeHtml(activeCard.front)}</div>

          ${srsRevealed ? `
            <div class="p-4 rounded-xl bg-white border border-[#DDE4DF] text-sm text-[#172B3A]">
              ${escapeHtml(activeCard.back)}
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button type="button" data-srs-grade="again" class="py-2.5 rounded-xl bg-[#B91C1C] hover:opacity-90 text-white text-xs font-bold cursor-pointer">Again (Now)</button>
              <button type="button" data-srs-grade="hard" class="py-2.5 rounded-xl bg-[#B58A43] hover:opacity-90 text-white text-xs font-bold cursor-pointer">Hard (1d)</button>
              <button type="button" data-srs-grade="good" class="py-2.5 rounded-xl bg-[#167A68] hover:bg-[#105B50] text-white text-xs font-bold cursor-pointer">Good</button>
              <button type="button" data-srs-grade="easy" class="py-2.5 rounded-xl bg-[#15803D] hover:opacity-90 text-white text-xs font-bold cursor-pointer">Easy</button>
            </div>
          ` : `
            <button type="button" id="pcSrsRevealBtn" class="px-6 py-3 rounded-xl bg-[#167A68] hover:bg-[#105B50] text-white text-sm font-bold cursor-pointer">Reveal Answer</button>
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
      const elapsedSec = measureActiveSeconds(srsCardPresentedAt, 180);
      reviewSrsCard(activeCard.id, b.getAttribute('data-srs-grade'));
      recordActivity({
        kind: 'revision',
        type: 'Revision',
        section: 'Spaced Revision',
        questionsAttempted: 1,
        durationSeconds: elapsedSec
      });
      srsRevealed = false;
      srsCardPresentedAt = Date.now();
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
  const readingP1Pool = READING_SETS.flatMap((s) => s.part1.questions);
  const pool = [
    ...GRAMMAR_BANK.map((g) => ({ ...g, qKind: 'Grammar', topicLabel: g.topic })),
    ...VOCAB_EXAM_BANK.map((v) => ({ ...v, qKind: 'Vocabulary', topicLabel: `Vocab: ${v.subtype}` })),
    ...readingP1Pool.map((r) => ({ ...r, qKind: 'Reading', topicLabel: 'Reading: Sentence Comprehension' }))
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
        questionId: q.id,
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
  const elapsed = Math.min(quickSession.durationSeconds, Math.max(1, Math.round((Date.now() - quickSession.startedAtMs) / 1000)));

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
      <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 sm:p-8 space-y-5">
        <div>
          <h2 class="text-xl font-black text-[#172B3A]">Quick Practice — Timed Focused Drills</h2>
          <p class="text-xs text-[#64727D]">Separate from the 110-minute Exam Engine. Choose a compact drill to test Grammar, Vocabulary, and Sentence Comprehension speed.</p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button type="button" data-quick-min="5" class="p-6 rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/60 hover:border-[#167A68] text-left space-y-1 cursor-pointer">
            <div class="text-lg font-black text-[#167A68]">5-Minute Sprint</div>
            <div class="text-xs text-[#64727D]">10 mixed Core &amp; Reading items</div>
          </button>
          <button type="button" data-quick-min="10" class="p-6 rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/60 hover:border-[#167A68] text-left space-y-1 cursor-pointer">
            <div class="text-lg font-black text-[#167A68]">10-Minute Drill</div>
            <div class="text-xs text-[#64727D]">20 mixed Core &amp; Reading items</div>
          </button>
          <button type="button" data-quick-min="20" class="p-6 rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/60 hover:border-[#B58A43] text-left space-y-1 cursor-pointer">
            <div class="text-lg font-black text-[#B58A43]">20-Minute Marathon</div>
            <div class="text-xs text-[#64727D]">35 mixed Core &amp; Reading items</div>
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
      <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span class="text-xs font-black uppercase text-[#167A68]">Quick Drill Complete (Practice Score)</span>
            <h2 class="text-2xl font-black text-[#172B3A] tabular-nums">${r.correct} / ${r.total} (${r.pct}%)</h2>
            <p class="text-xs text-[#64727D]">Time spent: ${r.elapsed}s • Missed questions added to Mistake Notebook.</p>
          </div>
          <button type="button" id="pcQuickResetBtn" class="px-5 py-2.5 rounded-xl bg-[#167A68] hover:bg-[#105B50] text-white text-xs font-bold cursor-pointer">Start Another Drill</button>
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
    <div class="bg-white rounded-2xl border border-[#DDE4DF] p-6 space-y-5">
      <div class="flex items-center justify-between border-b border-[#DDE4DF] pb-4">
        <h2 class="text-lg font-black text-[#172B3A]">${quickSession.minutes}-Minute Quick Practice (${quickSession.questions.length} Qs)</h2>
        <div class="flex items-center gap-3">
          <span id="pcQuickTimer" class="font-mono text-lg font-black text-[#167A68] tabular-nums">${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}</span>
          <button type="button" id="pcQuickSubmitBtn" class="px-4 py-2 rounded-xl bg-[#167A68] hover:bg-[#105B50] text-white text-xs font-bold cursor-pointer">Finish Drill</button>
        </div>
      </div>
      <div class="space-y-4">
        ${quickSession.questions.map((q, idx) => {
          const sel = quickSession.answers[q.id];
          return `
            <div class="p-4 rounded-xl border border-[#DDE4DF] bg-[#EDF1EE]/50 space-y-2.5">
              <div class="text-xs font-bold text-[#167A68]">Q${idx + 1} • ${escapeHtml(q.topicLabel)}</div>
              <p class="text-sm font-semibold text-[#172B3A]">${escapeHtml(q.prompt)}</p>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${q.options.map((opt, oi) => `
                  <label class="flex items-center gap-2 px-3 py-2 rounded-xl border ${sel === oi ? 'border-[#167A68] bg-[#E8F3F0] text-[#105B50] font-semibold' : 'border-[#DDE4DF] bg-white text-[#172B3A]'} text-xs sm:text-sm cursor-pointer">
                    <input type="radio" name="quick_${escapeHtml(q.id)}" value="${oi}" data-qdrill-id="${escapeHtml(q.id)}" ${sel === oi ? 'checked' : ''} class="accent-[#167A68]">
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
