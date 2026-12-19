import test from 'node:test';
import assert from 'node:assert/strict';

// Lightweight localStorage mock for Node unit tests
const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, val) => store.set(key, String(val)),
  removeItem: (key) => store.delete(key),
  clear: () => store.clear(),
};

const progress = await import('../public/progress-engine.js');
const utils = await import('../public/shared-utils.js');

test('Shared utilities escape HTML and sanitize untrusted URLs', () => {
  assert.equal(
    utils.escapeHtml('<script>alert("xss")</script>'),
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
  );
  assert.equal(utils.sanitizeUrl('javascript:alert(1)'), '#');
  assert.equal(utils.sanitizeUrl('data:text/html,hi'), '#');
  assert.equal(utils.sanitizeUrl('https://icap.org.pk/syllabus'), 'https://icap.org.pk/syllabus');
  assert.equal(utils.sanitizeUrl('/practice-centre.html'), '/practice-centre.html');
  assert.equal(utils.countWords('  One   two\nthree  '), 3);
});

test('Legacy storage migration preserves items non-destructively and syncs API keys', () => {
  globalThis.localStorage.clear();
  globalThis.localStorage.setItem(
    progress.STORAGE_KEYS.LEGACY_FLASHCARDS,
    JSON.stringify([
      { word: 'Accrual', urdu: 'Wajib-ul-ada', category: 'VOCAB', savedAt: '2026-01-01T00:00:00.000Z' },
      { word: 'I agree', urdu: 'Never write I am agree', category: 'GRAMMAR', savedAt: '2026-01-02T00:00:00.000Z' },
    ])
  );
  globalThis.localStorage.setItem(progress.STORAGE_KEYS.GEMINI_KEY_ALT, 'AIzaSyTestKey123456');

  const ok = progress.migrateLegacyStorageIfNeeded();
  assert.equal(ok, true);
  assert.equal(globalThis.localStorage.getItem(progress.STORAGE_KEYS.MIGRATION_DONE), '1');
  assert.equal(globalThis.localStorage.getItem(progress.STORAGE_KEYS.USER_API_KEY), 'AIzaSyTestKey123456');

  const saved = progress.getSavedItems();
  assert.equal(saved.length, 2);
  assert.equal(saved[0].type, 'vocab');
  assert.equal(saved[1].type, 'error');
});

test('Learning completions do not inflate assessed exam/test averages', () => {
  globalThis.localStorage.clear();
  progress.recordActivity({
    kind: 'learning',
    type: 'Zero Foundation Study',
    section: 'Roman Urdu Bridge',
    questionsAttempted: 1,
    durationSeconds: 180,
  });

  let analytics = progress.getDashboardAnalytics();
  assert.equal(analytics.totalTestsCompleted, 0);
  assert.equal(analytics.totalLearningSessions, 1);
  assert.equal(analytics.monthlyAverage, 0);
  assert.equal(analytics.assessmentAverage, null);
  assert.ok(analytics.totalMeasuredSeconds >= 180);

  progress.recordTestCompletion('Full ECS Mock', 82, 'Core Grammar', 25, {
    kind: 'assessment',
    durationSeconds: 600,
    topicStats: {
      articles: { correct: 4, total: 5 },
      prepositions: { correct: 3, total: 5 },
    },
  });

  analytics = progress.getDashboardAnalytics();
  assert.equal(analytics.totalTestsCompleted, 1);
  assert.equal(analytics.totalAssessments, 1);
  assert.equal(analytics.monthlyAverage, 82);
  assert.equal(analytics.assessmentAverage, 82);
  const topics = progress.getTopicPerformanceBreakdown();
  const byTopic = Object.fromEntries(topics.map((t) => [t.topic, t]));
  assert.equal(byTopic.articles.accuracy, 80);
  assert.equal(byTopic.prepositions.accuracy, 60);
});

test('Mistake notebook, SM-2 spaced revision, and export/import bundle work cleanly', () => {
  globalThis.localStorage.clear();
  progress.saveStudentItem({
    type: 'vocab',
    title: 'Reconciliation',
    subtitle: 'Comparing cash book and bank statement',
    category: 'Audit',
    data: { word: 'Reconciliation', romanUrdu: 'Mutabiqat' },
  });
  // Duplicate prevention returns unchanged 1-item array
  const afterDup = progress.saveStudentItem({
    type: 'vocab',
    title: 'reconciliation',
    subtitle: 'Duplicate test',
    category: 'Audit',
    data: {},
  });
  assert.equal(afterDup.length, 1);
  assert.equal(progress.getSavedItems().length, 1);

  const deckBefore = progress.getRevisionDeck();
  assert.equal(deckBefore.length, 1);
  assert.equal(deckBefore[0].isDue, true);

  const srsUpdated = progress.reviewSrsCard(deckBefore[0].id, 'good');
  assert.equal(srsUpdated.repetitions, 1);
  assert.equal(srsUpdated.intervalDays, 1);

  const mistakes = progress.recordMistake({
    topic: 'Prepositions & Particles',
    question: 'We discussed about the invoice.',
    selectedAnswer: 'discussed about',
    correctAnswer: 'discussed',
    explanation: 'Discuss is transitive and takes no preposition.',
    source: 'Quick Drill',
  });
  assert.equal(mistakes.length, 1);
  assert.ok(mistakes[0].id);
  assert.equal(progress.getMistakeNotebook().length, 1);

  progress.toggleMistakeUnderstood(mistakes[0].id, true);
  assert.equal(progress.getMistakeNotebook()[0].understood, true);

  const exported = progress.exportStudentBundle();
  globalThis.localStorage.clear();
  const imported = progress.importStudentBundle(exported, 'replace');
  assert.equal(imported.ok, true);
  assert.equal(imported.importedCount, 1);
  assert.equal(progress.getSavedItems().length, 1);
  assert.equal(progress.getMistakeNotebook().length, 1);
});
