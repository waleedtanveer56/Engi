/**
 * progress-engine.js
 * Unified client-side persistence, non-destructive migration, separated activity tracking,
 * real topic mastery analytics, mistake notebook, spaced repetition (SM-2), and achievements.
 */

export const STORAGE_KEYS = {
  STREAK: 'engi_student_streak',
  LEGACY_HISTORY: 'engi_test_history',
  ACTIVITY_LOG: 'engi_activity_log_v2',
  SAVED_ITEMS: 'engi_saved_items_v2',
  LEGACY_FLASHCARDS: 'engi_custom_flashcards',
  MIGRATION_DONE: 'engi_migration_v2_done',
  MIGRATION_SAVED_DONE: 'engi_migration_saved_v2_done',
  MIGRATION_HISTORY_DONE: 'engi_migration_history_v2_done',
  MISTAKE_NOTEBOOK: 'engi_mistake_notebook_v1',
  SRS_CARDS: 'engi_srs_cards_v1',
  WORDS_MASTERED: 'engi_words_mastered_count',
  ACHIEVEMENTS: 'engi_unlocked_achievements_v1',
  WRITING_HISTORY: 'engi_practice_writing_history_v1',
  WRITING_DRAFTS: 'engi_writing_drafts_v1',
  USER_NAME: 'engi_user_name',
  USER_GENDER: 'engi_user_gender',
  USER_API_KEY: 'engi_user_api_key',
  GEMINI_KEY_ALT: 'engi_gemini_key'
};

export const SAVED_ITEMS_KEY = STORAGE_KEYS.SAVED_ITEMS;
export const WORDS_MASTERED_KEY = STORAGE_KEYS.WORDS_MASTERED;
export const ACHIEVEMENTS_STORAGE_KEY = STORAGE_KEYS.ACHIEVEMENTS;

const VALID_SAVED_TYPES = new Set(['vocab', 'phrase', 'error', 'story', 'grammar']);

function hasStorage() {
  return typeof localStorage !== 'undefined';
}

function safeParse(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function normalizeIdentifier(value) {
  return String(value || '').trim().toLowerCase();
}

export function getTodayDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayDateString() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getTodayDateString(d);
}

// -------------------------------------------------------------
// 1. SAFE ONE-TIME NON-DESTRUCTIVE MIGRATION
// -------------------------------------------------------------
function extractSavedKey(item) {
  if (!item || typeof item !== 'object') return '';
  const d = item.data || {};
  return normalizeIdentifier(
    item.title || d.word || d.english || d.incorrect || d.title || d.romanUrdu || item.id
  );
}

function classifyLegacyActivityKind(rawType, entry = {}) {
  const normalized = normalizeIdentifier(rawType);
  const isZeroGen =
    normalized.includes('zero foundation') &&
    (Number(entry.score) === 100 || entry.score == null) &&
    (Number(entry.questionsAttempted) || 0) >= 1;
  if (isZeroGen) return 'learning';

  if (normalized === 'revision' || normalized.includes('spaced revision')) {
    return 'revision';
  }

  const isLegacyExam =
    normalized === 'exam' ||
    normalized === 'exam simulator' ||
    normalized === 'mock exam' ||
    (normalized.includes('exam') && !normalized.includes('drill') && !normalized.includes('quick')) ||
    (normalized.includes('mock') && !normalized.includes('drill') && !normalized.includes('quick'));

  if (isLegacyExam) return 'assessment';
  return 'practice';
}

