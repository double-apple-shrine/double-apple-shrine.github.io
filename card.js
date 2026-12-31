// The X preview uses the same slip as the download, without a personal date.
export async function renderCard(art, date, fortune, tied) {
  // A missing display font should not prevent saving a legible slip.
  const typeface = Promise.resolve().then(() => document.fonts.load('700 54px Shrine')).catch(() => {});
  let timeout;
  try {
    await Promise.all([art.decode(), Promise.race([
      typeface, new Promise(resolve => { timeout = setTimeout(resolve, 1400); })
    ])]);
  } finally { clearTimeout(timeout); }
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1500;
  const ctx = canvas.getContext('2d');
  const red = '#a0291e';
  const ink = '#301c23';
  const gold = '#b68043';
  const cream = '#fff5db';
  const paper = ctx.createLinearGradient(0, 360, 0, 1500);
  paper.addColorStop(0, '#fff5de');
  paper.addColorStop(.48, '#fffaf0');
  paper.addColorStop(1, '#f9e7c3');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1080, 1500);
  if (date) {
    ctx.save();
    ctx.translate(1080, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(art, 0, 583, 1024, 303, 0, 0, 1080, 320);
    ctx.restore();
  } else {
    // The static preview uses the same view of the 3D grounds as the title screen.
    ctx.drawImage(art, 0, 116, 876, 260, 0, 0, 1080, 320);
  }
  ctx.fillStyle = 'rgba(8, 13, 32, .66)';
  ctx.fillRect(0, 0, 1080, 320);
  ctx.fillStyle = gold;
  ctx.fillRect(0, 320, 1080, 6);
  ctx.strokeStyle = '#dda759';
  ctx.lineWidth = 6;
  ctx.strokeRect(21, 21, 1038, 1458);
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, 1012, 1432);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  function text(value, y, size, color = ink, width = 904, x = 540) {
    ctx.font = '700 ' + size + 'px Shrine, "Yu Mincho", serif';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, width);
  }
  function label(value, y) {
    ctx.fillStyle = gold;
    ctx.fillRect(125, y, 155, 3);
    ctx.fillRect(800, y, 155, 3);
    text(value, y, 43, red, 475);
  }
  text('水 煙 前 線', 64, 36, '#ffda94');
  text('ダブルアップル', 111, 38, cream, 360, 450);
  text('双亜布留神社', 184, 90, cream);
  text(date ? date.replaceAll('-', ' . ') : '御 神 籤', 269, 44, cream);
  text(fortune.rank, 482, 206, red);
  ctx.save();
  // Two fruits share a branch, like the crest above the torii.
  ctx.translate(186, 480);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -5, 85, 0, Math.PI * 2);
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.strokeStyle = '#764327';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(31, -3);
    ctx.quadraticCurveTo(28, -33, 4, -45);
    ctx.stroke();
    ctx.fillStyle = side===-1 ? '#588239' : '#b32b1c';
    ctx.beginPath();
    ctx.moveTo(32, -11);
    ctx.bezierCurveTo(76,-31,70,23,50,40);
    ctx.bezierCurveTo(41,48,35,39,28,43);
    ctx.bezierCurveTo(7,50,-8,6,7,-9);
    ctx.quadraticCurveTo(17,-19,32,-11);
    ctx.fill();
    ctx.fillStyle = '#688032';
    ctx.beginPath();
    ctx.moveTo(25,-31);
    ctx.quadraticCurveTo(39,-53,60,-39);
    ctx.quadraticCurveTo(48,-23,25,-31);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(889, 473);
  ctx.rotate(.12);
  ctx.strokeStyle = red;
  ctx.lineWidth = 6;
  ctx.strokeRect(-71, -71, 142, 142);
  text(tied ? '凶を' : '授与', -30, 56, red, 125, 0);
  text(tied ? '結ぶ' : '之印', 29, 56, red, 125, 0);
  ctx.restore();

  text('「' + fortune.title + '」', 672, 62);
  // Prefer natural phrase breaks, keeping both lines within the frame.
  const cuts = [...fortune.message.matchAll(/[。、？！]/g)].map(match => match.index + 1);
  const length = fortune.message.length;
  const cut = cuts.find(i => i >= length - 18 && i <= 18) ?? Math.ceil(length / 2);
  text(fortune.message.slice(0, cut), 784, 51);
  text(fortune.message.slice(cut), 856, 51);
  label('おすすめフレーバー', 996);
  text(fortune.flavor, 1082, 59);
  label('ラッキーアイテム', 1222);
  text(fortune.item, 1312, 54);

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export failed')), 'image/png');
  });
}
