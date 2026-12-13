import assert from 'node:assert/strict';
import test from 'node:test';
import { freshReceipt, receiptForOwnMessage } from './chat-receipt.ts';

test('a message is delivered when it is saved, and seen when the other person has opened it', () => {
  const unread = receiptForOwnMessage({
    createdAt: '2026-12-13T14:00:00.000Z',
    viewerId: 'me',
    audienceIds: ['me', 'them'],
    reads: [{ userId: 'them', readAt: '2026-12-13T13:00:00.000Z' }],
  });
  assert.equal(unread.seenAt, null);
  assert.equal(unread.seenCount, 0);
  assert.equal(unread.deliveredAt, '2026-12-13T14:00:00.000Z');

  const seen = receiptForOwnMessage({
    createdAt: '2026-12-13T14:00:00.000Z',
    viewerId: 'me',
    audienceIds: ['them'],
    reads: [{ userId: 'them', readAt: '2026-12-13T15:04:00.000Z' }],
  });
  assert.equal(seen.seenAt, '2026-12-13T15:04:00.000Z');
  assert.equal(seen.seenCount, 1);
  assert.equal(seen.audienceCount, 1);
});

test('a team message counts each other person who has read past it', () => {
  const receipt = receiptForOwnMessage({
    createdAt: '2026-12-13T14:00:00.000Z',
    viewerId: 'me',
    audienceIds: ['me', 'a', 'b', 'a'],
    reads: [
      { userId: 'a', readAt: '2026-12-13T14:10:00.000Z' },
      { userId: 'b', readAt: '2026-12-13T16:00:00.000Z' },
      { userId: 'outsider', readAt: '2026-12-13T18:00:00.000Z' },
    ],
  });
  assert.equal(receipt.audienceCount, 2);
  assert.equal(receipt.seenCount, 2);
  assert.equal(receipt.seenAt, '2026-12-13T16:00:00.000Z');
  assert.deepEqual(freshReceipt('2026-12-13T14:00:00.000Z', 2), {
    deliveredAt: '2026-12-13T14:00:00.000Z',
    seenAt: null,
    seenCount: 0,
    audienceCount: 2,
  });
});
