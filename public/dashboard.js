/**
 * dashboard.js
 * 
 * Logic for the ICAP Student Dashboard:
 *  - Real-time Analytics & Streak / Readiness Badge
 *  - Weak-Point Diagnostic Heatmap
 *  - Saved Items & Revision Bank (Vocab, Phrases, Fixes, Stories with Audio, Search, Filter & Export)
 *  - Test History & Writing Lab Evaluations
 *  - Interactive Business English Flashcards
 */

import { 
  getDashboardAnalytics, 
  clearStudentProgress, 
  getTestHistory, 
  getSavedItems, 
  removeSavedItem, 
  clearAllSavedItems as clearSavedBankStorage,
  getAchievementsAnalytics,
  getMistakeNotebook,
  getRevisionDeck,
  getWritingPracticeHistory,
  exportStudentBundle,
  importStudentBundle
} from './progress-engine.js';
import { escapeHtml, showConfirmModal } from './shared-utils.js';
import { updateHeaderGreetings, showToast } from './onboarding-modal.js';
import { getUserGender, getBestVoice } from './tts-engine.js';

// Default ICAP evaluation categories
const DEFAULT_CATEGORIES = [
  { id: "grammar", name: "Core Grammar", targetUrl: "/practice-centre.html#grammar" },
  { id: "vocab", name: "Core Vocabulary", targetUrl: "/practice-centre.html#vocabulary" },
  { id: "reading", name: "Reading Comprehension", targetUrl: "/practice-centre.html#reading" },
  { id: "writing", name: "Writing Tone & Structure", targetUrl: "/writing-lab.html" },
  { id: "quick", name: "Timed Quick Drills", targetUrl: "/practice-centre.html#quick" }
];

// -------------------------------------------------------------
// 1. ANALYTICS & STREAK / PRACTICE BENCHMARK DISPLAY
// -------------------------------------------------------------
function loadAnalyticsData() {
  const analytics = getDashboardAnalytics();
  const activeMistakes = getMistakeNotebook().filter((m) => !m.understood).length;
  const dueCards = getRevisionDeck().filter((c) => c.isDue).length;

  const mistakeSummaryEl = document.getElementById('mistakeCountSummary');
  const revisionDueEl = document.getElementById('revisionDueSummary');
  if (mistakeSummaryEl) mistakeSummaryEl.textContent = activeMistakes;
  if (revisionDueEl) revisionDueEl.textContent = dueCards;

  // Streak Badge
  const streakBadge = document.getElementById('streakDisplayBadge');
  if (streakBadge) {
    streakBadge.textContent = `${analytics.streakCount} Day${analytics.streakCount === 1 ? '' : 's'} Streak`;
  }

  const writingHistory = getWritingPracticeHistory();
  const writingBadge = document.getElementById('writingHistorySummaryBadge');
  if (writingBadge) {
    writingBadge.textContent = `${writingHistory.length} Writing Submission${writingHistory.length === 1 ? '' : 's'}`;
  }

  // Practice Benchmark Badge (explicitly framed as practice estimate)
  const readinessBadge = document.getElementById('readinessDisplayBadge');
  if (readinessBadge) {
    if (analytics.totalTestsCompleted === 0 || analytics.monthlyAverage < 50) {
      readinessBadge.innerHTML = `<span class="inline-block w-2.5 h-2.5 rounded-full bg-[#B58A43]"></span> Building Baseline`;
    } else if (analytics.monthlyAverage < 75) {
      readinessBadge.innerHTML = `<span class="inline-block w-2.5 h-2.5 rounded-full bg-[#167A68]"></span> Developing Fluency`;
    } else {
      readinessBadge.innerHTML = `<span class="inline-block w-2.5 h-2.5 rounded-full bg-[#15803D]"></span> Strong Practice Benchmark`;
    }
  }

  // Monthly Average Score & Progress Bar + Exam vs Drill breakdown
  const monthlyAvgDisplay = document.getElementById('monthlyAvgDisplay');
  const monthlyProgressBar = document.getElementById('monthlyProgressBar');
  const monthlyBadge = document.getElementById('monthlyStatusBadge');
  const avgBreakdownDisplay = document.getElementById('avgBreakdownDisplay');

  if (avgBreakdownDisplay) {
    const examLabel = analytics.assessmentAverage !== null ? `${analytics.assessmentAverage}% (${analytics.totalAssessments})` : '—';
    const drillLabel = analytics.practiceAverage !== null ? `${analytics.practiceAverage}% (${analytics.totalPracticeSessions})` : '—';
    avgBreakdownDisplay.textContent = `Exam Avg: ${examLabel} • Drill Avg: ${drillLabel}`;
  }

  if (monthlyAvgDisplay && monthlyProgressBar) {
    monthlyAvgDisplay.textContent = `${analytics.monthlyAverage}%`;
    monthlyProgressBar.style.width = `${analytics.monthlyAverage}%`;

    if (monthlyBadge) {
      if (analytics.totalTestsCompleted === 0) {
        monthlyBadge.textContent = 'No Practice Yet';
        monthlyBadge.className = 'text-xs font-bold px-2.5 py-1 rounded-full bg-[#EDF1EE] text-[#64727D] border border-[#DDE4DF]';
      } else if (analytics.monthlyAverage >= 75) {
        monthlyBadge.textContent = 'Strong Practice';
        monthlyBadge.className = 'text-xs font-bold px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]';
      } else if (analytics.monthlyAverage >= 50) {
        monthlyBadge.textContent = 'Developing';
        monthlyBadge.className = 'text-xs font-bold px-2.5 py-1 rounded-full bg-[#E8F3F0] text-[#105B50] border border-[#BFDAD2]';
      } else {
        monthlyBadge.textContent = 'Needs Review';
        monthlyBadge.className = 'text-xs font-bold px-2.5 py-1 rounded-full bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]';
      }
    }
  }

  // Numerical Metrics
  const totalTestsEl = document.getElementById('totalTestsDisplay');
  const totalQuestionsEl = document.getElementById('totalQuestionsDisplay');
  const practiceTimeEl = document.getElementById('practiceTimeDisplay');

  if (totalTestsEl) totalTestsEl.textContent = analytics.totalTestsCompleted;
  if (totalQuestionsEl) totalQuestionsEl.textContent = analytics.totalQuestionsAttempted;
  if (practiceTimeEl) {
    if (analytics.totalPracticeMinutes >= 60) {
      practiceTimeEl.textContent = `${(analytics.totalPracticeMinutes / 60).toFixed(1)} hrs`;
    } else {
      practiceTimeEl.textContent = `${analytics.totalPracticeMinutes} min`;
    }
  }

  // Render History Table
  renderHistoryTable(analytics.recentHistory);
}

