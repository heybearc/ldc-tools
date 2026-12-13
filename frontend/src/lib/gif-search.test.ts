import assert from 'node:assert/strict';
import test from 'node:test';
import { gifFileUrl, parseGifSearch } from './gif-search.ts';

test('a GIF result keeps a gifjif file and drops anything else', () => {
  assert.equal(gifFileUrl('https://gifjif.com/thanks.gif'), 'https://gifjif.com/thanks.gif');
  assert.equal(gifFileUrl('http://gifjif.com/thanks.gif'), null);
  assert.equal(gifFileUrl('https://example.com/thanks.gif'), null);

  const choices = parseGifSearch({
    items: [
      { id: 12, title: ' Thanks ', media: { gif: 'https://gifjif.com/a.gif', webp: 'https://gifjif.com/a.webp' } },
      { id: 'skip', title: 'Remote', media: { gif: 'https://cdn.example/a.gif' } },
    ],
  });
  assert.deepEqual(choices, [{
    id: '12',
    title: 'Thanks',
    preview: 'https://gifjif.com/a.webp',
    file: 'https://gifjif.com/a.gif',
  }]);
});
