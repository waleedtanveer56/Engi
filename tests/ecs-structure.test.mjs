import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRAMMAR_TOPICS,
  GRAMMAR_BANK,
  VOCAB_EXAM_BANK,
  READING_SETS,
  WRITING_SETS,
  READING_EXAM_SET,
  WRITING_EXAM_SET,
  buildBalancedMockExam,
} from '../public/ecs-data.js';
import { countWords } from '../public/shared-utils.js';

test('Core Grammar bank covers 13 ICAP topics (>=75 unique 3-option MCQs)', () => {
  assert.equal(GRAMMAR_TOPICS.length, 13);
  const topicSet = new Set(GRAMMAR_TOPICS);
  assert.equal(topicSet.size, 13);
  assert.ok(GRAMMAR_BANK.length >= 75, `Expected >=75 grammar questions, got ${GRAMMAR_BANK.length}`);

  const ids = new Set();
  const prompts = new Set();
  const countsByTopic = Object.fromEntries(GRAMMAR_TOPICS.map((t) => [t, 0]));

  for (const q of GRAMMAR_BANK) {
    assert.ok(!ids.has(q.id), `Duplicate grammar id: ${q.id}`);
    ids.add(q.id);
    const normPrompt = q.prompt.trim().toLowerCase();
    assert.ok(!prompts.has(normPrompt), `Duplicate grammar prompt on ${q.id}`);
    prompts.add(normPrompt);

    assert.ok(topicSet.has(q.topic), `Unknown topic ${q.topic} on ${q.id}`);
    countsByTopic[q.topic] += 1;
    assert.equal(q.options.length, 3, `Expected 3 options on ${q.id}`);
    assert.ok(
      Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 3,
      `Invalid correctIndex on ${q.id}`
    );
    assert.ok(q.explanation && q.explanation.length > 5);
  }

  for (const topic of GRAMMAR_TOPICS) {
    assert.ok(countsByTopic[topic] >= 4, `Topic "${topic}" only has ${countsByTopic[topic]} questions`);
  }
});

test('Core Vocabulary bank has >=75 unique items across all 4 official subtypes', () => {
  assert.ok(VOCAB_EXAM_BANK.length >= 75, `Expected >=75 vocabulary items, got ${VOCAB_EXAM_BANK.length}`);
  const reqSubtypes = ['Word Matching', 'Word Definitions', 'Word Usage', 'Collocations & Pairs'];
  const counts = Object.fromEntries(reqSubtypes.map((s) => [s, 0]));
  const ids = new Set();
  const prompts = new Set();

  for (const item of VOCAB_EXAM_BANK) {
    assert.ok(!ids.has(item.id), `Duplicate vocab id: ${item.id}`);
    ids.add(item.id);
    const normPrompt = item.prompt.trim().toLowerCase();
    assert.ok(!prompts.has(normPrompt), `Duplicate vocab prompt on ${item.id}`);
    prompts.add(normPrompt);

    assert.ok(item.subtype in counts, `Unexpected subtype: ${item.subtype}`);
    counts[item.subtype] += 1;
    assert.ok(Array.isArray(item.options) && item.options.length >= 3, `Expected >=3 options on ${item.id}`);
    assert.ok(
      Number.isInteger(item.correctIndex) && item.correctIndex >= 0 && item.correctIndex < item.options.length,
      `Invalid correctIndex on ${item.id}`
    );
  }

  for (const subtype of reqSubtypes) {
    assert.ok(counts[subtype] >= 15, `Expected >=15 items for ${subtype}, got ${counts[subtype]}`);
  }
});

function validateReadingSet(readingSet, label) {
  assert.equal(readingSet.part1.questions.length, 5, `${label} Part 1 must have 5 questions`);
  for (const q of readingSet.part1.questions) {
    assert.equal(q.options.length, 3);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 3);
  }

  assert.equal(readingSet.part2.tasks.length, 2, `${label} Part 2 must have 2 cohesion tasks`);
  for (const task of readingSet.part2.tasks) {
    assert.ok(task.fixedFirstSentence.startsWith('1.'));
    assert.equal(task.sentences.length, 5);
    const positions = task.sentences.map((s) => s.correctPosition).sort((a, b) => a - b);
    assert.deepEqual(positions, [0, 1, 2, 3, 4]);
  }

  assert.equal(readingSet.part3.people.length, 4);
  assert.deepEqual(
    readingSet.part3.people.map((p) => p.id),
    ['A', 'B', 'C', 'D']
  );
  assert.equal(readingSet.part3.statements.length, 7);
  for (const st of readingSet.part3.statements) {
    assert.ok(['A', 'B', 'C', 'D'].includes(st.correctPerson));
  }

  assert.equal(readingSet.part4.headings.length, 8);
  assert.equal(readingSet.part4.paragraphs.length, 7);
  const headingIds = new Set(readingSet.part4.headings.map((h) => h.id));
  const usedIds = new Set(readingSet.part4.paragraphs.map((p) => p.correctHeadingId));
  assert.equal(usedIds.size, 7);
  for (const id of usedIds) {
    assert.ok(headingIds.has(id));
  }
  const totalWords = readingSet.part4.paragraphs.reduce((sum, p) => sum + countWords(p.text), 0);
  assert.ok(totalWords >= 650 && totalWords <= 850, `${label} Reading Part 4 word count (${totalWords}) outside 650-850`);
}