function renderHistoryTable(history) {
  const tbody = document.getElementById('testHistoryTableBody');
  if (!tbody) return;

  if (!history || history.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center py-8 text-[#64727D] italic">
          No scored sessions completed yet. Launch the <a href="/practice-centre.html" class="text-[#167A68] font-semibold hover:underline">ECS Practice Centre</a> or <a href="/exam.html" class="text-[#167A68] font-semibold hover:underline">110-Min Exam Engine</a> to start!
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = history.map(item => {
    const score = Number(item.score) || 0;
    let tierLabel = 'Needs Review';
    let badgeClass = 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]';
    if (score >= 75) {
      tierLabel = 'Strong';
      badgeClass = 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]';
    } else if (score >= 50) {
      tierLabel = 'Solid';
      badgeClass = 'bg-[#E8F3F0] text-[#105B50] border-[#BFDAD2]';
    }

    let typeBadge = 'bg-[#E8F3F0] text-[#105B50]';
    if (item.type === 'Writing') typeBadge = 'bg-[#F5EFE2] text-[#8E692A]';
    if (item.type === 'Exam') typeBadge = 'bg-[#167A68] text-white';
    if (item.type === 'Practice') typeBadge = 'bg-[#DCFCE7] text-[#15803D]';

    return `
      <tr class="hover:bg-[#F5F6F2] transition-colors">
        <td class="py-3.5 px-4 text-[#64727D] font-mono text-xs tabular-nums">${escapeHtml(item.date || 'N/A')}</td>
        <td class="py-3.5 px-4">
          <span class="px-2.5 py-1 rounded-md text-xs font-bold ${typeBadge}">${escapeHtml(item.type || 'Practice')}</span>
        </td>
        <td class="py-3.5 px-4 text-[#172B3A] font-semibold">${escapeHtml(item.section || 'General')}</td>
        <td class="py-3.5 px-4 text-center font-bold text-[#172B3A] tabular-nums">${score}%</td>
        <td class="py-3.5 px-4 text-right">
          <span class="px-2.5 py-1 rounded-full text-xs font-bold border ${badgeClass}">
            ${tierLabel}
          </span>
        </td>
      </tr>
    `;
  }).join('');
}

// -------------------------------------------------------------
// 2. WEAK POINT DIAGNOSTIC HEATMAP
// -------------------------------------------------------------
const heatmapContainer = document.getElementById('heatmapContainer');

function inferTopicTargetUrl(topicName) {
  const lower = String(topicName || '').toLowerCase();
  if (lower.includes('writing') || lower.includes('email') || lower.includes('tone')) return '/writing-lab.html';
  if (lower.includes('vocab') || lower.includes('colloc')) return '/practice-centre.html#vocabulary';
  if (lower.includes('reading') || lower.includes('cohesion') || lower.includes('heading')) return '/practice-centre.html#reading';
  if (lower.includes('quick') || lower.includes('drill')) return '/practice-centre.html#quick';
  if (lower.includes('exam')) return '/exam.html';
  return '/practice-centre.html#grammar';
}

function loadHeatmapData() {
  const analytics = getDashboardAnalytics();
  const breakdown = Array.isArray(analytics.topicBreakdown) ? analytics.topicBreakdown : [];

  if (breakdown.length === 0) {
    renderEmptyHeatmap();
    renderPriorityWidget(null);
    return;
  }

  const processedCategories = breakdown
    .map((entry) => ({
      id: entry.topic,
      name: entry.topic,
      score: entry.accuracy,
      testsCount: entry.sessions,
      totalItems: entry.total,
      targetUrl: inferTopicTargetUrl(entry.topic)
    }))
    .slice(0, 8);

  renderHeatmap(processedCategories);

  const sortedByLowest = [...processedCategories].sort((a, b) => a.score - b.score);
  renderPriorityWidget(sortedByLowest[0] || null);
}

function renderEmptyHeatmap() {
  if (!heatmapContainer) return;
  heatmapContainer.innerHTML = DEFAULT_CATEGORIES.map(cat => `
    <div class="space-y-2">
      <div class="flex justify-between items-center text-sm font-semibold">
        <span class="text-[#172B3A]">${escapeHtml(cat.name)}</span>
        <span class="text-xs text-[#64727D] tabular-nums">0% (0 sessions)</span>
      </div>
      <div class="w-full bg-[#EDF1EE] h-2.5 rounded-full overflow-hidden">
        <div class="bg-[#DDE4DF] h-full progress-bar" style="width: 0%"></div>
      </div>
    </div>
  `).join('');
}

