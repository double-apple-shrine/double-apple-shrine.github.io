import { dayNumber, dateKey, untilMidnight, newSeed, dailyTicket, resultFor, shareText } from './fortunes.js';
import { renderCard } from './card.js';
import { setupGuests } from './visitors.js';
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

// The high-resolution painting is for the saved fortune.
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
function sayAdam(text) {
  const reminder = ticket ? '\n引き直すと前の札は消えるぞ。\n残すなら先に画像を保存してな。' : '';
  $('#line').textContent = text + reminder;
}
function greetAdam() {
  if (sync() || wish.open || priest.open || !$('#ceremony').hidden) return;
  if ($('#result').hidden && (!walk?.enabled || !$('#talk').classList.contains('nearby'))) return;
  resetSeal();
  sayAdam(ticket ? 'また来たな。もう一度引くか？' : 'よく来たな。俺はアダムだ。\nおみくじ、引いていくか？');
  $('#drawAtAdam').textContent = ticket ? 'もう一度引く' : 'おみくじを引く';
  $('#lastTicket').hidden = !ticket || !$('#result').hidden;
  priest.showModal();
  priest.scrollTop = 0;
}
$('#talk').onclick = greetAdam;
$('#again').onclick = greetAdam;
$('#lastTicket').onclick = () => {
  if (ticket && !sync()) showResult();
};
$('#smallTalk')?.addEventListener('click', () => {
  if (sync()) return;
  sayAdam('りんごの雨、見たことあるか？');
});
// The keepsake has no persistent state and never consumes a draw.
const sealView = $('#sealView'), askSeal = $('#askSeal'), sealNote = $('#sealNote');
let sealRequest = 0, sealUrl, sealRetry = 0;
function resetSeal() {
  if (!sealView || !askSeal) return;
  sealRequest++;
  if (sealUrl) URL.revokeObjectURL(sealUrl);
  sealUrl = null;
  $('#sealPrint').removeAttribute('src');
  $('#saveSeal').removeAttribute('href');
  askSeal.removeAttribute('aria-busy');
  sealNote.hidden = true;
  sealView.hidden = true;
  priest.classList.remove('hasSeal');
  priest.setAttribute('aria-labelledby','priestTitle');
  priest.setAttribute('aria-describedby','line');
}
if (sealView && askSeal) {
  askSeal.hidden = false;
  priest.addEventListener('close', () => { if (!priest.open) resetSeal(); });
  $('#sealBack').onclick = () => {
    resetSeal();
    askSeal.focus({preventScroll:true});
  };
  askSeal.onclick = async () => {
    if (!priest.open || !sealView.hidden || askSeal.hasAttribute('aria-busy') || sync()) return;
    const request = ++sealRequest, today = day, date = dateKey(today);
    const current = () => request === sealRequest && priest.open && today === day;
    askSeal.setAttribute('aria-busy','true');
    const wait = setTimeout(() => {
      if (!current()) return;
      sealNote.textContent = '御朱印を書いています…';
      sealNote.hidden = false;
    }, 350);
    try {
      const url = './goshuin.js?v=4ea67d123cc1' + (sealRetry ? '&retry=' + sealRetry : '');
      const {paintSeal, sealDate} = await import(url);
      if (!current()) return;
      const paper = document.createElement('canvas');
      paintSeal(paper, date);
      const file = await new Promise(resolve => paper.toBlob(resolve, 'image/png'));
      if (!current() || sync() || !current()) return;
      if (!file) throw Error('PNG');
      sealUrl = URL.createObjectURL(file);
      const img = $('#sealPrint');
      img.alt = '双亜布留神社の御朱印。緑と赤のりんごの印、奉拝、' + sealDate(date);
      img.src = sealUrl;
      await img.decode();
      if (!current()) return;
      $('#saveSeal').href = sealUrl;
      $('#saveSeal').download = '双亜布留神社-御朱印-' + date + '.png';
      sealNote.hidden = true;
      priest.classList.add('hasSeal');
      priest.setAttribute('aria-labelledby','sealTitle');
      priest.setAttribute('aria-describedby','sealLine');
      sealView.hidden = false;
      priest.scrollTop = 0;
      $('#sealTitle').focus({preventScroll:true});
    } catch {
      if (!current()) return;
      sealRetry++;
      resetSeal();
      sealNote.textContent = '御朱印を用意できませんでした。通信を確認して、もう一度お試しください。';
      sealNote.hidden = false;
    } finally {
      clearTimeout(wait);
      if (current()) askSeal.removeAttribute('aria-busy');
    }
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
// Keep unsaved progress in this page only. Never change the persisted schema.
let lastSaved = null;
let ticketPending = false;
let wishPending = false;
let readBlocked = false;

function updateWarning() {
  const warning = $('#warning');
  const text = ticketPending && wishPending ? '参拝とおみくじは未保存です。再読み込みで失われます。'
    : ticketPending ? 'おみくじは未保存です。再読み込みで失われます。'
    : wishPending ? '参拝の記録はこのページでのみ有効です。'
    : readBlocked ? '保存済みのおみくじを読み込めません。' : '';
  if (warning.textContent !== text) warning.textContent = text;
  warning.hidden = !text;
}

function saveWish() {
  try {
    localStorage.setItem(wishKey, String(day));
    wishPending = false;
  } catch { wishPending = true; }
  updateWarning();
}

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
  walk?.refresh(fresh);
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
  if (!walk?.enabled || !$('#wishButton').classList.contains('nearby')) return;
  $('#visit').inert = true;
  $('#visit').classList.add('bowing');
  $('#guide').textContent = '手を合わせて、一礼。';
  walk.bow();
  sound.coin(false);
  const today = day;
  bowTimer = setTimeout(() => {
    cancelBow();
    if (sync() || day !== today || $('#visit').hidden || priest.open) return;
    const fresh = !wished;
    wished = true;
    saveWish();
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
    $('#guide').textContent = '';
    const focusTarget = walk?.enabled ? ($('#advance').hidden ? $('#mapButton') : $('#advance')) : retry3d;
    if (focusTarget && !focusTarget.hidden) focusTarget.focus({preventScroll:true});
  }
});

function atCounter() {
  if (sync() || !$('#ceremony').hidden || wish.open) return;
  // A conversation already opened at the counter can finish during a GPU reset.
  if (!priest.open || (sealView && !sealView.hidden) || ($('#result').hidden && !$('#talk').classList.contains('nearby'))) return;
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
    if (!(error instanceof SyntaxError)) return undefined;
  }
  return null;
}

