import { dayNumber, dateKey, untilMidnight, newSeed, dailyTicket, resultFor, shareText } from './fortunes.js';
import { renderCard } from './card.js';
import { setupGuests } from './visitors.js';
import { openGrounds } from './walk.js';
import { ritualEffects } from './ritual.js';
let walk;

const $ = selector => document.querySelector(selector);
const sound = ritualEffects($('#sound'));
const storageKey = 'suien.double-apple-shrine.v1';
const DRAWN = 5;
const TIED = 6;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const dialog = $('#sharing');
const priest = $('#priest');
const news = $('#news');

// The high-resolution painting is for flat mode and the saved fortune.
// Let the first walk load the actual grounds before requesting the print.
function preparePaper() {
  const image=$('#art');
  if (!image.hasAttribute('src') || (image.complete && !image.naturalWidth)) {
    image.onload=()=>image.classList.add('ready');
    image.src=image.dataset.paper;
  }
  return image;
}

// A voluntary conversation never draws a ticket or advances the rites.
function aboutFortune() {
  return ticket ? 'またおみくじ引くのか。いいぞ、前の札は先に保存しておくのだ。'
    : '何度でも引けるぞ。俺のおすすめは……もうわかるな？';
}
const answers = {
  prayer: () => '賽銭箱の前で「参拝する」を一度押せば、一礼できるぞ。',
  flavor: () => 'アニスの甘い香りが、煙の中で二つのりんごに化ける。これが俺の愛するダブルアップルだ。',
  fortune: aboutFortune,
  name: () => '双亜布留神社と書いて、ダブルアップル神社と読むのだ。……覚えたな？',
};
function greetAdam() {
  if (sync() || wish.open || priest.open || !$('#ceremony').hidden) return;
  preparePaper();
  for (const button of $('#topics').children) button.setAttribute('aria-pressed', 'false');
  $('#line').textContent = ticket ? aboutFortune()
    : '正月はシーシャを休んで、実家の神社を手伝ってるんだ。さあ、おみくじを引くのだ。';
  $('#drawAtAdam').textContent = ticket ? 'もう一度引く' : 'おみくじを引く';
  $('#lastTicket').hidden = !ticket || !$('#result').hidden;
  $('#chatMore').open = false;
  priest.showModal();
  priest.scrollTop = 0;
}
$('#talk').onclick = greetAdam;
$('#again').onclick = greetAdam;
$('#lastTicket').onclick = () => {
  if (ticket && !sync()) showResult();
};
for (const button of $('#topics').children) {
  button.onclick = () => {
    if (sync()) return;
    for (const choice of $('#topics').children) choice.setAttribute('aria-pressed', String(choice === button));
    $('#line').textContent = answers[button.dataset.topic]();
    $('#chatMore').open = false;
    $('#chatMore summary').focus({preventScroll:true});
    priest.scrollTop = 0;
  };
}
let day = dayNumber();
let seed;
let timer;
let imageUrl;
let shareFile;
let revision = 0;
let hintTimer;
const downloads = [$('#download'), $('#saveFallback')];

const wishKey = 'suien.double-apple-shrine.wish-day.v1';
let wished = false;
let ticket = 0;
function updateStamps(parent, fresh) {
  const strip = $('#stamps');
  if (strip.parentNode !== parent) {
    if (parent.id === 'visit') $('.stations').before(strip);
    else parent.prepend(strip);
  }
  for (const [id, done] of [['wishStamp', wished], ['lotStamp', !!ticket]]) {
    const item = document.getElementById(id);
    item.classList.toggle('done', done);
    item.lastElementChild.textContent = done ? '済' : '未';
    if (fresh === id && !reduced.matches && item.animate) {
      item.lastElementChild.animate([
        { transform:'rotate(-21deg) scale(2.05)', opacity:0 },
        { transform:'rotate(-11deg) scale(.86)', opacity:1, offset:.47 },
        { transform:'rotate(-11deg) scale(1.1)', offset:.69 },
        { transform:'rotate(-11deg)' }
      ], {duration:440, easing:'ease-out'});
    }
  }
  $('main').classList.toggle('apples', !!ticket && wished);
  walk?.refresh();
}