function renderHeatmap(categories) {
  if (!heatmapContainer) return;

  heatmapContainer.innerHTML = categories.map(cat => {
    let colorClass = 'bg-[#DDE4DF]';
    const itemNote = cat.totalItems ? `${cat.totalItems} items` : `${cat.testsCount} sessions`;
    const statusText = `${cat.score}% (${itemNote})`;

    if (cat.testsCount > 0) {
      if (cat.score < 50) colorClass = 'bg-[#B91C1C]';
      else if (cat.score < 75) colorClass = 'bg-[#B58A43]';
      else colorClass = 'bg-[#167A68]';
    }

    return `
      <div class="space-y-2">
        <div class="flex justify-between items-center text-sm font-semibold gap-2">
          <span class="text-[#172B3A]">${escapeHtml(cat.name)}</span>
          <span class="text-xs font-bold text-[#64727D] shrink-0 tabular-nums">${escapeHtml(statusText)}</span>
        </div>
        <div class="w-full bg-[#EDF1EE] h-2.5 rounded-full overflow-hidden">
          <div class="${colorClass} h-full progress-bar" style="width: ${cat.score}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

// -------------------------------------------------------------
// 3. PRIORITY STUDY FOCUS WIDGET
// -------------------------------------------------------------
function renderPriorityWidget(weakest) {
  const container = document.getElementById('priorityContent') || document.getElementById('priorityTopicContainer');
  if (!container) return;

  if (!weakest) {
    container.innerHTML = `
      <div class="space-y-3">
        <div class="flex items-center gap-2 text-[#8E692A]">
          <span class="text-xs font-bold uppercase tracking-wider">Initial Diagnostic Required</span>
        </div>
        <h3 class="text-base font-bold text-[#172B3A]">Take Your First Practice Drill</h3>
        <p class="text-xs text-[#64727D]">Complete a Quick Practice drill or 110-Min mock exam to diagnose weak ICAP ECS topics.</p>
        <a href="/practice-centre.html#quick" class="inline-block w-full text-center bg-[#167A68] hover:bg-[#105B50] text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-colors">
          Start 5-Min Quick Drill →
        </a>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="space-y-3">
      <div class="flex items-center gap-2 text-[#B45309]">
        <span class="text-xs font-bold uppercase tracking-wider">Recommended Next Focus</span>
      </div>
      <h3 class="text-base font-bold text-[#172B3A]">${escapeHtml(weakest.name)}</h3>
      <div class="flex items-center justify-between text-xs text-[#64727D]">
        <span>Current Accuracy: <strong class="text-[#B91C1C] tabular-nums">${weakest.score}%</strong></span>
        <span class="tabular-nums">${weakest.testsCount} session${weakest.testsCount === 1 ? '' : 's'}</span>
      </div>
      <a href="${escapeHtml(weakest.targetUrl)}" class="inline-block w-full text-center bg-[#167A68] hover:bg-[#105B50] text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-colors">
        Practice ${escapeHtml(weakest.name)} →
      </a>
    </div>
  `;
}

// -------------------------------------------------------------
// 4. SAVED ITEMS & REVISION BANK ENGINE
// -------------------------------------------------------------
let currentSavedFilter = 'all';
let currentSavedSearch = '';

function loadSavedItemsData(filter = currentSavedFilter, query = currentSavedSearch) {
  currentSavedFilter = filter;
  currentSavedSearch = query;

  const items = getSavedItems();
  const totalCount = items.length;

  // Counts by category
  const counts = {
    all: totalCount,
    vocab: items.filter(x => x.type === 'vocab').length,
    phrase: items.filter(x => x.type === 'phrase').length,
    error: items.filter(x => x.type === 'error').length,
    story: items.filter(x => x.type === 'story').length
  };

  // Update Badge counts
  const totalBadge = document.getElementById('savedTotalBadge');
  if (totalBadge) totalBadge.textContent = `${totalCount} Item${totalCount === 1 ? '' : 's'} Saved`;

  const countAll = document.getElementById('savedTabCountAll');
  const countVocab = document.getElementById('savedTabCountVocab');
  const countPhrase = document.getElementById('savedTabCountPhrase');
  const countError = document.getElementById('savedTabCountError');
  const countStory = document.getElementById('savedTabCountStory');

  if (countAll) countAll.textContent = counts.all;
  if (countVocab) countVocab.textContent = counts.vocab;
  if (countPhrase) countPhrase.textContent = counts.phrase;
  if (countError) countError.textContent = counts.error;
  if (countStory) countStory.textContent = counts.story;

  // Filter items
  let filtered = items;
  if (filter !== 'all') {
    filtered = filtered.filter(x => x.type === filter);
  }

  if (query && query.trim()) {
    const q = query.toLowerCase().trim();
    filtered = filtered.filter(x => {
      const title = (x.title || '').toLowerCase();
      const sub = (x.subtitle || '').toLowerCase();
      const dataStr = JSON.stringify(x.data || {}).toLowerCase();
      return title.includes(q) || sub.includes(q) || dataStr.includes(q);
    });
  }

  renderSavedItems(filtered);
}

let renderedSavedAudioTexts = [];

function renderSavedItems(items) {
  const container = document.getElementById('savedItemsContainer');
  if (!container) return;
  renderedSavedAudioTexts = [];

  if (!items || items.length === 0) {
    container.className = 'col-span-full';
    container.innerHTML = `
      <div class="text-center py-12 p-6 bg-[#F5F6F2] rounded-2xl border border-dashed border-[#DDE4DF] space-y-3">
        <div class="text-4xl">⭐</div>
        <h3 class="text-base font-bold text-[#172B3A]">No Saved Items in This Category</h3>
        <p class="text-xs text-[#64727D] max-w-md mx-auto">
          Bookmark words, expressions, grammar fixes, or reading stories from Zero Foundation, ECS Practice Centre, or the Homepage to review them here anytime.
        </p>
        <div class="pt-2 flex flex-wrap justify-center gap-2">
          <a href="/zero-foundation.html" class="inline-flex items-center gap-1.5 bg-[#167A68] hover:bg-[#105B50] text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors">
            Go to Zero Foundation →
          </a>
          <a href="/practice-centre.html" class="inline-flex items-center gap-1.5 bg-[#172B3A] hover:bg-[#0F1E2A] text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors">
            ECS Practice Centre →
          </a>
        </div>
      </div>
    `;
    return;
  }

  container.className = 'grid grid-cols-1 md:grid-cols-2 gap-4';
  container.innerHTML = items.map((item) => {
    const d = item.data || {};
    const formattedDate = item.savedAt ? escapeHtml(String(item.savedAt)) : '';
    const diffBadge = item.difficulty
      ? `<span class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-[#F5F6F2] text-[#64727D] border border-[#DDE4DF]">${escapeHtml(String(item.difficulty).replace('_', ' '))}</span>`
      : '';
    const removeKey = escapeHtml(item.id || item.title);

    if (item.type === 'vocab' || item.type === 'grammar') {
      const audioIdx = renderedSavedAudioTexts.length;
      renderedSavedAudioTexts.push(`${d.word || item.title || ''}. ${d.example || ''}`.trim());
      return `
        <div class="bg-[#F5F6F2] border border-[#DDE4DF] rounded-2xl p-5 flex flex-col justify-between space-y-3">
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[10px] font-black uppercase tracking-wider text-[#105B50] bg-[#E8F3F0] px-2 py-0.5 rounded-full border border-[#BFDAD2]">
                  ${item.type === 'grammar' ? 'Grammar Rule' : 'Vocab Word'}
                </span>
                ${diffBadge}
              </div>
              <button type="button" data-action="remove-saved" data-id="${removeKey}" class="text-[#64727D] hover:text-[#B91C1C] text-xs p-1 transition-colors cursor-pointer" title="Remove from saved bank" aria-label="Remove item">
                ✕
              </button>
            </div>

            <div class="flex items-center justify-between gap-2">
              <h3 class="text-xl font-black text-[#172B3A] tracking-tight">${escapeHtml(d.word || item.title)}</h3>
              <button type="button" data-action="play-saved" data-audio-idx="${audioIdx}" class="p-1.5 rounded-xl bg-white border border-[#DDE4DF] text-[#167A68] hover:bg-[#E8F3F0] transition-colors cursor-pointer" title="Listen to pronunciation">
                🔊
              </button>
            </div>

            <p class="text-xs text-[#64727D] mt-1">${escapeHtml(d.definition || item.subtitle || '')}</p>

            ${d.romanUrdu ? `
              <div class="bg-white border border-[#DDE4DF] rounded-xl p-2.5 mt-2.5">
                <span class="text-[10px] font-extrabold uppercase tracking-wider text-[#167A68] block">Roman Urdu Meaning:</span>
                <p class="text-xs font-semibold text-[#172B3A]">${escapeHtml(d.romanUrdu)}</p>
              </div>
            ` : ''}

            ${d.example ? `
              <p class="text-xs italic text-[#64727D] mt-2.5">"${escapeHtml(d.example)}"</p>
            ` : ''}
          </div>

          <div class="flex justify-between items-center text-[10px] text-[#64727D] pt-2 border-t border-[#DDE4DF]">
            <span>${escapeHtml(d.category || item.category || 'General')}</span>
            <span>Saved: ${formattedDate}</span>
          </div>
        </div>
      `;
    }

    if (item.type === 'phrase') {
      const audioIdx = renderedSavedAudioTexts.length;
      renderedSavedAudioTexts.push(d.english || item.title || '');
      return `
        <div class="bg-[#F5F6F2] border border-[#DDE4DF] rounded-2xl p-5 flex flex-col justify-between space-y-3">
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[10px] font-black uppercase tracking-wider text-[#8E692A] bg-[#F5EFE2] px-2 py-0.5 rounded-full border border-[#E3D1AE]">
                  Spoken Expression
                </span>
                ${diffBadge}
              </div>
              <button type="button" data-action="remove-saved" data-id="${removeKey}" class="text-[#64727D] hover:text-[#B91C1C] text-xs p-1 transition-colors cursor-pointer" title="Remove from saved bank" aria-label="Remove item">
                ✕
              </button>
            </div>

            <div class="bg-white p-2.5 rounded-xl border border-[#DDE4DF] mb-2">
              <span class="text-[10px] text-[#64727D] uppercase font-bold block">Urdu Thought:</span>
              <p class="text-xs font-bold text-[#172B3A]">"${escapeHtml(d.thought || item.subtitle)}"</p>
            </div>

            <div class="bg-[#E8F3F0] p-3 rounded-xl border border-[#BFDAD2] flex items-start justify-between gap-2">
              <div>
                <span class="text-[10px] text-[#105B50] uppercase font-extrabold block">Natural English:</span>
                <p class="text-sm font-black text-[#172B3A]">"${escapeHtml(d.english || item.title)}"</p>
              </div>
              <button type="button" data-action="play-saved" data-audio-idx="${audioIdx}" class="p-1 text-[#167A68] hover:text-[#105B50] cursor-pointer" title="Listen">
                🔊
              </button>
            </div>

            ${d.tip ? `<p class="text-xs text-[#64727D] mt-2 font-medium">${escapeHtml(d.tip)}</p>` : ''}
          </div>

          <div class="flex justify-between items-center text-[10px] text-[#64727D] pt-2 border-t border-[#DDE4DF]">
            <span>Conversational</span>
            <span>Saved: ${formattedDate}</span>
          </div>
        </div>
      `;
    }

    if (item.type === 'error') {
      const audioIdx = renderedSavedAudioTexts.length;
      renderedSavedAudioTexts.push(d.correct || '');
      return `
        <div class="bg-[#F5F6F2] border border-[#DDE4DF] rounded-2xl p-5 flex flex-col justify-between space-y-3">
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[10px] font-black uppercase tracking-wider text-[#15803D] bg-[#DCFCE7] px-2 py-0.5 rounded-full border border-[#BBF7D0]">
                  Grammar Fix
                </span>
                ${diffBadge}
              </div>
              <button type="button" data-action="remove-saved" data-id="${removeKey}" class="text-[#64727D] hover:text-[#B91C1C] text-xs p-1 transition-colors cursor-pointer" title="Remove from saved bank" aria-label="Remove item">
                ✕
              </button>
            </div>

            <div class="space-y-2">
              <div class="bg-[#FEE2E2] p-2.5 rounded-xl border border-[#FECACA] text-xs">
                <span class="text-[10px] text-[#B91C1C] uppercase font-bold block">Mistake:</span>
                <p class="text-xs font-semibold text-[#991B1B] line-through">"${escapeHtml(d.incorrect || item.title)}"</p>
              </div>

              <div class="bg-[#DCFCE7] p-2.5 rounded-xl border border-[#BBF7D0] text-xs flex items-start justify-between gap-2">
                <div>
                  <span class="text-[10px] text-[#15803D] uppercase font-bold block">Correct:</span>
                  <p class="text-xs font-bold text-[#172B3A]">"${escapeHtml(d.correct || '')}"</p>
                </div>
                <button type="button" data-action="play-saved" data-audio-idx="${audioIdx}" class="p-1 text-[#15803D] hover:text-[#167A68] cursor-pointer" title="Listen">
                  🔊
                </button>
              </div>
            </div>

            ${d.explanationUrdu ? `
              <p class="text-xs font-medium text-[#172B3A] mt-2 bg-white p-2 rounded-xl border border-[#DDE4DF]">
                <strong>Wajah:</strong> ${escapeHtml(d.explanationUrdu)}
              </p>
            ` : ''}

            ${d.rule ? `<p class="text-xs font-bold text-[#167A68] mt-1.5">Rule: ${escapeHtml(d.rule)}</p>` : ''}
          </div>

          <div class="flex justify-between items-center text-[10px] text-[#64727D] pt-2 border-t border-[#DDE4DF]">
            <span>Error Fix</span>
            <span>Saved: ${formattedDate}</span>
          </div>
        </div>
      `;
    }

    if (item.type === 'story') {
      const audioIdx = renderedSavedAudioTexts.length;
      renderedSavedAudioTexts.push((d.paragraphs || []).join(' '));
      return `
        <div class="col-span-full bg-[#F5F6F2] border border-[#DDE4DF] rounded-2xl p-6 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDE4DF] pb-3">
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-[10px] font-black uppercase tracking-wider text-[#B45309] bg-[#FEF3C7] px-2.5 py-0.5 rounded-full border border-[#FDE68A]">
                  Saved Story
                </span>
                ${diffBadge}
                <span class="text-xs text-[#64727D]">• ${Number(d.wordCount) || 540} Words</span>
                <span class="text-xs text-[#64727D]">• ${escapeHtml(d.readTime || '3 min read')}</span>
              </div>
              <h3 class="text-xl font-black text-[#172B3A] tracking-tight mt-1">${escapeHtml(d.title || item.title)}</h3>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <button type="button" data-action="play-saved" data-audio-idx="${audioIdx}" class="px-3 py-1.5 rounded-xl bg-[#B58A43] hover:bg-[#8E692A] text-white font-bold text-xs flex items-center gap-1 cursor-pointer">
                🔊 <span>Listen</span>
              </button>
              <button type="button" data-action="remove-saved" data-id="${removeKey}" class="text-[#64727D] hover:text-[#B91C1C] text-xs p-1.5 rounded-lg border border-[#DDE4DF] bg-white transition-colors cursor-pointer" title="Remove from saved bank">
                ✕ Remove
              </button>
            </div>
          </div>

          <div class="space-y-2.5 text-xs sm:text-sm text-[#172B3A] font-sans leading-relaxed">
            ${(d.paragraphs || []).map(p => `
              <p class="bg-white p-3.5 rounded-xl border border-[#DDE4DF]">${escapeHtml(p)}</p>
            `).join('')}
          </div>

          ${d.romanUrduSummary ? `
            <div class="bg-[#F5EFE2] p-3.5 rounded-xl border border-[#E3D1AE]">
              <span class="text-[10px] font-extrabold uppercase text-[#8E692A] block mb-0.5">Khulasa (Roman Urdu Summary):</span>
              <p class="text-xs font-semibold text-[#172B3A]">${escapeHtml(d.romanUrduSummary)}</p>
            </div>
          ` : ''}

          ${d.moral ? `
            <div class="text-xs font-bold text-[#15803D] bg-[#DCFCE7] p-3 rounded-xl border border-[#BBF7D0]">
              Key Takeaway: ${escapeHtml(d.moral)}
            </div>
          ` : ''}
        </div>
      `;
    }

    return '';
  }).join('');
}

const savedItemsContainerEl = document.getElementById('savedItemsContainer');
if (savedItemsContainerEl) {
  savedItemsContainerEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    if (action === 'remove-saved') {
      const identifier = btn.getAttribute('data-id');
      if (identifier) {
        removeSavedItem(identifier);
        showToast('Removed item from saved revision bank.', 'info');
        loadSavedItemsData(currentSavedFilter, currentSavedSearch);
        loadAnalyticsData();
      }
    } else if (action === 'play-saved') {
      const idx = Number(btn.getAttribute('data-audio-idx'));
      const text = renderedSavedAudioTexts[idx];
      if (text) playDashboardAudio(text, btn);
    }
  });
}

