/**
 * progress-engine.js
 * Client-side progress engine, daily streak tracker, and test history store for ICAP CA English Learning Website.
 */

const STREAK_KEY = 'engi_student_streak';
const HISTORY_KEY = 'engi_test_history';

/**
 * Format date object to YYYY-MM-DD
 */
export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Calculates date string for yesterday
 */
function getYesterdayDateString() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Fetch streak data from localStorage
 */
export function getStreakData() {
  const dataRaw = localStorage.getItem(STREAK_KEY);
  if (!dataRaw) {
    return { current_streak: 0, last_active_date: null };
  }
  try {
    return JSON.parse(dataRaw);
  } catch (e) {
    return { current_streak: 0, last_active_date: null };
  }
}

/**
 * Updates user streak based on activity date rules.
 * - Same day: keeps streak intact
 * - Yesterday: increments streak by 1
 * - Older than yesterday: resets streak to 1
 */
export function updateDailyStreak() {
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();
  let streakObj = getStreakData();

  if (streakObj.last_active_date === today) {
    // Already active today
    if (streakObj.current_streak === 0) streakObj.current_streak = 1;
  } else if (streakObj.last_active_date === yesterday) {
    // Active yesterday, increment
    streakObj.current_streak += 1;
    streakObj.last_active_date = today;
  } else {
    // Reset or initial activity
    streakObj.current_streak = 1;
    streakObj.last_active_date = today;
  }

  localStorage.setItem(STREAK_KEY, JSON.stringify(streakObj));
  return streakObj;
}

/**
 * Gets array of completed test records
 */
export function getTestHistory() {
  const historyRaw = localStorage.getItem(HISTORY_KEY);
  if (!historyRaw) return [];
  try {
    return JSON.parse(historyRaw);
  } catch (e) {
    return [];
  }
}

/**
 * Appends a new test/writing evaluation record and updates streak
 * @param {string} type - "Exam", "Writing", "Audio Lesson"
 * @param {number} score - Score percentage (0 - 100)
 * @param {string} section - e.g. "Grammar & Reading", "Business Email", etc.
 * @param {number} questionsAttempted - Number of questions attempted
 */
export function recordTestCompletion(type, score, section = "General", questionsAttempted = 1) {
  const today = getTodayDateString();
  
  // 1. Update Streak
  const streakInfo = updateDailyStreak();

  // 2. Append History Record
  const history = getTestHistory();
  const newRecord = {
    id: 'test_' + Date.now(),
    date: today,
    timestamp: new Date().toISOString(),
    type,
    score: Math.round(score),
    section,
    questionsAttempted: questionsAttempted || 1,
    passed: score >= 50
  };

  history.unshift(newRecord); // newest first
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));

  return { newRecord, streakInfo };
}

/**
 * Computes analytics stats for current month and overall usage
 */
export function getDashboardAnalytics() {
  const history = getTestHistory();
  const streak = getStreakData();
  const today = new Date();
  const currentMonthPrefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

  const currentMonthTests = history.filter(item => item.date && item.date.startsWith(currentMonthPrefix));
  
  const monthScores = currentMonthTests.map(t => t.score);
  const monthlyAverage = monthScores.length > 0
    ? Math.round(monthScores.reduce((a, b) => a + b, 0) / monthScores.length)
    : 0;

  const totalQuestions = history.reduce((sum, item) => sum + (item.questionsAttempted || 1), 0);
  
  // Estimate total practice time (e.g. 5 minutes per test/writing task)
  const totalPracticeMinutes = history.length * 8;

  return {
    streakCount: streak.current_streak || 0,
    lastActiveDate: streak.last_active_date,
    monthlyAverage,
    totalTestsCompleted: history.length,
    totalQuestionsAttempted: totalQuestions,
    totalPracticeMinutes,
    recentHistory: history.slice(0, 10)
  };
}

/**
 * Clear student history and streak
 */
export function clearStudentProgress() {
  localStorage.removeItem(STREAK_KEY);
  localStorage.removeItem(HISTORY_KEY);
}

// -------------------------------------------------------------
// SAVED ITEMS PERSISTENCE ENGINE (VOCAB, PHRASES, ERRORS, STORIES)
// -------------------------------------------------------------
export const SAVED_ITEMS_KEY = 'engi_saved_items_v2';

/**
 * Fetch all saved items from localStorage
 * @returns {Array<object>}
 */