// Preserve the previous shrine's daily seal without ever storing a prayer.
const wish = $('#wish');
let inviteTimer, bowTimer;
function cancelBow() {
  clearTimeout(bowTimer);
  $('#visit').inert = false;
  $('#visit').classList.remove('bowing');
}
$('#wishButton').onclick = () => {
  if ($('#visit').hidden || $('#visit').inert || sync() || wish.open || priest.open) return;
  if (walk?.enabled && !$('#wishButton').classList.contains('nearby')) return;
  $('#visit').inert = true;
  $('#visit').classList.add('bowing');
  $('#guide').textContent = '手を合わせて、一礼。';
  if (walk?.enabled) walk.bow();
  sound.coin(false);
  const today = day;
  bowTimer = setTimeout(() => {
    cancelBow();
    if (sync() || day !== today || $('#visit').hidden || priest.open) return;
    const fresh = !wished;
    wished = true;
    try { localStorage.setItem(wishKey, String(day)); }
    catch { $('#warning').hidden = false; }
    $('#invitation').hidden = true;
    wish.showModal();
    wish.scrollTop = 0;
    updateStamps($('#blessing'), fresh ? 'wishStamp' : null);
    if (fresh) sound.stamp(0);
    moveFocus($('#deityTitle'));
    inviteTimer = setTimeout(() => {
      if (wish.open && !sync()) $('#invitation').hidden = false;
    }, 1600);
  }, reduced.matches ? 200 : 880);
};
$('#wishClose').onclick = () => wish.close();
wish.addEventListener('close', () => {
  if (wish.open) return;
  clearTimeout(inviteTimer);
  if (!$('#visit').hidden) {
    updateStamps($('#visit'));
    $('#guide').textContent = walk?.enabled ? '左の輪で歩く　・　ドラッグで見回す' : '';
    if ($('#wishButton').getClientRects().length) $('#wishButton').focus({preventScroll:true});
  }
});

function atCounter() {
  if (sync() || !$('#ceremony').hidden || wish.open) return;
  if ($('#result').hidden && walk?.enabled && !$('#talk').classList.contains('nearby')) return;
  priest.close();
  beginDraw();
}
$('#drawAtAdam').onclick = atCounter;

function readState() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (state && Number.isInteger(state.offset) && state.offset >= 0 && state.offset < 1000 &&
        Number.isInteger(state.salt) && state.salt >= 0 && state.salt <= 0xffffffff &&
        Number.isInteger(state.day) && [DRAWN, TIED].includes(state.step)) {
      if (state.step === TIED && resultFor(dailyTicket(state.day, state), false).rank !== '凶') {
        state.step = DRAWN;
      }
      return state;
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) $('#warning').hidden = false;
  }
  return null;
}

function saveState() {
  seed ??= newSeed();
  try {
    localStorage.setItem(storageKey, JSON.stringify({ ...seed, day, step:ticket }));
  } catch {
    $('#warning').hidden = false;
  }
}

function moveFocus(target) {
  window.scrollTo(0, 0);
  target.focus({ preventScroll: true });
}

let ceremonyTimer;
function endCeremony() {
  clearTimeout(ceremonyTimer);
  $('#ceremony').hidden = $('#promo').hidden = $('#lot').hidden = true;
}

function prepareLogos() {
  for (const img of document.querySelectorAll('#promo img[data-src]')) {
    img.src = img.dataset.src;
    delete img.dataset.src;
  }
}

// Only completed draws replace the previous card. Cancelling the page
// during the interlude cannot grant a stamp or lose the previous result.
function beginDraw() {
  wish.close();
  priest.close();
  clearImage();
  $('#result').hidden = news.hidden = true;
  news.open = false;
  const request = ++revision;
  walk?.setView(false);
  prepareLogos();
  preparePaper();
  $('#visit').hidden = true;
  $('#ceremony').hidden = $('#promo').hidden = false;
  $('main').dataset.view = 'promo';
  moveFocus($('#promo h2'));
  ceremonyTimer = setTimeout(() => {
    if (request !== revision || sync()) return;
    $('#promo').hidden = true;
    $('#lot').hidden = false;
    sound.lot();
    $('main').dataset.view = 'lot';
    moveFocus($('#lot h2'));
    ceremonyTimer = setTimeout(() => {
      if (request !== revision || sync()) return;
      const first = !ticket;
      if (!first) seed = newSeed();
      ticket = DRAWN;
      saveState();
      showResult(first);
    }, reduced.matches ? 700 : 1650);
  }, 5000);
}

