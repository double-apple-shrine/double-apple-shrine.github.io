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
const smallTalk = [
  'りんごの雨、見たことあるか？',
  '雪の中だと、赤が映えるよな。',
  '俺は青りんごも好きだぞ。',
];
let chatIndex = 0;
function sayAdam(text) {
  const reminder = ticket ? '\n引き直すと前の札は消えるぞ。\n残すなら先に画像を保存してな。' : '';
  $('#line').textContent = text + reminder;
}
function greetAdam() {
  if (sync() || wish.open || priest.open || !$('#ceremony').hidden) return;
  preparePaper();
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
  sayAdam(smallTalk[chatIndex]);
  chatIndex = (chatIndex + 1) % smallTalk.length;
});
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
    $('#guide').textContent = '';
    const focusTarget=walk?.enabled ? ($('#advance').hidden ? $('#mapButton') : $('#advance')) : $('#wishButton');
    focusTarget.focus({preventScroll:true});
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
      showResult(first, true);
    }, reduced.matches ? 700 : 1650);
  }, 5000);
}

function visit() {
  $('#guestChat').close();
  $('#catChat')?.close();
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
  $('#warning').textContent = '保存できないため、今回の参拝のみ有効です。';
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
  $('#warning').textContent = 'このブラウザには結果を保存できません。ページを開いている間のみ有効です。';
  const date = dateKey(day);
  const tied = ticket === TIED;
  const fortune = resultFor(dailyTicket(day, seed), tied);
  const { rank, title, message, flavor, item } = fortune;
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
    moveFocus(walk?.enabled ? $('#mapButton') : $('#wishButton'));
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
  moveFocus(walk?.enabled ? $('#mapButton') : $('#wishButton'));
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
  $('#modeNote').after(retry3d);
}
const face=$('#portrait');
if (face) {
  const updateFace=()=>{ face.hidden=face.complete && !face.naturalWidth; };
  face.addEventListener('error',updateFace);
  face.addEventListener('load',updateFace);
  updateFace();
}
let starting=false, attempts=0, moduleFailed=false;
function simpleVisit(message) {
  preparePaper();
  $('main').classList.remove('arriving');
  $('#modeNote').textContent = message;
  $('#modeNote').hidden = retry3d.hidden = false;
}
function walkedIn() {
  $('main').classList.remove('arriving');
  $('#modeNote').hidden = retry3d.hidden = true;
  $('#modeNote').textContent = '';
}
document.addEventListener('shrine-fallback', () => {
  // Keep a prayer, a conversation or an active draw intact during a GPU reset.
  simpleVisit('3Dを中断しました。平面で続けられます。');
});
setupGuests(() => !$('#visit').hidden && !$('#visit').inert && !sync());
if (!sync()) visit();

function withinTime(task, ms) {
  let timeout;
  return Promise.race([task,new Promise((_,reject) => {
    timeout=setTimeout(() => reject(new Error('読み込みがタイムアウトしました')),ms);
  })]).finally(() => clearTimeout(timeout));
}

// Never switch modes mid-prayer or while using a flat-mode conversation.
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
  if (starting || walk?.enabled) return;
  if (!$('#catChat')) {
    simpleVisit('更新中です。平面で続けられます。');
    retry3d.onclick = () => location.reload();
    return;
  }
  starting=retry3d.disabled=true;
  try {
    if (walk) {
      if (!walk.retry) { location.reload(); return; }
      if (walk.retry()) { walkedIn(); return; }
    } else {
      // Only the scene code is required. A damaged font or portrait must
      // never hold the entire visit on the loading illustration.
      const assets=Promise.allSettled([
        Promise.resolve().then(() => document.fonts.load('700 32px Shrine')),
        Promise.resolve().then(() => $('#portrait').decode())
      ]);
      const module=attempts++ ? import('./walk.js?retry='+attempts) : import('./walk.js');
      const [{openGrounds}]=await Promise.all([
        withinTime(module,10000).catch(error => {
          // Some engines cache a failed nested module for this document.
          // Only a deliberate tap can reload; never interrupt a visit.
          if (moduleFailed) {
            retry3d.textContent='再読み込みして3Dを試す';
            retry3d.onclick=()=>location.reload();
          }
          moduleFailed=true;
          throw error;
        }), withinTime(assets,1400).catch(() => {})
      ]);
      // A flat-mode conversation may have opened during a network retry.
      if ($('#visit').inert || document.querySelector('dialog[open]')) {
        await new Promise(whenFree);
      }
      walk=openGrounds(reduced, () => wished, () => !!ticket, sound);
      if (walk) {
        walk.setView(!$('#visit').hidden);
        walkedIn();
        return;
      }
    }
  } catch (error) {
    console.warn('3Dの準備ができませんでした。',error.message);
  } finally {
    starting=retry3d.disabled=false;
  }
  simpleVisit('平面の境内で参拝できます。');
}

retry3d.onclick=()=>whenFree(startWalk);
document.addEventListener('shrine-restored',()=>whenFree(startWalk));
startWalk();