export function getSavedItems() {
  try {
    const raw = localStorage.getItem(SAVED_ITEMS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

/**
 * Check if an item is already saved by type and unique identifier/title/word
 * @param {string} type - 'vocab' | 'phrase' | 'error' | 'story'
 * @param {string} identifier - unique key e.g. word or title or incorrect sentence
 * @returns {boolean}
 */
export function isItemSaved(type, identifier) {
  if (!identifier) return false;
  const items = getSavedItems();
  const targetId = String(identifier).trim().toLowerCase();
  return items.some(item => 
    item.type === type && (
      (item.id && String(item.id).trim().toLowerCase() === targetId) ||
      (item.title && String(item.title).trim().toLowerCase() === targetId) ||
      (item.data && item.data.word && String(item.data.word).trim().toLowerCase() === targetId) ||
      (item.data && item.data.romanUrdu && String(item.data.romanUrdu).trim().toLowerCase() === targetId) ||
      (item.data && item.data.incorrect && String(item.data.incorrect).trim().toLowerCase() === targetId) ||
      (item.data && item.data.title && String(item.data.title).trim().toLowerCase() === targetId)
    )
  );
}

/**
 * Save an item to the user's dashboard saved items bank
 * @param {object} item - { type, title, subtitle, data, difficulty }
 * @returns {Array<object>} updated saved items
 */
export function saveStudentItem(item) {
  if (!item || !item.type) return getSavedItems();
  const items = getSavedItems();
  
  // Prevent exact duplicate insertion
  const identifier = item.title || (item.data && (item.data.word || item.data.title || item.data.romanUrdu || item.data.incorrect)) || ('item_' + Date.now());
  
  if (isItemSaved(item.type, identifier)) {
    return items;
  }

  const newItem = {
    id: 'save_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    type: item.type, // 'vocab', 'phrase', 'error', 'story'
    title: item.title || identifier,
    subtitle: item.subtitle || (item.data && (item.data.category || item.data.tip || item.data.rule || '')) || '',
    difficulty: item.difficulty || 'medium',
    data: item.data || {},
    savedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    timestamp: Date.now()
  };

  items.unshift(newItem);
  localStorage.setItem(SAVED_ITEMS_KEY, JSON.stringify(items));

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('engi_saved_items_change', { detail: { items, count: items.length } }));
  }

  return items;
}

/**
 * Remove an item from the saved bank
 * @param {string} idOrTitle
 * @returns {Array<object>} updated saved items
 */
export function removeSavedItem(idOrTitle) {
  if (!idOrTitle) return getSavedItems();
  const items = getSavedItems();
  const target = String(idOrTitle).trim().toLowerCase();

  const filtered = items.filter(item => {
    const match = (
      (item.id && String(item.id).trim().toLowerCase() === target) ||
      (item.title && String(item.title).trim().toLowerCase() === target) ||
      (item.data && item.data.word && String(item.data.word).trim().toLowerCase() === target) ||
      (item.data && item.data.romanUrdu && String(item.data.romanUrdu).trim().toLowerCase() === target) ||
      (item.data && item.data.incorrect && String(item.data.incorrect).trim().toLowerCase() === target) ||
      (item.data && item.data.title && String(item.data.title).trim().toLowerCase() === target)
    );
    return !match;
  });

  localStorage.setItem(SAVED_ITEMS_KEY, JSON.stringify(filtered));

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('engi_saved_items_change', { detail: { items: filtered, count: filtered.length } }));
  }

  return filtered;
}

/**
 * Clear all saved items
 */
export function clearAllSavedItems() {
  localStorage.removeItem(SAVED_ITEMS_KEY);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('engi_saved_items_change', { detail: { items: [], count: 0 } }));
  }
}

// -------------------------------------------------------------
// ACHIEVEMENTS & UNLOCKABLE DIGITAL BADGES SYSTEM
// -------------------------------------------------------------
export const WORDS_MASTERED_KEY = 'engi_words_mastered_count';
export const ACHIEVEMENTS_STORAGE_KEY = 'engi_unlocked_achievements_v1';

