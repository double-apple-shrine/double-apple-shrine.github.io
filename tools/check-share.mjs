import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fortunes, resultFor, shareUrl } from '../fortunes.js';

const expected = ['大吉', '中吉', '小吉', '凶'];
assert.deepEqual(fortunes.map(f => f.rank), expected);
const counts = new Map(expected.map(rank => [rank, 0]));
for (let i = 0; i < 1000; i++) {
  const draw = resultFor(i, false);
  counts.set(draw.rank, counts.get(draw.rank) + 1);
  assert.equal(resultFor(i, true), draw.rank === '凶' ? fortunes[2] : draw);
}
for (const count of counts.values()) assert.equal(count, 250);

assert.equal(new Set(fortunes.map(shareUrl)).size, 4);
for (const fortune of fortunes) {
  const url = new URL(shareUrl(fortune));
  assert.equal(url.origin, 'https://double-apple-shrine.github.io');
  assert.equal(url.pathname, '/s/' + fortune.slug + '/');
  const folder = new URL('..' + url.pathname, import.meta.url);
  const html = await readFile(new URL('index.html', folder), 'utf8');
  assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
  assert.ok(html.includes(`property="og:url" content="${url}"`));
  const cardUrl = new URL('card.jpg', url);
  cardUrl.search = url.search;
  for (const tag of ['twitter:image', 'og:image']) {
    assert.ok(html.includes(`"${tag}" content="${cardUrl}"`));
  }
  for (const key of ['rank', 'title', 'message', 'flavor', 'item']) {
    assert.ok(html.includes(fortune[key]), `Stale ${key} for ${fortune.slug}`);
  }
  const image = await readFile(new URL('card.jpg', folder));
  assert.equal(image.readUInt16BE(), 0xffd8);
}
console.log('Verified all 1,000 tickets, tied results and 4 share pages.');