export function migrateLegacyStorageIfNeeded() {
  if (!hasStorage()) return false;
  const savedDone = localStorage.getItem(STORAGE_KEYS.MIGRATION_SAVED_DONE) === '1';
  const historyDone = localStorage.getItem(STORAGE_KEYS.MIGRATION_HISTORY_DONE) === '1';
  const legacyGlobalDone = localStorage.getItem(STORAGE_KEYS.MIGRATION_DONE) === '1';
  if (savedDone && historyDone && legacyGlobalDone) return true;

  try {
    // 1A. Migrate engi_custom_flashcards -> engi_saved_items_v2
    if (!savedDone) {
      const existingSavedRaw = localStorage.getItem(STORAGE_KEYS.SAVED_ITEMS);
      const existingSavedParsed = safeParse(existingSavedRaw, []);
      const existingSaved = Array.isArray(existingSavedParsed) ? existingSavedParsed : [];
      const seenKeys = new Set(existingSaved.map((it) => `${it.type}:${extractSavedKey(it)}`));

      const legacyFlashcards = safeParse(localStorage.getItem(STORAGE_KEYS.LEGACY_FLASHCARDS), []);
      const migratedSaved = [...existingSaved];

      if (Array.isArray(legacyFlashcards)) {
        legacyFlashcards.forEach((card, idx) => {
          if (!card || !card.word) return;
          const rawCat = String(card.category || '').toUpperCase();
          const mappedType =
            rawCat === 'GRAMMAR' ? 'error' :
            rawCat === 'URDU' ? 'phrase' : 'vocab';
          const dedupeKey = `${mappedType}:${normalizeIdentifier(card.word)}`;
          if (seenKeys.has(dedupeKey)) return;
          seenKeys.add(dedupeKey);

          migratedSaved.push({
            id: `save_mig_${Date.now()}_${idx}`,
            type: mappedType,
            title: String(card.word).trim(),
            subtitle: String(card.urdu || card.category || 'Saved from Homepage').trim(),
            category: String(card.category || 'General'),
            difficulty: 'medium',
            source: 'homepage-flashcard-migration',
            dateSaved: card.savedAt || new Date().toISOString(),
            savedAt: card.savedAt
              ? new Date(card.savedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
              : new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            timestamp: card.savedAt ? new Date(card.savedAt).getTime() || Date.now() : Date.now(),
            data: mappedType === 'phrase'
              ? { english: card.word, thought: card.urdu || '', tip: 'Migrated from Quick Trainer' }
              : mappedType === 'error'
                ? { incorrect: card.word, correct: card.urdu || '', rule: 'Saved Grammar Note' }
                : { word: card.word, romanUrdu: card.urdu || '', category: card.category || 'General', definition: card.urdu || '' }
          });
        });
      }

      localStorage.setItem(STORAGE_KEYS.SAVED_ITEMS, JSON.stringify(migratedSaved));
      const verifySaved = safeParse(localStorage.getItem(STORAGE_KEYS.SAVED_ITEMS), null);
      if (!Array.isArray(verifySaved)) {
        return false;
      }
      localStorage.setItem(STORAGE_KEYS.MIGRATION_SAVED_DONE, '1');
    }

    // 1B. Migrate legacy engi_test_history -> engi_activity_log_v2 (preserving old data cleanly)
    if (!historyDone) {
      const existingLog = safeParse(localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOG), []);
      const logArr = (Array.isArray(existingLog) ? existingLog : []).map((entry) => {
        if (!entry || typeof entry !== 'object') return entry;
        if (entry.isLegacy && entry.kind === 'practice') {
          const reclassified = classifyLegacyActivityKind(entry.type, entry);
          if (reclassified !== entry.kind) {
            return { ...entry, kind: reclassified };
          }
        }
        return entry;
      });
      const existingLogIds = new Set(logArr.filter(Boolean).map((r) => r.id));

      const legacyHistory = safeParse(localStorage.getItem(STORAGE_KEYS.LEGACY_HISTORY), []);
      if (Array.isArray(legacyHistory)) {
        legacyHistory.forEach((entry, idx) => {
          if (!entry || typeof entry !== 'object') return;
          const id = entry.id || `legacy_${idx}_${entry.timestamp || Date.now()}`;
          if (existingLogIds.has(id)) return;
          existingLogIds.add(id);

          const rawType = String(entry.type || 'Practice');
          const kind = classifyLegacyActivityKind(rawType, entry);
          const parsedTimestamp = entry.timestamp ? new Date(entry.timestamp) : null;
          const validIso = parsedTimestamp && !Number.isNaN(parsedTimestamp.getTime())
            ? parsedTimestamp.toISOString()
            : new Date().toISOString();
          const derivedDate = entry.date || validIso.slice(0, 10) || getTodayDateString();
          const rawScore = Number(entry.score);
          const hasValidScore = Number.isFinite(rawScore) && entry.score !== null && entry.score !== '';

          logArr.push({
            id,
            kind,
            type: rawType,
            section: entry.section || 'General',
            date: derivedDate,
            timestamp: validIso,
            score: kind === 'learning' ? null : (hasValidScore ? Math.max(0, Math.min(100, Math.round(rawScore))) : null),
            questionsAttempted: Math.max(0, Number(entry.questionsAttempted) || 1),
            correctCount: typeof entry.correctCount === 'number' && !Number.isNaN(entry.correctCount) ? entry.correctCount : null,
            durationSeconds: Number.isFinite(Number(entry.durationSeconds)) ? Math.max(0, Math.round(Number(entry.durationSeconds))) : 0,
            topicStats: entry.topicStats && typeof entry.topicStats === 'object' ? entry.topicStats : {},
            isLegacy: true
          });
        });
      }

      logArr.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());
      localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify(logArr));
      const verifyLog = safeParse(localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOG), null);
      if (!Array.isArray(verifyLog)) {
        return false;
      }
      localStorage.setItem(STORAGE_KEYS.MIGRATION_HISTORY_DONE, '1');
    }

    // 1C. Sync API key aliases if only one exists
    const keyPrimary = localStorage.getItem(STORAGE_KEYS.USER_API_KEY);
    const keyAlt = localStorage.getItem(STORAGE_KEYS.GEMINI_KEY_ALT);
    if (keyPrimary && !keyAlt) {
      localStorage.setItem(STORAGE_KEYS.GEMINI_KEY_ALT, keyPrimary);
    } else if (!keyPrimary && keyAlt) {
      localStorage.setItem(STORAGE_KEYS.USER_API_KEY, keyAlt);
    }

    if (
      localStorage.getItem(STORAGE_KEYS.MIGRATION_SAVED_DONE) === '1' &&
      localStorage.getItem(STORAGE_KEYS.MIGRATION_HISTORY_DONE) === '1'
    ) {
      localStorage.setItem(STORAGE_KEYS.MIGRATION_DONE, '1');
    }
    return true;
  } catch (err) {
    console.warn('Storage migration deferred:', err);
    return false;
  }
}

// -------------------------------------------------------------
// 2. DAILY STREAK TRACKING
// -------------------------------------------------------------
export function getStreakData() {
  if (!hasStorage()) return { current_streak: 0, last_active_date: null };
  const data = safeParse(localStorage.getItem(STORAGE_KEYS.STREAK), null);
  if (!data || typeof data !== 'object') {
    return { current_streak: 0, last_active_date: null };
  }
  return {
    current_streak: Number(data.current_streak) || 0,
    last_active_date: data.last_active_date || null
  };
}

export function updateDailyStreak() {
  if (!hasStorage()) return { current_streak: 0, last_active_date: null };
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();
  const streakObj = getStreakData();

  if (streakObj.last_active_date === today) {
    if (streakObj.current_streak === 0) streakObj.current_streak = 1;
  } else if (streakObj.last_active_date === yesterday) {
    streakObj.current_streak += 1;
    streakObj.last_active_date = today;
  } else {
    streakObj.current_streak = 1;
    streakObj.last_active_date = today;
  }

  localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(streakObj));
  return streakObj;
}

// -------------------------------------------------------------
// 3. SEPARATED ACTIVITY LOGGING (LEARNING / PRACTICE / ASSESSMENT / REVISION)
// -------------------------------------------------------------
export function getActivityLogs(kindFilter = null) {
  if (!hasStorage()) return [];
  migrateLegacyStorageIfNeeded();
  const logs = safeParse(localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOG), []);
  const arr = Array.isArray(logs) ? logs : [];
  if (!kindFilter) return arr;
  return arr.filter((entry) => entry.kind === kindFilter);
}

/**
 * Backward-compatible getter returning scored practice & assessment entries.
 * Excludes pure content-generation 'learning' events from score history.
 */
export function getTestHistory() {
  return getActivityLogs().filter(
    (entry) => (entry.kind === 'assessment' || entry.kind === 'practice') && typeof entry.score === 'number'
  );
}

/**
 * Record any measured activity cleanly without mixing learning actions into exam scores.
 */