// Audio player for dashboard
let dashboardActiveAudioBtn = null;
export function playDashboardAudio(text, btnElement) {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  if (!synth || !text) return;

  const btn = btnElement && btnElement.target ? btnElement.target.closest('button') : btnElement;

  if (synth.speaking && dashboardActiveAudioBtn === btn) {
    synth.cancel();
    if (btn) btn.innerHTML = btn.dataset.prevText || '🔊';
    dashboardActiveAudioBtn = null;
    return;
  }

  if (synth.speaking) {
    synth.cancel();
    if (dashboardActiveAudioBtn) {
      dashboardActiveAudioBtn.innerHTML = dashboardActiveAudioBtn.dataset.prevText || '🔊';
    }
  }

  dashboardActiveAudioBtn = btn;
  if (btn) {
    btn.dataset.prevText = btn.innerHTML;
    btn.innerHTML = `⏹️`;
  }

  const gender = getUserGender();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.95;
  utterance.pitch = gender === 'female' ? 1.05 : 0.95;

  const voice = getBestVoice(gender);
  if (voice) utterance.voice = voice;

  utterance.onend = () => {
    if (btn && btn.dataset.prevText) btn.innerHTML = btn.dataset.prevText;
    dashboardActiveAudioBtn = null;
  };
  utterance.onerror = () => {
    if (btn && btn.dataset.prevText) btn.innerHTML = btn.dataset.prevText;
    dashboardActiveAudioBtn = null;
  };

  synth.speak(utterance);
}