export const BADGES_CONFIG = [
  {
    id: 'streak_7',
    title: '7-Day Streak Achiever',
    description: 'Maintain a 7-day uninterrupted daily study streak on Engi.',
    category: 'streak',
    tier: 'gold',
    icon: '🔥',
    target: 7,
    unit: 'days',
    rarity: 'Gold Milestone',
    tip: 'Practice daily for 5-10 minutes across any module to maintain your streak.',
    checkProgress: (stats) => ({ current: stats.streakCount, target: 7 })
  },
  {
    id: 'words_100',
    title: '100 Words Mastered',
    description: 'Master 100 accounting collocations and business vocabulary words.',
    category: 'vocab',
    tier: 'diamond',
    icon: '💎',
    target: 100,
    unit: 'words',
    rarity: 'Diamond Milestone',
    tip: 'Save words from Zero Foundation, Flashcards, or Practice Simulator into your bank.',
    checkProgress: (stats) => ({ current: stats.wordsMastered, target: 100 })
  },
  {
    id: 'streak_1',
    title: 'First Flame',
    description: 'Complete your very first active study day streak.',
    category: 'streak',
    tier: 'bronze',
    icon: '⚡',
    target: 1,
    unit: 'day',
    rarity: 'Bronze Milestone',
    tip: 'Any practice completed today initiates your active daily streak.',
    checkProgress: (stats) => ({ current: stats.streakCount >= 1 ? 1 : 0, target: 1 })
  },
  {
    id: 'streak_3',
    title: 'Momentum Builder',
    description: 'Stay consistent for 3 consecutive days of English preparation.',
    category: 'streak',
    tier: 'silver',
    icon: '🚀',
    target: 3,
    unit: 'days',
    rarity: 'Silver Milestone',
    tip: 'Consistency builds subconscious fluency. Keep the momentum going!',
    checkProgress: (stats) => ({ current: stats.streakCount, target: 3 })
  },
  {
    id: 'streak_14',
    title: 'Fortnight Champion',
    description: 'Achieve a 14-day dedicated study streak without breaking continuity.',
    category: 'streak',
    tier: 'legendary',
    icon: '👑',
    target: 14,
    unit: 'days',
    rarity: 'Legendary Milestone',
    tip: 'Two full weeks of persistent English preparation for ICAP CA!',
    checkProgress: (stats) => ({ current: stats.streakCount, target: 14 })
  },
  {
    id: 'words_10',
    title: 'Vocab Starter',
    description: 'Master your first 10 core business accounting terms.',
    category: 'vocab',
    tier: 'bronze',
    icon: '🌱',
    target: 10,
    unit: 'words',
    rarity: 'Bronze Milestone',
    tip: 'Browse the Zero Foundation module and save vocabulary terms to your study bank.',
    checkProgress: (stats) => ({ current: stats.wordsMastered, target: 10 })
  },
  {
    id: 'words_50',
    title: '50 Terms Mastered',
    description: 'Reach 50 mastered accounting phrases, collocations, or vocabulary words.',
    category: 'vocab',
    tier: 'silver',
    icon: '📚',
    target: 50,
    unit: 'words',
    rarity: 'Silver Milestone',
    tip: 'Review flashcards and flip through Zero Foundation 100+ cards.',
    checkProgress: (stats) => ({ current: stats.wordsMastered, target: 50 })
  },
  {
    id: 'first_eval',
    title: 'Diagnostic Pioneer',
    description: 'Complete your first full Exam Engine test or Writing Lab evaluation.',
    category: 'exam',
    tier: 'bronze',
    icon: '🎯',
    target: 1,
    unit: 'test',
    rarity: 'Bronze Milestone',
    tip: 'Take a 5-minute diagnostic drill to assess your baseline readiness.',
    checkProgress: (stats) => ({ current: stats.totalTestsCompleted, target: 1 })
  },
  {
    id: 'ten_exams',
    title: 'Exam Veteran',
    description: 'Successfully complete 10 practice exams or diagnostic drills.',
    category: 'exam',
    tier: 'gold',
    icon: '🏆',
    target: 10,
    unit: 'tests',
    rarity: 'Gold Milestone',
    tip: 'Regular timed drills build exam confidence and eliminate test anxiety.',
    checkProgress: (stats) => ({ current: stats.totalTestsCompleted, target: 10 })
  },
  {
    id: 'high_accuracy',
    title: 'Accuracy Specialist',
    description: 'Score 90% or higher on any practice exam or writing evaluation.',
    category: 'skill',
    tier: 'gold',
    icon: '⭐',
    target: 1,
    unit: 'score ≥90%',
    rarity: 'Gold Milestone',
    tip: 'Carefully review subject-verb agreements and preposition collocations.',
    checkProgress: (stats) => ({ current: stats.highScore >= 90 ? 1 : 0, target: 1 })
  },
  {
    id: 'writing_virtuoso',
    title: 'Writing Virtuoso',
    description: 'Submit 3 formal business emails or audit memos in Writing Lab.',
    category: 'skill',
    tier: 'silver',
    icon: '✍️',
    target: 3,
    unit: 'submissions',
    rarity: 'Silver Milestone',
    tip: 'Practice audit inquiry emails and client fee negotiation memos in Writing Lab.',
    checkProgress: (stats) => ({ current: stats.writingCount, target: 3 })
  },
  {
    id: 'error_buster',
    title: 'Pakistani Error Buster',
    description: 'Master 10 localized Pakistani English error corrections in your bank.',
    category: 'skill',
    tier: 'silver',
    icon: '💡',
    target: 10,
    unit: 'fixes',
    rarity: 'Silver Milestone',
    tip: 'Spot and fix "revert back", "discuss about", and "one of my friend" patterns.',
    checkProgress: (stats) => ({ current: stats.errorFixCount, target: 10 })
  },
  {
    id: 'icap_ready',
    title: 'ICAP Exam Ready',
    description: 'Maintain a 75%+ overall monthly average score across at least 3 evaluations.',
    category: 'exam',
    tier: 'diamond',
    icon: '🎖️',
    target: 1,
    unit: 'status',
    rarity: 'Diamond Milestone',
    tip: 'Demonstrates professional proficiency aligned with ICAP exam standards.',
    checkProgress: (stats) => ({ 
      current: (stats.monthlyAverage >= 75 && stats.totalTestsCompleted >= 3) ? 1 : 0, 
      target: 1 
    })
  }
];