export function recordActivity({
  kind = 'practice',
  type = 'Practice',
  section = 'General',
  score = null,
  questionsAttempted = 1,
  correctCount = null,
  durationSeconds = 0,
  topicStats = {},
  metadata = {}
} = {}) {
  if (!hasStorage()) return null;
  migrateLegacyStorageIfNeeded();

  const today = getTodayDateString();
  const streakInfo = updateDailyStreak();

  const validKind = ['learning', 'practice', 'assessment', 'revision'].includes(kind) ? kind : 'practice';
  const normalizedScore = typeof score === 'number' && !Number.isNaN(score)
    ? Math.max(0, Math.min(100, Math.round(score)))
    : null;

  const newRecord = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    kind: validKind,
    type,
    section,
    date: today,
    timestamp: new Date().toISOString(),
    score: validKind === 'learning' ? null : normalizedScore,
    questionsAttempted: Math.max(0, Number(questionsAttempted) || 0),
    correctCount: typeof correctCount === 'number' ? Math.max(0, correctCount) : null,
    durationSeconds: Math.max(0, Math.round(Number(durationSeconds) || 0)),
    topicStats: topicStats && typeof topicStats === 'object' ? topicStats : {},
    metadata
  };

  const logs = getActivityLogs();
  logs.unshift(newRecord);
  localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify(logs.slice(0, 500)));

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('engi_activity_change', { detail: newRecord }));
  }

  return { newRecord, streakInfo };
}

/**
 * Backward-compatible wrapper used by modules recording scored drills/exams/writing.
 */
export function recordTestCompletion(type, score, section = 'General', questionsAttempted = 1, extra = {}) {
  const kind = extra.kind || classifyLegacyActivityKind(type, { score, questionsAttempted });
  return recordActivity({
    kind,
    type,
    section,
    score: typeof score === 'number' ? score : null,
    questionsAttempted,
    correctCount: extra.correctCount ?? null,
    durationSeconds: extra.durationSeconds ?? 0,
    topicStats: extra.topicStats || {},
    metadata: extra.metadata || {}
  });
}

export function getTopicPerformanceBreakdown() {
  const scoredLogs = getActivityLogs().filter(
    (item) => item.kind === 'practice' || item.kind === 'assessment'
  );
  const topicMap = {};

  scoredLogs.forEach((log) => {
    if (log.topicStats && Object.keys(log.topicStats).length > 0) {
      Object.entries(log.topicStats).forEach(([topic, counts]) => {
        if (!counts || typeof counts !== 'object') return;
        const total = Number(counts.total) || 0;
        const correct = Number(counts.correct) || 0;
        if (total <= 0) return;
        if (!topicMap[topic]) topicMap[topic] = { topic, correct: 0, total: 0, sessions: 0 };
        topicMap[topic].correct += correct;
        topicMap[topic].total += total;
        topicMap[topic].sessions += 1;
      });
    } else if (typeof log.score === 'number') {
      const fallbackTopic = log.section || log.type || 'General';
      if (!topicMap[fallbackTopic]) topicMap[fallbackTopic] = { topic: fallbackTopic, correct: 0, total: 0, sessions: 0 };
      const attempts = Math.max(1, Number(log.questionsAttempted) || 1);
      topicMap[fallbackTopic].correct += Math.round((log.score / 100) * attempts);
      topicMap[fallbackTopic].total += attempts;
      topicMap[fallbackTopic].sessions += 1;
    }
  });

  return Object.values(topicMap).map((entry) => ({
    topic: entry.topic,
    correct: entry.correct,
    total: entry.total,
    sessions: entry.sessions,
    accuracy: entry.total > 0 ? Math.round((entry.correct / entry.total) * 100) : 0
  }));
}

export function getDashboardAnalytics() {
  const allLogs = getActivityLogs();
  const scoredLogs = allLogs.filter(
    (item) => (item.kind === 'assessment' || item.kind === 'practice') && typeof item.score === 'number'
  );
  const assessmentLogs = scoredLogs.filter((item) => item.kind === 'assessment');
  const practiceLogs = scoredLogs.filter((item) => item.kind === 'practice');
  const learningLogs = allLogs.filter((item) => item.kind === 'learning');
  const revisionLogs = allLogs.filter((item) => item.kind === 'revision');

  const streak = getStreakData();
  const today = new Date();
  const currentMonthPrefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

  const currentMonthScored = scoredLogs.filter((item) => item.date && item.date.startsWith(currentMonthPrefix));
  const monthlyAverage = currentMonthScored.length > 0
    ? Math.round(currentMonthScored.reduce((sum, t) => sum + t.score, 0) / currentMonthScored.length)
    : 0;

  const assessmentAverage = assessmentLogs.length > 0
    ? Math.round(assessmentLogs.reduce((sum, t) => sum + t.score, 0) / assessmentLogs.length)
    : null;

  const practiceAverage = practiceLogs.length > 0
    ? Math.round(practiceLogs.reduce((sum, t) => sum + t.score, 0) / practiceLogs.length)
    : null;

  const totalQuestions = scoredLogs.reduce((sum, item) => sum + (Number(item.questionsAttempted) || 0), 0);
  const totalMeasuredSeconds = allLogs.reduce((sum, item) => sum + (Number(item.durationSeconds) || 0), 0);
  const totalPracticeMinutes = Math.round(totalMeasuredSeconds / 60);

  return {
    streakCount: streak.current_streak || 0,
    lastActiveDate: streak.last_active_date,
    monthlyAverage,
    assessmentAverage,
    practiceAverage,
    totalAssessments: assessmentLogs.length,
    totalPracticeSessions: practiceLogs.length,
    totalLearningSessions: learningLogs.length,
    totalRevisionSessions: revisionLogs.length,
    totalTestsCompleted: scoredLogs.length,
    totalQuestionsAttempted: totalQuestions,
    totalMeasuredSeconds,
    totalPracticeMinutes,
    topicBreakdown: getTopicPerformanceBreakdown(),
    recentHistory: scoredLogs.slice(0, 15),
    recentAllLogs: allLogs.slice(0, 20)
  };
}

export function clearStudentProgress() {
  if (!hasStorage()) return;
  localStorage.removeItem(STORAGE_KEYS.STREAK);
  localStorage.removeItem(STORAGE_KEYS.LEGACY_HISTORY);
  localStorage.removeItem(STORAGE_KEYS.ACTIVITY_LOG);
  localStorage.removeItem(STORAGE_KEYS.ACHIEVEMENTS);
  localStorage.removeItem(STORAGE_KEYS.WORDS_MASTERED);
  localStorage.removeItem(STORAGE_KEYS.WRITING_HISTORY);
}

