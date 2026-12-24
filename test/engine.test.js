const test = require('node:test');
const assert = require('node:assert/strict');
const data = require('../src/data.js');
const { run } = require('../src/engine.js');

const result = (plan, currentUser) => run(data, { plan, currentUser }).at(-1).output;
const lastOf = (frames, table) => frames.filter((f) => f.step.op === 'join' && f.step.table === table).at(-1);

test('timeline holds followed users\' posts, newest first', () => {
  assert.deepEqual(result('written', 17055506).map((r) => [r.posts.id, r.users.screen_name]),
    [[22, 'jack'], [21, 'maya'], [20, 'jack']]);
});

test('row counts after each join', () => {
  const frames = run(data, { currentUser: 17055506 });
  assert.equal(lastOf(frames, 'follows').output.length, 5); // 4 posts: two copied, one dropped
  assert.equal(lastOf(frames, 'users').output.length, 5); // one user per post, so only wider
});

test('both orders give the same result for every user', () => {
  for (const u of data.users) assert.deepEqual(result('written', u.id), result('filterFirst', u.id));
});

test('a user who follows nobody gets an empty timeline', () => {
  assert.deepEqual(result('written', 56), []);
});
