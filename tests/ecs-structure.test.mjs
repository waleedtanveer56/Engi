import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRAMMAR_TOPICS,
  GRAMMAR_BANK,
  VOCAB_EXAM_BANK,
  READING_EXAM_SET,
  WRITING_EXAM_SET,
} from '../public/ecs-data.js';
import { countWords } from '../public/shared-utils.js';

test('Core Grammar bank matches 13 ICAP topics and 3-option MCQ schema', () => {
  assert.equal(GRAMMAR_TOPICS.length, 13);
  const topicSet = new Set(GRAMMAR_TOPICS);
  assert.equal(topicSet.size, 13);
  assert.ok(GRAMMAR_BANK.length >= 25, `Expected >=25 grammar questions, got ${GRAMMAR_BANK.length}`);

  for (const q of GRAMMAR_BANK) {
    assert.ok(topicSet.has(q.topic), `Unknown topic ${q.topic} on ${q.id}`);
    assert.equal(q.options.length, 3, `Expected 3 options on ${q.id}`);
    assert.ok(
      Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 3,
      `Invalid correctIndex on ${q.id}`
    );
    assert.ok(q.explanation && q.explanation.length > 5);
  }
});

test('Core Vocabulary bank has 25 items covering all 4 official formats', () => {
  assert.equal(VOCAB_EXAM_BANK.length, 25);
  const formats = new Set(VOCAB_EXAM_BANK.map((v) => v.subtype));
  for (const reqFormat of ['Word Matching', 'Word Definitions', 'Word Usage', 'Collocations & Pairs']) {
    assert.ok(formats.has(reqFormat), `Missing vocabulary subtype: ${reqFormat}`);
  }
  for (const item of VOCAB_EXAM_BANK) {
    assert.ok(Array.isArray(item.options) && item.options.length >= 3, `Expected >=3 options on ${item.id}`);
    assert.ok(
      Number.isInteger(item.correctIndex) && item.correctIndex >= 0 && item.correctIndex < item.options.length,
      `Invalid correctIndex on ${item.id}`
    );
  }
});

test('Reading Exam Set follows official ICAP ECS Parts 1-4 structure', () => {
  // Part 1: 5 sentences, 3 options each
  assert.equal(READING_EXAM_SET.part1.questions.length, 5);
  for (const q of READING_EXAM_SET.part1.questions) {
    assert.equal(q.options.length, 3);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 3);
  }

  // Part 2: 2 ordering tasks, fixed first sentence + 5 orderable sentences (0..4)
  assert.equal(READING_EXAM_SET.part2.tasks.length, 2);
  for (const task of READING_EXAM_SET.part2.tasks) {
    assert.ok(task.fixedFirstSentence.startsWith('1.'));
    assert.equal(task.sentences.length, 5);
    const positions = task.sentences.map((s) => s.correctPosition).sort((a, b) => a - b);
    assert.deepEqual(positions, [0, 1, 2, 3, 4]);
  }

  // Part 3: 4 opinions (A-D) and 7 statements
  assert.equal(READING_EXAM_SET.part3.people.length, 4);
  assert.deepEqual(
    READING_EXAM_SET.part3.people.map((p) => p.id),
    ['A', 'B', 'C', 'D']
  );
  assert.equal(READING_EXAM_SET.part3.statements.length, 7);
  for (const st of READING_EXAM_SET.part3.statements) {
    assert.ok(['A', 'B', 'C', 'D'].includes(st.correctPerson));
  }

  // Part 4: 8 headings, 7 paragraphs (~750 words total), 1 unused distractor
  assert.equal(READING_EXAM_SET.part4.headings.length, 8);
  assert.equal(READING_EXAM_SET.part4.paragraphs.length, 7);
  const headingIds = new Set(READING_EXAM_SET.part4.headings.map((h) => h.id));
  const usedIds = new Set(READING_EXAM_SET.part4.paragraphs.map((p) => p.correctHeadingId));
  assert.equal(usedIds.size, 7);
  for (const id of usedIds) {
    assert.ok(headingIds.has(id));
  }
  const totalWords = READING_EXAM_SET.part4.paragraphs.reduce((sum, p) => sum + countWords(p.text), 0);
  assert.ok(totalWords >= 650 && totalWords <= 850, `Expected ~750 words in Reading Part 4, got ${totalWords}`);
});

test('Writing Exam Set follows official ICAP ECS Parts 1-4 tasks and word targets', () => {
  assert.equal(WRITING_EXAM_SET.part1.prompts.length, 5);
  assert.equal(WRITING_EXAM_SET.part2.minWords, 20);
  assert.equal(WRITING_EXAM_SET.part2.maxWords, 30);
  const p2Words = countWords(WRITING_EXAM_SET.part2.modelAnswer);
  assert.ok(p2Words >= 20 && p2Words <= 30, `Part 2 modelAnswer words (${p2Words}) outside 20-30`);

  assert.equal(WRITING_EXAM_SET.part3.prompts.length, 3);
  assert.equal(WRITING_EXAM_SET.part3.minWords, 30);
  assert.equal(WRITING_EXAM_SET.part3.maxWords, 40);
  for (const p3 of WRITING_EXAM_SET.part3.prompts) {
    const wc = countWords(p3.modelAnswer);
    assert.ok(wc >= 30 && wc <= 40, `Part 3 (${p3.id}) modelAnswer words (${wc}) outside 30-40`);
  }

  assert.ok(WRITING_EXAM_SET.part4.announcement.length > 50);
  assert.equal(WRITING_EXAM_SET.part4.informalTask.minWords, 40);
  assert.equal(WRITING_EXAM_SET.part4.informalTask.maxWords, 50);
  const infWords = countWords(WRITING_EXAM_SET.part4.informalTask.modelAnswer);
  assert.ok(infWords >= 40 && infWords <= 50, `Part 4 informal modelAnswer words (${infWords}) outside 40-50`);

  assert.equal(WRITING_EXAM_SET.part4.formalTask.minWords, 120);
  assert.equal(WRITING_EXAM_SET.part4.formalTask.maxWords, 150);
  const formWords = countWords(WRITING_EXAM_SET.part4.formalTask.modelAnswer);
  assert.ok(formWords >= 120 && formWords <= 150, `Part 4 formal modelAnswer words (${formWords}) outside 120-150`);
});