function visit() {
  $('#guestChat').close();
  revision++;
  endCeremony();
  wish.close();
  updateStamps($('#visit'));
  cancelBow();
  priest.close();
  news.hidden = true;
  news.open = false;
  dialog.close();
  $('.controls').append($('#message'), $('#warning'));
  $('#result').hidden = true;
  $('#visit').hidden = false;
  $('main').dataset.view = 'visit';
  $('.controls').hidden = false;
  $('#guide').textContent = '';
  walk?.setView(true);
}

function clearImage() {
  if (imageUrl) URL.revokeObjectURL(imageUrl);
  imageUrl = shareFile = null;
  clearTimeout(hintTimer);
  $('#hint').classList.remove('feedback');
  $('#card').hidden = true;
  $('#card').removeAttribute('src');
  for (const link of downloads) {
    link.hidden = true;
    link.removeAttribute('href');
    link.removeAttribute('download');
  }
  $('#details').classList.remove('accessible');
}

async function showResult(first=false) {
  $('#guestChat').close();
  cancelBow();
  wish.close();
  endCeremony();
  const request = ++revision;
  priest.close();
  news.hidden = false;
  news.open = false;
  walk?.setView(false);
  dialog.close();
  $('#hint').after($('#warning'));
  const date = dateKey(day);
  const tied = ticket === TIED;
  const fortune = resultFor(dailyTicket(day, seed), tied);
  const { rank, title, message, flavor, item } = fortune;
  clearImage();
  $('#visit').hidden = true;
  $('#result').hidden = false;
  updateStamps($('#result'), first ? 'lotStamp' : null);
  if (first) sound.stamp();
  $('main').dataset.view = 'result';
  $('#tie').hidden = rank !== '凶';
  $('#today').textContent = tied ? '凶を結んで小吉に' : '今日のおみくじ';
  $('#details').replaceChildren();
  for (const line of [date, rank + '「' + title + '」', message, 'おすすめフレーバー　' + flavor, 'ラッキーアイテム　' + item]) {
    const el = document.createElement(line.startsWith(rank) ? 'h3' : 'p');
    el.textContent = line;
    $('#details').append(el);
  }
  $('textarea').value = shareText(date, fortune, tied);
  $('#share').disabled = $('#manual').disabled = true;
  $('#hint').textContent = '保存用の画像を用意しています…';
  moveFocus($('#today'));
  try {
    const blob = await renderCard(preparePaper(), date, fortune, tied);
    if (request !== revision) return;
    imageUrl = URL.createObjectURL(blob);
    $('#card').src = imageUrl;
    await $('#card').decode();
    if (request !== revision) return;
    $('#details').classList.add('accessible');
    $('#card').hidden = false;
    const name = 'double-apple-' + date + '-' + rank + '.png';
    for (const link of downloads) {
      link.href = imageUrl;
      link.download = name;
      link.hidden = false;
    }
    $('#hint').textContent = '画像を長押しして保存することもできます。';
    // Some browsers support downloads but lack the File constructor.
    try { shareFile = new File([blob], name, { type: 'image/png' }); }
    catch { shareFile = null; }
    if (!reduced.matches && $('article').animate) {
      $('article').animate({ transform: ['translateY(8px)', 'translateY(0)'] }, 280);
    }
  } catch {
    if (request !== revision) return;
    clearImage();
    $('#hint').textContent = '画像を作れませんでした。共有用の文はコピーできます。';
  } finally {
    if (request === revision) $('#share').disabled = $('#manual').disabled = false;
  }
}