if (typeof window !== 'undefined') {
  window.playDashboardAudio = playDashboardAudio;
}

// Export revision notes sheet
function exportSavedNotes() {
  const items = getSavedItems();
  if (!items || items.length === 0) {
    showToast("No saved items to export. Bookmark words or stories first!", "error");
    return;
  }

  let text = `====================================================\n`;
  text += `ENGI ICAP ENGLISH - SAVED REVISION NOTES BANK\n`;
  text += `Exported on: ${new Date().toLocaleString()}\n`;
  text += `Total Saved Items: ${items.length}\n`;
  text += `====================================================\n\n`;

  const vocabs = items.filter(x => x.type === 'vocab');
  if (vocabs.length > 0) {
    text += `### 1. VOCABULARY WORDS (${vocabs.length})\n`;
    text += `----------------------------------------------------\n`;
    vocabs.forEach((v, idx) => {
      const d = v.data || {};
      text += `${idx + 1}. ${d.word || v.title}\n`;
      text += `   Category: ${d.category || 'General'}\n`;
      text += `   Definition: ${d.definition || ''}\n`;
      text += `   Roman Urdu: ${d.romanUrdu || ''}\n`;
      text += `   Example: "${d.example || ''}"\n\n`;
    });
  }

  const phrases = items.filter(x => x.type === 'phrase');
  if (phrases.length > 0) {
    text += `### 2. SPOKEN EXPRESSIONS & URDU THOUGHTS (${phrases.length})\n`;
    text += `----------------------------------------------------\n`;
    phrases.forEach((p, idx) => {
      const d = p.data || {};
      text += `${idx + 1}. Urdu Thought: "${d.thought || ''}"\n`;
      text += `   Natural English: "${d.english || p.title}"\n`;
      text += `   Tip: ${d.tip || ''}\n\n`;
    });
  }

  const errors = items.filter(x => x.type === 'error');
  if (errors.length > 0) {
    text += `### 3. GRAMMAR ERROR FIXES & GOLDEN RULES (${errors.length})\n`;
    text += `----------------------------------------------------\n`;
    errors.forEach((e, idx) => {
      const d = e.data || {};
      text += `${idx + 1}. Incorrect: "${d.incorrect || e.title}"\n`;
      text += `   Correct: "${d.correct || ''}"\n`;
      text += `   Golden Rule: ${d.rule || ''}\n`;
      text += `   Roman Urdu Wajah: ${d.explanationUrdu || ''}\n\n`;
    });
  }

  const stories = items.filter(x => x.type === 'story');
  if (stories.length > 0) {
    text += `### 4. READING STORIES & MORALS (${stories.length})\n`;
    text += `----------------------------------------------------\n`;
    stories.forEach((s, idx) => {
      const d = s.data || {};
      text += `${idx + 1}. Title: ${d.title || s.title}\n`;
      text += `   Category: ${d.category || ''} | Words: ${d.wordCount || 540}\n`;
      text += `   Roman Urdu Khulasa: ${d.romanUrduSummary || ''}\n`;
      text += `   Moral: ${d.moral || ''}\n\n`;
      if (d.paragraphs) {
        d.paragraphs.forEach((p, pIdx) => {
          text += `   [P${pIdx + 1}] ${p}\n`;
        });
      }
      text += `\n`;
    });
  }

  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Engi_Revision_Notes_${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast("Revision Sheet downloaded successfully!", "success");
}

async function clearAllSavedItems() {
  const confirmed = await showConfirmModal({
    title: 'Clear Saved Bank',
    message: 'Are you sure you want to remove all saved vocabulary, spoken expressions, grammar fixes, and stories?',
    confirmText: 'Clear Bank',
    danger: true
  });
  if (confirmed) {
    clearSavedBankStorage();
    showToast("Cleared all saved items from your dashboard.", "info");
    loadSavedItemsData();
  }
}

// -------------------------------------------------------------
// 5. INTERACTIVE FLASHCARDS ENGINE
// -------------------------------------------------------------
const flashcards = [
  {
    phrase: "Mitigate Risk",
    pronunciation: "/ˈmɪtɪɡeɪt rɪsk/",
    definition: "To reduce the severity, seriousness, or impact of a potential loss.",
    example: "The auditor recommended new internal controls to mitigate risk.",
    urdu: "Khatray ko kam karna"
  },
  {
    phrase: "Adhere to Compliance",
    pronunciation: "/ədˈhɪər tu kəmˈplaɪəns/",
    definition: "To strictly follow rules, laws, or company standards.",
    example: "All departments must adhere to compliance with local tax regulations.",
    urdu: "Kanoon ya usoolon ki pabandi karna"
  },
  {
    phrase: "Reconcile Accounts",
    pronunciation: "/ˈrɛkənsaɪl əˈkaʊnts/",
    definition: "To compare two sets of records to ensure figures are correct and match.",
    example: "We need to reconcile the bank accounts before closing the books for Q3.",
    urdu: "Hisab kitab barabar karna / Milana"
  },
  {
    phrase: "Accrue Expenses",
    pronunciation: "/əˈkruː ɪkˈspɛnsɪz/",
    definition: "To record an expense that has been incurred but not yet paid.",
    example: "We must accrue expenses for the December utilities in the final ledger.",
    urdu: "Wajib-ul-ada akhrajat darj karna"
  },
  {
    phrase: "Fiduciary Duty",
    pronunciation: "/fɪˈdjuːʃəri ˈdjuːti/",
    definition: "A legal obligation to act in the best interest of another party (e.g., shareholders).",
    example: "The board of directors breached their fiduciary duty by approving the risky merger.",
    urdu: "Amanat dari ka farz"
  }
];

let currentCardIndex = 0;
const flashcardEl = document.getElementById('flashcard');
const prevBtn = document.getElementById('prevCardBtn');
const nextBtn = document.getElementById('nextCardBtn');

const cardElements = {
  phrase: document.getElementById('cardPhrase'),
  pronunciation: document.getElementById('cardPronunciation'),
  definition: document.getElementById('cardDefinition'),
  example: document.getElementById('cardExample'),
  urdu: document.getElementById('cardUrdu'),
  counter: document.getElementById('cardCounter')
};

function renderCard(index) {
  if (!flashcardEl || !cardElements.phrase) return;

  const data = flashcards[index];
  
  cardElements.phrase.textContent = data.phrase;
  cardElements.pronunciation.textContent = data.pronunciation;
  cardElements.definition.textContent = data.definition;
  cardElements.example.textContent = `"${data.example}"`;
  cardElements.urdu.textContent = data.urdu;
  cardElements.counter.textContent = `${index + 1} / ${flashcards.length}`;
  
  flashcardEl.classList.remove('flipped');
  
  if (prevBtn && nextBtn) {
    prevBtn.disabled = index === 0;
    prevBtn.classList.toggle('opacity-50', index === 0);
    nextBtn.disabled = index === flashcards.length - 1;
    nextBtn.classList.toggle('opacity-50', index === flashcards.length - 1);
  }
}

if (flashcardEl) {
  flashcardEl.addEventListener('click', () => {
    flashcardEl.classList.toggle('flipped');
  });
}

if (prevBtn) {
  prevBtn.addEventListener('click', () => {
    if (currentCardIndex > 0) {
      currentCardIndex--;
      renderCard(currentCardIndex);
    }
  });
}

if (nextBtn) {
  nextBtn.addEventListener('click', () => {
    if (currentCardIndex < flashcards.length - 1) {
      currentCardIndex++;
      renderCard(currentCardIndex);
    }
  });
}

// -------------------------------------------------------------
// 6. SYSTEM SETTINGS, BACKUP/RESTORE & DATA RESET
// -------------------------------------------------------------
const resetDataBtn = document.getElementById('resetDataBtn');

if (resetDataBtn) {
  resetDataBtn.addEventListener('click', async () => {
    const confirmed = await showConfirmModal({
      title: 'Reset All Progress',
      message: 'This will permanently clear your study streak, practice history, topic heatmaps, and unlocked badges.',
      confirmText: 'Clear All Data',
      danger: true
    });
    if (confirmed) {
      clearStudentProgress();
      showToast('All student progress and history cleared.', 'info');
      loadAnalyticsData();
      loadHeatmapData();
      loadAchievementsData(currentAchievementFilter, currentAchievementSearch);
    }
  });
}

const exportBundleBtn = document.getElementById('exportBundleBtn');
if (exportBundleBtn) {
  exportBundleBtn.addEventListener('click', () => {
    const json = exportStudentBundle();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Engi_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Progress backup JSON downloaded.', 'success');
  });
}

const importBundleInput = document.getElementById('importBundleInput');
if (importBundleInput) {
  importBundleInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const replaceMode = await showConfirmModal({
        title: 'Restore Progress Backup',
        message: 'Choose whether to merge this backup with your existing items, or cancel to keep current items unchanged.',
        confirmText: 'Merge Backup',
        cancelText: 'Cancel'
      });
      if (!replaceMode) {
        e.target.value = '';
        return;
      }
      const res = importStudentBundle(text, 'merge');
      if (res.ok) {
        showToast(`Restored ${res.importedCount} saved item(s) cleanly.`, 'success');
        loadAnalyticsData();
        loadHeatmapData();
        loadSavedItemsData(currentSavedFilter, currentSavedSearch);
        loadAchievementsData(currentAchievementFilter, currentAchievementSearch);
      } else {
        showToast(res.error || 'Could not restore backup JSON.', 'error');
      }
    } catch {
      showToast('Unable to read the selected JSON file.', 'error');
    } finally {
      e.target.value = '';
    }
  });
}

