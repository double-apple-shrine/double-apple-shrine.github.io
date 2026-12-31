// 札番号・運勢・配分は #6355 の原案に準拠。表題・一言・銘柄の割当ては神社用の独自案。
// 神社原案 #6355、コメント 8118121684
// Public product spellings, scoped to this standalone shrine. No commercial links.
const products = {
  af: 'Al Fakher / TWO APPLES',
  dz: 'DOZAJ / TWO APPLE',
  jb: 'JiBiAR / Two Apple Gold',
  fm: 'Fumari / Apple Squared',
  fmDoubleApple: 'Fumari / Double Apple', // 第16番は公式フレーバー一覧の表記を使用。
  sb: 'Starbuzz Tobacco / Double Apple®',
  ss: 'Social Smoke / Double Apple',
  mz: 'MAZAYA / Bahraini Two Apples',
  az: 'Afzal / Double Apple',
};

export const fortunes = [
  {
    id: 1, rank: '大吉', weight: 50, title: '運命の注文',
    message: '「ダブルアップル単で」……今、運命の人と声がそろったぞ。',
    flavor: 'ダブルアップル', item: products.af,
  },
  {
    id: 2, rank: '大吉', weight: 50, title: '福も二倍',
    message: 'ダブルアップルなら、福も二つだ。ひとつは隣の人に分けてやれ。',
    flavor: 'ダブルアップル', item: products.af,
  },
  {
    id: 3, rank: '吉', weight: 100, title: '鼻が利く日',
    message: '店までの地図はいらん。ダブルアップルの香りをたどれ。',
    flavor: 'ダブルアップル', item: products.jb,
  },
  {
    id: 4, rank: '吉', weight: 100, title: '笑いすぎ注意',
    message: 'ダブルアップルを囲むのは二人。……笑い声は四人分だな。',
    flavor: 'ダブルアップル', item: products.fm,
  },
  {
    id: 5, rank: '吉', weight: 100, title: '願い星ふたつ',
    message: '煙が晴れたら流れ星が二つ。願いは二つともダブルアップルか。',
    flavor: 'ダブルアップル', item: products.sb,
  },
  {
    id: 6, rank: '吉', weight: 100, title: '会話のきっかけ',
    message: '隣の人と話が弾むぞ。第一声は「それダブルアップル？」',
    flavor: 'ダブルアップル', item: products.ss,
  },
  {
    id: 7, rank: '中吉', weight: 75, title: '旅の特等席',
    message: 'ダブルアップルの香りで海外旅行。帰りはソファから立つだけだ。',
    flavor: 'ダブルアップル', item: products.mz,
  },
  {
    id: 8, rank: '中吉', weight: 75, title: 'りんごの手品',
    message: 'スパイスの香りがりんごに化けたか。皮をむく手間が省けたな。',
    flavor: 'ダブルアップル', item: products.az,
  },
  {
    id: 9, rank: '中吉', weight: 75, title: '待ってた返事',
    message: 'ダブルアップルでひと休みだ。既読のままの友から「今起きた」',
    flavor: 'ダブルアップル', item: products.af,
  },
  {
    id: 10, rank: '中吉', weight: 75, title: '泡のお告げ',
    message: 'ダブルアップルのボトルに相談か。答えはたいてい「ぽこぽこ」だ。',
    flavor: 'ダブルアップル', item: products.dz,
  },
  {
    id: 11, rank: '小吉', weight: 40, title: 'いつもの一言',
    message: '今日は違う味にするんだろ？……もう「ダブルアップルで」か。',
    flavor: 'ダブルアップル', item: products.ss,
  },
  {
    id: 12, rank: '小吉', weight: 40, title: '写真うつり',
    message: '今日の主役はダブルアップルの煙だ。……お前の顔が写ってないぞ。',
    flavor: 'ダブルアップル', item: products.sb,
  },
  {
    id: 13, rank: '小吉', weight: 40, title: '空席あり',
    message: 'ダブルアップルの店に空席が一つ。猫に先を越される前に座れ。',
    flavor: 'ダブルアップル', item: products.mz,
  },
  {
    id: 14, rank: '小吉', weight: 40, title: '思わぬ再会',
    message: 'ダブルアップルの店で久々の再会。先月忘れた傘と。',
    flavor: 'ダブルアップル', item: products.az,
  },
  {
    id: 15, rank: '凶', weight: 20, title: '換気扇の大吉',
    message: 'ダブルアップルの煙の輪が二つ。……換気扇、両方持っていったな。',
    flavor: 'ダブルアップル', item: products.jb,
  },
  {
    id: 16, rank: '凶', weight: 20, title: '引き直し歓迎',
    message: '違う味が出るまで引く気か？ここ、ダブルアップル神社だぞ。',
    flavor: 'ダブルアップル', item: products.fmDoubleApple,
  },
];

// Use the resolved fortune for every share path, including a tied result.
export function shareText(date, { rank, title, message, flavor, item }, tied) {
  return [
    '双亜布留神社【' + rank + '】' + (tied ? '（凶を結びました）' : ''),
    date + '「' + title + '」',
    message,
    'おすすめフレーバー　' + flavor,
    'ラッキーアイテム　' + item,
    '#水煙前線 @shisha_battle',
  ].join('\n');
}

export function drawIndex(ticket) {
  return fortunes.findIndex(({ weight }) => (ticket -= weight) < 0);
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
  // 1000と互いに素な383ずつ起点を回し、日ごとに0〜179を加算。隣り合う日は
  // 円周上で204以上離れるため、凶を結んだ場合も同じ札が2日続かない。
  let n = Math.imul(day ^ salt, 0x9e3779b1);
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  const jitter = ((n ^ (n >>> 13)) >>> 0) % 180;
  return ((offset + day * 383 + jitter) % 1000 + 1000) % 1000;
}

const smallLuck = fortunes.filter(item => item.rank === '小吉');

export function resultFor(ticket, tied) {
  const original = fortunes[drawIndex(ticket)];
  // 結んでも再抽選せず、最初の券に対応する小吉を表示する。
  return tied && original.rank === '凶' ? smallLuck[ticket % smallLuck.length] : original;
}
