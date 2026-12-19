import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge } from '../src/judge.ts';

test('a key pressed while the demo sounds interrupts it, and is not lost', () => {
  assert.equal(judge('C4', 'E4', true, false), 'interrupt');
  assert.equal(judge('E4', 'E4', true, false), 'interrupt');
});

test('the right note in a practice exercise is a hit', () => {
  assert.equal(judge('E4', 'E4', false, false), 'hit');
});

test('any other note is a miss', () => {
  assert.equal(judge('D4', 'E4', false, false), 'miss');
});

test('once the phrase is finished, presses are ignored', () => {
  assert.equal(judge('E4', undefined, false, true), 'ignore');
  assert.equal(judge('E4', undefined, true, true), 'ignore');
});