// -------------------------------------------------------------
// 7. ACHIEVEMENTS & UNLOCKABLE DIGITAL BADGES ENGINE
// -------------------------------------------------------------
let currentAchievementFilter = 'all';
let currentAchievementSearch = '';
let selectedAchievement = null;

const TIER_STYLES = {
  diamond: {
    badgeClass: 'bg-[#E8F3F0] text-[#105B50] border-[#BFDAD2]',
    borderClass: 'border-[#BFDAD2] hover:border-[#167A68]',
    iconBg: 'bg-[#E8F3F0] border-[#BFDAD2]'
  },
  legendary: {
    badgeClass: 'bg-[#F5EFE2] text-[#8E692A] border-[#E3D1AE]',
    borderClass: 'border-[#E3D1AE] hover:border-[#B58A43]',
    iconBg: 'bg-[#F5EFE2] border-[#E3D1AE]'
  },
  gold: {
    badgeClass: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
    borderClass: 'border-[#FDE68A] hover:border-[#B58A43]',
    iconBg: 'bg-[#FEF3C7] border-[#FDE68A]'
  },
  silver: {
    badgeClass: 'bg-[#EDF1EE] text-[#172B3A] border-[#DDE4DF]',
    borderClass: 'border-[#DDE4DF] hover:border-[#167A68]',
    iconBg: 'bg-[#EDF1EE] border-[#DDE4DF]'
  },
  bronze: {
    badgeClass: 'bg-[#F5EFE2] text-[#8E692A] border-[#E3D1AE]',
    borderClass: 'border-[#E3D1AE] hover:border-[#B58A43]',
    iconBg: 'bg-[#F5EFE2] border-[#E3D1AE]'
  }
};