// Calendar based on the same JST day used for the stamps. Re-read the clock
// each tick, including after a suspended tab. Never decrement a cached value.
const season = $('#season');
const celebration = $('#newYear');
let seasonTick, cheerEnd, celebratedYear;
function finishCheer() {
  clearTimeout(cheerEnd);
  celebration.hidden = true;
}
$('#skipYear').onclick = finishCheer;
for (const type of ['pointerdown','keydown']) document.addEventListener(type, event => {
  if (!celebration.hidden && event.target !== $('#skipYear')) finishCheer();
}, true);
function celebrate(year) {
  if (celebratedYear === year || document.hidden) return;
  celebratedYear = year;
  const key = 'suien.double-apple-shrine.new-year';
  try {
    if (sessionStorage.getItem(key) === year) return;
    sessionStorage.setItem(key, year);
  } catch {}
  $('#goldYear').textContent = year;
  celebration.hidden = false;
  cheerEnd = setTimeout(finishCheer, 6500);
}
function placeSeason() {
  const modal = document.querySelector('dialog[open]');
  const parent = modal || document.body;
  if (season.parentNode !== parent) parent.prepend(season);
}
new MutationObserver(placeSeason).observe(document.body,{
  attributes:true, attributeFilter:['open'], subtree:true
});
function yearClock(now) {
  clearTimeout(seasonTick);
  // This event has one fixed deadline. Never roll into a countdown for 2028.
  const newYear = Date.parse('2027-01-01T00:00:00+09:00');
  const remaining = Math.ceil((newYear - now) / 1000);
  season.hidden = remaining <= 0;
  document.documentElement.classList.toggle('festive', !season.hidden);
  season.classList.toggle('lastTen', remaining > 0 && remaining <= 10);
  if (season.hidden) {
    season.textContent = '';
    if (now >= newYear && now < newYear + 60000) celebrate('2027');
    else finishCheer();
    return;
  }
  finishCheer();
  // Total hours, including earlier days. At 20:00 JST the clock shows 4時間00分00秒.
  const hours = Math.floor(remaining / 3600);
  const minutes = String(Math.floor(remaining / 60) % 60).padStart(2, '0');
  const seconds = String(remaining % 60).padStart(2, '0');
  season.textContent = `年明けまであと ${hours}時間${minutes}分${seconds}秒`;
  if (!document.hidden) seasonTick = setTimeout(() => {
    const time = Date.now();
    if (dayNumber(time) !== day) sync();
    else yearClock(time);
  }, 1000 - now % 1000 + 4);
}

// Recheck the date and any other tab's progress before accepting a tap.
function sync() {
  clearTimeout(timer);
  const now = Date.now();
  const nextDay = dayNumber(now);
  const changed = day !== nextDay;
  day = nextDay;
  yearClock(now);
  timer = setTimeout(sync, untilMidnight(now) + 20);
  const saved = readState();
  const previousWish = wished;
  if (changed) {
    $('#guestChat').close();
    wished = false;
    ticket = 0;
    if ($('#visit').hidden) walk?.reset();
    else walk?.newDay();
    clearImage();
    $('#message').textContent = '日付が変わりました。今日も参拝できます。';
  }
  try { wished ||= localStorage.getItem(wishKey) === String(day); } catch {}
  if (saved && saved.day !== day && !seed) seed = {offset:saved.offset, salt:saved.salt};
  if (saved?.day === day) {
    if (saved.step !== ticket || saved.offset !== seed?.offset || saved.salt !== seed?.salt) {
      seed = {offset:saved.offset, salt:saved.salt};
      ticket = saved.step;
      showResult();
      return true;
    }
  }
  if (previousWish !== wished && !changed) updateStamps($('#stamps').parentNode);
  if (changed) {
    // Keep an in-progress draw through midnight and date it on completion.
    if (!$('#ceremony').hidden) {
      updateStamps($('#visit'));
      return false;
    }
    visit();
    moveFocus(walk?.enabled ? $('#advance') : $('#wishButton'));
  }
  return changed;
}

