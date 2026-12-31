// Generate static X preview images. The published shrine needs no browser dependencies.
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { fortunes } from '../fortunes.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  // Only use the local artwork, including when Chromium disables file: URLs.
  const template = new URL('share-card.html', import.meta.url);
  await page.route('**/*', route => {
    const { pathname } = new URL(route.request().url());
    return route.fulfill({ path: fileURLToPath(new URL('..' + pathname, template)) });
  });
  await page.goto('http://localhost/tools/share-card.html');
  await page.evaluate(async () => {
    await Promise.all([...document.images].filter(image => image.src).map(image => image.decode()));
    await document.fonts.ready;
  });
  for (const fortune of fortunes) {
    const dir = new URL('../s/' + fortune.slug + '/', import.meta.url);
    await mkdir(dir, { recursive: true });
    await page.evaluate(async fortune => {
      const { renderCard } = await import('../card.js');
      const slip = document.querySelector('#slip');
      const png = await renderCard(null, fortune);
      if (slip.src) URL.revokeObjectURL(slip.src);
      slip.src = URL.createObjectURL(png);
      await slip.decode();
      const { x, y, width, height } = slip.getBoundingClientRect();
      if (x !== 600 || y !== 0 || width !== 600 || height !== 630 ||
          slip.naturalWidth * height !== slip.naturalHeight * width) {
        throw new Error('The slip must fill the right half without stretching.');
      }
    }, fortune);
    await page.screenshot({ path: fileURLToPath(new URL('card.jpg', dir)), quality: 89 });
  }
} finally {
  await browser.close();
}