function validateWritingSet(writingSet, label) {
  assert.equal(writingSet.part1.prompts.length, 5, `${label} Part 1 must have 5 prompts`);
  assert.equal(writingSet.part2.minWords, 20);
  assert.equal(writingSet.part2.maxWords, 30);
  const p2Words = countWords(writingSet.part2.modelAnswer);
  assert.ok(p2Words >= 20 && p2Words <= 30, `${label} Part 2 modelAnswer words (${p2Words}) outside 20-30`);

  assert.equal(writingSet.part3.prompts.length, 3);
  assert.equal(writingSet.part3.minWords, 30);
  assert.equal(writingSet.part3.maxWords, 40);
  for (const p3 of writingSet.part3.prompts) {
    const wc = countWords(p3.modelAnswer);
    assert.ok(wc >= 30 && wc <= 40, `${label} Part 3 (${p3.id}) modelAnswer words (${wc}) outside 30-40`);
  }

  assert.ok(writingSet.part4.announcement.length > 50);
  assert.equal(writingSet.part4.informalTask.minWords, 40);
  assert.equal(writingSet.part4.informalTask.maxWords, 50);
  const infWords = countWords(writingSet.part4.informalTask.modelAnswer);
  assert.ok(infWords >= 40 && infWords <= 50, `${label} Part 4 informal modelAnswer words (${infWords}) outside 40-50`);

  assert.equal(writingSet.part4.formalTask.minWords, 120);
  assert.equal(writingSet.part4.formalTask.maxWords, 150);
  const formWords = countWords(writingSet.part4.formalTask.modelAnswer);
  assert.ok(formWords >= 120 && formWords <= 150, `${label} Part 4 formal modelAnswer words (${formWords}) outside 120-150`);
}

test('All Reading and Writing sets (>=3 each) strictly match ICAP ECS structure and word bounds', () => {
  assert.ok(READING_SETS.length >= 3, `Expected >=3 reading sets, got ${READING_SETS.length}`);
  assert.ok(WRITING_SETS.length >= 3, `Expected >=3 writing sets, got ${WRITING_SETS.length}`);

  validateReadingSet(READING_EXAM_SET, 'READING_EXAM_SET');
  READING_SETS.forEach((set, idx) => validateReadingSet(set, `READING_SETS[${idx}] (${set.id})`));

  validateWritingSet(WRITING_EXAM_SET, 'WRITING_EXAM_SET');
  WRITING_SETS.forEach((set, idx) => validateWritingSet(set, `WRITING_SETS[${idx}] (${set.id})`));
});

test('buildBalancedMockExam assembles 25 balanced Grammar, 25 balanced Vocab, and rotates fresh sets', () => {
  const mock1 = buildBalancedMockExam({ preferredSetIndex: 0 });
  assert.equal(mock1.grammar.length, 25);
  assert.equal(mock1.vocab.length, 25);
  assert.equal(new Set(mock1.grammar.map((q) => q.id)).size, 25);
  assert.equal(new Set(mock1.vocab.map((q) => q.id)).size, 25);

  // Every grammar topic covered
  const coveredTopics = new Set(mock1.grammar.map((q) => q.topic));
  assert.equal(coveredTopics.size, 13);

  // Vocab distribution 6 + 6 + 7 + 6
  const subCounts = {};
  mock1.vocab.forEach((v) => {
    subCounts[v.subtype] = (subCounts[v.subtype] || 0) + 1;
  });
  assert.equal(subCounts['Word Matching'], 6);
  assert.equal(subCounts['Word Definitions'], 6);
  assert.equal(subCounts['Word Usage'], 7);
  assert.equal(subCounts['Collocations & Pairs'], 6);

  // Passing recent IDs yields non-repeating items
  const recentIds = [...mock1.grammar.map((q) => q.id), ...mock1.vocab.map((q) => q.id)];
  const mock2 = buildBalancedMockExam({ recentQuestionIds: recentIds, preferredSetIndex: 1 });
  assert.equal(mock2.grammar.length, 25);
  assert.equal(mock2.vocab.length, 25);
  assert.notEqual(mock2.reading.id, mock1.reading.id);
  assert.notEqual(mock2.writing.id, mock1.writing.id);

  const overlapG = mock2.grammar.filter((q) => recentIds.includes(q.id));
  const overlapV = mock2.vocab.filter((q) => recentIds.includes(q.id));
  assert.equal(overlapG.length, 0, 'Expected unseen grammar questions on second mock');
  assert.equal(overlapV.length, 0, 'Expected unseen vocab questions on second mock');
});