function saveState() {
  seed ??= newSeed();
  const next = { ...seed, day, step:ticket };
  ticketPending = true;
  // A blocked read cannot establish whether another tab has moved on.
  if (!readBlocked) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      lastSaved = next;
      ticketPending = false;
    } catch { /* Retry only while the stored result is still the same. */ }
  }
  updateWarning();
}

function sameTicket(a, b) {
  return a?.day === b?.day && a?.step === b?.step &&
    a?.offset === b?.offset && a?.salt === b?.salt;
}

function syncTicket() {
  const saved = readState();
  readBlocked = saved === undefined;
  if (readBlocked) return null;
  if (ticketPending) {
    if (sameTicket(saved, lastSaved)) {
      saveState();
      return null; // Don't restore the stale result, even if this retry worked.
    }
    // A different result for today wins. Don't repopulate cleared storage.
    if (saved?.day !== day) return null;
    ticketPending = false;
  }
  lastSaved = saved;
  return saved;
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
    if (img.hasAttribute('src') && (!img.complete || img.naturalWidth)) continue;
    // Give failed images a fresh URL on the next draw, even in WebKit.
    img.src = img.dataset.src + (img.hasAttribute('src') ? '?retry=' + revision : '');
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
      showResult(first, true);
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
  updateWarning();
  $('#result').hidden = true;
  $('#visit').hidden = false;
  $('main').dataset.view = 'visit';
  $('.controls').hidden = false;
  $('#guide').textContent = '';
  walk?.setView(true);
}

