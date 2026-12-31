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
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(face, 0, 0, 1080, 680);
  ctx.drawImage(paper, 0, 680);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  function text(value, x, y, size, width, color = '#301c23') {
    ctx.font = '700 ' + size + 'px Shrine, "Yu Mincho", "Hiragino Mincho ProN", serif';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, width);
  }
  text(title,540,617,62,506,'#fff8e7');
  // X cards are shared across days. Only the saved PNG includes a date.
  text(date ? date.replaceAll('-', ' . ') : '御 神 籤',850,1282,44,282,'#fff9e8');

  const cuts = [...message.matchAll(/[。？！](?!」)|」(?=……|その)/g)].map(m => m.index + 1);
  const cut = cuts.find(i => i >= message.length - 20 && i <= 20) ?? Math.ceil(message.length / 2);
  text(message.slice(0,cut),540,749,55,921);
  text(message.slice(cut),540,831,55,921);
  const split = item.indexOf(' トゥー');
  if (split > 0) {
    text(item.slice(0,split),540,1139,46,884);
    text(item.slice(split + 1),540,1189,37,884);
  } else {
    text(item,540,1159,53,911);
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export failed')), 'image/png');
  });
}