// -------------------------------------------------------------
// 4. UNIFIED SAVED ITEMS ENGINE
// -------------------------------------------------------------
export function getSavedItems() {
  if (!hasStorage()) return [];
  migrateLegacyStorageIfNeeded();
  const parsed = safeParse(localStorage.getItem(STORAGE_KEYS.SAVED_ITEMS), []);
  return Array.isArray(parsed) ? parsed : [];
}

export function isItemSaved(type, identifier) {
  if (!identifier) return false;
  const items = getSavedItems();
  const targetId = normalizeIdentifier(identifier);
  return items.some((item) => {
    if (type && item.type !== type) return false;
    const d = item.data || {};
    return (
      normalizeIdentifier(item.id) === targetId ||
      normalizeIdentifier(item.title) === targetId ||
      normalizeIdentifier(d.word) === targetId ||
      normalizeIdentifier(d.english) === targetId ||
      normalizeIdentifier(d.incorrect) === targetId ||
      normalizeIdentifier(d.title) === targetId ||
      normalizeIdentifier(d.romanUrdu) === targetId
    );
  });
}

export function saveStudentItem(item) {
  if (!hasStorage() || !item || !item.type) return getSavedItems();
  const type = VALID_SAVED_TYPES.has(item.type) ? item.type : 'vocab';
  const items = getSavedItems();
  const d = item.data || {};
  const identifier =
    item.title ||
    d.word ||
    d.english ||
    d.title ||
    d.incorrect ||
    d.romanUrdu ||
    `item_${Date.now()}`;

  if (isItemSaved(type, identifier)) {
    return items;
  }

  const isoNow = new Date().toISOString();
  const newItem = {
    id: `save_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    title: String(item.title || identifier).trim(),
    subtitle: String(item.subtitle || d.category || d.tip || d.rule || '').trim(),
    explanation: String(item.explanation || d.definition || d.explanationUrdu || d.tip || '').trim(),
    category: String(item.category || d.category || type).trim(),
    difficulty: item.difficulty || 'medium',
    source: item.source || 'web-module',
    dateSaved: isoNow,
    savedAt: new Date(isoNow).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    timestamp: Date.now(),
    data: d
  };

  items.unshift(newItem);
  localStorage.setItem(STORAGE_KEYS.SAVED_ITEMS, JSON.stringify(items));

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('engi_saved_items_change', { detail: { items, count: items.length } }));
  }

  return items;
}

export function removeSavedItem(idOrTitle) {
  if (!hasStorage() || !idOrTitle) return getSavedItems();
  const items = getSavedItems();
  const target = normalizeIdentifier(idOrTitle);

  const filtered = items.filter((item) => {
    const d = item.data || {};
    const match =
      normalizeIdentifier(item.id) === target ||
      normalizeIdentifier(item.title) === target ||
      normalizeIdentifier(d.word) === target ||
      normalizeIdentifier(d.english) === target ||
      normalizeIdentifier(d.incorrect) === target ||
      normalizeIdentifier(d.title) === target ||
      normalizeIdentifier(d.romanUrdu) === target;
    return !match;
  });

  localStorage.setItem(STORAGE_KEYS.SAVED_ITEMS, JSON.stringify(filtered));

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('engi_saved_items_change', { detail: { items: filtered, count: filtered.length } }));
  }

  return filtered;
}

export function clearAllSavedItems() {
  if (!hasStorage()) return;
  localStorage.removeItem(STORAGE_KEYS.SAVED_ITEMS);
  localStorage.removeItem(STORAGE_KEYS.LEGACY_FLASHCARDS);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('engi_saved_items_change', { detail: { items: [], count: 0 } }));
  }
}

// -------------------------------------------------------------
// 5. MISTAKE NOTEBOOK
// -------------------------------------------------------------
export function getMistakeNotebook() {
  if (!hasStorage()) return [];
  const parsed = safeParse(localStorage.getItem(STORAGE_KEYS.MISTAKE_NOTEBOOK), []);
  return Array.isArray(parsed) ? parsed : [];
}

export function recordMistake({
  questionId = '',
  section = 'Core Grammar',
  topic = 'General',
  question = '',
  options = [],
  selectedAnswer = '',
  correctAnswer = '',
  explanation = '',
  source = 'practice'
} = {}) {
  if (!hasStorage() || !question) return getMistakeNotebook();
  const list = getMistakeNotebook();
  const normId = questionId ? normalizeIdentifier(questionId) : '';
  const key = normalizeIdentifier(question);
  const existingIdx = list.findIndex((m) =>
    (normId && m.questionId && normalizeIdentifier(m.questionId) === normId) ||
    normalizeIdentifier(m.question) === key
  );

  const entry = {
    id: existingIdx >= 0 ? list[existingIdx].id : `mis_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    questionId: questionId ? String(questionId) : (existingIdx >= 0 ? list[existingIdx].questionId || '' : ''),
    section,
    topic,
    question: String(question),
    options: Array.isArray(options) ? options : [],
    selectedAnswer: String(selectedAnswer || ''),
    correctAnswer: String(correctAnswer || ''),
    explanation: String(explanation || ''),
    source,
    understood: false,
    attemptsCount: existingIdx >= 0 ? (list[existingIdx].attemptsCount || 1) + 1 : 1,
    createdAt: existingIdx >= 0 ? list[existingIdx].createdAt : new Date().toISOString(),
    lastSeenAt: new Date().toISOString()
  };

  if (existingIdx >= 0) {
    list.splice(existingIdx, 1);
  }
  list.unshift(entry);
  localStorage.setItem(STORAGE_KEYS.MISTAKE_NOTEBOOK, JSON.stringify(list.slice(0, 300)));

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('engi_mistakes_change', { detail: { count: list.length } }));
  }
  return list;
}

export function toggleMistakeUnderstood(id, understood = true) {
  if (!hasStorage()) return [];
  const list = getMistakeNotebook();
  const updated = list.map((m) => (m.id === id ? { ...m, understood: Boolean(understood), lastSeenAt: new Date().toISOString() } : m));
  localStorage.setItem(STORAGE_KEYS.MISTAKE_NOTEBOOK, JSON.stringify(updated));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('engi_mistakes_change', { detail: { count: updated.length } }));
  }
  return updated;
}

