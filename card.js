// Keep the illustrated rank and the paper separate so each draw loads just two images.
function load(name) {
  const img = new Image();
  img.src = new URL('./assets/slips/' + name + '.webp', import.meta.url);
  return img.decode().then(() => img);
}

export async function renderCard(date, fortune) {
  const { slug, title, message, item } = fortune;
  const [face, paper] = await Promise.all([
    load(slug), load('paper'),
    document.fonts.load('700 54px Shrine').catch(() => {})
  ]);
  // An undated slip fills the 600 × 630 right half of an X card.
  const share = date === null;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = share ? 1134 : 1350;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(face, 0, 0, 1080, 680);
  if (share) {
    // Keep the artwork at its original scale. Omit the floral divider
    // and dated footer, retaining the gold bottom border.
    ctx.drawImage(paper, 0, 0, 1080, 152, 0, 680, 1080, 152);
    ctx.drawImage(paper, 0, 260, 1080, 286, 0, 832, 1080, 286);
    ctx.drawImage(paper, 0, 654, 1080, 16, 0, 1118, 1080, 16);
  } else {
    ctx.drawImage(paper, 0, 680);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  function text(value, x, y, size, width, color = '#301c23') {
    ctx.font = '700 ' + size + 'px Shrine, "Yu Mincho", "Hiragino Mincho ProN", serif';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, width);
  }
  text(title,540,617,62,506,'#fff8e7');
  if (!share) text(date.replaceAll('-', ' . '),850,1282,44,282,'#fff9e8');

  const cuts = [...message.matchAll(/[。？！](?!」)|」(?=……|その)/g)].map(m => m.index + 1);
  const cut = cuts.find(i => i >= message.length - 20 && i <= 20) ?? Math.ceil(message.length / 2);
  text(message.slice(0,cut),540,share ? 723 : 749,55,921);
  text(message.slice(cut),540,share ? 787 : 831,55,921);
  text(item,540,share ? 1051 : 1159,53,911);
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export failed')), 'image/png');
  });
}
