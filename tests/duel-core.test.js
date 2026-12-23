'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const Core = require('../duel-core.js');
const Library = require('../oracle-library.js');

const seed = 'TESTSEED123';
const player = (name, scores) => ({ name, persona: 'ghost', mode: 'roast', scores });

test('a seed always produces the same five library-based rounds', () => {
  const first = Core.getRounds(seed, Library);
  const second = Core.getRounds(seed, Library);
  assert.equal(first.length, 5);
  assert.deepEqual(first, second);
  assert.notDeepEqual(first, Core.getRounds('OTHERSECRET456', Library));
  first.forEach(round => {
    assert.ok(Library.QUESTIONS.some(question => question.id === round.id));
    assert.equal(round.options.length, 4);
    assert.ok(round.target >= 0 && round.target < 4);
  });
});

test('round scoring is deterministic and does not use elapsed time', () => {
  const round = { target: 2 };
  assert.equal(Core.scoreRound(round, 2), 3);
  assert.equal(Core.scoreRound(round, 1), 1);
  assert.equal(Core.scoreRound(round, 3), 1);
  assert.equal(Core.scoreRound(round, 0), 0);
  assert.equal(Core.scoreRound(round, 2), 3);
  assert.equal(Core.scoreRound(round, -1), null);
  assert.equal(Core.scoreRound(round, 4), null);
});

test('five rounds produce a total and a clear winner', () => {
  const rounds = Core.getRounds(seed, Library);
  const perfect = Core.scoreDuel(rounds, rounds.map(round => round.target));
  assert.equal(perfect.total, 15);
  assert.deepEqual(perfect.scores, [3, 3, 3, 3, 3]);
  const comparison = Core.compareScoreArrays(perfect.scores, [0, 0, 0, 0, 0]);
  assert.equal(comparison.winner, 'p1');
  assert.equal(comparison.p1RoundWins, 5);
  assert.equal(comparison.p2RoundWins, 0);
});

test('round-win ties use total points and complete ties are draws', () => {
  const tiedRounds = Core.compareScoreArrays([3, 0, 3, 0, 1], [0, 3, 0, 3, 1]);
  assert.equal(tiedRounds.p1RoundWins, 2);
  assert.equal(tiedRounds.p2RoundWins, 2);
  assert.equal(tiedRounds.winner, 'draw');
  const totalTieBreak = Core.compareScoreArrays([3, 1, 0, 0, 0], [1, 1, 1, 0, 0]);
  assert.equal(totalTieBreak.p1RoundWins, totalTieBreak.p2RoundWins);
  assert.equal(totalTieBreak.winner, 'p1');
  assert.deepEqual(Core.compareScoreArrays([1, 1, 1, 1, 1], [1, 1, 1, 1, 1]).winner, 'draw');
});

test('Unicode invitations and results round-trip without raw answer fields', () => {
  const scores = [3, 1, 0, 3, 1];
  const invite = Core.encodeInvite(seed, player('Zoë 👻', scores));
  assert.ok(invite);
  const decodedInvite = Core.decodePayload(invite);
  assert.equal(decodedInvite.n, 'Zoë 👻');
  assert.deepEqual(decodedInvite.r, scores);
  assert.equal(JSON.stringify(decodedInvite).includes('answer'), false);

  const result = Core.encodeResult(seed, player('Host', [3, 3, 3, 3, 3]), player('ضيف', [0, 1, 1, 0, 3]), 'p1');
  assert.ok(result);
  const decodedResult = Core.decodePayload(result);
  assert.equal(decodedResult.to, 'p1');
  assert.equal(decodedResult.p2.n, 'ضيف');
  assert.deepEqual(decodedResult.p2.r, [0, 1, 1, 0, 3]);
  assert.equal(JSON.stringify(decodedResult).includes('answers'), false);
});

test('malformed, unsupported, out-of-range, and tampered links are rejected', () => {
  const invite = Core.encodeInvite(seed, player('Host', [3, 1, 0, 3, 1]));
  assert.equal(Core.decodePayload('not-a-valid-payload'), null);
  assert.equal(Core.decodePayload(invite.slice(0, -2) + 'xx'), null);
  assert.equal(Core.decodePayload(Buffer.from(JSON.stringify({ v: 1, t: 'i' })).toString('base64url')), null);
  assert.equal(Core.encodeInvite('bad seed', player('Host', [3, 1, 0, 3, 1])), null);
  assert.equal(Core.encodeInvite(seed, player('Host', [3, 1, 0, 3, 9])), null);
  assert.equal(Core.decodePayload(Core.encodePayload({ v: 99, t: 'i', b: 1, s: seed, n: '', a: 'ghost', m: 'roast', r: [3, 1, 0, 3, 1] })), null);
});

test('seed creation and score validation enforce the static-game contract', () => {
  const created = Core.createSeed();
  assert.ok(Core.isSeed(created));
  assert.equal(Core.normalizeSeed(created.toLowerCase()), created);
  assert.equal(Core.validScores([0, 1, 2, 3, 0]), true);
  assert.equal(Core.validScores([0, 1, 2, 3]), false);
  assert.equal(Core.validScores([0, 1, 2, 3, 4]), false);
  assert.equal(Core.otherRole('p1'), 'p2');
  assert.equal(Core.otherRole('p2'), 'p1');
});