export function removeMistakeItem(id) {
  if (!hasStorage()) return [];
  const filtered = getMistakeNotebook().filter((m) => m.id !== id);
  localStorage.setItem(STORAGE_KEYS.MISTAKE_NOTEBOOK, JSON.stringify(filtered));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('engi_mistakes_change', { detail: { count: filtered.length } }));
  }
  return filtered;
}

// -------------------------------------------------------------
// 6. SPACED REVISION ENGINE (SM-2 INSPIRED)
// -------------------------------------------------------------
export function getSrsStates() {
  if (!hasStorage()) return {};
  const parsed = safeParse(localStorage.getItem(STORAGE_KEYS.SRS_CARDS), {});
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

export function getRevisionDeck() {
  const saved = getSavedItems();
  const mistakes = getMistakeNotebook().filter((m) => !m.understood);
  const srs = getSrsStates();
  const todayStr = getTodayDateString();

  const cards = [];

  saved.forEach((item) => {
    if (item.type === 'story') return;
    const state = srs[item.id] || {
      itemId: item.id,
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      lapses: 0,
      dueDate: todayStr,
      lastGrade: null
    };
    const d = item.data || {};
    cards.push({
      id: item.id,
      sourceType: 'saved',
      cardType: item.type,
      front: item.type === 'error' ? (d.incorrect || item.title) : (d.word || d.thought || item.title),
      back: item.type === 'error'
        ? `${d.correct || ''}${d.rule ? ` — Rule: ${d.rule}` : ''}`
        : item.type === 'phrase'
          ? `${d.english || item.title}${d.tip ? ` (${d.tip})` : ''}`
          : `${d.definition || item.explanation || ''}${d.romanUrdu ? ` • Roman Urdu: ${d.romanUrdu}` : ''}`,
      category: item.category || item.type,
      srs: state,
      isDue: !state.dueDate || state.dueDate <= todayStr,
      status: state.repetitions >= 2 && state.intervalDays >= 4 ? 'mastered' : state.lapses > 0 || state.lastGrade === 'again' ? 'needs_work' : 'learning'
    });
  });

  mistakes.forEach((m) => {
    const key = `mistake_${m.id}`;
    const state = srs[key] || {
      itemId: key,
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      lapses: 1,
      dueDate: todayStr,
      lastGrade: 'again'
    };
    cards.push({
      id: key,
      sourceType: 'mistake',
      cardType: 'mistake',
      front: m.question,
      back: `Correct: ${m.correctAnswer}${m.explanation ? ` — ${m.explanation}` : ''}`,
      category: m.topic || m.section,
      srs: state,
      isDue: !state.dueDate || state.dueDate <= todayStr,
      status: state.repetitions >= 2 && state.intervalDays >= 4 ? 'mastered' : 'needs_work'
    });
  });

  return cards;
}

export function reviewSrsCard(cardId, grade) {
  if (!hasStorage() || !cardId) return null;
  const srs = getSrsStates();
  const prev = srs[cardId] || {
    itemId: cardId,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
    dueDate: getTodayDateString()
  };

  let { easeFactor, intervalDays, repetitions, lapses } = prev;
  const normalizedGrade = ['again', 'hard', 'good', 'easy'].includes(grade) ? grade : 'good';

  if (normalizedGrade === 'again') {
    repetitions = 0;
    intervalDays = 0;
    lapses += 1;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
  } else if (normalizedGrade === 'hard') {
    repetitions = Math.max(1, repetitions);
    intervalDays = Math.max(1, Math.round((intervalDays || 1) * 1.2));
    easeFactor = Math.max(1.3, Number((easeFactor - 0.1).toFixed(2)));
  } else if (normalizedGrade === 'good') {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 3;
    else intervalDays = Math.round(intervalDays * easeFactor);
  } else if (normalizedGrade === 'easy') {
    repetitions += 1;
    intervalDays = repetitions === 1 ? 3 : Math.round(Math.max(2, intervalDays) * easeFactor * 1.3);
    easeFactor = Math.min(3.0, Number((easeFactor + 0.1).toFixed(2)));
  }

  const nextDue = new Date();
  nextDue.setDate(nextDue.getDate() + intervalDays);

  const updated = {
    itemId: cardId,
    easeFactor,
    intervalDays,
    repetitions,
    lapses,
    lastGrade: normalizedGrade,
    lastReviewedAt: new Date().toISOString(),
    dueDate: getTodayDateString(nextDue)
  };

  srs[cardId] = updated;
  localStorage.setItem(STORAGE_KEYS.SRS_CARDS, JSON.stringify(srs));

  // Update mastered words count based on genuine SRS mastery
  const masteredCount = Object.values(srs).filter((c) => c.repetitions >= 2 && c.intervalDays >= 3).length;
  setMasteredWordsCount(masteredCount);

  return updated;
}

// -------------------------------------------------------------
// 6B. WRITING PRACTICE HISTORY & DRAFTS
// -------------------------------------------------------------
export function getWritingPracticeHistory() {
  if (!hasStorage()) return [];
  const parsed = safeParse(localStorage.getItem(STORAGE_KEYS.WRITING_HISTORY), []);
  return Array.isArray(parsed) ? parsed : [];
}

export function saveWritingPracticeRecord(record) {
  if (!hasStorage() || !record || typeof record !== 'object') return getWritingPracticeHistory();
  const list = getWritingPracticeHistory();
  const entry = {
    id: record.id || `wr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    part: String(record.part || 'P1'),
    taskTitle: String(record.taskTitle || 'Writing Practice'),
    promptText: String(record.promptText || ''),
    responseText: String(record.responseText || ''),
    preview: String(record.preview || record.responseText || '').slice(0, 90),
    wordCount: Math.max(0, Number(record.wordCount) || 0),
    score: typeof record.score === 'number' && !Number.isNaN(record.score) ? Math.max(0, Math.min(100, Math.round(record.score))) : null,
    rubric: record.rubric && typeof record.rubric === 'object' ? record.rubric : null,
    feedback: String(record.feedback || ''),
    aiMode: String(record.aiMode || 'self-check'),
    timestamp: record.timestamp || new Date().toISOString(),
    date: record.date || getTodayDateString()
  };
  list.unshift(entry);
  localStorage.setItem(STORAGE_KEYS.WRITING_HISTORY, JSON.stringify(list.slice(0, 60)));
  return list;
}

export function getWritingDrafts() {
  if (!hasStorage()) return {};
  const parsed = safeParse(localStorage.getItem(STORAGE_KEYS.WRITING_DRAFTS), {});
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

export function saveWritingDraft(draftKey, draftPayload) {
  if (!hasStorage() || !draftKey) return {};
  const drafts = getWritingDrafts();
  drafts[String(draftKey)] = {
    ...(draftPayload && typeof draftPayload === 'object' ? draftPayload : {}),
    updatedAt: new Date().toISOString()
  };
  localStorage.setItem(STORAGE_KEYS.WRITING_DRAFTS, JSON.stringify(drafts));
  return drafts;
}

export function clearWritingDraft(draftKey) {
  if (!hasStorage() || !draftKey) return {};
  const drafts = getWritingDrafts();
  delete drafts[String(draftKey)];
  localStorage.setItem(STORAGE_KEYS.WRITING_DRAFTS, JSON.stringify(drafts));
  return drafts;
}

// -------------------------------------------------------------
// 7. JSON EXPORT & IMPORT (WITH VALIDATION)
// -------------------------------------------------------------
export function exportStudentBundle() {
  return JSON.stringify(
    {
      schemaVersion: 3,
      exportedAt: new Date().toISOString(),
      savedItems: getSavedItems(),
      mistakes: getMistakeNotebook(),
      srsCards: getSrsStates(),
      activityLogs: getActivityLogs(),
      writingHistory: getWritingPracticeHistory(),
      writingDrafts: getWritingDrafts(),
      streak: getStreakData()
    },
    null,
    2
  );
}

export function importStudentBundle(jsonText, mode = 'merge') {
  if (!hasStorage()) return { ok: false, error: 'Storage unavailable' };
  const parsed = safeParse(jsonText, null);
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Invalid JSON file format.' };
  }

  const incomingSaved = Array.isArray(parsed.savedItems) ? parsed.savedItems : Array.isArray(parsed) ? parsed : [];
  const validIncoming = incomingSaved.filter(
    (item) => item && typeof item === 'object' && typeof item.title === 'string' && VALID_SAVED_TYPES.has(item.type)
  );

  if (mode === 'replace') {
    localStorage.setItem(STORAGE_KEYS.SAVED_ITEMS, JSON.stringify(validIncoming));
    if (Array.isArray(parsed.mistakes)) {
      localStorage.setItem(STORAGE_KEYS.MISTAKE_NOTEBOOK, JSON.stringify(parsed.mistakes));
    }
    if (parsed.srsCards && typeof parsed.srsCards === 'object' && !Array.isArray(parsed.srsCards)) {
      localStorage.setItem(STORAGE_KEYS.SRS_CARDS, JSON.stringify(parsed.srsCards));
    }
    if (Array.isArray(parsed.activityLogs)) {
      localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify(parsed.activityLogs));
    }
    if (Array.isArray(parsed.writingHistory)) {
      localStorage.setItem(STORAGE_KEYS.WRITING_HISTORY, JSON.stringify(parsed.writingHistory));
    }
    if (parsed.writingDrafts && typeof parsed.writingDrafts === 'object' && !Array.isArray(parsed.writingDrafts)) {
      localStorage.setItem(STORAGE_KEYS.WRITING_DRAFTS, JSON.stringify(parsed.writingDrafts));
    }
    if (parsed.streak && typeof parsed.streak === 'object') {
      localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(parsed.streak));
    }
  } else {
    const existing = getSavedItems();
    const seen = new Set(existing.map((it) => `${it.type}:${extractSavedKey(it)}`));
    const merged = [...existing];
    validIncoming.forEach((it) => {
      const k = `${it.type}:${extractSavedKey(it)}`;
      if (!seen.has(k)) {
        seen.add(k);
        merged.unshift({
          ...it,
          id: it.id || `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
        });
      }
    });
    localStorage.setItem(STORAGE_KEYS.SAVED_ITEMS, JSON.stringify(merged));

    if (Array.isArray(parsed.mistakes)) {
      const existingM = getMistakeNotebook();
      const seenQ = new Set(existingM.map((m) => normalizeIdentifier(m.questionId || m.question)));
      const mergedM = [...existingM];
      parsed.mistakes.forEach((m) => {
        const key = normalizeIdentifier(m?.questionId || m?.question);
        if (m && m.question && key && !seenQ.has(key)) {
          seenQ.add(key);
          mergedM.push(m);
        }
      });
      localStorage.setItem(STORAGE_KEYS.MISTAKE_NOTEBOOK, JSON.stringify(mergedM));
    }

    if (parsed.srsCards && typeof parsed.srsCards === 'object' && !Array.isArray(parsed.srsCards)) {
      const mergedSrs = { ...parsed.srsCards, ...getSrsStates() };
      localStorage.setItem(STORAGE_KEYS.SRS_CARDS, JSON.stringify(mergedSrs));
    }

    if (Array.isArray(parsed.activityLogs)) {
      const existingLogs = safeParse(localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOG), []);
      const logList = Array.isArray(existingLogs) ? [...existingLogs] : [];
      const seenIds = new Set(logList.map((l) => l?.id).filter(Boolean));
      parsed.activityLogs.forEach((l) => {
        if (l && typeof l === 'object' && l.id && !seenIds.has(l.id)) {
          seenIds.add(l.id);
          logList.push(l);
        }
      });
      logList.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());
      localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify(logList.slice(0, 500)));
    }

    if (Array.isArray(parsed.writingHistory)) {
      const existingW = getWritingPracticeHistory();
      const seenW = new Set(existingW.map((w) => w?.id).filter(Boolean));
      const mergedW = [...existingW];
      parsed.writingHistory.forEach((w) => {
        if (w && typeof w === 'object' && (!w.id || !seenW.has(w.id))) {
          if (w.id) seenW.add(w.id);
          mergedW.push(w);
        }
      });
      localStorage.setItem(STORAGE_KEYS.WRITING_HISTORY, JSON.stringify(mergedW.slice(0, 60)));
    }

    if (parsed.writingDrafts && typeof parsed.writingDrafts === 'object' && !Array.isArray(parsed.writingDrafts)) {
      const mergedDrafts = { ...parsed.writingDrafts, ...getWritingDrafts() };
      localStorage.setItem(STORAGE_KEYS.WRITING_DRAFTS, JSON.stringify(mergedDrafts));
    }
  }

  if (typeof window !== 'undefined') {
    const items = getSavedItems();
    window.dispatchEvent(new CustomEvent('engi_saved_items_change', { detail: { items, count: items.length } }));
  }

  return { ok: true, importedCount: validIncoming.length };
}