for (const [id, destination] of [['advance','hall'], ['toSlips','slips']]) {
  $('#' + id).onclick = () => {
    if ($('#visit').hidden || $('#visit').inert || wish.open || priest.open || sync()) return;
    $('#message').textContent = '';
    if (walk?.enabled) walk.advance(destination);
  };
}
$('#tie').onclick = () => {
  if (sync() || ticket !== DRAWN || resultFor(dailyTicket(day, seed), false).rank !== '凶') return;
  ticket = TIED;
  saveState();
  showResult();
};
$('#back').onclick = () => {
  if (sync()) return;
  clearImage();
  visit();
  moveFocus(walk?.enabled ? $('#advance') : $('#wishButton'));
};
for (const link of downloads) {
  link.onclick = event => {
    if (sync()) event.preventDefault();
  };
}

function resetShareHint() {
  clearTimeout(hintTimer);
  const hint = $('#hint');
  if (!hint.classList.contains('feedback')) return;
  hint.classList.remove('feedback');
  hint.textContent = imageUrl ? '画像を長押しして保存することもできます。'
    : '画像を作れませんでした。共有用の文はコピーできます。';
}

function openSharePreview(prefix = '') {
  resetShareHint();
  $('#instructions').textContent = prefix + (imageUrl
    ? '画像を保存し、下の文をコピーして共有できます。'
    : '下の文をコピーして共有できます。');
  $('#copyStatus').textContent = '';
  dialog.showModal();
  $('textarea').scrollTop = 0;
}
$('#manual').onclick = () => {
  if (!sync()) openSharePreview();
};

function feedback(message) {
  clearTimeout(hintTimer);
  const hint = $('#hint');
  hint.textContent = message;
  hint.classList.add('feedback');
  hintTimer = setTimeout(resetShareHint, 3500);
}

$('#share').onclick = async () => {
  if (sync()) return;
  resetShareHint();
  const request = revision;
  const text = $('textarea').value;
  $('#share').disabled = true;
  try {
    if (!navigator.share) return openSharePreview();
    const data = { text };
    const withImage = shareFile && { text, files: [shareFile] };
    if (withImage && navigator.canShare?.(withImage)) {
      data.files = withImage.files;
    } else if (navigator.canShare && !navigator.canShare(data)) {
      return openSharePreview();
    }
    // Call once, within the tap. Never retry a cancelled or rejected share.
    await navigator.share(data);
    if (request !== revision || sync()) return;
    if (!data.files && imageUrl) feedback('画像は「画像を保存」から添付できます。');
  } catch (error) {
    if (request !== revision || sync()) return;
    if (error?.name === 'AbortError') feedback('共有をキャンセルしました。');
    else openSharePreview('共有できませんでした。');
  } finally {
    if (request === revision) $('#share').disabled = false;
  }
};
$('#copy').onclick = async () => {
  if (sync()) return;
  const request = revision;
  try {
    await navigator.clipboard.writeText($('textarea').value);
    if (request === revision && dialog.open) $('#copyStatus').textContent = 'コピーしました。';
  } catch {
    if (request !== revision || !dialog.open) return;
    $('textarea').focus();
    $('textarea').select();
    $('#copyStatus').textContent = '選択した文を手動でコピーしてください。';
  }
};
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === wishKey) sync();
});
window.addEventListener('pageshow', sync);
window.addEventListener('focus', sync);
document.addEventListener('visibilitychange', sync);
document.addEventListener('shrine-flat',()=>{ preparePaper(); if(!$('#visit').hidden) visit(); });
setupGuests(() => !$('#visit').hidden && !$('#visit').inert && !sync());
if (!sync()) visit();

// The stall, conversation and midnight greeting share one full-body sprite.
async function startWalk() {
  try {
    await Promise.all([document.fonts.load('700 32px Shrine'), $('#portrait').decode()]);
    walk = openGrounds(reduced, () => wished, () => !!ticket, sound);
    if (walk) {
      walk.setView(!$('#visit').hidden);
      $('main').classList.remove('arriving');
      return;
    }
  } catch (err) {
    console.warn('3Dを初期化できませんでした。',err.message);
  }
  preparePaper();
  $('main').classList.remove('arriving');
  $('#modeNote').textContent='この端末では平面で参拝できます。';
  $('#modeNote').hidden=false;
}
startWalk();
