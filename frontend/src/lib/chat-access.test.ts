import assert from 'node:assert/strict';
import test from 'node:test';
import { canManageChats } from './chat-access.ts';

test('admins can manage chats', () => {
  assert.equal(canManageChats('ADMIN', null), true);
  assert.equal(canManageChats('SUPER_ADMIN', null), true);
  assert.equal(canManageChats('USER', 'ADMIN'), true);
  assert.equal(canManageChats('USER', 'SUPER_ADMIN'), true);
});

test('everyone else can only archive their own chats', () => {
  assert.equal(canManageChats('USER', null), false);
  assert.equal(canManageChats('READ_ONLY', null), false);
  assert.equal(canManageChats('READ_ONLY', 'READ_ONLY_ADMIN'), false);
  assert.equal(canManageChats('ADMIN', 'READ_ONLY_ADMIN'), false);
  assert.equal(canManageChats(null, null), false);
});
