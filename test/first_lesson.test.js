'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { FirstLesson } = require('../assets/first-lesson.js');

function ready(model) {
  model.start();
  model.heardExample('K');
  model.heardExample('M');
  model.beginQuiz();
}

test('guided listening is required before the independent quiz', () => {
  const model = new FirstLesson(() => 0.5);
  assert.equal(model.state.phase, 'intro');
  model.beginQuiz();
  assert.equal(model.state.phase, 'intro');
  model.start();
  model.heardExample('K');
  model.beginQuiz();
  assert.equal(model.state.phase, 'examples');
  model.heardExample('M');
  model.beginQuiz();
  assert.equal(model.state.phase, 'quiz');
  assert.equal(model.state.total, 6);
});

test('answers require a completed listen and each prompt is credited once', () => {
  const model = new FirstLesson(() => 0.2);
  ready(model);
  assert.equal(model.answer('K'), false);
  model.heardPrompt();
  assert.equal(model.answer(model.prompt), true);
  assert.equal(model.state.correct, 1);
  assert.equal(model.answer(model.prompt), false);
  model.next();
  assert.equal(model.state.index, 1);
  assert.equal(model.answer('M'), false);
});

test('six questions include K and M equally and finish with honest feedback', () => {
  const model = new FirstLesson(() => 0.8);
  ready(model);
  const counts = { K: 0, M: 0 };
  for (let i = 0; i < 6; i++) {
    counts[model.prompt]++;
    model.heardPrompt();
    model.answer(i === 0 ? (model.prompt === 'K' ? 'M' : 'K') : model.prompt);
    model.next();
  }
  assert.deepEqual(counts, { K: 3, M: 3 });
  assert.equal(model.state.phase, 'result');
  assert.equal(model.state.correct, 5);
  assert.equal(model.state.total, 6);
  assert.equal(model.answer('K'), false);
});

test('restart clears scores and hearing state', () => {
  const model = new FirstLesson(() => 0);
  ready(model);
  model.heardPrompt();
  model.answer(model.prompt);
  model.start();
  assert.equal(model.state.phase, 'examples');
  assert.equal(model.state.correct, 0);
  assert.equal(model.state.index, 0);
  model.beginQuiz();
  assert.equal(model.state.phase, 'examples');
});

test('replayed questions are tracked separately from first answers', () => {
  const model = new FirstLesson(() => 0.3);
  ready(model);
  model.heardPrompt();
  model.heardPrompt();
  model.heardPrompt();
  assert.equal(model.state.replayed, 1);
  model.answer(model.prompt);
  model.heardPrompt();
  assert.equal(model.state.replayed, 1);
  model.next();
  model.heardPrompt();
  assert.equal(model.state.replayed, 1);
});

test('invalid answers and advancing early cannot reveal or skip a prompt', () => {
  const model = new FirstLesson(() => 0.4);
  ready(model);
  model.next();
  model.heardPrompt();
  assert.equal(model.answer('A'), false);
  assert.equal(model.state.feedback, null);
  assert.equal(model.state.index, 0);
  assert.equal(model.state.correct, 0);
});
