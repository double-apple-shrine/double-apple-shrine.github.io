// おみくじ文案は shisha-game Issue #6355 コメント 8118121684 の文案16種を正本とする。
export const fortunes = [
  {
    id: 1, rank: "大吉", weight: 50, title: "煙、まっすぐ昇る",
    message: "今日の一台は、最初の一吸いから決まる。迷わずいこう。",
    flavor: "ダブルアップル", item: "三角に、少しだけ内側へ",
  },
  {
    id: 2, rank: "大吉", weight: 50, title: "炭、よく熾る",
    message: "仕込みの丁寧さが、そのまま味に出る日。急がなくて大丈夫。",
    flavor: "ダブルアップル＋ミント少々", item: "端から順に、焦らず",
  },
  {
    id: 3, rank: "吉", weight: 100, title: "香り、よく立つ",
    message: "いつものミックスに一つだけ足すと、思ったより化ける。",
    flavor: "アップル＋シナモン", item: "二つ並べて、真ん中を空ける",
  },
  {
    id: 4, rank: "吉", weight: 100, title: "煙、やわらかい",
    message: "強く吸うより、ゆっくり待つ方がうまい日。",
    flavor: "ピーチ＋ミント", item: "外側寄りに置いて様子見",
  },
  {
    id: 5, rank: "吉", weight: 100, title: "店、にぎわう",
    message: "誰かと分け合う一台が吉。おすすめを聞くと当たりを引く。",
    flavor: "グレープ＋ミント", item: "向かい合う二点置き",
  },
  {
    id: 6, rank: "吉", weight: 100, title: "葉、しっとり",
    message: "保存状態の確認が吉。開けっぱなしの袋はない？",
    flavor: "ブルーベリー＋ミント", item: "小さめを三つ、均等に",
  },
  {
    id: 7, rank: "中吉", weight: 75, title: "煙、ほどほど",
    message: "盛りすぎ注意。今日は普通盛りが一番うまい。",
    flavor: "ダブルアップル（単品で）", item: "いつも通りで変えない",
  },
  {
    id: 8, rank: "中吉", weight: 75, title: "炭、片寄る",
    message: "ムラは回して直す。仕事もミックスも、途中で一度混ぜ直すと吉。",
    flavor: "オレンジ＋ミント", item: "15分ごとに位置を回す",
  },
  {
    id: 9, rank: "中吉", weight: 75, title: "香り、後から来る",
    message: "最初の印象で決めないこと。後半に伸びるタイプ。",
    flavor: "チャイ系スパイス", item: "最初は控えめ、後で足す",
  },
  {
    id: 10, rank: "中吉", weight: 75, title: "水、澄む",
    message: "ベースの水を替えるだけで気分が変わる日。小さい掃除が吉。",
    flavor: "レモン＋ミント", item: "真ん中を避けて円形に",
  },
  {
    id: 11, rank: "小吉", weight: 40, title: "煙、細い",
    message: "詰めすぎかも。少しほぐすと息が通る。",
    flavor: "スイカ＋ミント", item: "一つ減らして様子見",
  },
  {
    id: 12, rank: "小吉", weight: 40, title: "炭、眠い",
    message: "火が弱い日は無理に煽らない。待つのも技術。",
    flavor: "バニラ＋コーヒー", item: "風除けを使って保温",
  },
  {
    id: 13, rank: "小吉", weight: 40, title: "葉、乾く",
    message: "在庫の棚卸しが吉。古いフレーバーから使い切ろう。",
    flavor: "残り物ミックス", item: "端に寄せて弱火で",
  },
  {
    id: 14, rank: "小吉", weight: 40, title: "店、静か",
    message: "一人でゆっくり吸うのが合う日。無理に誘わなくてよい。",
    flavor: "ローズ＋ライチ", item: "小さめ二つで長持ちさせる",
  },
  {
    id: 15, rank: "凶", weight: 20, title: "炭、転がる",
    message: "今日は落とし物に注意。炭も財布も、置き場所を確認してから動こう。",
    flavor: "ダブルアップル（神社のご加護で相殺）", item: "トングでしっかり掴むこと",
  },
  {
    id: 16, rank: "凶", weight: 20, title: "煙、逆流す",
    message: "慌てると全部裏目に出る日。一台作る前に深呼吸を三回。",
    flavor: "ミント単品で頭を冷やす", item: "置く前に一度、炭の向きをそろえる",
  },
];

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
