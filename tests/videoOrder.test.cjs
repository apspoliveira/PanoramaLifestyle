const assert = require('node:assert/strict');
const test = require('node:test');
const { dayOfYear, rotateByDay, unwatchedFirst, episodeNumbers } = require('../node_modules/.cache/nutrition-tests/src/utils/videoOrder.js');

const ids = (list) => list.map((v) => v.id).join('');
const list = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));

test('day of the year counts from 1 January', () => {
  assert.equal(dayOfYear(new Date(2027, 0, 1)), 1);
  assert.equal(dayOfYear(new Date(2027, 0, 2)), 2);
  assert.equal(dayOfYear(new Date(2027, 1, 1)), 32);
  assert.equal(dayOfYear(new Date(2027, 11, 31)), 365);
  assert.equal(dayOfYear(new Date(2028, 11, 31)), 366);
});

test('day 1 starts at the first video, day 2 at the second', () => {
  assert.equal(ids(rotateByDay(list, 1)), 'abcde');
  assert.equal(ids(rotateByDay(list, 2)), 'bcdea');
  assert.equal(ids(rotateByDay(list, 5)), 'eabcd');
});

test('after the last video it starts over at the first', () => {
  assert.equal(ids(rotateByDay(list, 6)), 'abcde');
  assert.equal(ids(rotateByDay(list, 7)), 'bcdea');
  assert.equal(ids(rotateByDay(list, 366)), ids(rotateByDay(list, 1)));
});

test('rotation copes with an empty list and does not change the input', () => {
  assert.deepEqual(rotateByDay([], 40), []);
  const copy = [...list];
  rotateByDay(list, 3);
  assert.deepEqual(list, copy);
});

test('unwatched videos come first and keep their order', () => {
  assert.equal(ids(unwatchedFirst(list, new Set(['a', 'c']))), 'bdeac');
  assert.equal(ids(unwatchedFirst(list, new Set())), 'abcde');
  assert.equal(ids(unwatchedFirst(list, new Set(['a', 'b', 'c', 'd', 'e']))), 'abcde');
});

test('rotating and then putting watched videos last', () => {
  assert.equal(ids(unwatchedFirst(rotateByDay(list, 3), new Set(['c']))), 'deabc');
});

test('numbers only the videos that share a title', () => {
  const videos = [
    { id: '1', title: 'Desafio Cardio' },
    { id: '2', title: 'Treino único' },
    { id: '3', title: 'desafio cardio ' },
    { id: '4', title: 'Desafio Cardio | Rede NEWSTART' },
  ];
  const clean = (t) => t.replace(/\s*\|\s*Rede NEWSTART\s*$/i, '');
  const numbers = episodeNumbers(videos, clean);
  assert.deepEqual(numbers.get('1'), { n: 1, total: 3 });
  assert.deepEqual(numbers.get('3'), { n: 2, total: 3 });
  assert.deepEqual(numbers.get('4'), { n: 3, total: 3 });
  assert.equal(numbers.has('2'), false);
});