// -------------------------------------------------------------
// 8. ACHIEVEMENTS & REAL MASTERED COUNT
// -------------------------------------------------------------
export const BADGES_CONFIG = [
  {
    id: 'streak_1',
    title: 'First Flame',
    description: 'Complete your first active study day on Engi.',
    category: 'streak',
    tier: 'bronze',
    icon: '⚡',
    target: 1,
    unit: 'day',
    rarity: 'Bronze Milestone',
    tip: 'Complete any practice quiz, writing task, or review session today.',
    checkProgress: (stats) => ({ current: stats.streakCount >= 1 ? 1 : 0, target: 1 })
  },
  {
    id: 'streak_3',
    title: 'Momentum Builder',
    description: 'Stay consistent for 3 consecutive days of ECS preparation.',
    category: 'streak',
    tier: 'silver',
    icon: '🚀',
    target: 3,
    unit: 'days',
    rarity: 'Silver Milestone',
    tip: 'Short daily drills build lasting recall.',
    checkProgress: (stats) => ({ current: stats.streakCount, target: 3 })
  },
  {
    id: 'streak_7',
    title: '7-Day Streak Achiever',
    description: 'Maintain a 7-day daily study streak on Engi.',
    category: 'streak',
    tier: 'gold',
    icon: '🔥',
    target: 7,
    unit: 'days',
    rarity: 'Gold Milestone',
    tip: 'Practice 10 minutes daily across any workspace.',
    checkProgress: (stats) => ({ current: stats.streakCount, target: 7 })
  },
  {
    id: 'streak_14',
    title: 'Fortnight Champion',
    description: 'Achieve a 14-day study streak without missing a day.',
    category: 'streak',
    tier: 'legendary',
    icon: '👑',
    target: 14,
    unit: 'days',
    rarity: 'Legendary Milestone',
    tip: 'Two full weeks of disciplined ICAP ECS preparation.',
    checkProgress: (stats) => ({ current: stats.streakCount, target: 14 })
  },
  {
    id: 'words_10',
    title: 'Vocab Starter',
    description: 'Review and master 10 items in Spaced Revision.',
    category: 'vocab',
    tier: 'bronze',
    icon: '🌱',
    target: 10,
    unit: 'items',
    rarity: 'Bronze Milestone',
    tip: 'Grade saved words as Good or Easy in Spaced Revision.',
    checkProgress: (stats) => ({ current: stats.wordsMastered, target: 10 })
  },
  {
    id: 'words_50',
    title: '50 Terms Mastered',
    description: 'Reach 50 mastered vocabulary or grammar items through Spaced Revision.',
    category: 'vocab',
    tier: 'silver',
    icon: '📚',
    target: 50,
    unit: 'items',
    rarity: 'Silver Milestone',
    tip: 'Keep reviewing due flashcards in the ECS Practice Centre.',
    checkProgress: (stats) => ({ current: stats.wordsMastered, target: 50 })
  },
  {
    id: 'words_100',
    title: '100 Items Mastered',
    description: 'Master 100 saved terms and fixes in Spaced Revision.',
    category: 'vocab',
    tier: 'diamond',
    icon: '💎',
    target: 100,
    unit: 'items',
    rarity: 'Diamond Milestone',
    tip: 'Build a steady revision habit across vocabulary and error cards.',
    checkProgress: (stats) => ({ current: stats.wordsMastered, target: 100 })
  },
  {
    id: 'first_eval',
    title: 'Diagnostic Pioneer',
    description: 'Complete your first timed practice session or mock assessment.',
    category: 'exam',
    tier: 'bronze',
    icon: '🎯',
    target: 1,
    unit: 'session',
    rarity: 'Bronze Milestone',
    tip: 'Complete a Quick Practice drill or full 110-minute Exam Engine session.',
    checkProgress: (stats) => ({ current: stats.totalTestsCompleted, target: 1 })
  },
  {
    id: 'ten_exams',
    title: 'Practice Veteran',
    description: 'Complete 10 scored practice sessions or mock exams.',
    category: 'exam',
    tier: 'gold',
    icon: '🏆',
    target: 10,
    unit: 'sessions',
    rarity: 'Gold Milestone',
    tip: 'Regular timed drills improve pacing across Core, Reading, and Writing.',
    checkProgress: (stats) => ({ current: stats.totalTestsCompleted, target: 10 })
  },
  {
    id: 'high_accuracy',
    title: 'Accuracy Specialist',
    description: 'Score 90% or higher on a scored practice or assessment.',
    category: 'skill',
    tier: 'gold',
    icon: '⭐',
    target: 1,
    unit: 'score ≥90%',
    rarity: 'Gold Milestone',
    tip: 'Focus on precision in Core Grammar & Vocabulary collocations.',
    checkProgress: (stats) => ({ current: stats.highScore >= 90 ? 1 : 0, target: 1 })
  },
  {
    id: 'writing_virtuoso',
    title: 'Writing Practitioner',
    description: 'Complete 3 evaluated writing tasks in Writing Lab or Practice Centre.',
    category: 'skill',
    tier: 'silver',
    icon: '✍️',
    target: 3,
    unit: 'tasks',
    rarity: 'Silver Milestone',
    tip: 'Practice formal & informal register switching under official word limits.',
    checkProgress: (stats) => ({ current: stats.writingCount, target: 3 })
  },
  {
    id: 'error_buster',
    title: 'Error Fix Collector',
    description: 'Save 10 Pakistani ESL error corrections to your revision bank.',
    category: 'skill',
    tier: 'silver',
    icon: '💡',
    target: 10,
    unit: 'fixes',
    rarity: 'Silver Milestone',
    tip: 'Bookmark recurring grammar pitfalls from Zero Foundation or Mistake Notebook.',
    checkProgress: (stats) => ({ current: stats.errorFixCount, target: 10 })
  },
  {
    id: 'consistent_scorer',
    title: 'Consistent High Scorer',
    description: 'Achieve a 75%+ practice estimate average across at least 3 mock exams (practice benchmark only).',
    category: 'exam',
    tier: 'diamond',
    icon: '🎖️',
    target: 1,
    unit: 'milestone',
    rarity: 'Diamond Milestone',
    tip: 'Practice estimate only; official ICAP ECS results follow ICAP Aptis CEFR criteria.',
    checkProgress: (stats) => ({
      current: (stats.assessmentAverage !== null && stats.assessmentAverage >= 75 && stats.totalAssessments >= 3) ? 1 : 0,
      target: 1
    })
  }
];

