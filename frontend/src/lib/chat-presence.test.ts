import assert from 'node:assert/strict';
import test from 'node:test';
import { effectivePresence } from './chat-presence-view.ts';

const now = new Date('2026-12-15T15:00:00.000Z');

function at(minutesAgo: number) {
  return new Date(now.getTime() - minutesAgo * 60 * 1000);
}

test('automatic status follows sign-in and a started task', () => {
  assert.equal(effectivePresence({ lastActiveAt: at(0), now }).state, 'AVAILABLE');
  assert.equal(effectivePresence({ lastActiveAt: at(0), working: true, now }).state, 'WORKING');
  assert.equal(effectivePresence({ lastActiveAt: at(5), working: true, now }).state, 'AWAY');
  assert.equal(effectivePresence({ lastActiveAt: at(30), now }).state, 'OFFLINE');
  assert.equal(effectivePresence({ now }).state, 'OFFLINE');
});

test('a chosen status holds while the person is signed in', () => {
  assert.equal(effectivePresence({ choice: 'AVAILABLE', lastActiveAt: at(0), working: true, now }).state, 'WORKING');
  assert.equal(effectivePresence({ choice: 'BUSY', lastActiveAt: at(1), working: true, now }).state, 'BUSY');
  assert.equal(effectivePresence({ choice: 'DO_NOT_DISTURB', lastActiveAt: at(4), now }).state, 'DO_NOT_DISTURB');
  assert.equal(effectivePresence({ choice: 'BE_RIGHT_BACK', lastActiveAt: at(1), now }).state, 'BE_RIGHT_BACK');
  assert.equal(effectivePresence({ choice: 'OFFLINE', lastActiveAt: at(0), working: true, now }).state, 'OFFLINE');
  assert.equal(effectivePresence({ choice: 'BUSY', lastActiveAt: at(30), now }).state, 'OFFLINE');
});

test('a status note is hidden when the person is offline', () => {
  assert.equal(effectivePresence({ lastActiveAt: at(0), message: 'On a roof', now }).message, 'On a roof');
  assert.equal(effectivePresence({ lastActiveAt: at(30), message: 'On a roof', now }).message, null);
});