/**
 * Get total mastered words count from storage (with fallback from saved items + questions)
 */
export function getMasteredWordsCount() {
  try {
    const raw = localStorage.getItem(WORDS_MASTERED_KEY);
    if (raw !== null) {
      const parsed = parseInt(raw, 10);
      if (!isNaN(parsed) && parsed >= 0) return parsed;
    }
    // Fallback based on saved vocab and questions attempted
    const saved = getSavedItems();
    const savedVocab = saved.filter(i => i.type === 'vocab' || i.type === 'phrase').length;
    const history = getTestHistory();
    const questionsAttempted = history.reduce((sum, h) => sum + (h.questionsAttempted || 1), 0);
    const estimated = Math.max(savedVocab, Math.min(savedVocab * 3 + Math.floor(questionsAttempted * 0.8), 200));
    return estimated;
  } catch (e) {
    return 0;
  }
}

/**
 * Set total mastered words count
 */
export function setMasteredWordsCount(count) {
  const num = Math.max(0, parseInt(count, 10) || 0);
  localStorage.setItem(WORDS_MASTERED_KEY, num.toString());
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('engi_mastered_words_change', { detail: { count: num } }));
  }
  return num;
}

/**
 * Increment total mastered words count
 */
export function incrementMasteredWords(amount = 1) {
  const current = getMasteredWordsCount();
  return setMasteredWordsCount(current + amount);
}

/**
 * Get unlocked achievements storage map
 */
export function getUnlockedAchievementsMap() {
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

/**
 * Save unlocked achievement to storage
 */
export function recordAchievementUnlock(badgeId) {
  const map = getUnlockedAchievementsMap();
  if (!map[badgeId]) {
    map[badgeId] = {
      unlockedAt: new Date().toISOString(),
      dateFormatted: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    };
    localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(map));
  }
  return map[badgeId];
}

/**
 * Calculates full achievements progress, badge statuses, and summary metrics
 */
export function getAchievementsAnalytics() {
  const history = getTestHistory();
  const streak = getStreakData();
  const saved = getSavedItems();
  const wordsMastered = getMasteredWordsCount();
  const unlockedMap = getUnlockedAchievementsMap();

  const scores = history.map(h => h.score || 0);
  const highScore = scores.length > 0 ? Math.max(...scores) : 0;
  const writingCount = history.filter(h => h.type === 'Writing').length;
  const errorFixCount = saved.filter(i => i.type === 'error').length;

  const today = new Date();
  const currentMonthPrefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthTests = history.filter(item => item.date && item.date.startsWith(currentMonthPrefix));
  const monthScores = currentMonthTests.map(t => t.score);
  const monthlyAverage = monthScores.length > 0
    ? Math.round(monthScores.reduce((a, b) => a + b, 0) / monthScores.length)
    : 0;

  const stats = {
    streakCount: streak.current_streak || 0,
    totalTestsCompleted: history.length,
    highScore,
    writingCount,
    errorFixCount,
    wordsMastered,
    monthlyAverage,
    savedCount: saved.length
  };

  let newlyUnlockedBadges = [];

  const badges = BADGES_CONFIG.map(config => {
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
  const unlockedCount = badges.filter(b => b.isUnlocked).length;
  const overallPercentage = Math.round((unlockedCount / totalBadges) * 100);

  // Overall Rank Designation
  let rankTitle = 'Novice Scholar';
  let rankTier = 'Bronze';
  if (unlockedCount >= 10) {
    rankTitle = 'ICAP CA English Master';
    rankTier = 'Diamond';
  } else if (unlockedCount >= 6) {
    rankTitle = 'Advanced Practitioner';
    rankTier = 'Gold';
  } else if (unlockedCount >= 3) {
    rankTitle = 'Dedicated Learner';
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

// Global attachment
if (typeof window !== 'undefined') {
  window.recordTestCompletion = recordTestCompletion;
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
}