export function getMasteredWordsCount() {
  if (!hasStorage()) return 0;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WORDS_MASTERED);
    if (raw !== null) {
      const parsed = parseInt(raw, 10);
      if (!Number.isNaN(parsed) && parsed >= 0) return parsed;
    }
    const srs = getSrsStates();
    return Object.values(srs).filter((c) => c.repetitions >= 2 && c.intervalDays >= 3).length;
  } catch {
    return 0;
  }
}

export function setMasteredWordsCount(count) {
  if (!hasStorage()) return 0;
  const num = Math.max(0, parseInt(count, 10) || 0);
  localStorage.setItem(STORAGE_KEYS.WORDS_MASTERED, num.toString());
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('engi_mastered_words_change', { detail: { count: num } }));
  }
  return num;
}

export function incrementMasteredWords(amount = 1) {
  return setMasteredWordsCount(getMasteredWordsCount() + amount);
}

export function getUnlockedAchievementsMap() {
  if (!hasStorage()) return {};
  const parsed = safeParse(localStorage.getItem(STORAGE_KEYS.ACHIEVEMENTS), {});
  return parsed && typeof parsed === 'object' ? parsed : {};
}

export function recordAchievementUnlock(badgeId) {
  if (!hasStorage()) return null;
  const map = getUnlockedAchievementsMap();
  if (!map[badgeId]) {
    map[badgeId] = {
      unlockedAt: new Date().toISOString(),
      dateFormatted: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    };
    localStorage.setItem(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(map));
  }
  return map[badgeId];
}

