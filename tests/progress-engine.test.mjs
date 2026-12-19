import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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

test('Split migration markers prevent homepage migration from blocking legacy history migration', () => {
  globalThis.localStorage.clear();

  // Simulate homepage helper running first and setting only MIGRATION_SAVED_DONE
  globalThis.localStorage.setItem(progress.STORAGE_KEYS.MIGRATION_SAVED_DONE, '1');
  globalThis.localStorage.setItem(
    progress.STORAGE_KEYS.LEGACY_HISTORY,
    JSON.stringify([
      {
        id: 'old_exam_1',
        type: 'Exam Simulator',
        section: 'Full Mock',
        score: 76,
        questionsAttempted: 79,
        durationSeconds: 3600,
        timestamp: '2026-02-10T10:00:00.000Z',
      },
      {
        id: 'old_zf_1',
        type: 'Zero Foundation Study',
        section: 'Tenses',
        score: 100,
        questionsAttempted: 5,
        durationSeconds: 240,
        timestamp: '2026-02-11T10:00:00.000Z',
      },
    ])
  );

  const ok = progress.migrateLegacyStorageIfNeeded();
  assert.equal(ok, true);
  assert.equal(globalThis.localStorage.getItem(progress.STORAGE_KEYS.MIGRATION_HISTORY_DONE), '1');
  assert.equal(globalThis.localStorage.getItem(progress.STORAGE_KEYS.MIGRATION_DONE), '1');

  const analytics = progress.getDashboardAnalytics();
  assert.equal(analytics.totalAssessments, 1);
  assert.equal(analytics.assessmentAverage, 76);
  assert.equal(analytics.totalLearningSessions, 1);
});

test('Existing misclassified Exam Simulator legacy record is reclassified to assessment', () => {
  globalThis.localStorage.clear();
  globalThis.localStorage.setItem(
    progress.STORAGE_KEYS.ACTIVITY_LOG,
    JSON.stringify([
      {
        id: 'mis_1',
        kind: 'practice',
        isLegacy: true,
        type: 'Exam Simulator',
        section: 'Full Mock',
        score: 84,
        questionsAttempted: 79,
        durationSeconds: 4200,
        date: '2026-02-12',
        timestamp: '2026-02-12T10:00:00.000Z',
      },
    ])
  );

  const ok = progress.migrateLegacyStorageIfNeeded();
  assert.equal(ok, true);
  const analytics = progress.getDashboardAnalytics();
  assert.equal(analytics.totalAssessments, 1);
  assert.equal(analytics.assessmentAverage, 84);
});

test('lib/engi-storage.ts uses split MIGRATION_SAVED_DONE marker matching progress-engine.js', () => {
  const tsContent = fs.readFileSync(path.join(process.cwd(), 'lib/engi-storage.ts'), 'utf8');
  assert.match(tsContent, /MIGRATION_SAVED_DONE:\s*'engi_migration_saved_v2_done'/);
  assert.match(tsContent, /MIGRATION_HISTORY_DONE:\s*'engi_migration_history_v2_done'/);
});

test('Legacy storage migration preserves saved items non-destructively and syncs API keys', () => {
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
  assert.equal(globalThis.localStorage.getItem(progress.STORAGE_KEYS.MIGRATION_SAVED_DONE), '1');
  assert.equal(globalThis.localStorage.getItem(progress.STORAGE_KEYS.MIGRATION_HISTORY_DONE), '1');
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

test('Mistake notebook deduplicates by questionId, SM-2 works, and Writing history/drafts roundtrip in schema v3 backup', () => {
  globalThis.localStorage.clear();
  progress.saveStudentItem({
    type: 'vocab',
    title: 'Reconciliation',
    subtitle: 'Comparing cash book and bank statement',
    category: 'Audit',
    data: { word: 'Reconciliation', romanUrdu: 'Mutabiqat' },
  });
  const afterDup = progress.saveStudentItem({
    type: 'vocab',
    title: 'reconciliation',
    subtitle: 'Duplicate test',
    category: 'Audit',
    data: {},
  });
  assert.equal(afterDup.length, 1);

  const deckBefore = progress.getRevisionDeck();
  assert.equal(deckBefore.length, 1);
  assert.equal(deckBefore[0].isDue, true);

  const srsUpdated = progress.reviewSrsCard(deckBefore[0].id, 'good');
  assert.equal(srsUpdated.repetitions, 1);
  assert.equal(srsUpdated.intervalDays, 1);

  // Deduplicate mistake by questionId even if question text varies slightly
  progress.recordMistake({
    questionId: 'gram_01',
    topic: 'Prepositions & Particles',
    question: 'We discussed about the invoice.',
    selectedAnswer: 'discussed about',
    correctAnswer: 'discussed',
    explanation: 'Discuss is transitive and takes no preposition.',
    source: 'Quick Drill',
  });
  const mistakes = progress.recordMistake({
    questionId: 'gram_01',
    topic: 'Prepositions & Particles',
    question: 'We discussed about the invoice.',
    selectedAnswer: 'discussed on',
    correctAnswer: 'discussed',
    explanation: 'Discuss is transitive and takes no preposition.',
    source: 'Exam Engine',
  });
  assert.equal(mistakes.length, 1);
  assert.equal(mistakes[0].attemptsCount, 2);

  progress.toggleMistakeUnderstood(mistakes[0].id, true);
  assert.equal(progress.getMistakeNotebook()[0].understood, true);

  // Writing Practice History & Drafts
  progress.saveWritingDraft('write_set_1_P4_FORMAL', { text: 'Dear Coordinator, I write to request...' });
  assert.equal(progress.getWritingDrafts().write_set_1_P4_FORMAL.text.startsWith('Dear'), true);
  progress.clearWritingDraft('write_set_1_P4_FORMAL');
  assert.equal(progress.getWritingDrafts().write_set_1_P4_FORMAL, undefined);

  progress.saveWritingDraft('write_set_2_P2', { text: 'Saved unfinished draft' });
  progress.saveWritingPracticeRecord({
    part: 'P4_FORMAL',
    taskTitle: 'Formal Email',
    responseText: 'Dear Ms. Mahmood, thank you for reviewing this request...',
    wordCount: 124,
    score: 80,
    aiMode: 'ai-reviewed',
  });
  assert.equal(progress.getWritingPracticeHistory().length, 1);

  const exported = progress.exportStudentBundle();
  const parsedBundle = JSON.parse(exported);
  assert.equal(parsedBundle.schemaVersion, 3);
  assert.equal(parsedBundle.writingHistory.length, 1);
  assert.ok(parsedBundle.writingDrafts.write_set_2_P2);

  globalThis.localStorage.clear();
  const imported = progress.importStudentBundle(exported, 'replace');
  assert.equal(imported.ok, true);
  assert.equal(imported.importedCount, 1);
  assert.equal(progress.getSavedItems().length, 1);
  assert.equal(progress.getMistakeNotebook().length, 1);
  assert.equal(progress.getWritingPracticeHistory().length, 1);
  assert.equal(progress.getWritingDrafts().write_set_2_P2.text, 'Saved unfinished draft');
});