function loadAchievementsData(filter = currentAchievementFilter, search = currentAchievementSearch) {
  currentAchievementFilter = filter;
  currentAchievementSearch = search;

  const data = getAchievementsAnalytics();
  const { badges, totalBadges, unlockedCount, overallPercentage, rankTitle, rankTier, stats, newlyUnlockedBadges } = data;

  // Rank Badge Pill
  const rankPill = document.getElementById('rankBadgePill');
  if (rankPill) {
    rankPill.textContent = `Rank: ${rankTitle}`;
    if (rankTier === 'Diamond') {
      rankPill.className = 'text-xs font-black px-3 py-1 rounded-full bg-[#167A68] text-white';
    } else if (rankTier === 'Gold') {
      rankPill.className = 'text-xs font-black px-3 py-1 rounded-full bg-[#B58A43] text-white';
    } else if (rankTier === 'Silver') {
      rankPill.className = 'text-xs font-black px-3 py-1 rounded-full bg-[#105B50] text-white';
    } else {
      rankPill.className = 'text-xs font-black px-3 py-1 rounded-full bg-[#172B3A] text-white';
    }
  }

  // Header Progress & Counters
  const badgeProgressCount = document.getElementById('badgeProgressCount');
  if (badgeProgressCount) {
    badgeProgressCount.textContent = `${unlockedCount} of ${totalBadges} (${overallPercentage}%)`;
  }

  const badgeOverallProgressBar = document.getElementById('badgeOverallProgressBar');
  if (badgeOverallProgressBar) {
    badgeOverallProgressBar.style.width = `${overallPercentage}%`;
  }

  const wordsMasteredCounter = document.getElementById('wordsMasteredCounter');
  if (wordsMasteredCounter) {
    wordsMasteredCounter.textContent = `💎 ${stats.wordsMastered} Words Mastered`;
  }

  const streakDaysCounter = document.getElementById('streakDaysCounter');
  if (streakDaysCounter) {
    streakDaysCounter.textContent = `🔥 ${stats.streakCount} Day${stats.streakCount === 1 ? '' : 's'} Streak`;
  }

  // Update Tab Badges Count
  const tabCountAll = document.getElementById('tabCountAll');
  if (tabCountAll) tabCountAll.textContent = totalBadges;

  const tabCountUnlocked = document.getElementById('tabCountUnlocked');
  if (tabCountUnlocked) tabCountUnlocked.textContent = unlockedCount;

  const tabCountInProgress = document.getElementById('tabCountInProgress');
  if (tabCountInProgress) tabCountInProgress.textContent = totalBadges - unlockedCount;

  const tabCountStreak = document.getElementById('tabCountStreak');
  if (tabCountStreak) tabCountStreak.textContent = badges.filter(b => b.category === 'streak').length;

  const tabCountVocab = document.getElementById('tabCountVocab');
  if (tabCountVocab) tabCountVocab.textContent = badges.filter(b => b.category === 'vocab').length;

  const tabCountExam = document.getElementById('tabCountExam');
  if (tabCountExam) tabCountExam.textContent = badges.filter(b => b.category === 'exam' || b.category === 'skill').length;

  // Filter Badges List
  let filtered = badges;

  if (filter === 'unlocked') {
    filtered = filtered.filter(b => b.isUnlocked);
  } else if (filter === 'in_progress') {
    filtered = filtered.filter(b => !b.isUnlocked);
  } else if (filter === 'streak') {
    filtered = filtered.filter(b => b.category === 'streak');
  } else if (filter === 'vocab') {
    filtered = filtered.filter(b => b.category === 'vocab');
  } else if (filter === 'exam') {
    filtered = filtered.filter(b => b.category === 'exam' || b.category === 'skill');
  }

  if (search && search.trim() !== '') {
    const q = search.toLowerCase().trim();
    filtered = filtered.filter(b => 
      b.title.toLowerCase().includes(q) || 
      b.description.toLowerCase().includes(q) ||
      b.rarity.toLowerCase().includes(q)
    );
  }

  // Render Grid
  const gridContainer = document.getElementById('achievementsGridContainer');
  if (!gridContainer) return;

  if (filtered.length === 0) {
    gridContainer.innerHTML = `
      <div class="col-span-full py-12 text-center space-y-3 bg-[#F5F6F2] rounded-2xl border border-dashed border-[#DDE4DF]">
        <span class="text-4xl">🔍</span>
        <h4 class="text-base font-bold text-[#172B3A]">No Badges Match Your Filter</h4>
        <p class="text-xs text-[#64727D] max-w-sm mx-auto">Try clearing your search query or selecting 'All Badges' above.</p>
      </div>
    `;
    return;
  }

  gridContainer.innerHTML = filtered.map(badge => {
    const style = TIER_STYLES[badge.tier] || TIER_STYLES.bronze;
    const isUnlocked = badge.isUnlocked;

    const cardOpacity = isUnlocked ? 'opacity-100' : 'opacity-90 hover:opacity-100';
    const unlockedGlow = isUnlocked ? 'ring-2 ring-[#167A68]/30 shadow-xs' : 'hover:shadow-xs';
    const progressBg = isUnlocked ? 'bg-[#15803D]' : 'bg-[#167A68]';

    return `
      <div data-badge-id="${badge.id}"
        class="achievement-card group relative bg-[#F5F6F2] rounded-2xl border p-5 transition-all duration-200 flex flex-col justify-between cursor-pointer ${style.borderClass} ${cardOpacity} ${unlockedGlow}">

        <div class="space-y-3">
          <div class="flex items-start justify-between gap-3">
            <div class="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl border ${style.iconBg} shrink-0">
              <span>${badge.icon}</span>
            </div>
            <div class="text-right">
              <span class="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${style.badgeClass}">
                ${badge.rarity}
              </span>
              <div class="text-[11px] font-bold text-[#64727D] mt-1">
                ${isUnlocked ? '<span class="text-[#15803D] font-extrabold">✓ Unlocked</span>' : 'In Progress'}
              </div>
            </div>
          </div>

          <div class="space-y-1">
            <h3 class="text-sm font-black text-[#172B3A] group-hover:text-[#167A68] transition-colors leading-snug">
              ${badge.title}
            </h3>
            <p class="text-xs text-[#64727D] line-clamp-2 leading-relaxed">
              ${badge.description}
            </p>
          </div>
        </div>

        <div class="space-y-2 pt-4 mt-3 border-t border-[#DDE4DF]">
          <div class="flex items-center justify-between text-[11px] font-bold">
            <span class="text-[#64727D]">Milestone</span>
            <span class="${isUnlocked ? 'text-[#15803D] font-extrabold' : 'text-[#172B3A]'} tabular-nums">
              ${badge.currentValue} / ${badge.targetValue} ${badge.unit} (${badge.progressPercent}%)
            </span>
          </div>

          <div class="w-full bg-[#DDE4DF] h-2 rounded-full overflow-hidden">
            <div class="${progressBg} h-full rounded-full transition-all duration-500" style="width: ${badge.progressPercent}%"></div>
          </div>

          <div class="flex items-center justify-between text-[11px] pt-1 text-[#64727D]">
            <span>${isUnlocked ? `${badge.unlockedInfo?.dateFormatted || 'Unlocked'}` : `${badge.targetValue - badge.currentValue} ${badge.unit} left`}</span>
            <span class="text-[#167A68] font-bold">Inspect →</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Attach click events to cards
  const cards = gridContainer.querySelectorAll('.achievement-card');
  cards.forEach(card => {
    card.addEventListener('click', () => {
      const badgeId = card.getAttribute('data-badge-id');
      const targetBadge = badges.find(b => b.id === badgeId);
      if (targetBadge) {
        openAchievementModal(targetBadge);
      }
    });
  });

  // Check if new badges unlocked and show celebratory toast
  if (newlyUnlockedBadges && newlyUnlockedBadges.length > 0) {
    newlyUnlockedBadges.forEach(nb => showAchievementToast(nb));
  }
}

// -------------------------------------------------------------
// 8. ACHIEVEMENT MODAL & CELEBRATION TOASTS
// -------------------------------------------------------------
function openAchievementModal(badge) {
  selectedAchievement = badge;
  const modal = document.getElementById('achievementModal');
  if (!modal) return;

  const style = TIER_STYLES[badge.tier] || TIER_STYLES.bronze;

  // Set Elements
  const modalIcon = document.getElementById('modalBadgeIcon');
  if (modalIcon) modalIcon.textContent = badge.icon;

  const modalIconContainer = document.getElementById('modalBadgeIconContainer');
  if (modalIconContainer) {
    modalIconContainer.className = `w-24 h-24 mx-auto rounded-3xl flex items-center justify-center text-5xl shadow-xl border-2 ${style.iconBg}`;
  }

  const modalRarity = document.getElementById('modalBadgeRarity');
  if (modalRarity) {
    modalRarity.textContent = badge.rarity;
    modalRarity.className = `text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full border ${style.badgeClass}`;
  }

  const modalTitle = document.getElementById('modalBadgeTitle');
  if (modalTitle) modalTitle.textContent = badge.title;

  const modalDesc = document.getElementById('modalBadgeDescription');
  if (modalDesc) modalDesc.textContent = badge.description;

  const modalProgText = document.getElementById('modalBadgeProgressText');
  if (modalProgText) {
    modalProgText.textContent = `${badge.currentValue} / ${badge.targetValue} ${badge.unit} (${badge.progressPercent}%)`;
  }

  const modalProgBar = document.getElementById('modalBadgeProgressBar');
  if (modalProgBar) {
    modalProgBar.style.width = `${badge.progressPercent}%`;
    modalProgBar.className = badge.isUnlocked ? 'bg-[#15803D] h-full rounded-full' : 'bg-[#167A68] h-full rounded-full';
  }

  const modalStatus = document.getElementById('modalBadgeStatusText');
  if (modalStatus) {
    if (badge.isUnlocked) {
      modalStatus.innerHTML = `<span class="text-[#15803D] font-extrabold">Unlocked <span class="text-[#64727D] font-normal">(${badge.unlockedInfo?.dateFormatted || 'Recently'})</span></span>`;
    } else {
      modalStatus.innerHTML = `<span class="text-[#B45309] font-extrabold">In Progress <span class="text-[#64727D] font-normal">(${badge.targetValue - badge.currentValue} ${badge.unit} remaining)</span></span>`;
    }
  }

  const modalTip = document.getElementById('modalBadgeTip');
  if (modalTip) modalTip.textContent = badge.tip || 'Practice daily to build exam readiness.';

  // Practice Redirect Button Setup
  const practiceBtn = document.getElementById('modalPracticeBadgeBtn');
  if (practiceBtn) {
    if (badge.category === 'vocab') {
      practiceBtn.onclick = () => { window.location.href = '/practice-centre.html#vocabulary'; };
      practiceBtn.textContent = 'Practice Vocab Drills →';
    } else if (badge.id === 'writing_virtuoso') {
      practiceBtn.onclick = () => { window.location.href = '/writing-lab.html'; };
      practiceBtn.textContent = 'Open Writing Lab →';
    } else if (badge.category === 'streak' || badge.category === 'exam') {
      practiceBtn.onclick = () => { window.location.href = '/exam.html'; };
      practiceBtn.textContent = 'Launch Exam Engine →';
    } else {
      practiceBtn.onclick = () => { window.location.href = '/practice-centre.html'; };
      practiceBtn.textContent = 'Open Practice Centre →';
    }
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeAchievementModal() {
  const modal = document.getElementById('achievementModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function showAchievementToast(badge) {
  const container = document.getElementById('achievementToastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'pointer-events-auto bg-white text-[#172B3A] border border-[#E3D1AE] p-4 rounded-2xl shadow-xl flex items-center gap-3.5 max-w-sm';
  toast.innerHTML = `
    <div class="w-11 h-11 rounded-xl bg-[#F5EFE2] border border-[#E3D1AE] flex items-center justify-center text-2xl shrink-0">
      <span>${escapeHtml(badge.icon || '🏆')}</span>
    </div>
    <div class="space-y-0.5 flex-1 pr-2">
      <div class="flex items-center gap-1.5">
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-[#8E692A]">Milestone Unlocked!</span>
      </div>
      <h4 class="text-xs font-bold text-[#172B3A]">${escapeHtml(badge.title)}</h4>
      <p class="text-[11px] text-[#64727D] line-clamp-1">${escapeHtml(badge.description)}</p>
    </div>
    <button type="button" class="text-[#64727D] hover:text-[#172B3A] p-1 cursor-pointer">✕</button>
  `;

  toast.querySelector('button').addEventListener('click', () => toast.remove());
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('opacity-0', 'transition-opacity', 'duration-300');
    setTimeout(() => toast.remove(), 300);
  }, 5000);
}

// -------------------------------------------------------------
// INITIALIZATION & EVENT LISTENERS
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  updateHeaderGreetings();
  loadAnalyticsData();
  loadHeatmapData();
  loadSavedItemsData();
  loadAchievementsData();
  renderCard(0);

  // Achievement Filter Tab Click Handlers
  const badgeTabs = document.querySelectorAll('.badge-tab');
  badgeTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      badgeTabs.forEach(b => {
        b.classList.remove('border-[#167A68]', 'bg-[#167A68]', 'text-white', 'active');
        b.classList.add('border-[#DDE4DF]', 'bg-[#F5F6F2]', 'text-[#172B3A]');
      });
      btn.classList.add('border-[#167A68]', 'bg-[#167A68]', 'text-white', 'active');
      btn.classList.remove('border-[#DDE4DF]', 'bg-[#F5F6F2]', 'text-[#172B3A]');

      const filter = btn.getAttribute('data-filter') || 'all';
      loadAchievementsData(filter, currentAchievementSearch);
    });
  });

  // Achievement Search Input
  const achievementSearchInput = document.getElementById('achievementSearchInput');
  if (achievementSearchInput) {
    achievementSearchInput.addEventListener('input', (e) => {
      loadAchievementsData(currentAchievementFilter, e.target.value);
    });
  }

  // Modal Close Handlers
  const closeAchievementModalBtn = document.getElementById('closeAchievementModalBtn');
  if (closeAchievementModalBtn) {
    closeAchievementModalBtn.addEventListener('click', closeAchievementModal);
  }

  const achievementModal = document.getElementById('achievementModal');
  if (achievementModal) {
    achievementModal.addEventListener('click', (e) => {
      if (e.target === achievementModal) closeAchievementModal();
    });
  }

  // Share Badge Summary Button
  const shareBadgeBtn = document.getElementById('modalShareBadgeBtn');
  if (shareBadgeBtn) {
    shareBadgeBtn.addEventListener('click', () => {
      if (!selectedAchievement) return;
      const shareText = `Preparing for ICAP CA English Communication Skills with Engi — Milestone: ${selectedAchievement.title} (${selectedAchievement.rarity}) at ${selectedAchievement.progressPercent}% progress.`;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(shareText).then(() => {
          showToast("Badge summary copied to clipboard!");
        });
      } else {
        showToast("Badge details ready to share!");
      }
    });
  }

  // Saved Filter Tab Click Handlers
  const tabButtons = document.querySelectorAll('.saved-tab');
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      tabButtons.forEach(b => {
        b.classList.remove('border-[#167A68]', 'bg-[#167A68]', 'text-white', 'active');
        b.classList.add('border-[#DDE4DF]', 'bg-[#F5F6F2]', 'text-[#172B3A]');
      });
      btn.classList.add('border-[#167A68]', 'bg-[#167A68]', 'text-white', 'active');
      btn.classList.remove('border-[#DDE4DF]', 'bg-[#F5F6F2]', 'text-[#172B3A]');

      const filter = btn.getAttribute('data-filter') || 'all';
      loadSavedItemsData(filter, currentSavedSearch);
    });
  });

  // Saved Search Input
  const searchInput = document.getElementById('savedSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      loadSavedItemsData(currentSavedFilter, e.target.value);
    });
  }

  // Export & Clear Buttons
  const exportBtn = document.getElementById('exportSavedNotesBtn');
  if (exportBtn) exportBtn.addEventListener('click', exportSavedNotes);

  const clearBtn = document.getElementById('clearAllSavedBtn');
  if (clearBtn) clearBtn.addEventListener('click', clearAllSavedItems);
});

// Real-time sync when storage changes
window.addEventListener('engi_saved_items_change', () => {
  loadSavedItemsData(currentSavedFilter, currentSavedSearch);
  loadAchievementsData(currentAchievementFilter, currentAchievementSearch);
});

window.addEventListener('engi_mastered_words_change', () => {
  loadAchievementsData(currentAchievementFilter, currentAchievementSearch);
});