export function getAchievementsAnalytics() {
  const analytics = getDashboardAnalytics();
  const scored = analytics.recentHistory ? getTestHistory() : [];
  const saved = getSavedItems();
  const wordsMastered = getMasteredWordsCount();
  const unlockedMap = getUnlockedAchievementsMap();

  const scores = scored.map((h) => h.score || 0);
  const highScore = scores.length > 0 ? Math.max(...scores) : 0;
  const writingCount = scored.filter((h) => h.type === 'Writing').length;
  const errorFixCount = saved.filter((i) => i.type === 'error').length;

  const stats = {
    streakCount: analytics.streakCount,
    totalTestsCompleted: analytics.totalTestsCompleted,
    totalAssessments: analytics.totalAssessments,
    assessmentAverage: analytics.assessmentAverage,
    highScore,
    writingCount,
    errorFixCount,
    wordsMastered,
    monthlyAverage: analytics.monthlyAverage,
    savedCount: saved.length
  };

  const newlyUnlockedBadges = [];
  const badges = BADGES_CONFIG.map((config) => {
    const { current, target } = config.checkProgress(stats);
    const isMet = current >= target;
    const progressPercent = Math.min(100, Math.round((current / target) * 100));

    let isUnlocked = false;
    let unlockedInfo = null;
    if (unlockedMap[config.id]) {
      isUnlocked = true;
      unlockedInfo = unlockedMap[config.id];
    } else if (isMet) {
      isUnlocked = true;
      unlockedInfo = recordAchievementUnlock(config.id);
      newlyUnlockedBadges.push({ ...config, unlockedInfo });
    }

    return {
      ...config,
      currentValue: Math.min(current, target),
      targetValue: target,
      progressPercent,
      isUnlocked,
      unlockedInfo
    };
  });

  const totalBadges = badges.length;
  const unlockedCount = badges.filter((b) => b.isUnlocked).length;
  const overallPercentage = Math.round((unlockedCount / totalBadges) * 100);

  let rankTitle = 'Novice Scholar';
  let rankTier = 'Bronze';
  if (unlockedCount >= 10) {
    rankTitle = 'Dedicated ECS Practitioner';
    rankTier = 'Diamond';
  } else if (unlockedCount >= 6) {
    rankTitle = 'Advanced Learner';
    rankTier = 'Gold';
  } else if (unlockedCount >= 3) {
    rankTitle = 'Consistent Learner';
    rankTier = 'Silver';
  }

  return {
    badges,
    totalBadges,
    unlockedCount,
    overallPercentage,
    rankTitle,
    rankTier,
    stats,
    newlyUnlockedBadges
  };
}

if (typeof window !== 'undefined') {
  migrateLegacyStorageIfNeeded();
  window.recordTestCompletion = recordTestCompletion;
  window.recordActivity = recordActivity;
  window.getDashboardAnalytics = getDashboardAnalytics;
  window.getStreakData = getStreakData;
  window.getSavedItems = getSavedItems;
  window.saveStudentItem = saveStudentItem;
  window.removeSavedItem = removeSavedItem;
  window.isItemSaved = isItemSaved;
  window.clearAllSavedItems = clearAllSavedItems;
  window.getMasteredWordsCount = getMasteredWordsCount;
  window.setMasteredWordsCount = setMasteredWordsCount;
  window.incrementMasteredWords = incrementMasteredWords;
  window.getAchievementsAnalytics = getAchievementsAnalytics;
  window.recordAchievementUnlock = recordAchievementUnlock;
  window.getMistakeNotebook = getMistakeNotebook;
  window.recordMistake = recordMistake;
  window.toggleMistakeUnderstood = toggleMistakeUnderstood;
  window.removeMistakeItem = removeMistakeItem;
  window.getRevisionDeck = getRevisionDeck;
  window.reviewSrsCard = reviewSrsCard;
  window.getWritingPracticeHistory = getWritingPracticeHistory;
  window.saveWritingPracticeRecord = saveWritingPracticeRecord;
  window.getWritingDrafts = getWritingDrafts;
  window.saveWritingDraft = saveWritingDraft;
  window.clearWritingDraft = clearWritingDraft;
  window.exportStudentBundle = exportStudentBundle;
  window.importStudentBundle = importStudentBundle;
}
