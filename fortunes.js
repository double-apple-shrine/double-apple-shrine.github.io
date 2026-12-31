// 4種類の札。番号は表示せず、凶を結んだ場合も同じ小吉を使う。
const smallLuck = {
  rank: '小吉', slug: 'shokichi', title: 'りんごの手品',
  message: 'スパイスの香りがりんごに変身。皮をむく手間が省けました。',
  flavor: 'ダブルアップル', item: 'JiBiAR / TWO APPLE GOLD',
};

export const fortunes = [
  {
    rank: '大吉', slug: 'daikichi', title: '運命の注文',
    message: '「ダブルアップル単で」……今、運命の人と声がそろったぞ。',
    flavor: 'ダブルアップル', item: 'Al Fakher / TWO APPLES',
  },
  {
    rank: '中吉', slug: 'chukichi', title: 'りんご談義',
    message: '「これ、りんごの味する？」その話だけで、もう一時間だ。',
    flavor: 'ダブルアップル', item: 'Afzal / Double Apple',
  },
  smallLuck,
  {
    rank: '凶', slug: 'kyo', title: '引き直し歓迎',
    message: '違う味が出るまで引く気か？ここ、ダブルアップル神社だぞ。',
    flavor: 'ダブルアップル', item: 'Fumari / Apple Squared',
  },
];

export function drawIndex(ticket) {
  // 保存形式の0〜999を4等分。結ぶ前の抽選は各250枠。
  return Math.floor(ticket / 250);
}

export const DAY = 86_400_000;
const JST = 9 * 3_600_000;

export function dayNumber(now = Date.now()) {
  return Math.floor((now + JST) / DAY);
}

export function dateKey(day) {
  return new Date(day * DAY).toISOString().slice(0, 10);
}

export function untilMidnight(now = Date.now()) {
  return (dayNumber(now) + 1) * DAY - JST - now;
}

// ブラウザごとに抽選の起点と日ごとの揺らぎを分ける。個人情報や端末情報は使わない。
export function newSeed() {
  const [offset, salt] = crypto.getRandomValues(new Uint32Array(2));
  return { offset: Math.floor(offset / 2 ** 32 * 1000), salt };
}

export function dailyTicket(day, { offset, salt }) {
  // 1000と互いに素な383ずつ起点を回し、日ごとに0〜179を加算。
  let n = Math.imul(day ^ salt, 0x9e3779b1);
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  const jitter = ((n ^ (n >>> 13)) >>> 0) % 180;
  return ((offset + day * 383 + jitter) % 1000 + 1000) % 1000;
}

export function resultFor(ticket, tied) {
  const original = fortunes[drawIndex(ticket)];
  return tied && original.rank === '凶' ? smallLuck : original;
}

// Version both URLs so new posts can fetch the wider slip even when X
// has cached the previous preview. Existing links keep working.
export function shareUrl({ slug }) {
  return `https://double-apple-shrine.github.io/s/${slug}/?v=2`;
}
