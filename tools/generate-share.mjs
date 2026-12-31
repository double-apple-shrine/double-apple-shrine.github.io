// Run with Node.js 22.18+ after updating the fortunes. Images use the same card list.
import { mkdir, writeFile } from 'node:fs/promises';
import { fortunes, shareUrl } from '../fortunes.js';

function escape(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function page(fortune) {
  const url = new URL(shareUrl(fortune));
  const image = new URL('card.jpg' + url.search, url);
  const title = 'ダブルアップル神社のおみくじ';
  const description = escape(`${fortune.rank}「${fortune.title}」${fortune.message}`);
  const alt = description + escape(`　おすすめフレーバー　${fortune.flavor}　ラッキーアイテム　${fortune.item}`);
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title}</title>
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${alt}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${alt}">
  <script>location.replace('/')</script>
</head>
<body style="background:#080f22;text-align:center">
  <a href="/" style="color:#ffd995">
    <noscript><img src="card.jpg" width="1200" height="630" style="max-width:100%;height:auto" alt="${alt}"><br></noscript>
    ダブルアップル神社へ
  </a>
</body>
</html>
`;
}

if (import.meta.main) {
  for (const card of fortunes) {
    const folder = new URL(`../s/${card.slug}/`, import.meta.url);
    await mkdir(folder, { recursive: true });
    await writeFile(new URL('index.html', folder), page(card));
  }
}
