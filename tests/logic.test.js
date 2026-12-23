// Carried forward from draft PR #2 after validating it against current main.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const logic = html.match(/\/\/#logic-start([\s\S]*?)\/\/#logic-end/);

if (!logic) {
  throw new Error('Could not find the marked calculation logic in index.html');
}

const context = vm.createContext({});
vm.runInContext(`${logic[1]}\nglobalThis.compute = compute;`, context);

test('compute clamps inputs and preserves a four-year minimum projection', () => {
  const result = context.compute(120, 20);

  assert.equal(result.age, 90);
  assert.equal(result.hours, 16);
  assert.equal(result.remYears, 4);
  assert.equal(result.days, Math.round((4 * 365 * 16) / 24));
});

test('compute uses safe defaults for non-numeric inputs', () => {
  const result = context.compute('not an age', NaN);

  assert.equal(result.age, 24);
  assert.equal(result.hours, 5);
  assert.equal(result.remYears, 58);
  assert.equal(result.days, Math.round((58 * 365 * 5) / 24));
});