function clearImage() {
  $('article').removeAttribute('data-luck');
  $('article').removeAttribute('data-bloom');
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

async function showResult(first=false, drawnHere=false) {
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
  updateWarning();
  const date = dateKey(day);
  const tied = ticket === TIED;
  const fortune = resultFor(dailyTicket(day, seed), tied);
  const { rank, title, message, flavor, item } = fortune;
  // Only a finished draw in this tab starts the lantern procession.
  walk?.afterDraw?.(drawnHere,rank==='大吉');
  clearImage();
  $('#visit').hidden = true;
  $('#result').hidden = false;
  updateStamps($('.result-nav') || $('#result'), first ? 'lotStamp' : null);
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
  // Reflow the same text beside the original, downloadable slip on short screens.
  const reading = $('#reading');
  if (reading) {
    reading.replaceChildren();
    for (const text of [rank + '「' + title + '」', message, flavor, item]) {
      const line = document.createElement('p');
      line.textContent = text;
      reading.append(line);
    }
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
    if (rank === '大吉') {
      $('article').dataset.luck = 'great';
      if (drawnHere && !reduced.matches) $('article').dataset.bloom = 'once';
    }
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
// Scheduled JST hour on 1 January. This controls the schedule text and
// its cutoff together. It never indicates that a deployment succeeded.
const vsHourJST = 21;
const newYear = Date.parse('2027-01-01T00:00:00+09:00');
const vsCutoff = newYear + vsHourJST * 3_600_000;
const endGreeting = Date.parse('2027-01-02T00:00:00+09:00');

function yearClock(now) {
  clearTimeout(seasonTick);
  const remaining = Math.ceil((newYear - now) / 1000);
  const greeting = now >= newYear && now < endGreeting;
  season.hidden = now >= endGreeting;
  document.documentElement.classList.toggle('festive', !season.hidden);
  season.classList.toggle('lastTen', remaining > 0 && remaining <= 10);
  season.classList.toggle('greeting', greeting);
  season.setAttribute('role', greeting ? 'note' : 'timer');
  if (season.hidden) {
    season.textContent = '';
    finishCheer();
    return;
  }
  if (greeting) {
    const announce = now < vsCutoff;
    const message = '新年明けましておめでとうございます';
    const schedule = announce ? `本日${vsHourJST}時に水煙VSリリース予定` : '';
    if (season.textContent !== message + schedule) {
      season.textContent = message;
      if (announce) {
        const line = document.createElement('span');
        line.textContent = schedule;
        season.append(line);
      }
    }
    if (now < newYear + 60000) celebrate('2027');
    else finishCheer();
    // sync() already covers JST midnight, focus, pageshow and tab visibility.
    if (announce && !document.hidden) {
      seasonTick = setTimeout(() => yearClock(Date.now()), vsCutoff - now);
    }
    return;
  }
  finishCheer();
  // A quiet minute reading until the final minute. Keep the JST deadline.
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor(remaining / 60) % 60;
  const duration = hours ? `${hours}時間${String(minutes).padStart(2, '0')}分` :
    minutes ? `${minutes}分` : `${String(remaining).padStart(2, '0')}秒`;
  const label = `年明けまで　${duration}`;
  if (season.textContent !== label) season.textContent = label;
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
  const previousWish = wished;
  if (changed) {
    $('#guestChat').close();
    ticketPending = wishPending = false;
    wished = false;
    ticket = 0;
    if ($('#visit').hidden) walk?.reset();
    else walk?.newDay();
    clearImage();
    $('#message').textContent = '日付が変わりました。今日も参拝できます。';
  }
  const saved = syncTicket();
  try {
    if (localStorage.getItem(wishKey) === String(day)) {
      wished = true;
      wishPending = false;
    } else if (wishPending) saveWish();
  } catch { /* Keep any local seal until the day changes. */ }
  updateWarning();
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
    const target = walk?.enabled ? $('#mapButton') : retry3d;
    if (target && !target.hidden) moveFocus(target);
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
  const target = walk?.enabled ? $('#mapButton') : retry3d;
  if (target && !target.hidden) moveFocus(target);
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
// Reload only on an explicit request. A lost GL context invalidates every GPU resource.
// During a Pages rollout an older HTML document may load the new modules.
let retry3d = $('#retry3d');
if (!retry3d) {
  retry3d = document.createElement('button');
  retry3d.type = 'button';
  retry3d.id = 'retry3d';
  retry3d.hidden = true;
  retry3d.textContent = '3Dを再試行';
  $('#visit header').after(retry3d);
}
const face=$('#portrait');
if (face) {
  const updateFace=()=>{ face.hidden=face.complete && !face.naturalWidth; };
  face.addEventListener('error',updateFace);
  face.addEventListener('load',updateFace);
  updateFace();
}
let starting=false, attempts=0, failed=false;
function offerRetry() {
  const reload=failed;
  failed=true;
  $('main').classList.remove('arriving');
  retry3d.hidden = false;
  if (reload) {
    retry3d.textContent = '再読み込みして3Dを試す';
    retry3d.onclick = () => location.reload();
  } else {
    retry3d.textContent = '3Dを再試行';
    retry3d.onclick = () => whenFree(startWalk);
  }
}
function walkedIn(restoreFocus) {
  failed=false;
  $('main').classList.remove('arriving');
  retry3d.hidden = true;
  if (restoreFocus && !$('#visit').hidden && !document.querySelector('dialog[open]')) $('#mapButton').focus({preventScroll:true});
}
document.addEventListener('shrine-retry', () => {
  offerRetry();
});
setupGuests(() => !$('#visit').hidden && !$('#visit').inert && !!walk?.enabled && !sync());
if (!sync()) visit();

function withinTime(task, ms) {
  let timeout;
  return Promise.race([task,new Promise((_,reject) => {
    timeout=setTimeout(() => reject(new Error('読み込みがタイムアウトしました')),ms);
  })]).finally(() => clearTimeout(timeout));
}

// Wait until an active prayer or dialog finishes before rebuilding 3D.
function whenFree(resume) {
  if (!$('#visit').inert && !document.querySelector('dialog[open]')) return resume();
  const observer=new MutationObserver(() => {
    if ($('#visit').inert || document.querySelector('dialog[open]')) return;
    observer.disconnect();
    resume();
  });
  observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['inert','open']});
}

async function startWalk() {
  if (starting || (walk?.enabled && walk?.ready)) return;
  if (!$('#goldStamp') || !$('.tour-actions')) {
    failed=true;
    offerRetry();
    return;
  }
  // Disabling the focused retry button can move focus to the document body.
  const restoreFocus=document.activeElement===retry3d;
  starting=retry3d.disabled=true;
  try {
    if (walk) {
      if (!walk.retry) { failed=true; offerRetry(); return; }
      if (walk.retry()) { walkedIn(restoreFocus); return; }
    } else {
      // Only the scene code is required. A damaged font or portrait must
      // never hold the entire visit on the loading illustration.
      const assets=Promise.allSettled([
        Promise.resolve().then(() => document.fonts.load('700 32px Shrine')),
        Promise.resolve().then(() => $('#portrait').decode())
      ]);
      const module=attempts++ ? import('./walk.js?retry='+attempts) : import('./walk.js');
      const [{openGrounds}]=await Promise.all([
        withinTime(module,10000), withinTime(assets,1400).catch(() => {})
      ]);
      if ($('#visit').inert || document.querySelector('dialog[open]')) {
        await new Promise(whenFree);
      }
      walk=openGrounds(reduced, () => wished, () => !!ticket, sound);
      if (walk) {
        walk.setView(!$('#visit').hidden);
        walkedIn(restoreFocus);
        return;
      }
    }
  } catch (error) {
    console.warn('3Dの準備ができませんでした。',error.message);
  } finally {
    starting=retry3d.disabled=false;
  }
  // A second failure can be a cached module or a permanently lost context.
  // Never reload without an explicit tap.
  offerRetry();
}

retry3d.onclick=()=>whenFree(startWalk);
document.addEventListener('shrine-restored',()=>whenFree(startWalk));
startWalk();
