/**
 * Offline verification of semver + update evaluation matrix.
 * Run: node src/scripts/verify-app-version.js
 */
const assert = require('assert');
const { normalize, compare, isValid } = require('../utils/semver');
const { _evaluateFromConfig } = require('../services/appVersionService');

function expect(name, actual, expected) {
  assert.strictEqual(actual, expected, `${name}: expected ${expected}, got ${actual}`);
  console.log(`  OK  ${name}`);
}

console.log('semver.normalize / compare');
expect('normalize 1.0.5', normalize('1.0.5'), '1.0.5');
expect('normalize v1.0.5', normalize('v1.0.5'), '1.0.5');
expect('normalize 1.0', normalize('1.0'), '1.0.0');
expect('invalid abc', normalize('abc'), null);
expect('isValid true', isValid('1.0.10'), true);
expect('isValid false', isValid('nope'), false);
expect('1.0.5 < 1.0.6', compare('1.0.5', '1.0.6'), -1);
expect('1.0.9 < 1.0.10', compare('1.0.9', '1.0.10'), -1);
expect('1.1.0 > 1.0.9', compare('1.1.0', '1.0.9'), 1);
expect('2.0.0 > 1.9.9', compare('2.0.0', '1.9.9'), 1);
expect('equal', compare('1.0.6', '1.0.6'), 0);
expect('bad compare', compare('x', '1.0.0'), null);

console.log('evaluation matrix');
const base = { latestVersion: '1.0.6', minimumVersion: '1.0.5', forceUpdate: false, enabled: true };

{
  const r = _evaluateFromConfig('1.0.5', base);
  expect('optional updateAvailable', r.updateAvailable, true);
  expect('optional forceUpdate', r.forceUpdate, false);
}

{
  const r = _evaluateFromConfig('1.0.4', base);
  expect('forced updateAvailable', r.updateAvailable, true);
  expect('forced forceUpdate', r.forceUpdate, true);
}

{
  const r = _evaluateFromConfig('1.0.6', base);
  expect('current updateAvailable', r.updateAvailable, false);
  expect('current forceUpdate', r.forceUpdate, false);
}

{
  const r = _evaluateFromConfig('1.0.10', { ...base, latestVersion: '1.0.9', minimumVersion: '1.0.0' });
  expect('1.0.10 newer than 1.0.9', r.updateAvailable, false);
  expect('1.0.10 no force', r.forceUpdate, false);
}

{
  const r = _evaluateFromConfig('1.0.5', { ...base, forceUpdate: true });
  expect('admin force flag', r.forceUpdate, true);
}

{
  const r = _evaluateFromConfig('1.0.5', null);
  expect('missing config no update', r.updateAvailable, false);
  expect('missing config no force', r.forceUpdate, false);
  expect('missing config enabled false', r.enabled, false);
}

{
  const r = _evaluateFromConfig('1.0.5', { ...base, enabled: false });
  expect('disabled no force', r.forceUpdate, false);
  expect('disabled enabled false', r.enabled, false);
}

{
  const r = _evaluateFromConfig('bad', base);
  expect('malformed version returns null', r, null);
}

{
  const android = _evaluateFromConfig('1.0.4', { ...base, latestVersion: '1.0.6', minimumVersion: '1.0.5' });
  const ios = _evaluateFromConfig('1.0.6', { latestVersion: '1.0.6', minimumVersion: '1.0.6', forceUpdate: false, enabled: true });
  expect('android forced independently', android.forceUpdate, true);
  expect('ios up to date independently', ios.updateAvailable, false);
}

console.log('\nAll app-version checks passed.');
