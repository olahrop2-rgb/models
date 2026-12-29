// Проигрыватель модели Базиса: один на все проекты. Данные — ./model.json рядом со страницей проекта.
import * as THREE from 'three';

const APP_DATE = '2026-12-29 20:26';   // ставит опубликовать_проигрыватель.ps1 при отправке
const $ = id => document.getElementById(id);
// телефон/планшет: палец вместо мыши — свои жесты, компактные кнопки, структура снизу
const TOUCH = matchMedia('(pointer: coarse)').matches;
if (TOUCH) document.documentElement.classList.add('touch');
// ссылка открыта внутри Телеграма (его встроенный браузер дёргается) — переоткрыть в обычном браузере телефона:
// Андроид — Chrome через intent://, айфон — Safari через x-safari-https://. Одна попытка за вкладку (без петли);
// не вышло — остаёмся в Телеграме, всё работает как раньше. Страница с диска (file://) не трогается.
(() => {
  try {
    if (!/^https?:$/.test(location.protocol) || sessionStorage.getItem('tgOut')) return;
    const ua = navigator.userAgent || '';
    if (!(window.TelegramWebview || window.TelegramWebviewProxy || /Telegram/i.test(ua))) return;
    const rest = location.host + location.pathname + location.search + location.hash;
    let url = null;
    // в intent «#» — начало служебной части, хвост адреса после «#» туда не берём
    if (/android/i.test(ua)) url = 'intent://' + location.host + location.pathname + location.search + '#Intent;scheme=https;action=android.intent.action.VIEW;end';
    else if (/iphone|ipad|ipod/i.test(ua)) url = 'x-safari-' + location.protocol.replace(':', '') + '://' + rest;
    if (!url) return;
    sessionStorage.setItem('tgOut', '1');
    location.href = url;
  } catch (e) { /* остаёмся в Телеграме */ }
})();
// работа без интернета (23.11) — только ссылка из интернета: не файл с диска и не домашний сервер
if (location.protocol === 'https:' && 'serviceWorker' in navigator && window.caches) import('./offline.js').catch(() => {});
// страница не масштабируется и не уезжает — все касания забирает модель
(() => {
  let vp = document.querySelector('meta[name=viewport]');
  if (!vp) { vp = document.createElement('meta'); vp.name = 'viewport'; document.head.appendChild(vp); }
  vp.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
  // «добавить на главный экран»: у каждого проекта свой manifest.json (пишет выгрузка), иконка общая
  const add = (tag, attrs) => { const el = document.createElement(tag); for (const k in attrs) el.setAttribute(k, attrs[k]); document.head.appendChild(el); };
  // один файл-страница (window.__MODEL — модель внутри файла): соседних файлов нет, значок и manifest не нужны
  if (!window.__MODEL) {
    if (!document.querySelector('link[rel=manifest]')) add('link', { rel: 'manifest', href: 'manifest.json' });
    add('link', { rel: 'apple-touch-icon', href: '../_app/icon-192.png' });
  }
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'theme-color', content: '#2b2f36' });
})();

// ---------------- значки кнопок ----------------
// Кнопки — значками вместо слов (замечание 27.09: «компактнее»). Подпись: на компьютере — при наведении,
// на телефоне — подержать палец на кнопке. Виды — кубиком справа вверху (см. «кубик видов»).
const sv = b => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const CT = '12,3 20,7.5 12,12 4,7.5', CF = '4,7.5 12,12 12,21 4,16.5', CR = '12,12 20,7.5 20,16.5 12,21';
const ICON = {
  room: sv('<path d="M3 10l9-6 9 6v10H3z"/><path d="M3 15h18"/>'),
  led: sv('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.1 1.4 1.3 2.4h5c.2-1 .6-1.8 1.3-2.4A6 6 0 0 0 12 3z"/>'),
  // структура — как у веб-просмотра Базиса: точки со строками (замечание 29.09)
  tree: sv('<circle cx="4.5" cy="7" r="1.4" fill="currentColor"/><circle cx="4.5" cy="12" r="1.4" fill="currentColor"/><circle cx="4.5" cy="17" r="1.4" fill="currentColor"/><path d="M9 7h11M9 12h11M9 17h11"/>'),
  v3: sv(`<polygon points="${CT}" fill="currentColor" fill-opacity=".15"/><polygon points="${CF}" fill="currentColor" fill-opacity=".4"/><polygon points="${CR}" fill="currentColor" fill-opacity=".25"/>`),
  persp: sv('<path d="M2 20L8 5h8l6 15z"/><path d="M12 5v15M5 13h14"/>'),
  ortho: sv('<path d="M3 20V9h12v11zM3 9l5-5h12l-5 5M15 20l5-5V4"/>'),
  fit: sv('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><rect x="9" y="9" width="6" height="6"/>'),
  solid: sv('<rect x="4" y="4" width="16" height="16" rx="2" fill="currentColor" fill-opacity=".55"/>'),
  mono: sv('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.3h16M4 14.6h16" stroke-width="0"/><rect x="4" y="4" width="16" height="5.3" fill="currentColor" fill-opacity=".15" stroke="none"/><rect x="4" y="9.3" width="16" height="5.3" fill="currentColor" fill-opacity=".45" stroke="none"/><rect x="4" y="14.6" width="16" height="5.4" fill="currentColor" fill-opacity=".8" stroke="none"/>'),
  ghost: sv('<rect x="3" y="3" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".2"/><rect x="9" y="9" width="12" height="12" rx="2" fill="currentColor" fill-opacity=".2"/>'),
  wire: sv(`<polygon points="${CT}"/><polygon points="${CF}"/><polygon points="${CR}"/><path d="M4 7.5l8 4.5M12 3v9" stroke-dasharray="2 2"/>`),
  hw: sv('<circle cx="12" cy="12" r="7"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/>'),
  prof: sv('<path d="M5 4h14v3h-5v10h5v3H5v-3h5V7H5z"/>'),
  lines: sv('<path d="M3 18l6-6 4 4 8-9"/>'),
  ruler: sv('<rect x="2" y="8" width="20" height="8" rx="1"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>'),
  undo: sv('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
  dims: sv('<path d="M4 12h16M4 7v10M20 7v10M8 9.5L5 12l3 2.5M16 9.5l3 2.5-3 2.5"/>'),
  fac: sv('<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M15 12h1"/><path d="M3 21L21 3" stroke-width="2"/>'),
  eye: sv('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  faces: sv('<path d="M5 4v16M19 4v16M8 12h8M10.5 9.5L8 12l2.5 2.5M13.5 9.5L16 12l-2.5 2.5"/>'),
  edges: sv('<path d="M4 15L15 4M9 20L20 9"/><path d="M8.5 11.5l4 4" stroke-dasharray="1.5 1.5"/>'),
  trash: sv('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'),
  gab: sv('<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>'),
  easy: sv('<rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M7 12h10M7 12l2-2M7 12l2 2M17 12l-2-2M17 12l-2 2"/>'),
  points: sv('<circle cx="5" cy="12" r="2.2" fill="currentColor"/><circle cx="19" cy="12" r="2.2" fill="currentColor"/><path d="M8 12h8" stroke-dasharray="2 2"/>'),
  // мерить: точка и грань, между ними размер
  meas: sv('<circle cx="5.5" cy="12" r="2.2" fill="currentColor"/><path d="M9 12h8" stroke-dasharray="2 2"/><path d="M20 4v16" stroke-width="2.4"/>'),
  // до стін: угол комнаты (стена и пол) и полка с размерами до них
  wall: sv('<path d="M4 3v18h17" stroke-width="2.2"/><path d="M11 9h8"/><path d="M15 9v9.5M13.5 16.5l1.5 2 1.5-2" stroke-dasharray="0"/><path d="M11 6.5H6.5M8 5l-1.5 1.5L8 8"/>'),
  sheet: sv('<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8 17h8M8 17v-6M16 17v-6M8 11h8"/>'),
  // пошук деталі за номером: лупа з решіткою
  find: sv('<circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6M8 7.5l-.8 5M11.8 7.5l-.8 5M6.8 8.9h5.6M6.4 11.1h5.6"/>'),
  link: sv('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  flip: sv('<path d="M12 3v18" stroke-dasharray="2 2"/><path d="M9 6L3 18h6zM15 6l6 12h-6z"/>'),
  x: sv('<path d="M6 6l12 12M18 6L6 18"/>'),
  // картка на телефоні: сховати, тільки це, додати
  hide: sv('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><path d="M4 20L20 4" stroke-width="2.2"/>'),
  only: sv('<rect x="8" y="8" width="8" height="8" rx="1" fill="currentColor"/><path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4"/>'),
  plus: sv('<path d="M12 5v14M5 12h14" stroke-width="2.2"/>'),
  // нотатки конструктора: листок с загнутым углом и строками
  note: sv('<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8 11h8M8 14.5h8M8 18h5"/>'),
  // перевірка відкривання: дверцята з дугою ходу і знаком оклику
  hod: sv('<path d="M4 3v18M4 3l8 3v15l-8 0"/><path d="M14 5a12 12 0 0 1 6 9" stroke-dasharray="2 2"/><path d="M19 17v1.5M19 21v.2"/>'),
  zv: sv('<path d="M4 4h16v12H10l-5 4v-4H4z"/><path d="M12 7v4M12 13.2v.2"/>'),
  prev: sv('<path d="M15 5l-7 7 7 7"/>'),
  next: sv('<path d="M9 5l7 7-7 7"/>'),
  list: sv('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/>'),
  full: sv('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  unfull: sv('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'),
};
// кнопка строки → значок и подпись
// Строка кнопок — короткая (решение 28–29.09): виды ушли в кубик, способы показа и камеры — окошком
// рядом со своей кнопкой (как способы у рулетки), структура — язычком у левого края.
// Надписи кнопок, подсказок к ним и окошек — українською (просьба Богдана, 29.09): страницу смотрят заказчики.
const BTN_ICON = {
  bShowAll: ['eye', 'показати все'],
  bMode: ['solid', 'вигляд: суцільно / напівпрозоро / лінії'],
  bCam: ['persp', 'камера: перспектива / без перспективи / вписати'],
  bFac: ['fac', 'сховати фасади / показати фасади'],
  bLed: ['led', 'підсвітка: вечірнє світло'],
  bRoom: ['room', 'кімната: підлога і стіни'],
  bRuler: ['ruler', 'рулетка'], bUndo: ['undo', 'скасувати точку (Esc, права кнопка)'],
  bDims: ['dims', 'розміри: коротко — сховати/показати, довго — видалити всі'],
  bDraw: ['sheet', 'креслення: кадри для звіту'],
  bZv: ['zv', 'зауваження до деталей'],
  bFind: ['find', 'знайти деталь: номер, розмір, матеріал'],
};
// Фурнитура, профили, линии — служебное, заказчику не показываем. Видно, когда проигрыватель открыт
// у Алексея на компьютере (местный адрес) или в режиме сборки (хвост ссылки #сборка).
const SERVICE = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) || decodeURIComponent(location.hash).includes('сборка');

// ---------------- разметка ----------------
document.body.insertAdjacentHTML('beforeend', `
<div id="load">завантаження моделі…</div>
<div id="tree" class="hidden">
  <div class="head">
    <div class="minfo" id="minfo"></div>
    <div class="row top"><input type="search" id="q" placeholder="пошук за назвою"></div>
    <div class="row">
      <button id="tOnly" title="Сховати все, крім виділеного">тільки це</button>
      <button id="tHide" title="Сховати виділене (Delete)">сховати</button>
      <button id="tAll">показати все</button>
      <button id="tFit" title="Наблизити до виділеного">до виділеного</button>
    </div>
  </div>
  <div class="body" id="tbody"></div>
</div>
<div id="ttab" title="Структура: натиснути — відкрити/закрити, потягнути — ширина"></div>
<div id="vcube"><svg id="vaxes" viewBox="-50 -50 100 100"></svg><div class="cb"></div></div>
<div id="pop"></div>
<div id="tools"></div><div id="toast"></div>
<div id="card"></div>
<div id="rlabel"></div><div id="snapmk"></div>
<div id="stamp"></div>
<canvas id="loupe" width="240" height="240"></canvas>
<div id="hint"><b>Як дивитися</b>
  <p>☝ один палець — обертати</p><p>✌ два пальці — наблизити й зсунути</p>
  <p>👆 торкнутися дверцят або шухляди — відкрити / закрити</p><p>✋ потримати палець на деталі — що це за деталь</p>
  <p>💬 бачите помилку — потримайте палець на деталі й натисніть «зауваження» (помаранчева кнопка): скажіть голосом або напишіть</p>
  <p>📏 рулетка: торкніться грані, потім паралельної їй — розмір між ними; потримайте палець — лупа</p>
  <p>📱 iPhone: «Поділитися» → «На екран „Додому“» — модель відкриватиметься на весь екран, без рядка браузера</p>
  <small>торкніться, щоб закрити</small></div>
<div id="nfind"><div class="nfr"><input id="nq" type="search" inputmode="numeric" autocomplete="off" placeholder="номер деталі, напр. 225"><button id="nx" class="ic"></button></div>
  <div class="nfr nsz"><input id="na" type="text" inputmode="decimal" autocomplete="off" placeholder="ширина"><i>×</i><input id="nb" type="text" inputmode="decimal" autocomplete="off" placeholder="висота"><i>×</i><input id="nt" type="text" inputmode="decimal" autocomplete="off" placeholder="товщ."></div>
  <div class="nfr nsz"><select id="nm"></select></div><div id="nres"></div></div>
<div id="nnote"><div class="nnh"><button id="nnPrev" class="ic"></button><span id="nnK"></span><button id="nnNext" class="ic"></button><button id="nnList" class="ic"></button><button id="nnX" class="ic"></button></div><div id="nnCur"></div><div id="nnAll"></div></div><div id="nmarks"></div>
<div id="zv"><div class="zvh"><b id="zvT"></b><button id="zvX" class="ic"></button></div><div id="zvOld"></div><div class="zvr"><button id="zvMic"></button><button id="zvEar"></button></div><textarea id="zvTxt" rows="3" maxlength="4000" placeholder="або напишіть текстом"></textarea><input id="zvWho" maxlength="80" autocomplete="name" placeholder="хто ви (ім’я)"><button id="zvOk">зберегти</button><small>зауваження побачить лише конструктор</small></div>
<div id="hnote"><div class="nnh"><button id="hnPrev" class="ic"></button><span id="hnK"></span><button id="hnNext" class="ic"></button><button id="hnList" class="ic"></button><button id="hnX" class="ic"></button></div><div id="hnCur"></div><div id="hnAll"></div></div>
<div id="pdw"><canvas id="pdc"></canvas><div class="pdh"><div class="pdn"><b></b><small></small></div><button id="pdFlip" class="ic"></button><button id="pdClr" class="ic"></button><button id="pdX" class="ic"></button></div><div class="pdt"></div></div>
<div id="bar">
  <button id="bShowAll" style="display:none">показати все</button>
  <button id="bMode">вигляд</button><button id="bCam">камера</button><button id="bFac" style="display:none">фасади</button>
  <button id="bRuler">рулетка</button><button id="bUndo" style="display:none" title="Прибрати поставлену першу точку (Esc, права кнопка)">скасувати точку</button><button id="bDims" style="display:none" title="Коротко — сховати/показати, довго — видалити всі">розміри</button>
  <button id="bZv" style="display:none">зауваження</button>
  <button id="bFind">пошук</button>
  <button id="bRoom" style="display:none">кімната</button><button id="bLed" style="display:none">світло</button><input id="ledK" type="range" min="10" max="100" value="60" style="display:none;width:110px" title="яскравість підсвітки">
  <button id="bDraw" style="display:none">креслення</button>
  <span id="st"></span>
</div>
<div id="sheet"><span></span></div>
<svg id="dsvg"></svg>
<div id="dpanel"></div>
<div id="drib"></div><div id="dstrip"></div><div id="dctx"></div><div id="dfly"></div><div id="dstat"></div><div id="dtip"></div>`);
$('stamp').textContent = 'програвач від ' + APP_DATE;

// ---------------- сцена ----------------
const scene = new THREE.Scene();
const root = new THREE.Group(); scene.add(root);
const amb = new THREE.AmbientLight(0xffffff, 1.9); scene.add(amb);
const LED = { on: false, strips: [], lights: [], spots: [], k: 0.6, ready: false };   // подсветка LED-лент (см. ниже)
const d1 = new THREE.DirectionalLight(0xffffff, 1.5); d1.position.set(1, 2, 1.2); scene.add(d1);
const d2 = new THREE.DirectionalLight(0xffffff, 0.6); d2.position.set(-1, -0.6, -1); scene.add(d2);

const rend = new THREE.WebGLRenderer({ antialias: true, alpha: true });
rend.setPixelRatio(Math.min(devicePixelRatio || 1, 2));   // выше двойки — только нагрев телефона
rend.setSize(innerWidth, innerHeight);
document.body.prepend(rend.domElement);

const persp = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 1, 1e6);
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -1e6, 1e6);
let cam = persp;

// перерисовка только когда что-то изменилось
let dirty = true;
const need = () => { dirty = true; };

// ---------------- данные ----------------
// Рёбра деталей: видимые — тёмные (контрастнее прежнего серого, замечание 29.09); в режиме «линии» ещё и
// скрытые за деталями — светлые, как у Базиса: сразу видно, что спереди, а что сзади.
const EDGE = new THREE.LineBasicMaterial({ color: 0x0c0e11, transparent: true, opacity: 0.92 });
// невидимые рисуются раньше видимых (renderOrder −1): задняя линия, легшая на экране ровно под передней, не закрывает её
// серым (Алексей 11.11: живой вид спереди стола и кашпо был почти весь серым)
const EDGE_HID = new THREE.LineBasicMaterial({ color: 0x9aa4ae, transparent: true, opacity: 0.45, depthWrite: false, depthFunc: THREE.GreaterDepth });
let M;                 // модель
const parts = [];      // деталь/единица фурнитуры: {g, meshes, edges, h, n, mat, isF, hidden, i}
const nodes = {};      // узел структуры: {id, name, kids[], parts[], parent, hidden, count}
const rootKids = [], rootParts = [];
const animNode = {};   // подвижный узел: id → {a, ang, d, c, t}
const moving = [];     // детали, у которых есть подвижные предки
const picks = [];
const hidEdges = [];   // копии рёбер для режима «линии»: рисуются только там, где их закрывает деталь
const markObjs = [];   // значки крепежа на пласти (выгрузка метит их материал mk): в 3D видны, в кресленні спрятаны
let clipPl = null;     // разрез вида в кресленні: плоскость, всё по отрицательную сторону отсечено (см. «разрез вида»)
const cutAway = p => !!clipPl && drawOn && clipPl.distanceToPoint(p) < -0.01;
const box = new THREE.Box3();
let rad = 1000, showF = true, showB = true, showL = true;
let drawOn = false;    // вкладка «креслення» (см. ниже)
const KIND = { p: 'панель', f: 'фурнітура', b: 'профіль', m: '3D-об’єкт', l: 'лінія' };
const NTYPE = { TFurnBlock: 'блок', TFurnAsm: 'збірка', TDraftBlock: 'напівфабрикат', layer: 'шар' };

function colorOf(c) { return (c[0] << 16) | (c[1] << 8) | c[2]; }

// модель первой версии (цвет прямо в куске) — привести к общему виду
function upgradeV1() {
  if (M.v >= 2) return;
  const mats = [], idx = {};
  const mi = c => { const k = c.join(','); if (idx[k] === undefined) { idx[k] = mats.length; mats.push({ c, t: -1, sx: 1000, sy: 1000, a: 0, tr: 0 }); } return idx[k]; };
  M.shapes = M.shapes.map(sh => sh.map(sd => ({ m: mi(sd.c), v: sd.v })));
  for (const od of M.objs) { if (od.p) od.p = od.p.map(pd => ({ m: mi(pd.c), v: pd.v })); od.k = od.f !== undefined ? 'f' : 'p'; }
  M.mats = mats; M.tex = []; M.anim = {};
}

// материалы: картинки грузятся один раз, у каждой детали своя копия материала (для подсветки выделения)
const texCache = {};
function texture(ti, mt) {
  const name = M.tex[ti];
  if (!texCache[name]) {
    const tx = new THREE.TextureLoader().load((window.__TEX && window.__TEX[name]) || '../_tex/' + name, need);
    tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    // Базис отдаёт координаты картинки сверху вниз (у OBJ-моделей v от 0 до −1) — картинку не переворачивать,
    // иначе развёртка-«выкройка» ложится вверх ногами (розетка Lumine GALAXY, St5, 04.11); на досках разницы не видно
    tx.flipY = false;
    // uvs=1: выгрузка уже перевела координаты в доли картинки (с учётом шага и фурнитуры в долях)
    if (!M.uvs) tx.repeat.set(1 / (mt.sx || 1000), 1 / (mt.sy || 1000));
    // «угол» из карточки не применяем: у кромок он 90, а картинка у Базиса и так лежит вдоль (прогон 26.09)
    texCache[name] = tx;
  }
  return texCache[name];
}
const matProto = [];
function materialFor(mi) {
  if (!matProto[mi]) {
    const mt = M.mats[mi] || { c: [160, 160, 160], t: -1 };
    const opt = { color: colorOf(mt.c), side: THREE.DoubleSide };
    if (mt.t >= 0) opt.map = texture(mt.t, mt);
    if (mt.tr > 0 && mt.tr < 1) { opt.transparent = true; opt.opacity = Math.max(0.15, 1 - mt.tr); opt.depthWrite = false; }
    matProto[mi] = new THREE.MeshLambertMaterial(opt);
  }
  const m = matProto[mi].clone(); m.userData.base = matProto[mi];
  return m;
}
function geom(pd) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pd.v, 3));
  if (pd.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(pd.u, 2));
  if (pd.n) g.setAttribute('normal', new THREE.Float32BufferAttribute(pd.n, 3)); else g.computeVertexNormals();
  return g;
}

// ---------------- кромка с толщиной (06.11, только компьютер) ----------------
// В Базисе кромка — плёнка нулевой толщины по контуру. Здесь она тело: контур — наружная сторона кромки (Базис рисует торец
// по внешнему краю, diag_27), габарит не меняется, плита короче на толщину кромки. Радиус: до 0,7 мм — прямой угол, до 1,5 — 0,5,
// толще — 2 (решение Алексея). Телефон и выгрузки без толщины (нет od.nz) — как было. Стык плиты и кромки линией не обводится.
const krRadius = t => t < 0.7 ? 0 : t < 1.5 ? 0.5 : 2;
const KR = { segs: 0, parts: 0 };
function krMinus(poly, Q) {   // выпуклый Q против часовой: куски многоугольника снаружи Q (u, v и высота — по интерполяции)
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const q of Q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  if (poly.every(p => p.a <= x0) || poly.every(p => p.a >= x1) || poly.every(p => p.b <= y0) || poly.every(p => p.b >= y1)) return [poly];
  const out = []; let cur = poly;
  for (let e = 0; e < Q.length && cur.length >= 3; e++) {
    const E = Q[e], F = Q[(e + 1) % Q.length], ex = F[0] - E[0], ey = F[1] - E[1], ins = [], ous = [];
    const sd = p => ex * (p.b - E[1]) - ey * (p.a - E[0]);
    for (let i = 0; i < cur.length; i++) {
      const A = cur[i], B = cur[(i + 1) % cur.length], sa = sd(A), sb = sd(B);
      if (sa >= 0) ins.push(A); if (sa <= 0) ous.push(A);
      if ((sa > 0 && sb < 0) || (sa < 0 && sb > 0)) {
        const t = sa / (sa - sb), X = {}; for (const k of ['a', 'b', 'h', 'u', 'v']) X[k] = A[k] + (B[k] - A[k]) * t;
        ins.push(X); ous.push(X);
      }
    }
    if (ous.length >= 3) out.push(ous);
    cur = ins;
  }
  return out;
}
function kromkaBuild(od) {
  if (TOUCH || !od.nz || !od.p || !od.p.some(pd => pd.bt)) return;
  const N = od.nz, nl = Math.hypot(N[0], N[1], N[2]); if (!(nl > 0.5)) return;
  const nz = N.map(x => x / nl), seed = Math.abs(nz[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], sd = seed[0] * nz[0] + seed[1] * nz[1] + seed[2] * nz[2];
  const ux0 = [seed[0] - sd * nz[0], seed[1] - sd * nz[1], seed[2] - sd * nz[2]], ul = Math.hypot(...ux0), ux = ux0.map(x => x / ul);
  const vx = [nz[1] * ux[2] - nz[2] * ux[1], nz[2] * ux[0] - nz[0] * ux[2], nz[0] * ux[1] - nz[1] * ux[0]];
  const to2 = (v, i) => ({ a: v[i] * ux[0] + v[i + 1] * ux[1] + v[i + 2] * ux[2], b: v[i] * vx[0] + v[i + 1] * vx[1] + v[i + 2] * vx[2], h: v[i] * nz[0] + v[i + 1] * nz[1] + v[i + 2] * nz[2] });
  const to3 = (a, b, h) => [a * ux[0] + b * vx[0] + h * nz[0], a * ux[1] + b * vx[1] + h * nz[1], a * ux[2] + b * vx[2] + h * nz[2]];
  const near = (p, q, tl) => Math.hypot(p.a - q.a, p.b - q.b) < tl;
  // отрезки контура под кромкой — из её граней: у каждой две вершины над одной точкой контура, третья над другой
  const segs = [], rest = new Map();
  for (const pd of od.p) {
    if (!pd.bt) continue;
    const left = []; rest.set(pd, left);
    for (let i = 0; i + 8 < pd.v.length; i += 9) {
      const P = [0, 1, 2].map(k => { const q = to2(pd.v, i + k * 3); q.u = pd.u[(i / 3 + k) * 2]; q.v = pd.u[(i / 3 + k) * 2 + 1]; return q; });
      const gr = []; for (const q of P) { const g = gr.find(x => near(x[0], q, 0.15)); if (g) g.push(q); else gr.push([q]); }
      if (gr.length !== 2) { left.push(i); continue; }
      const A = gr[0][0], B = gr[1][0];
      let s = segs.find(x => x.pd === pd && ((near(x.a, A, 0.15) && near(x.b, B, 0.15)) || (near(x.a, B, 0.15) && near(x.b, A, 0.15))));
      if (!s) { s = { pd, t: pd.bt, a: A, b: B, pa: [], pb: [], idx: [] }; segs.push(s); }
      for (const q of P) (near(q, s.a, 0.15) ? s.pa : s.pb).push(q);
      s.idx.push(i);
    }
  }
  // кромка с пазом приходит рваной: треугольники с вершинами посреди стороны не собирались в отрезок и торчали на углу клинышком
  // (21.12, фальш-панель ресепшена 002_5). Куски одной прямой, вместе закрывающие её целиком, — один отрезок; с дыркой — как были.
  for (const [pd, left] of rest) {
    const T3 = i => [0, 1, 2].map(k => { const q = to2(pd.v, i + k * 3); q.u = pd.u[(i / 3 + k) * 2]; q.v = pd.u[(i / 3 + k) * 2 + 1]; return q; });
    for (const i0 of left.slice()) {
      if (!left.includes(i0)) continue;
      const P0 = T3(i0); let A = P0[0], B = P0[1]; for (const [x, y] of [[P0[0], P0[2]], [P0[1], P0[2]]]) if (Math.hypot(x.a - y.a, x.b - y.b) > Math.hypot(A.a - B.a, A.b - B.b)) { A = x; B = y; }
      const L0 = Math.hypot(A.a - B.a, A.b - B.b); if (L0 < 1) continue;
      const ex = (B.a - A.a) / L0, ey = (B.b - A.b) / L0, on = q => Math.abs((q.a - A.a) * ey - (q.b - A.b) * ex) < 0.06, at = q => (q.a - A.a) * ex + (q.b - A.b) * ey;
      const own = left.filter(i => T3(i).every(on)), sg = segs.filter(s => s.pd === pd && s.pa.concat(s.pb).every(on)), ids = own.concat(...sg.map(s => s.idx)), pts = ids.flatMap(T3);
      if (!own.includes(i0)) continue;
      const x0 = Math.min(...pts.map(at)), x1 = Math.max(...pts.map(at)), lo = Math.min(...pts.map(q => q.h)), hi = Math.max(...pts.map(q => q.h));
      const flatA = P => { const g = P.map(p => [at(p), p.h]); return Math.abs((g[1][0] - g[0][0]) * (g[2][1] - g[0][1]) - (g[2][0] - g[0][0]) * (g[1][1] - g[0][1])) / 2; };
      if (Math.abs(ids.reduce((m, i) => m + flatA(T3(i)), 0) / ((x1 - x0) * (hi - lo)) - 1) > 0.001) continue;
      const cn = (x, h) => pts.find(q => Math.abs(at(q) - x) < 0.06 && Math.abs(q.h - h) < 0.06), c = [cn(x0, lo), cn(x0, hi), cn(x1, lo), cn(x1, hi)];
      if (c.some(q => !q)) continue;
      for (const s of sg) segs.splice(segs.indexOf(s), 1);
      for (const i of own) left.splice(left.indexOf(i), 1);
      segs.push({ pd, t: pd.bt, a: c[0], b: c[2], pa: [c[0], c[1]], pb: [c[2], c[3]], idx: ids }); KR.glued = (KR.glued || 0) + 1;
    }
  }
  // паз перерезает край детали (дуга выреза в крышке над пазом под ДВП, 021_3): кусок кромки приходит ступенькой, в отрезок целиком
  // не собирался и обводился чёрным по всем обрывкам. Кусок одной прямой делится по длине на участки постоянной высоты; каждый
  // участок — отрезок. Участок не прямоугольный (паз посреди торца, косой край) — весь кусок остаётся как был
  for (const s of segs.slice()) {                                          // «отрезки» из одного треугольника — тоже обрывки
    const sp = P => [Math.min(...P.map(q => q.h)), Math.max(...P.map(q => q.h))];
    if (s.pa.length && s.pb.length) { const a = sp(s.pa), b = sp(s.pb); if (a[1] - a[0] > 1 && Math.abs(a[0] - b[0]) < 0.3 && Math.abs(a[1] - b[1]) < 0.3) continue; }   // целый прямоугольник
    segs.splice(segs.indexOf(s), 1); for (const i of s.idx) if (!rest.get(s.pd).includes(i)) rest.get(s.pd).push(i);
  }
  for (const [pd, left] of rest) {
    const T3 = i => [0, 1, 2].map(k => { const q = to2(pd.v, i + k * 3); q.u = pd.u[(i / 3 + k) * 2]; q.v = pd.u[(i / 3 + k) * 2 + 1]; return q; });
    for (const i0 of left.slice()) {
      if (!left.includes(i0)) continue;
      const P0 = T3(i0); let A = P0[0], B = P0[1]; for (const [x, y] of [[P0[0], P0[2]], [P0[1], P0[2]]]) if (Math.hypot(x.a - y.a, x.b - y.b) > Math.hypot(A.a - B.a, A.b - B.b)) { A = x; B = y; }
      const L0 = Math.hypot(A.a - B.a, A.b - B.b); if (L0 < 0.3) continue;
      // куски одной прямой, соединённые друг с другом; прямая — по самому длинному из них (у коротких направление сбито округлением до 0,1)
      let ln = { A, B, L: L0 }, ids = [i0];
      const onL = q => { const ex = (ln.B.a - ln.A.a) / ln.L, ey = (ln.B.b - ln.A.b) / ln.L; return Math.abs((q.a - ln.A.a) * ey - (q.b - ln.A.b) * ex) < 0.12; };
      for (let grow = true; grow;) {
        grow = false;
        for (const i of left) {
          if (ids.includes(i)) continue; const P = T3(i); if (!P.every(onL)) continue;
          if (!ids.some(j => T3(j).filter(q => P.some(p => near(p, q, 0.06) && Math.abs(p.h - q.h) < 0.06)).length >= 1)) continue;
          ids.push(i); grow = true;
          for (const [x, y] of [[P[0], P[1]], [P[0], P[2]], [P[1], P[2]]]) { const l = Math.hypot(x.a - y.a, x.b - y.b); if (l > ln.L + 0.01) { const was = ln; ln = { A: x, B: y, L: l }; if (!ids.every(j => T3(j).every(onL))) ln = was; } }
        }
      }
      const ex = (ln.B.a - ln.A.a) / ln.L, ey = (ln.B.b - ln.A.b) / ln.L, at = q => (q.a - ln.A.a) * ex + (q.b - ln.A.b) * ey;
      const tri = ids.map(i => T3(i).map(q => Object.assign(q, { x: at(q) }))), xs = [];
      for (const x of tri.flat().map(q => q.x).sort((p, q) => p - q)) if (!xs.length || x - xs[xs.length - 1] > 0.12) xs.push(x);
      // высоты, закрытые кусками на разрезе x; null — с просветом
      const cover = x => {
        const I = [];
        for (const P of tri) {
          const hs = []; for (let k = 0; k < 3; k++) { const p = P[k], q = P[(k + 1) % 3]; if ((p.x - x) * (q.x - x) < 0) hs.push(p.h + (q.h - p.h) * (x - p.x) / (q.x - p.x)); }
          if (hs.length === 2) I.push([Math.min(...hs), Math.max(...hs)]);
        }
        if (!I.length) return null; I.sort((p, q) => p[0] - q[0]); const R = [I[0][0], I[0][1]];
        for (const w of I) { if (w[0] > R[1] + 0.3) return null; R[1] = Math.max(R[1], w[1]); }
        return R;
      };
      const run = []; let ok = xs.length > 1;
      for (let k = 0; ok && k + 1 < xs.length; k++) {
        const w = xs[k + 1] - xs[k], C = [0.2, 0.5, 0.8].map(t => cover(xs[k] + w * t));
        if (C.some(c => !c || c[1] - c[0] < 1.05 || Math.abs(c[0] - C[1][0]) > 0.3 || Math.abs(c[1] - C[1][1]) > 0.3)) { ok = false; break; }
        const hN = h => tri.flat().reduce((m, q) => Math.abs(q.h - h) < Math.abs(m - h) ? q.h : m, 1e9), lo = hN(C[1][0]), hi = hN(C[1][1]), e = run[run.length - 1];
        if (e && Math.abs(e.lo - lo) < 0.06 && Math.abs(e.hi - hi) < 0.06) e.x1 = xs[k + 1]; else run.push({ x0: xs[k], x1: xs[k + 1], lo, hi });
      }
      if (!ok) continue;
      // координаты картинки в углу участка — по куску, который ближе всех к этой точке
      const cn = (x, h) => {
        let best = null;
        for (const P of tri) {
          const [p, q, w] = P, D = (q.x - p.x) * (w.h - p.h) - (w.x - p.x) * (q.h - p.h); if (Math.abs(D) < 0.01) continue;
          const b = ((x - p.x) * (w.h - p.h) - (w.x - p.x) * (h - p.h)) / D, c = ((q.x - p.x) * (h - p.h) - (x - p.x) * (q.h - p.h)) / D, m = Math.min(b, c, 1 - b - c);
          if (!best || m > best.m) best = { m, u: p.u + (q.u - p.u) * b + (w.u - p.u) * c, v: p.v + (q.v - p.v) * b + (w.v - p.v) * c };
        }
        const same = tri.flat().filter(q => Math.abs(q.x - x) < 0.13), o = same[0] || { a: ln.A.a + ex * x, b: ln.A.b + ey * x };
        return best && { a: o.a, b: o.b, h, u: best.u, v: best.v };
      };
      const add = run.map(e => { const c = [cn(e.x0, e.lo), cn(e.x0, e.hi), cn(e.x1, e.lo), cn(e.x1, e.hi)]; return c.some(q => !q) ? null : { pd, t: pd.bt, a: c[0], b: c[2], pa: [c[0], c[1]], pb: [c[2], c[3]], idx: ids, grp: ids, Lw: xs[xs.length - 1] - xs[0] }; });
      if (add.some(s => !s)) continue;
      for (const s of add) { s.ga = add[0].a; s.gb = add[add.length - 1].b; }   // концы всего куска: край пласти под ним — одной линией
      for (const i of ids) left.splice(left.indexOf(i), 1);
      segs.push(...add); KR.steps = (KR.steps || 0) + 1;
    }
  }
  // пласти детали — для того, чтобы понять, с какой стороны отрезка материал, и обрезать плиту
  const flat = [];
  for (const pd of od.p) {
    if (pd.bt) continue;
    for (let i = 0; i + 8 < pd.v.length; i += 9) {
      const P = [0, 1, 2].map(k => to2(pd.v, i + k * 3));
      if (Math.abs(P[0].h - P[1].h) < 0.05 && Math.abs(P[0].h - P[2].h) < 0.05) flat.push(P);
    }
  }
  const inTri = (T, a, b) => { let n = false, p = false; for (let k = 0; k < 3; k++) { const A = T[k], B = T[(k + 1) % 3], c = (B.a - A.a) * (b - A.b) - (B.b - A.b) * (a - A.a); if (c < -1e-6) n = true; if (c > 1e-6) p = true; } return !(n && p); };
  const good = [];
  for (const s of segs) {
    const hs = s.pa.concat(s.pb).map(q => q.h), lo = Math.min(...hs), hi = Math.max(...hs), H = hi - lo, ends = q => { const a = q.reduce((m, x) => x.h < m.h ? x : m), b = q.reduce((m, x) => x.h > m.h ? x : m); return b.h - a.h > 1 ? [a, b] : null; };
    const ea = ends(s.pa), eb = ends(s.pb); if (!ea || !eb) continue;
    const dx = s.b.a - s.a.a, dy = s.b.b - s.a.b, L = Math.hypot(dx, dy); if (L < 0.01) continue;
    const px = -dy / L, py = dx / L, ma = (s.a.a + s.b.a) / 2, mb = (s.a.b + s.b.b) / 2, on = (a, b) => flat.some(T => (Math.abs(T[0].h - lo) < 0.2 || Math.abs(T[0].h - hi) < 0.2) && inTri(T, a, b));
    const d = Math.min(1, H / 4), plus = on(ma + px * d, mb + py * d), minus = on(ma - px * d, mb - py * d);
    if (plus === minus) continue;
    Object.assign(s, { L, lo, hi, H, ea, eb, nx: plus ? px : -px, ny: plus ? py : -py });
    good.push(s);
  }
  // кусок, поделённый на участки, собирается весь или остаётся как был
  for (const s of segs) if (s.grp && !good.includes(s)) for (const x of segs) if (x.grp === s.grp && good.includes(x)) good.splice(good.indexOf(x), 1);
  if (!good.length) return;
  // угол как в жизни (Алексей 21.12): первой катается тонкая кромка, толстая идёт последней и накрывает торец тонкой; при одной
  // толщине короткая сторона первой, длинная поверх (06.11) — её торец виден с короткой стороны, с тем же радиусом. Плавный переход (дуга контура) и внутренний угол — стык по биссектрисе.
  // Конец отрезка: точка на глубине d = E + (cx, cy) + d·(mx, my); (dx, dy) — от угла вдоль отрезка
  const endOf = (s, E, dx, dy) => {
    const o = good.find(x => x !== s && x.pd === s.pd && (near(x.a, E, 0.2) || near(x.b, E, 0.2))) || good.find(x => x !== s && (near(x.a, E, 0.2) || near(x.b, E, 0.2)));
    const R = { mx: s.nx, my: s.ny, cx: 0, cy: 0, cap: false, wall: false, dx, dy };
    if (!o) { R.none = true; return R; }
    const c = s.nx * o.nx + s.ny * o.ny, q = dx * o.nx + dy * o.ny;
    if (Math.abs(c) >= 0.9 || q <= 0.05) { if (c > -0.5) { R.mx = (s.nx + o.nx) / (1 + c); R.my = (s.ny + o.ny) / (1 + c); } if (c >= 0.9) R.flow = o; return R; }
    const sL = s.Lw || s.L, oL = o.Lw || o.L, dt = s.t - o.t, win = Math.abs(dt) > 0.01 ? dt > 0 : sL > oL + 0.01 || (Math.abs(sL - oL) <= 0.01 && good.indexOf(s) < good.indexOf(o));
    R.or = o.r;
    R.mx = s.nx - dx * c / q; R.my = s.ny - dy * c / q;
    if (win) R.cap = true; else { R.cx = dx * o.t / q; R.cy = dy * o.t / q; R.wall = s.r > o.r + 0.01; }
    R.seam = o.pd !== s.pd;
    return R;
  };
  for (const s of good) s.r = Math.min(krRadius(s.t), s.t, s.H / 2);
  const skip = [], skipF = [], trim = [], faces = [], caps = [], outK = new Map();   // caps — торцы толстых кромок: в их толщине чужой кромки нет
  for (const pd of od.p) if (pd.bt) outK.set(pd, { v: [], u: [], n: [], xl: [] });
  for (const s of good) {
    const dl = Math.hypot(s.b.a - s.a.a, s.b.b - s.a.b), dx0 = (s.b.a - s.a.a) / dl, dy0 = (s.b.b - s.a.b) / dl;
    const ma = endOf(s, s.a, dx0, dy0), mb = endOf(s, s.b, -dx0, -dy0), r = s.r, T = s.t, O = outK.get(s.pd), { lo, hi, H } = s;
    // раунд: длинная кромка кончается за радиус до угла, дальше — скругление вертикального края и шар на углу
    // caps — где резать чужие несобранные куски: торец толстой (вся толщина) или, если сосед не собрался вовсе, её скругление (r)
    for (const [m, A] of [[ma, s.a], [mb, s.b]]) {
      if (!(m.cap || (m.none && r > 0)) || Math.abs(m.mx * m.dx + m.my * m.dy) > 0.02) continue;
      caps.push({ A, dx: m.dx, dy: m.dy, nx: s.nx, ny: s.ny, T, r: m.none ? r : 0, lo, hi });
      if (r > 0) for (const h of [lo, hi]) { const S = [to3(A.a, A.b, h), to3(A.a + s.nx * (m.none ? r : T), A.b + s.ny * (m.none ? r : T), h)]; skipF.push(S); trim.push(S); }
    }
    // плавный переход на кромку другой высоты (край паза): черта — только на самой ступеньке, а не во всю высоту
    for (const [m, A] of [[ma, s.a], [mb, s.b]]) {
      const o = m.flow; if (!o || (Math.abs(o.lo - lo) < 0.05 && Math.abs(o.hi - hi) < 0.05)) continue;
      skip.push([to3(A.a, A.b, Math.min(lo, o.lo)), to3(A.a, A.b, Math.max(hi, o.hi))]);
      if (good.indexOf(s) < good.indexOf(o)) for (const [p, q] of [[lo, o.lo], [hi, o.hi]]) if (Math.abs(p - q) > 0.05) O.xl.push(...to3(A.a, A.b, p), ...to3(A.a, A.b, q));
    }
    for (const m of [ma, mb]) if (m.cap && r > 0) { m.round = true; m.cx = m.dx * r; m.cy = m.dy * r; }
    // сечение кромки поперёк: [от контура внутрь, высота, длина по сечению, нормаль внутрь, нормаль по высоте]
    const sec = [], ST = r >= 1 ? 6 : 4;
    if (T > r) sec.push([[T, lo, -(T - r) - r * Math.PI / 2, 0, -1], [r, lo, -r * Math.PI / 2, 0, -1]]);
    if (r > 0) { const arc = []; for (let k = 0; k <= ST; k++) { const f = Math.PI / 2 * k / ST; arc.push([r - r * Math.sin(f), lo + r - r * Math.cos(f), -r * Math.PI / 2 + r * f, -Math.sin(f), -Math.cos(f)]); } sec.push(arc); }
    sec.push([[0, lo + r, r, -1, 0], [0, hi - r, H - r, -1, 0]]);
    if (r > 0) { const arc = []; for (let k = 0; k <= ST; k++) { const f = Math.PI / 2 * k / ST; arc.push([r - r * Math.cos(f), hi - r + r * Math.sin(f), H - r + r * f, -Math.cos(f), Math.sin(f)]); } sec.push(arc); }
    if (T > r) sec.push([[r, hi, H - r + r * Math.PI / 2, 0, 1], [T, hi, H - r + r * Math.PI / 2 + (T - r), 0, 1]]);
    const uvAt = (e, w) => [e[0].u + (e[1].u - e[0].u) * w / H, e[0].v + (e[1].v - e[0].v) * w / H];
    const put = (A, m, e, q, nrm) => {
      const P = to3(A.a + m.cx + m.mx * q[0], A.b + m.cy + m.my * q[0], q[1]), N3 = nrm || to3(s.nx * q[3], s.ny * q[3], q[4]);
      return { P, N3, uv: uvAt(e, q[2]) };
    };
    const addTri = (p, q, w) => {
      const e1 = [q.P[0] - p.P[0], q.P[1] - p.P[1], q.P[2] - p.P[2]], e2 = [w.P[0] - p.P[0], w.P[1] - p.P[1], w.P[2] - p.P[2]];
      const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (Math.hypot(...c) < 1e-7) return;
      const nn = (p.N3[0] + q.N3[0] + w.N3[0]) * c[0] + (p.N3[1] + q.N3[1] + w.N3[1]) * c[1] + (p.N3[2] + q.N3[2] + w.N3[2]) * c[2];
      for (const x of nn >= 0 ? [p, q, w] : [p, w, q]) { O.v.push(...x.P); O.n.push(...x.N3); O.u.push(...x.uv); }
    };
    for (const pl of sec) for (let k = 0; k + 1 < pl.length; k++) {
      const a0 = put(s.a, ma, s.ea, pl[k]), a1 = put(s.a, ma, s.ea, pl[k + 1]), b0 = put(s.b, mb, s.eb, pl[k]), b1 = put(s.b, mb, s.eb, pl[k + 1]);
      addTri(a0, b0, b1); addTri(a0, b1, a1);
    }
    const prof = sec.flat();
    for (const [A, m, e] of [[s.a, ma, s.ea], [s.b, mb, s.eb]]) {
      // торец длинной кромки — сечением со своим радиусом; у короткой — стенка длинной, выглядывающая над её скруглением
      if (m.cap && !m.round) {   // прямая кромка (без радиуса): торец плоский, рисунок ровными полосами по высоте
        const nr = to3(-m.dx, -m.dy, 0), pc = q => put(A, m, e, [q[0], q[1], q[1] - lo, 0, 0], nr);
        for (let k = 1; k + 1 < prof.length; k++) addTri(pc(prof[0]), pc(prof[k]), pc(prof[k + 1]));
      }
      // стык разных кромок на торце — без черты (как стык кромки с плитой)
      if (m.seam) { const d = m.cap ? T : 0, x = A.a + (m.cap ? 0 : m.cx) + m.mx * d, y = A.b + (m.cap ? 0 : m.cy) + m.my * d; skip.push([to3(x, y, lo), to3(x, y, hi)]); }
      if (m.round && m.or < r - 0.01) {
        // сосед тоньше, радиус у него меньше (или прямой угол): верх и низ торца толстой — с радиусом соседа, вровень с ним; с радиусом
        // самой толстой из-под скругления торчал уголок тонкой кромки (21.12, скрины Алексея и Юдина). d — от контура, ee — от угла
        const uL = [(s.eb[0].u - s.ea[0].u) / dl * (A === s.a ? -1 : 1), (s.eb[0].v - s.ea[0].v) / dl * (A === s.a ? -1 : 1)], or = m.or;
        const vt = (d, ee, h, n3, w, path) => { const b = uvAt(e, w); return { P: to3(A.a + m.dx * ee + m.mx * d, A.b + m.dy * ee + m.my * d, h), N3: n3, uv: [b[0] + uL[0] * path, b[1] + uL[1] * path] }; };
        const drop = ee => ee < or ? or - Math.sqrt(Math.max(0, or * or - (or - ee) * (or - ee))) : 0;   // насколько край торца ниже пласти
        const col = []; for (let k = 0; k <= ST; k++) { const f = Math.PI / 2 * k / ST; col.push({ f, d: r - r * Math.cos(f), ee: r - r * Math.sin(f), low: r - r * Math.sin(f), pth: r * f }); }
        if (T > r) col.push({ f: Math.PI / 2, d: T, ee: 0, low: 0, pth: r * Math.PI / 2 + T - r });
        for (const c of col) { c.w = Math.max(c.low, drop(c.ee)); c.n = to3(-s.nx * Math.cos(c.f) - m.dx * Math.sin(c.f), -s.ny * Math.cos(c.f) - m.dy * Math.sin(c.f), 0); }
        for (let k = 0; k + 1 < col.length; k++) {
          const p = col[k], q = col[k + 1], wl = (c, top) => vt(c.d, c.ee, top ? hi - c.w : lo + c.w, c.n, top ? H - c.w : c.w, c.pth);
          addTri(wl(p, 0), wl(q, 0), wl(q, 1)); addTri(wl(p, 0), wl(q, 1), wl(p, 1));
          for (const top of [true, false]) {
            const sg = top ? 1 : -1, row = c => { const E = [r]; for (let j = 0; j <= ST; j++) E.push(Math.max(c.ee, or * (1 - Math.sin(Math.PI / 2 * j / ST)))); return E.map(ee => {
              const dr = drop(ee), own = c.low >= dr, dn = Math.max(c.low, dr), sn = or > 0 ? 1 - dr / or : 1, cn = Math.sqrt(Math.max(0, 1 - sn * sn));
              return vt(c.d, ee, top ? hi - dn : lo + dn, own ? to3(-s.nx * Math.cos(c.f), -s.ny * Math.cos(c.f), sg * Math.sin(c.f)) : to3(-m.dx * cn, -m.dy * cn, sg * sn), top ? H - r + r * c.f : -r * c.f, r - ee); }); };
            const a = row(p), b = row(q); for (let j = 0; j + 1 < a.length; j++) { addTri(a[j], b[j], b[j + 1]); addTri(a[j], b[j + 1], a[j + 1]); }
            O.xl.push(...wl(p, top).P, ...wl(q, top).P);
          }
        }
        // оба ребра скруглены (0,8 с 2 мм): автоматические черты перегиба и дужки стыка внутри угла не рисуем, наружная линия — в xl
        if (or > 0) skip.push({ P: to3(A.a, A.b, 0), E: to3(m.dx, m.dy, 0), D: to3(s.nx, s.ny, 0), k: m.mx * m.dx + m.my * m.dy, d: T + 0.02, e: r + 0.02 });
        if (r < 1) { const c = col[Math.floor(ST / 2)]; O.xl.push(...vt(c.d, c.ee, lo + c.w, c.n, 0, 0).P, ...vt(c.d, c.ee, hi - c.w, c.n, 0, 0).P); }
      } else if (m.round) {
        // поверхность угла: ряды по высоте (φ от низа до верха), в ряду — скругление края (θ) и прямой кусок до стыка с короткой;
        // e — от плоскости короткой стороны, d — от контура длинной; картинка кромки загибается за угол, не рвётся
        const rows = [];
        for (let k = 0; k <= ST; k++) { const f = -Math.PI / 2 + Math.PI / 2 * k / ST; rows.push({ f, h: lo + r + r * Math.sin(f), w: r + r * f }); }
        for (let k = 0; k <= ST; k++) { const f = Math.PI / 2 * k / ST; rows.push({ f, h: hi - r + r * Math.sin(f), w: H - r + r * f }); }
        const uvL = [(s.eb[0].u - s.ea[0].u) / dl * (A === s.a ? -1 : 1), (s.eb[0].v - s.ea[0].v) / dl * (A === s.a ? -1 : 1)];
        const pt = (R0, c) => {
          const ins = r * (1 - Math.cos(R0.f)), ro = r - ins, th = c * Math.PI / 2 / ST;
          const arc = c <= ST, d = arc ? r - ro * Math.cos(th) : T, ee = arc ? r - ro * Math.sin(th) : ins;
          const nd = arc ? -Math.cos(th) : 0, ne = arc ? -Math.sin(th) : -1, cf = Math.cos(R0.f), sf = Math.sin(R0.f), path = arc ? r * th : r * Math.PI / 2 + (T - r);
          const P = to3(A.a + m.dx * ee + m.mx * d, A.b + m.dy * ee + m.my * d, R0.h);
          const N3 = to3((s.nx * nd + m.dx * ne) * cf, (s.ny * nd + m.dy * ne) * cf, sf), base = uvAt(e, R0.w);
          return { P, N3, uv: [base[0] + uvL[0] * path, base[1] + uvL[1] * path] };
        };
        const cols = ST + (T > r ? 2 : 1);
        for (let i = 0; i + 1 < rows.length; i++) for (let c = 0; c + 1 < cols; c++) {
          const p00 = pt(rows[i], c), p01 = pt(rows[i], c + 1), p10 = pt(rows[i + 1], c), p11 = pt(rows[i + 1], c + 1);
          addTri(p00, p01, p11); addTri(p00, p11, p10);
        }
        // наружная линия обходит угол по началу скругления; вертикальная посередине радиуса — только на тонкой кромке, где скругление
        // не разглядеть и без неё у детали сбоку нет угла; на кромке 2 мм она чёрной чертой ложилась по круглому
        for (const R0 of [rows[ST], rows[ST + 1]]) for (let c = 0; c + 1 < cols; c++) O.xl.push(...pt(R0, c).P, ...pt(R0, c + 1).P);
        if (r < 1) { const mid = Math.floor(ST / 2); O.xl.push(...pt(rows[ST], mid).P, ...pt(rows[ST + 1], mid).P); }
      }
      if (m.wall) {
        const nr = to3(m.dx, m.dy, 0), w0 = put(A, m, e, [0, lo, 0, 0, 0], nr), w1 = put(A, m, e, [T, lo, 0, 0, 0], nr), w2 = put(A, m, e, [T, hi, H, 0, 0], nr), w3 = put(A, m, e, [0, hi, H, 0, 0], nr);
        addTri(w0, w1, w2); addTri(w0, w2, w3);
      }
    }
    if (r > 0) for (const h of [lo + r, hi - r]) O.xl.push(...to3(s.a.a + ma.cx, s.a.b + ma.cy, h), ...to3(s.b.a + mb.cx, s.b.b + mb.cy, h));
    const a0 = ma.round ? { a: s.a.a, b: s.a.b } : { a: s.a.a + ma.cx, b: s.a.b + ma.cy }, b0 = mb.round ? { a: s.b.a, b: s.b.b } : { a: s.b.a + mb.cx, b: s.b.b + mb.cy };
    const ia = { a: a0.a + ma.mx * T, b: a0.b + ma.my * T }, ib = { a: b0.a + mb.mx * T, b: b0.b + mb.my * T };
    for (const h of [lo, hi]) { skip.push([to3(ia.a, ia.b, h), to3(ib.a, ib.b, h)]); skipF.push([to3(s.a.a, s.a.b, h), to3(s.b.a, s.b.b, h)]); if (s.ga) skipF.push([to3(s.ga.a, s.ga.b, h), to3(s.gb.a, s.gb.b, h)]); }
    let Q = [[a0.a, a0.b], [b0.a, b0.b], [ib.a, ib.b], [ia.a, ia.b]], ar = 0;
    for (let k = 0; k < 4; k++) { const A = Q[k], B = Q[(k + 1) % 4]; ar += A[0] * B[1] - B[0] * A[1]; }
    if (ar < 0) Q = Q.reverse();
    faces.push({ Q, lo, hi });
  }
  // плиту короче на толщину кромки: пласти обрезаются полосами кромок
  const clipped = new Map();
  for (const pd of od.p) {
    if (pd.bt) continue;
    const V = [], U = [];
    for (let i = 0; i + 8 < pd.v.length; i += 9) {
      const P = [0, 1, 2].map(k => { const q = to2(pd.v, i + k * 3); q.u = pd.u[(i / 3 + k) * 2]; q.v = pd.u[(i / 3 + k) * 2 + 1]; return q; });
      const same = () => { for (let k = 0; k < 9; k++) V.push(pd.v[i + k]); for (let k = 0; k < 6; k++) U.push(pd.u[i / 3 * 2 + k]); };
      if (Math.abs(P[0].h - P[1].h) >= 0.05 || Math.abs(P[0].h - P[2].h) >= 0.05) { same(); continue; }
      let polys = [P], cut = false;
      for (const f of faces) {
        if (Math.abs(P[0].h - f.lo) > 0.2 && Math.abs(P[0].h - f.hi) > 0.2) continue;
        const nx = []; for (const p of polys) { const m = krMinus(p, f.Q); if (m.length !== 1 || m[0] !== p) cut = true; nx.push(...m); }
        polys = nx;
      }
      if (!cut) { same(); continue; }
      for (const p of polys) for (let k = 1; k + 1 < p.length; k++) for (const q of [p[0], p[k], p[k + 1]]) { V.push(...to3(q.a, q.b, q.h)); U.push(q.u, q.v); }
    }
    clipped.set(pd, { v: V, u: U });
  }
  // всё посчитано — только теперь подмена (ошибка выше оставляет деталь как была)
  for (const pd of od.p) {
    if (pd.bt) {
      const O = outK.get(pd), left = rest.get(pd).slice();
      for (const s of segs) if (s.pd === pd && !good.includes(s)) left.push(...s.idx);
      for (const i of left) {
        const a = [pd.v[i], pd.v[i + 1], pd.v[i + 2]], e1 = [pd.v[i + 3] - a[0], pd.v[i + 4] - a[1], pd.v[i + 5] - a[2]], e2 = [pd.v[i + 6] - a[0], pd.v[i + 7] - a[1], pd.v[i + 8] - a[2]];
        const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...c) || 1;
        // кусок, не собранный в отрезок (паз навылет через торец), заходил в толщину соседней толстой кромки — клинышек на углу
        let pl = [0, 1, 2].map(k => { const q = to2(pd.v, i + k * 3); q.u = pd.u[(i / 3 + k) * 2]; q.v = pd.u[(i / 3 + k) * 2 + 1]; return q; }), cut = false;
        for (const z of caps) {
          const D = q => (q.a - z.A.a) * z.nx + (q.b - z.A.b) * z.ny;
          if (!pl.length || !pl.every(q => Math.abs((q.a - z.A.a) * z.dx + (q.b - z.A.b) * z.dy) < 0.06) || pl.some(q => D(q) < -0.1)) continue;
          const half = [];   // полуплоскости, которые остаются: за толщиной соседа или внутри его скругления (хорды дуги, как в сечении)
          if (!z.r) half.push(q => D(q) - z.T);
          else {
            const n = z.r >= 1 ? 6 : 4;
            for (let k = 0; k < n; k++) {
              const f0 = Math.PI / 2 * k / n, f1 = Math.PI / 2 * (k + 1) / n, d0 = z.r - z.r * Math.sin(f0), h0 = z.r - z.r * Math.cos(f0), d1 = z.r - z.r * Math.sin(f1), h1 = z.r - z.r * Math.cos(f1), ln = Math.hypot(d1 - d0, h1 - h0);
              const sd = (d, h) => ((h1 - h0) * (d - d0) - (d1 - d0) * (h - h0)) / ln;
              half.push(q => sd(D(q), q.h - z.lo), q => sd(D(q), z.hi - q.h));
            }
          }
          for (const dp of half) {
            if (!pl.some(q => dp(q) < -0.005)) continue;
            const nx = []; cut = true;
            for (let k = 0; k < pl.length; k++) {
              const A = pl[k], B = pl[(k + 1) % pl.length], sa = dp(A), sb = dp(B); if (sa >= 0) nx.push(A);
              if ((sa > 0 && sb < 0) || (sa < 0 && sb > 0)) { const t = sa / (sa - sb), X = {}; for (const f of ['a', 'b', 'h', 'u', 'v']) X[f] = A[f] + (B[f] - A[f]) * t; nx.push(X); }
            }
            pl = nx;
          }
        }
        if (cut) { KR.cut = (KR.cut || 0) + 1; for (let k = 1; k + 1 < pl.length; k++) for (const q of [pl[0], pl[k], pl[k + 1]]) { O.v.push(...to3(q.a, q.b, q.h)); O.n.push(c[0] / l, c[1] / l, c[2] / l); O.u.push(q.u, q.v); } continue; }
        for (let k = 0; k < 3; k++) { O.v.push(pd.v[i + k * 3], pd.v[i + k * 3 + 1], pd.v[i + k * 3 + 2]); O.n.push(c[0] / l, c[1] / l, c[2] / l); O.u.push(pd.u[(i / 3 + k) * 2], pd.u[(i / 3 + k) * 2 + 1]); }
      }
      pd.v = O.v; pd.u = O.u; pd.n = O.n; pd.xl = O.xl; pd.skip = skip;
    } else {   // линии плиты — по её прежней форме: обрезка рвёт границы внутренних треугольников, они вылезали косыми чертами
      const c = clipped.get(pd); pd.ev = pd.v; pd.v = c.v; pd.u = c.u; pd.skip = skipF; pd.trim = trim;
    }
  }
  KR.segs += good.length; KR.parts++;
}

// рёбра детали как у EdgesGeometry, но без «сгиба на 180°»: Базис у деталей с вырезами/отверстиями отдаёт часть
// длинных узких треугольников ровной пласти перевёрнутыми (узкий лежит поверх соседа) — нормали противоположны, а
// оба в одной плоскости. EdgesGeometry считала это сгибом на 180° и проводила косую черту (скрины 08.10: планка
// WingLine 051_3, бок шкафа под стиралку 051_4). У объёмной детали противоположные нормали соседей ребром не бывают.
// Волосок (плиты, slivers): треугольник шириной меньше 0,5 мм и в 20 раз длиннее своей ширины. Выгрузка округляет точки
// до 0,1 мм, и направление у волоска выходит случайным — на ровной пласти рисовалась косая черта (08.10: бок антресоли
// левой 050_3, 275 мм). Волосок берёт направление широкого соседа по своей длинной стороне. Сверено на 050_3, 050_8,
// 051_1, 051_3, 051_4: уходят только эти три черты. У фурнитуры и 3D-объектов не применяется — там меняло настоящие рёбра.
function partEdges(g, deg, slivers, pd) {
  const pos = g.attributes.position.array, cosT = Math.cos(deg * Math.PI / 180);
  // кромка с толщиной: линии по контуру плиты под кромкой и по стыку с плитой не рисуем; xl — наружная линия кромки
  const skipOn = (i, S) => { const d = S[1].map((x, q) => x - S[0][q]), l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; if (l < 1e-9) return false;
    const w = [pos[i] - S[0][0], pos[i + 1] - S[0][1], pos[i + 2] - S[0][2]], t = (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / l;
    return t > -0.01 && t < 1.01 && Math.hypot(w[0] - d[0] * t, w[1] - d[1] * t, w[2] - d[2] * t) < 0.06; };
  const skL = pd && pd.skip ? pd.skip.filter(S => !S.P) : [], skC = pd && pd.skip ? pd.skip.filter(S => S.P) : [];
  const skipped = (a, b) => skL.some(S => skipOn(a, S) && skipOn(b, S));
  // угол двух скруглённых кромок: точка в пределах толщины одной и радиуса от торца
  const inC = (i, S) => { const w = [pos[i] - S.P[0], pos[i + 1] - S.P[1], pos[i + 2] - S.P[2]], q = V => w[0] * V[0] + w[1] * V[1] + w[2] * V[2], d = q(S.D), e = q(S.E) - d * S.k; return d > -0.02 && d < S.d && e > -0.02 && e < S.e; };
  const key = i => Math.round(pos[i] * 1e4) + ',' + Math.round(pos[i + 1] * 1e4) + ',' + Math.round(pos[i + 2] * 1e4);
  const E = new Map(), out = [], thin = [];
  const v = i => [pos[i], pos[i + 1], pos[i + 2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let t = 0; t < pos.length; t += 9) {
    const P = [t, t + 3, t + 6], n = crs(sub(v(P[1]), v(P[0])), sub(v(P[2]), v(P[0]))), l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-9) continue;
    n[0] /= l; n[1] /= l; n[2] /= l;
    const K = P.map(key), len = [0, 1, 2].map(a => Math.hypot(...sub(v(P[(a + 1) % 3]), v(P[a])))), mx = Math.max(...len), hgt = l / mx;
    const tri = { n, thin: !!slivers && hgt < 0.5 && mx > 20 * hgt, long: null };   // у всех сторон треугольника — один tri
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3, c = (a + 2) % 3;
      if (K[a] === K[b]) continue;
      const h = K[a] < K[b] ? K[a] + '|' + K[b] : K[b] + '|' + K[a];
      const r = E.get(h), f = { tri, a: P[a], b: P[b], c: P[c] };
      if (r) r.push(f); else E.set(h, [f]);
      if (len[a] === mx) tri.long = h;
    }
    if (tri.thin) thin.push(tri);
  }
  for (const tri of thin) {
    const nb = tri.long && E.get(tri.long).find(f => !f.tri.thin);
    if (nb) tri.n = nb.tri.n;
  }
  for (const fs of E.values()) {
    const f = fs[0];
    let draw = fs.length !== 2;
    if (fs.length === 2) {
      const d = dot(f.tri.n, fs[1].tri.n);
      draw = d <= cosT && d >= -cosT;   // d < -cosT: перевёрнутый сосед в той же плоскости — не ребро
    }
    // у черты больше двух треугольников, и все в одной плоскости — Базис наложил треугольники ровной пласти друг на друга
    // (19.11, трибуна 002_11: задняя стенка с вырезом под розетку — косые черты от выреза к углам, у черты 4 треугольника)
    if (draw && fs.length > 2 && fs.every(g => Math.abs(dot(g.tri.n, f.tri.n)) > 0.9995)) draw = false;
    if (draw && fs.length === 1 && skipped(f.a, f.b)) draw = false;
    if (draw && skC.length && skC.some(S => inC(f.a, S) && inC(f.b, S))) draw = false;
    if (draw) {
      let A = v(f.a), B = v(f.b);
      // линия плиты под углом, который занимает толстая кромка, — короче на этот угол (S: угол → где кончается кромка)
      if (pd && pd.trim) for (const S of pd.trim) for (const sw of [false, true]) {
        const X = sw ? B : A, Y = sw ? A : B; if (Math.hypot(...sub(X, S[0])) > 0.1) continue;
        const d = sub(Y, X), l = Math.hypot(...d), w = sub(S[1], X), t = dot(w, d) / l;
        if (t < 0.01 || t > l || Math.hypot(...crs(w, d)) / l > 0.06) continue;
        if (sw) B = S[1]; else A = S[1];
      }
      out.push(...A, ...B);
    }
  }
  if (pd && pd.xl) out.push(...pd.xl);
  const eg = new THREE.BufferGeometry();
  eg.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  return eg;
}

// чем меньше форма фурнитуры, тем выше она в споре за общую плоскость (0…3)
const rankMemo = {};
function shapeRank(f) {
  if (rankMemo[f] !== undefined) return rankMemo[f];
  const b = new THREE.Box3();
  for (const sd of M.shapes[f]) for (let i = 0; i < sd.v.length; i += 3) b.expandByPoint(new THREE.Vector3(sd.v[i], sd.v[i + 1], sd.v[i + 2]));
  const dg = b.isEmpty() ? 1000 : b.getSize(new THREE.Vector3()).length();
  return (rankMemo[f] = Math.max(0, Math.min(3, Math.floor(400 / Math.max(dg, 1)))));
}
function build() {
  upgradeV1();
  const SG = M.shapes.map(sh => sh.map(sd => ({ g: geom(sd), m: sd.m })));
  for (const id in M.anim) {
    const s = M.anim[id];
    animNode[id] = { a: new THREE.Vector3(s[0], s[1], s[2]), ang: s[3], d: s[4], c: new THREE.Vector3(s[5], s[6], s[7]), t: 0 };
  }
  M.objs.forEach((od, i) => {
    const grp = new THREE.Group(), meshes = [], edges = [];
    if (od.k === 'l') {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(od.l, 3));
      grp.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: colorOf(od.c || [90, 98, 107]) })));
    } else if (od.f !== undefined) {
      const inst = new THREE.Group(); inst.matrixAutoUpdate = false;
      const t = od.t;
      inst.matrix.set(t[0], t[1], t[2], t[3], t[4], t[5], t[6], t[7], t[8], t[9], t[10], t[11], 0, 0, 0, 1);
      for (const s of SG[od.f]) {
        const mt = materialFor(s.m);
        // грани фурнитуры, лежащие в одной плоскости с плитой или соседней фурнитурой (врезной подвес LIBRA в крышке и
        // на планке), рисовались полосами вперемешку — фурнитура всегда поверх, из двух фурнитур — меньшая.
        // Только постоянный сдвиг: наклонная часть (factor) на взгляде вскользь вырастала больше толщины плиты —
        // направляющие за 18 мм ДСП просвечивали пунктиром (скрин 06.10)
        mt.polygonOffset = true; mt.polygonOffsetFactor = 0; mt.polygonOffsetUnits = -1 - shapeRank(od.f);
        const m = new THREE.Mesh(s.g, mt); m.userData.idx = i; inst.add(m); meshes.push(m); picks.push(m);
      }
      grp.add(inst);
    } else {
      try { kromkaBuild(od); } catch (e) { console.warn('кромка: деталь', i, e && e.message); }
      for (const pd of od.p) {
        const g = geom(pd); g.computeBoundingBox(); box.union(g.boundingBox);
        const m = new THREE.Mesh(g, materialFor(pd.m)); m.userData.idx = i; grp.add(m); meshes.push(m); picks.push(m);
        // наружная линия кромки лежит прямо на её поверхности — издали шла пунктиром; кромка на волос глубже линии
        if (pd.xl) { m.material.polygonOffset = true; m.material.polygonOffsetFactor = 1; m.material.polygonOffsetUnits = 2; }
        const egm = pd.ev ? { attributes: { position: { array: new Float32Array(pd.ev) } } } : g; delete pd.ev;
        const ln = new THREE.LineSegments(chamferSnap(partEdges(egm, 25, od.k === 'p', pd), od), EDGE); grp.add(ln); edges.push(ln);
        const lh = new THREE.LineSegments(ln.geometry, EDGE_HID); lh.visible = false; lh.renderOrder = -1; grp.add(lh); hidEdges.push(lh);
        if (M.mats[pd.m] && M.mats[pd.m].mk) { m.userData.mark = ln.userData.mark = lh.userData.mark = true; markObjs.push(m, ln); }
      }
    }
    root.add(grp);
    const h = od.h || [];
    // подвижные предки — от внешнего к внутреннему (h идёт от ближайшего владельца вверх)
    const chainA = h.filter(id => animNode[id]).reverse();
    const rec = { g: grp, meshes, edges, h, v: h, d: od.d || '', n: od.n, kind: od.k || 'p', isF: od.k === 'f' || od.k === 'm', isB: od.k === 'b', isL: od.k === 'l', hidden: false, i, chainA };
    parts.push(rec);
    if (chainA.length) { grp.matrixAutoUpdate = false; moving.push(rec); }
  });
  kinApply();
  poseAll();
  initLevels();

  // уровни для показа (дерево, цепочка карточки, Tab) без пустых обёрток (Алексей 29.09): блок в блоке с тем же
  // содержимым — остаётся верхний; блок с одним объектом — остаётся сама деталь. Сборочная единица не убирается.
  // REP: убранный узел → оставленный с тем же содержимым (-1 — сама деталь). h (полная цепочка) — для движения.
  const ASM = new Set(M.nasm || []);
  parts.forEach(p => {
    const v = []; let upN = -1, upId = -1;
    for (let k = p.h.length - 1; k >= 0; k--) {
      const id = p.h[k], n = NCNT[id] || 0;
      if (n === upN) { REP[id] = upId; continue; }
      if (n <= 1 && !ASM.has(id)) { REP[id] = -1; continue; }
      REP[id] = id; v.unshift(id); upN = n; upId = id;
    }
    p.v = v;
  });

  // структура: цепочка идёт от ближайшего владельца к верхнему
  parts.forEach((p, i) => {
    let parent = null;
    for (let k = p.v.length - 1; k >= 0; k--) {
      const id = p.v[k];
      let nd = nodes[id];
      if (!nd) {
        nd = nodes[id] = { id, name: M.names[id] || '(без назви)', kids: [], parts: [], parent: parent ? parent.id : -1,
                           hidden: false, count: 0, open: false };
        (parent ? parent.kids : rootKids).push(id);
      }
      nd.count++;
      parent = nd;
    }
    (parent ? parent.parts : rootParts).push(i);
  });

  const ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  root.position.set(-ctr.x, -ctr.y, -ctr.z);
  root.updateMatrixWorld(true); sceneBox.setFromObject(root);   // вместе с помещением: стены замера выходят за изделие
  rad = Math.max(size.x, size.y, size.z) || 1000;
  view.dist = rad * 1.8;
  document.title = M.title || 'Перегляд виробу';
}

// >>> КИНЕМАТИКА (вшито из 50_веб_просмотрщик\кинематика.js — править там)
// ---------------- справжня кінематика петель і підйомників ----------------
// Базис крутит каждое звено равномерно: закрыто и открыто верны, середина — нет (рычаги расходятся с фасадом). Здесь по осям
// звеньев самой модели узнаётся механизм (по расстояниям между осями и углам, не по имени) и считается настоящий ход: у каждого
// звена — своя доля поворота на каждый момент открывания (n.kin). Начало и конец — ровно как в Базисе.
// НОВЫЙ МЕХАНИЗМ = строка в KIN_LIB: оси звеньев закрыто [x, y], углы со знаком, чем звенья сцеплены. Этот текст вшит в app.js
// между метками «КИНЕМАТИКА» (правится здесь, вшивает вшить_кинематику.js; проверка — проверка_кинематики.js).
// n: [родитель (−1 — корпус), x, y, угол°]. pins: [звено, звено, x, y] — общий шарнир; без x, y — точка сама находится как
// единственная, совпадающая у обоих звеньев закрыто и открыто. rods: [звено, x, y, звено, x, y] — тяга, в модели не нарисованная.
// like — свой второй рычаг неизвестен, ход взять у названного. main — путь до фасада; drive — звено, которое идёт равномерно (нет — равномерно поворачивается фасад).
const KIN_LIB = [
  { name: 'Blum CLIP 110', main: [0, 1], n: [[-1, 4.18, 26.44, -62.41], [0, -2.30, 11.14, 172.41]], rods: [[-1, -4.11, 36.00, 1, -6.90, 15.94]] },
  // «реверс»: на месте чашка, едет плечо — тот же четырёхзвенник наизнанку
  { name: 'Blum CLIP 110 реверс', main: [0, 1], n: [[-1, -2.30, 11.14, -172.41], [0, 4.18, 26.44, 62.41]], rods: [[-1, -6.90, 15.94, 1, -4.11, 36.00]] },
  { name: 'Blum 120 (HF)', main: [0, 1], n: [[-1, 191.77, 189.78, 61.63], [0, 207.25, 195.80, -142]], rods: [[-1, 182.47, 196.98, 1, 202.97, 199.18]] },
  { name: 'Blum CLIP 95', main: [0, 1], n: [[-1, 10.18, 25.13, -55.21], [0, -3.50, 10.30, 150.21], [-1, -2.79, 35.94, -29.04]], pins: [[2, 1]] },
  // петля холодильника MODUL: второй рычаг в модели не нарисован, осей нет — ход по образцу CLIP 95 (то же устройство, 18,7 вместо 20,2)
  { name: 'Blum MODUL 95 (за зразком CLIP 95)', main: [0, 1], n: [[-1, 9.434, 23.289, -54.1], [0, -3.244, 9.545, 150]], like: 'Blum CLIP 95' },
  { name: 'Blum CLIP 155', main: [0, 1, 2], n: [[-1, 48, 10.45, 120.8], [0, 70.223, 29.805, -112.75], [1, -3.198, -5.5, 147.08], [-1, 1.68, 4.867, 128.79], [3, 28.36, 50.525, -96.24]],
    pins: [[1, 3, 22.185, 25.058], [2, 4, -1.998, 18.151]] },
  { name: 'Blum CLIP 110 тонка', main: [0, 2, 3], n: [[-1, 10.805, 10.902, 126.52], [0, 35.125, 43.335, -107.038], [0, 29.391, 26.2, -116.21], [2, 4.8, 7.0, 99.69], [-1, 48, 10.45, 108.739]],
    pins: [[4, 2], [3, 1]] },
  { name: 'Hettich KAMAT', main: [1, 3, 4], n: [[-1, 6.51, 7.34, 86.84], [-1, 27.06, 16.51, 78.38], [1, 26.0, 92.23, -93.2], [1, 33.85, 56.17, -101.22], [3, 8.49, 22.36, 137.63]],
    pins: [[0, 3, 20.82, 42.45], [2, 4, 8.4, 52.71]] },
  { name: 'AIR 105', main: [0, 1], n: [[-1, -13.82, 37.66, 39.7], [0, 4.47, 9.79, -147], [-1, 1.14, 46.48, 22.4]], pins: [[2, 1]] },
  { name: 'AVENTOS HK top', main: [0, 1, 2], n: [[-1, 166, 137, -81], [0, 71.9, 107.1, 84.45], [1, 132.9, 173.1, -100.74], [0, 106.6, 112.1, 86.75]],
    pins: [[3, 2, 162.8, 179.5]], rods: [[-1, 172.2, 178.0, 3, 121.6, 148.1]] },
  // HK-S (тема 37, hks_кинематика.js): рычаг на корпусе, шатун на рычаге (с коромыслом — параллелограмм, идёт без поворота), плечо на шатуне, тяга рычаг — плечо
  { name: 'AVENTOS HK-S', main: [0, 1, 2], n: [[-1, 166, 167.5, -100.96], [0, 142.586, 136.51, 100.96], [1, 166.453, 179.51, -107.02], [0, 118.983, 129.02, 88.18], [-1, 166, 114.8, -100.96]],
    pins: [[3, 2, 141.356, 178.02], [4, 1, 142.586, 83.81]] },
  // HKi (тема 37, hki_кинематика.js): коромысло на корпусе, шатун на нём (второй конец — на заднем коромысле), плечо на шатуне, тяга коромысло — плечо
  { name: 'AVENTOS HKi', main: [0, 1, 2], n: [[-1, 169, 152.31, -101.6], [0, 143.21, 115.41, 98.32], [1, 171, 182.5, -103.72], [0, 127.76, 100.24, 93.79], [-1, 169, 108.38, -99.3]],
    pins: [[3, 2, 155.04, 170.56], [4, 1, 143.29, 70.26]] },
  // у HS фасад в Базисе едет на трёх условных осях; настоящее — четырёхзвенник calc: плечо, большое звено (несёт фасад), малое.
  // body: звено модели ← звено calc целиком; side: звено модели ← доля звена calc
  { name: 'AVENTOS HS top', main: [0, 1, 2], n: [[-1, 147, 148, -130], [0, -191, 543, 30], [1, -59.47, -562.97, 23.0927], [-1, 147, 148, -130, 'leaf'], [-1, 153.6, 175.7, -137.82, 'leaf']],
    calc: { name: 'AVENTOS HS top, четырёхзвенник', main: [0, 1], drive: 0, n: [[-1, 147, 148, -130], [0, -5.9, 79.8, 53.0927], [-1, 153.6, 175.7, -137.82]], pins: [[2, 1, -5.6, 126.3]] }, body: { 2: 1 }, side: { 3: 0, 4: 2 } },
];
const KIN_N = 60, KIN_RAD = Math.PI / 180;
// плоское движение: {c, s, x, y}: точка → поворот (c, s) + сдвиг (x, y)
const kinRot = (px, py, a) => { const c = Math.cos(a), s = Math.sin(a); return { c, s, x: px - c * px + s * py, y: py - s * px - c * py }; };
const kinMul = (A, B) => ({ c: A.c * B.c - A.s * B.s, s: A.s * B.c + A.c * B.s, x: A.c * B.x - A.s * B.y + A.x, y: A.s * B.x + A.c * B.y + A.y });
const kinInv = A => ({ c: A.c, s: -A.s, x: -A.c * A.x - A.s * A.y, y: A.s * A.x - A.c * A.y });
const kinPt = (A, x, y) => [A.c * x - A.s * y + A.x, A.s * x + A.c * y + A.y];
const KIN_ID = { c: 1, s: 0, x: 0, y: 0 };
// звено: {p, x, y} поворот на q рад или {p, dx, dy} сдвиг на q мм; положения всех звеньев при параметрах q
function kinPoses(nodes, q) {
  const P = [];
  for (let i = 0; i < nodes.length; i++) {          // родитель всегда раньше ребёнка
    const n = nodes[i], own = n.dx !== undefined ? { c: 1, s: 0, x: n.dx * q[i], y: n.dy * q[i] } : kinRot(n.x, n.y, q[i]);
    P.push(n.p < 0 ? own : kinMul(P[n.p], own));
  }
  return P;
}
// Гаусс–Ньютон: параметры q, невязки f(q) → q, при которых невязки нули (или наименьшие)
function kinNewton(q, f) {
  const n = q.length; let r = f(q), e = Math.hypot(...r);
  for (let it = 0; it < 40 && e > 1e-9; it++) {
    const J = []; for (let j = 0; j < n; j++) { const h = 1e-6, q2 = q.slice(); q2[j] += h; const r2 = f(q2); J.push(r2.map((v, i) => (v - r[i]) / h)); }
    const A = []; for (let a = 0; a < n; a++) { A.push([]); for (let b = 0; b < n; b++) { let s = 0; for (let i = 0; i < r.length; i++) s += J[a][i] * J[b][i]; A[a].push(s + (a === b ? 1e-9 * (1 + s) : 0)); } let g = 0; for (let i = 0; i < r.length; i++) g -= J[a][i] * r[i]; A[a].push(g); }
    for (let a = 0; a < n; a++) {
      let m = a; for (let b = a + 1; b < n; b++) if (Math.abs(A[b][a]) > Math.abs(A[m][a])) m = b;
      [A[a], A[m]] = [A[m], A[a]]; if (Math.abs(A[a][a]) < 1e-18) return null;
      for (let b = 0; b < n; b++) if (b !== a) { const k = A[b][a] / A[a][a]; for (let c = a; c <= n; c++) A[b][c] -= k * A[a][c]; }
    }
    const d = A.map((row, a) => row[n] / row[a]);
    let k = 1, q2, r2, e2;
    for (; k > 1e-3; k /= 2) { q2 = q.map((v, i) => v + k * d[i]); r2 = f(q2); e2 = Math.hypot(...r2); if (e2 < e) break; }
    if (!(e2 < e)) break;
    const gain = e - e2; q = q2; r = r2; e = e2; if (gain < 1e-12) break;
  }
  return { q, e };
}
// общая точка двух звеньев, совпадающая закрыто и открыто
function kinPole(A, B) {
  const a = A.c - B.c, b = -(A.s - B.s), x = B.x - A.x, y = B.y - A.y, d = a * a + b * b;
  return d < 1e-9 ? null : [(a * x - b * y) / d, (a * y + b * x) / d];
}
// условия сцепки → невязки при положениях звеньев P
function kinLoops(T, nodes, end) {
  const L = [], E = kinPoses(nodes, end);
  for (const p of T.pins || []) { const xy = p.length > 2 ? [p[2], p[3]] : kinPole(E[p[0]], E[p[1]]); if (!xy) return null; L.push({ i: p[0], j: p[1], xy }); }
  for (const r of T.rods || []) L.push({ i: r[0], a: [r[1], r[2]], j: r[3], b: [r[4], r[5]], l: Math.hypot(r[4] - r[1], r[5] - r[2]) });
  return P => { const o = []; for (const c of L) {
    if (c.xy) { const u = kinPt(P[c.i], ...c.xy), v = kinPt(P[c.j], ...c.xy); o.push(u[0] - v[0], u[1] - v[1]); }
    else { const u = c.i < 0 ? c.a : kinPt(P[c.i], ...c.a), v = c.j < 0 ? c.b : kinPt(P[c.j], ...c.b); o.push(Math.hypot(u[0] - v[0], u[1] - v[1]) - c.l); } } return o; };
}
// ход механизма из справочника до полного поворота фасада total (рад, со знаком справочника): таблица долей по звеньям
const kinMemo = new Map();
function kinSolve(T, total) {
  if (T.like) T = KIN_LIB.find(x => x.name === T.like);
  const key = T.name + '|' + total.toFixed(3); if (kinMemo.has(key)) return kinMemo.get(key);
  const nodes = T.n.map(v => ({ p: v[0], x: v[1], y: v[2] })), end0 = T.n.map(v => v[3] * KIN_RAD), loops = kinLoops(T, nodes, end0);
  const SUB = 6, tab = [nodes.map(() => 0)]; let q = nodes.map(() => 0), prev = q, bad = 0;
  for (let s = 1; s <= KIN_N * SUB && loops; s++) {
    const t = s / (KIN_N * SUB), dr = T.drive !== undefined ? v => v[T.drive] - t * end0[T.drive] : v => T.main.reduce((a, i) => a + v[i], 0) - t * total;
    const R = kinNewton(q.map((v, i) => 2 * v - prev[i]), v => [...loops(kinPoses(nodes, v)), 20 * dr(v)]);
    if (!R || R.e > 1e-3 || R.q.some((v, i) => Math.abs(v - q[i]) > 0.35)) { bad = t; break; }
    prev = q; q = R.q; if (s % SUB === 0) tab.push(q);
  }
  const res = !loops || bad ? { bad: bad || 1 } : { tab, end: q };
  kinMemo.set(key, res); return res;
}
// ---- модель: узлы {id, p (id подвижного родителя или null), a, ang, d, c, at (место деталей узла), name} → каждому узнанному — kin (доли) или path
function kinBuild(nodes) {
  const log = { solved: {}, follow: 0, twin: 0, fail: [], plain: {} }, by = {}; nodes.forEach(n => { by[n.id] = n; n.kids = []; });
  nodes.forEach(n => { n.par = n.p === null || n.p === undefined ? null : by[n.p]; if (n.par) n.par.kids.push(n); n.rot = Math.abs(n.ang) > 0.001; });
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  // точка оси берётся там, где сама деталь (at): ось с наклоном в доли градуса за 3 м до начала координат уводит на миллиметры
  nodes.forEach(n => { if (n.rot && n.at) { const k = dot([0, 1, 2].map(i => n.at[i] - n.c[i]), n.a); n.c = n.c.map((v, i) => v + k * n.a[i]); } });
  // плоскость поворота вдоль оси z: свои координаты [x, y], правый винт
  const frame = z => { const h = Math.abs(z[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], k = dot(h, z); let e = h.map((v, i) => v - k * z[i]); const l = Math.hypot(...e); e = e.map(v => v / l);
    const f = [z[1] * e[2] - z[2] * e[1], z[2] * e[0] - z[0] * e[2], z[0] * e[1] - z[1] * e[0]]; return { z, e, f, at: c => [dot(c, e), dot(c, f)] }; };
  const inPlane = (n, F) => n.rot ? Math.abs(dot(n.a, F.z)) > 0.9998 : Math.abs(dot(n.a, F.z)) < 0.02;
  const sAng = (n, F) => n.ang * (dot(n.a, F.z) > 0 ? 1 : -1);
  const node2 = (n, F, p) => { if (n.rot) { const c = F.at(n.c); return { p, x: c[0], y: c[1] }; } const a = F.at(n.a); return { p, dx: a[0], dy: a[1] }; };
  const limOf = (n, F) => n.rot ? sAng(n, F) : n.d;
  const chainOf = n => { const o = []; for (let c = n; c; c = c.par) o.unshift(c); return o; };
  const put = (n, k, why) => { n.kin = k; n.why = why; };
  const kOf = (n, t) => { if (!n.kin) return t; const u = t * KIN_N, i = Math.min(KIN_N - 1, Math.floor(u)); return n.kin[i] + (n.kin[i + 1] - n.kin[i]) * (u - i); };
  // собственное движение узла на шаге s в плоскости F, с учётом посчитанного хода
  const own2 = (n, F, s) => { const v = node2(n, F, -1), q = limOf(n, F) * kOf(n, s / KIN_N); return v.dx !== undefined ? { c: 1, s: 0, x: v.dx * q, y: v.dy * q } : kinRot(v.x, v.y, q); };
  const run2 = (ch, F, s) => ch.reduce((M, n) => kinMul(M, own2(n, F, s)), KIN_ID);
  // звено, едущее не по дуге: path[s] = [угол, сдвиг своей оси x, y] в плоскости F; начало и конец — ровно как в Базисе
  const setPath = (n, F, G, c, W) => {
    const lim = limOf(n, F); let pa = 0;
    const P = G.map(g => { const p = kinPt(g, c[0], c[1]), x = p[0] - c[0], y = p[1] - c[1]; let a = Math.atan2(g.s, g.c); while (a - pa > Math.PI) a -= 2 * Math.PI; while (a - pa < -Math.PI) a += 2 * Math.PI; pa = a; return W ? [a, W.c * x - W.s * y, W.s * x + W.c * y] : [a, x, y]; });
    const E = P[KIN_N].slice(); n.path = P.map((v, s) => [v[0] + (lim - E[0]) * s / KIN_N, v[1] - E[1] * s / KIN_N, v[2] - E[2] * s / KIN_N]); n.F = F; n.kin = null; return Math.max(Math.abs(E[0] - lim) * 400, Math.hypot(E[1], E[2]));
  };
  const leaders = [];                                // движение фасада: {F, ch, root, at}
  // 1) справочник: цепочка main, потом остальные звенья того же механизма
  for (const n0 of nodes) {
    if (!n0.rot || n0.kin || n0.path) continue;
    let best = null;
    for (const T of KIN_LIB) {
      const m0 = T.n[T.main[0]], F = frame(n0.a.map(v => v * (Math.sign(n0.ang) || 1) * Math.sign(m0[3])));
      const tryChain = (ch) => {
        const k = ch.length;
        if (k === T.main.length) {
          const total = ch.reduce((a, n) => a + sAng(n, F), 0), S = kinSolve(T.calc || T, total); if (S.bad) { if (!best) best = { bad: T.name }; return; }
          let err = 0, off = ch.length > 1 ? Math.abs(Math.hypot(T.n[T.main[0]][1] - T.n[T.main[1]][1], T.n[T.main[0]][2] - T.n[T.main[1]][2]) - Math.hypot(...[0, 1].map(i => F.at(ch[0].c)[i] - F.at(ch[1].c)[i]))) : 0; ch.forEach((n, i) => { err = Math.max(err, Math.abs((T.calc ? T.n[T.main[i]][3] * KIN_RAD : S.end[T.main[i]]) - sAng(n, F))); });
          const sc = err / KIN_RAD + off * 2;                // углы и расстояние между осями вместе: ближайший механизм
          if (err < 3.5 * KIN_RAD && (!best || best.bad || sc < best.sc)) best = { T, F, ch, S, sc };
          return;
        }
        const q = T.n[T.main[k]], r = T.n[T.main[k - 1]], last = ch[k - 1], want = T.main.slice(0, k).map(i => Math.hypot(T.n[i][1] - q[1], T.n[i][2] - q[2]));
        for (const c of last.kids) {
          if (!c.rot || c.kin || c.path || !inPlane(c, F) || Math.sign(sAng(c, F)) !== Math.sign(q[3])) continue;
          const p = F.at(c.c), tol = T.main.length === 2 ? 1.9 : Math.max(0.6, 0.003 * want[k - 1]);   // в старых петлях оси промахнуты до 1,5 мм
          if (ch.every((b, i) => { const w = F.at(b.c); return Math.abs(Math.hypot(p[0] - w[0], p[1] - w[1]) - want[i]) < tol; })) tryChain(ch.concat(c));
        }
      };
      tryChain([n0]);
    }
    if (!best) continue;
    if (best.bad) { log.fail.push(one2(n0) + ' — ' + best.bad); continue; }
    const { T, F, ch, S } = best, endOf = i => T.calc ? T.n[i][3] * KIN_RAD : S.end[i];
    const frac = i => { if (T.calc) { if (T.side[i] === undefined) return S.tab.map((v, s) => s / KIN_N); i = T.side[i]; } return S.tab.map(v => v[i] / S.end[i]); };
    const done = {}; ch.forEach((n, i) => { put(n, frac(T.main[i]), T.name); done[T.main[i]] = [n]; });
    log.solved[T.name] = (log.solved[T.name] || 0) + 1;
    // перенос справочник → модель по первым двум осям; остальные звенья — по месту оси и углу
    const a = T.n[T.main[0]], b = T.n[T.main[1]], A = F.at(ch[0].c), B = F.at(ch[1].c), w = Math.atan2(B[1] - A[1], B[0] - A[0]) - Math.atan2(b[2] - a[2], b[1] - a[1]), W = { c: Math.cos(w), s: Math.sin(w) };
    const map = (x, y) => [A[0] + W.c * (x - a[1]) - W.s * (y - a[2]), A[1] + W.s * (x - a[1]) + W.c * (y - a[2])];
    if (T.body) {                                    // звено целиком по настоящему: собственное движение = (внешние условные)⁻¹ · настоящее
      const i = T.main[T.main.length - 1], nd = T.n.map(v => ({ p: v[0], x: v[1], y: v[2] })), cn = T.calc.n.map(v => ({ p: v[0], x: v[1], y: v[2] }));
      setPath(ch[ch.length - 1], F, S.tab.map((q, s) => kinMul(kinInv(kinPoses(nd, T.n.map(v => v[3] * KIN_RAD * s / KIN_N))[nd[i].p]), kinPoses(cn, q)[T.body[i]])), [nd[i].x, nd[i].y], W);
    }
    T.n.forEach((v, i) => {
      if (done[i]) return; done[i] = [];
      const P = map(v[1], v[2]), pool = v[0] < 0 ? nodes.filter(x => x.par === ch[0].par) : [].concat(...(done[v[0]] || []).map(x => x.kids));
      for (const x of pool) {
        if (x.kin || !x.rot || !inPlane(x, F) || (v[4] === 'leaf' && x.kids.length)) continue;
        const p = F.at(x.c); if (Math.hypot(p[0] - P[0], p[1] - P[1]) > 1.2 || Math.abs(sAng(x, F) - endOf(i)) > 3.5 * KIN_RAD) continue;
        put(x, frac(i), T.name); done[i].push(x);
      }
    });
    if (!T.body) leaders.push({ F, ch, root: ch[0].par, cup: ch[ch.length - 1] });
  }
  // 2) складной фасад HF: верхний идёт по петлям, нижний и рычаг сцеплены: рычаг [уголок, блок [монтажка]], монтажка — на нижнем фасаде
  for (const n0 of nodes) {
    if (n0.kin || !n0.rot || n0.kids.length < 2) continue;
    const n2 = n0.kids.find(k => k.rot && !k.kin && k.kids.length), n1 = n0.kids.find(k => k.rot && !k.kin && k !== n2 && !k.kids.length), n3 = n2 && n2.kids.find(k => k.rot && !k.kin); if (!n1 || !n3) continue;
    for (const L of leaders) {
      if (L.root !== n0.par || !inPlane(n0, L.F)) continue;
      const F = L.F, qs = L.cup.kids.filter(k => k.rot && (!k.kin || k.why === 'AVENTOS HF top') && inPlane(k, F)); if (!qs.length) continue;
      const E3 = run2([n0, n2, n3], F, KIN_N), hit = qs.find(k => kinNear(E3, run2(L.ch.concat(k), F, KIN_N), F.at(n3.c))); if (!hit) continue;
      const N = [n0, n1, n2, n3], nd = [node2(n0, F, -1), node2(n1, F, 0), node2(n2, F, 0), node2(n3, F, 2)], end = N.map(n => limOf(n, F)).concat(limOf(hit, F));
      const Pe = kinPoses(nd, end), K2 = kinPole(Pe[1], Pe[3]), K = F.at(n3.c), H = F.at(hit.c); if (!K2) continue;
      const tab = [end.map(() => 0)], EQ = run2(L.ch.concat(hit), F, KIN_N); let q = tab[0], prev = q, ok = true;
      for (let s = 1; s <= KIN_N && ok; s++) {
        const U = run2(L.ch, F, s);
        const R = kinNewton(q.map((v, i) => 2 * v - prev[i]), v => { const P = kinPoses(nd, v), G = kinFix(kinMul(U, kinRot(H[0], H[1], v[4])), EQ, E3, K, s / KIN_N), a = kinPt(P[3], K[0], K[1]), b = kinPt(G, K[0], K[1]), u = kinPt(P[1], ...K2), w = kinPt(P[3], ...K2);
          return [a[0] - b[0], a[1] - b[1], 100 * (P[3].c * G.s - P[3].s * G.c), u[0] - w[0], u[1] - w[1]]; });
        if (!R || R.e > 0.05 || R.q.some((v, i) => Math.abs(v - q[i]) > 0.5)) ok = false; else { prev = q; q = R.q; tab.push(q); }
      }
      if (!ok || q.some((v, i) => Math.abs(v - end[i]) > 2.6 * KIN_RAD)) { log.fail.push(one2(n0) + ' — HF'); continue; }
      const fr = i => tab.map(v => v[i] / q[i]); N.forEach((n, i) => put(n, fr(i), 'AVENTOS HF top'));
      for (const k of qs) if (!k.kin && kinNear(own2(k, F, KIN_N), own2(hit, F, KIN_N), K)) put(k, fr(4), 'AVENTOS HF top');
      log.solved['AVENTOS HF top'] = (log.solved['AVENTOS HF top'] || 0) + 1; break;
    }
  }
  // 3) двойники: та же ось, тот же угол / ход — тот же закон (цилиндр Kraby рядом со своим же рычагом, механизм рядом с рычагом)
  const twins = () => { for (let more = true; more;) { more = false; for (const n of nodes) {
    if (n.kin || n.path || (n.par && !n.par.kin)) continue;
    const m = nodes.find(x => { if (!x.kin || x.rot !== n.rot || !!x.par !== !!n.par) return false;
      const z = dot(x.a, n.a); if (Math.abs(z) < 0.9995) return false;
      if (x.par && x.par !== n.par && !(x.par.kin && x.par.kin.every((v, i) => Math.abs(v - n.par.kin[i]) < 1e-6))) return false;
      if (!n.rot) return z > 0 && Math.abs(x.d - n.d) < 3;
      const v = [0, 1, 2].map(i => x.c[i] - n.c[i]), k = dot(v, n.a); return Math.abs(x.ang - n.ang * Math.sign(z)) < 0.012 && Math.hypot(...v.map((c, i) => c - k * n.a[i])) < 3.5; });
    if (m) { put(n, m.kin, m.why); log.twin++; more = true; }
  } } };
  twins();
  // 4) ведомые: цепочка, чей конец закрыто и открыто совпадает с фасадом на петлях (рычаг HK-XS, Kraby, фасад одним блоком), едет с ним
  for (const n of nodes) {
    if (n.kin || n.path) continue; const ch = chainOf(n); if (ch.some(x => x.kin || x.path)) continue;
    const L = leaders.find(l => !l.root && ch.every(x => inPlane(x, l.F)) && kinNear(run2(ch, l.F, KIN_N), run2(l.ch, l.F, KIN_N), l.F.at(n.rot ? n.c : ch[0].c))); if (!L) continue;
    const F = L.F, nd = ch.map((x, i) => node2(x, F, i - 1)), end = ch.map(x => limOf(x, F)), K = F.at(n.rot ? n.c : ch[0].c), last = ch.length - 1;
    const sl = end.map((v, i) => nd[i].dx !== undefined ? 0.01 : 1), tab = [end.map(() => 0)]; let q = tab[0], prev = q, ok = ch.length >= 3, worst = 0; const GE = run2(L.ch, F, KIN_N), EE = run2(ch, F, KIN_N);
    for (let s = 1; s <= KIN_N && ok; s++) {
      const G = kinFix(run2(L.ch, F, s), GE, EE, K, s / KIN_N), R = kinNewton(q.map((v, i) => (2 * v - prev[i]) * sl[i]), v => { const P = kinPoses(nd, v.map((x, i) => x / sl[i]))[last], a = kinPt(P, K[0], K[1]), b = kinPt(G, K[0], K[1]); return [a[0] - b[0], a[1] - b[1], 100 * (P.s * G.c - P.c * G.s)]; });
      if (!R) { ok = false; break; } worst = Math.max(worst, R.e); prev = q; q = R.q.map((v, i) => v / sl[i]); tab.push(q);
      if (worst > 1.5) ok = false;
    }
    if (ok && !q.some((v, i) => Math.abs(v - end[i]) > (nd[i].dx !== undefined ? 3 : 3 * KIN_RAD))) ch.forEach((x, i) => put(x, tab.map(v => v[i] / q[i]), 'за фасадом'));
    else if (ch.length === 1) {                      // фасад одним блоком: движение целиком — с петель (угол и путь точки на оси)
      const G = []; for (let s = 0; s <= KIN_N; s++) G.push(run2(L.ch, F, s));
      setPath(n, F, G, F.at(n.c)); n.why = 'за петлями';
    } else { log.fail.push(one2(n) + ' — не тягнеться за фасадом (' + worst.toFixed(1) + ')'); continue; }
    log.follow++;
  }
  twins();
  for (const n of nodes) if (!n.kin && !n.path && n.rot) { const k = one2(n); log.plain[k] = (log.plain[k] || 0) + 1; }
  function one2(n) { return (n.name || '?') + ' ' + (Math.abs(n.ang) / KIN_RAD).toFixed(1) + '°'; }
  return log;
}
// одно и то же движение? (углы и путь двух точек)
// в моделях рычаг и фасад иногда промахнуты на 3 мм и 3° — это всё ещё один механизм; промах разносится по ходу, концы — как в Базисе
function kinNear(A, B, p) {
  if (Math.abs(A.c * B.s - A.s * B.c) > 0.07 || A.c * B.c + A.s * B.s < 0) return false;
  const a = kinPt(A, ...p), b = kinPt(B, ...p); return Math.hypot(a[0] - b[0], a[1] - b[1]) < 4;
}
// движение G, подправленное так, чтобы в конце точка K и угол были как у E (доля t поправки)
function kinFix(G, GE, E, K, t) {
  const a = kinPt(GE, ...K), b = kinPt(E, ...K), g = kinPt(G, ...K), w = Math.atan2(E.s * GE.c - E.c * GE.s, E.c * GE.c + E.s * GE.s) * t, R = kinRot(g[0], g[1], w), M = kinMul(R, G);
  return { c: M.c, s: M.s, x: M.x + (b[0] - a[0]) * t, y: M.y + (b[1] - a[1]) * t };
}
// узлы движения из выгрузки → расчёт хода; что не узнано, крутится равномерно, как в Базисе (список — в консоли)
let KIN_LOG = null;
function kinApply() {
  if (/[?&]kin=0/.test(location.search)) return;       // для сравнения со старым равномерным ходом
  try {
    const at = {}, par = {}, v = new THREE.Vector3();
    for (const pr of moving) {
      const b = new THREE.Box3(); for (const m of pr.meshes) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const q = g.boundingBox.clone(); if (m.parent !== pr.g) q.applyMatrix4(m.parent.matrix); b.union(q); }
      const has = !b.isEmpty(); if (has) b.getCenter(v);
      pr.chainA.forEach((id, k) => { par[id] = k ? pr.chainA[k - 1] : null; if (has) { const a = at[id] = at[id] || [0, 0, 0, 0]; a[0] += v.x; a[1] += v.y; a[2] += v.z; a[3]++; } });
    }
    const list = Object.keys(par).map(id => { const n = animNode[id], p = at[id]; return { id: +id, p: par[id], a: n.a.toArray(), ang: n.ang, d: n.d, c: n.c.toArray(), at: p && p.slice(0, 3).map(x => x / p[3]), name: M.names[id] }; });
    KIN_LOG = kinBuild(list);
    for (const n of list) {
      const t = animNode[n.id];
      if (n.kin) t.kin = n.kin;
      else if (n.path) { t.path = n.path; t.pc = new THREE.Vector3(...n.c); t.pz = new THREE.Vector3(...n.F.z); t.pe = new THREE.Vector3(...n.F.e); t.pf = new THREE.Vector3(...n.F.f); }
      t.why = n.why;
    }
    if (list.length) console.log('кинематика: ' + JSON.stringify(KIN_LOG.solved) + ', за фасадом ' + KIN_LOG.follow + ', двойников ' + KIN_LOG.twin + '; равномерно: ' + (Object.keys(KIN_LOG.plain).map(k => k + ' ×' + KIN_LOG.plain[k]).join('; ') || 'нет'));
    if (KIN_LOG.fail.length) console.warn('кинематика не сошлась, ход равномерный: ' + KIN_LOG.fail.join('; '));
  } catch (e) { console.warn('кинематика: ошибка, ход равномерный — ' + (e && e.message)); for (const id in animNode) { delete animNode[id].kin; delete animNode[id].path; } }
}
// доля поворота звена (или его путь) в момент t 0…1
function kinAt(tab, t) { const u = Math.max(0, Math.min(1, t)) * KIN_N, i = Math.min(KIN_N - 1, Math.floor(u)), k = u - i, a = tab[i], b = tab[i + 1]; return Array.isArray(a) ? a.map((v, j) => v + (b[j] - v) * k) : a + (b - a) * k; }
// <<< КИНЕМАТИКА

// ---------------- движение: у каждого звена своя дуга, звено внутри звена складывается ----------------
// Замер diag_14: «всё открыто» = внешнее ∘ … ∘ внутреннее, каждое снято при закрытых остальных, 0 мм.
const ONE = new THREE.Vector3(1, 1, 1);
function screwMatrix(n) {
  if (n.path) {                                        // звено едет не по дуге (фасад за петлями, HS)
    const w = kinAt(n.path, n.t), q = new THREE.Quaternion().setFromAxisAngle(n.pz, w[0]);
    return new THREE.Matrix4().compose(n.pc.clone().sub(n.pc.clone().applyQuaternion(q)).addScaledVector(n.pe, w[1]).addScaledVector(n.pf, w[2]), q, ONE);
  }
  const k = n.kin ? kinAt(n.kin, n.t) : n.t;
  const q = new THREE.Quaternion().setFromAxisAngle(n.a, n.ang * k);
  const p = n.c.clone().sub(n.c.clone().applyQuaternion(q)).addScaledVector(n.a, n.d * k);
  return new THREE.Matrix4().compose(p, q, ONE);
}
function poseAll() {
  if (LED.on && LED.baked && !TOUCH) LED.n = 0;   // открыли дверь / ящик — свет на деталях пересчитать (телефон держит готовый)
  for (const pr of moving) {
    const m = new THREE.Matrix4();
    for (const id of pr.chainA) m.multiply(screwMatrix(animNode[id]));   // внешнее слева, внутреннее справа
    pr.g.matrix.copy(m);
  }
}
const anims = [];   // {ids, from[], to, st}
function startAnim(ids, to) {
  if (!ids.length) return;
  // новое движение забирает эти узлы у прежних (иначе два движения тянут ящик в разные стороны)
  const S = new Set(ids);
  for (let k = anims.length - 1; k >= 0; k--) {
    const a = anims[k], keep = a.ids.map((id, j) => S.has(id) ? -1 : j).filter(j => j >= 0);
    if (keep.length === a.ids.length) continue;
    if (!keep.length) { anims.splice(k, 1); continue; }
    a.ids = keep.map(j => a.ids[j]); a.from = keep.map(j => a.from[j]);
  }
  anims.push({ ids, from: ids.map(id => animNode[id].t), to, st: performance.now() });
  need();
}
function tick() {
  if (!anims.length) return;
  for (let i = anims.length - 1; i >= 0; i--) {
    const a = anims[i];
    const k = Math.min(1, (performance.now() - a.st) / 900);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    a.ids.forEach((id, j) => { animNode[id].t = a.from[j] + (a.to - a.from[j]) * e; });
    if (k >= 1) anims.splice(i, 1);
  }
  poseAll(); need();
}
// щелчок по детали: внешнее подвижное звено и всё, что внутри него, — как в Базисе
// Если подвижное звено сидит в небольшой «системе» (ящик + его направляющие), открывается вся система:
// направляющая у Базиса лежит рядом с ящиком, а не внутри него. Система = владелец звена, если в нём
// деталей не больше чем в 2,5 раза больше, чем в самом звене (иначе это модуль — открываем только звено).
function toggleAt(i, to) {
  const ch = parts[i].chainA;
  if (!ch.length) return false;
  const top = ch[0], ids = scopeIds(i);
  const dir = to !== undefined ? to : (openTarget(top) ? 0 : 1);
  lastOpenDelay = 0;
  if (dir === 1) {
    // открываемое заденет уже открытое (две двери на одной стойке)? — сначала закрыть мешающее, потом открыть (29.09)
    const blk = blockersOf(ids);
    if (blk.length) {
      startAnim(blk, 0);
      const list = [...ids];
      for (const id of list) pendingOpen.add(id);
      setTimeout(() => { for (const id of list) pendingOpen.delete(id); startAnim(list, 1); }, 900);
      lastOpenDelay = 900;
      return true;
    }
  }
  startAnim([...ids], dir);
  return true;
}
// всё, что движется вместе с деталью i по щелчку (фасад + его петли, ящик + направляющие) — одно правило
// и для щелчка, и для закрытия мешающей двери (иначе петли оставались открытыми, 29.09)
function scopeIds(i) {
  const ch = parts[i].chainA;
  const top = ch[0], ids = new Set(), h = parts[i].h;
  const pIdx = h.indexOf(top) + 1, P = pIdx < h.length ? h[pIdx] : null;
  let scope = top;
  if (P !== null && (!M.ntype || M.ntype[P] !== 'layer') && partsUnder(P).length <= 2.5 * partsUnder(top).length) scope = P;
  // как в Базисе: самый внешний блок с анимацией (даже нулевой) запускает всё движение внутри себя (фасад + петли)
  if (M.grp && M.grp.length) {
    const G = new Set(M.grp);
    for (let k = h.length - 1; k >= 0; k--) if (G.has(h[k]) || animNode[h[k]]) { if (G.has(h[k])) scope = h[k]; break; }
  }
  for (const pr of moving) {
    if (!pr.h.includes(scope)) continue;
    const k = scope === top ? pr.chainA.indexOf(top) : 0;
    for (let q = Math.max(0, k); q < pr.chainA.length; q++) ids.add(pr.chainA[q]);
  }
  return ids;
}
let lastOpenDelay = 0;
const pendingOpen = new Set();
// положение детали при заданных долях открывания её звеньев (tOf(id) → 0…1)
function poseOf(pr, tOf) {
  const m = new THREE.Matrix4();
  for (const id of pr.chainA) m.multiply(screwMatrix(Object.assign({}, animNode[id], { t: tOf(id) })));
  return m;
}
function panelBox(pr, m) {
  const b = new THREE.Box3();
  for (const me of pr.meshes) { const g = me.geometry; if (!g.boundingBox) g.computeBoundingBox(); b.union(g.boundingBox.clone().applyMatrix4(m)); }
  return b;
}
// какие открытые звенья окажутся на пути открываемых ids: путь проходим шагом 1/12, детали — панели
function blockersOf(ids) {
  const S = new Set(ids), mine = [], others = new Map();
  for (const pr of moving) {
    if (pr.kind !== 'p') continue;
    if (pr.chainA.some(id => S.has(id))) { mine.push(pr); continue; }
    const t0 = pr.chainA[0];
    // открытое или ещё не доехавшее до закрытия (лёгкие размеры закрывают прежнюю дверь в тот же миг)
    if (openTarget(t0) || animNode[t0].t > 0.05) { if (!others.has(t0)) others.set(t0, []); others.get(t0).push(panelBox(pr, pr.g.matrix).expandByScalar(-1)); }
  }
  if (!others.size || !mine.length) return [];
  const hit = new Set();
  for (let s = 1; s <= 12; s++) {
    const f = s / 12;
    for (const pr of mine) {
      const b = panelBox(pr, poseOf(pr, id => S.has(id) ? f : animNode[id].t));
      for (const [t0, boxes] of others) if (!hit.has(t0) && boxes.some(q => q.intersectsBox(b))) hit.add(t0);
    }
  }
  // закрываем мешающее звено целиком, со всем, что внутри его системы
  const out = new Set();
  for (const t0 of hit) { const pr = moving.find(q => q.chainA[0] === t0); if (pr) for (const id of scopeIds(pr.i)) out.add(id); }
  return [...out];
}
// открыт ли узел — по тому, КУДА он сейчас едет, а не по тому, где он в эту долю секунды
// (щелчок посреди выезда считал ящик закрытым: соседний не закрывался, размеры ложились на закрытый, 29.09)
function openTarget(id) {
  if (pendingOpen.has(id)) return true;
  for (let k = anims.length - 1; k >= 0; k--) { const a = anims[k], j = a.ids.indexOf(id); if (j >= 0) return a.to === 1; }
  return animNode[id].t > 0.5;
}

// ---------------- камера ----------------
const view = { yaw: 0.7, pitch: 0.28, dist: 1000, target: new THREE.Vector3(), persp: true };
// Глубина показа начиналась от самого глаза — издалека зазоры меньше миллиметра не различались, и деталь проблёскивала сквозь ту, что
// перед ней (Алексей 29.12: держатели сквозь профиль Gola). Начинается на полпути до модели; NEAR_OUT — запас на то, что выходит
// за закрытую модель к глазу (открытые двери, ящики, размеры): до метра наружу не срезается ни с какого расстояния
const sceneBox = new THREE.Box3(), NEAR_OUT = 1000;
function nearFor(pos, dist) { const d = sceneBox.isEmpty() ? 0 : sceneBox.distanceToPoint(pos); return Math.max(1, dist / 200, (d - NEAR_OUT) / 2); }
function viewHeight() { return 2 * view.dist * Math.tan(THREE.MathUtils.degToRad(persp.fov / 2)); }
function place() {
  const { yaw, pitch, dist, target } = view;
  const pos = new THREE.Vector3(Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw))
    .multiplyScalar(dist).add(target);
  const f = target.clone().sub(pos).normalize();
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const up = new THREE.Vector3().crossVectors(right, f).normalize();   // верно и при взгляде строго сверху
  cam = view.persp ? persp : ortho;
  cam.position.copy(pos); cam.up.copy(up); cam.lookAt(target);
  const asp = innerWidth / innerHeight;
  // центр вида — середина свободного места (без панели структуры и нижней строки кнопок)
  const fr = freeRect(), ox = -(fr.x0 + fr.x1 - innerWidth) / 2, oy = -(fr.y0 + fr.y1 - innerHeight) / 2;
  persp.aspect = asp; persp.near = nearFor(pos, dist); persp.far = dist + rad * 60;
  persp.setViewOffset(innerWidth, innerHeight, ox, oy, innerWidth, innerHeight);
  const h = viewHeight();
  ortho.left = -h * asp / 2; ortho.right = h * asp / 2; ortho.top = h / 2; ortho.bottom = -h / 2;
  ortho.near = -rad * 60; ortho.far = rad * 60;
  ortho.setViewOffset(innerWidth, innerHeight, ox, oy, innerWidth, innerHeight);
  updCube(right, up, f.clone().negate());
  updRuler(); if (drawOn) drawInfo(); need();
}

// ---------------- кубик видов ----------------
// Справа вверху, как у веб-просмотра Базиса: поворачивается вместе с моделью, подписи по-английски,
// из угла — оси X красная, Y зелёная, Z синяя. Нажал на грань — строгий вид с этой стороны;
// потянул кубик — модель вращается. Грань и её вид: FRONT — спереди (+Z), RIGHT — справа (+X), TOP — сверху (+Y).
const CUBE_FACES = [
  ['FRONT', 'rotateY(0deg)', 0, 0], ['BACK', 'rotateY(180deg)', Math.PI, 0],
  ['RIGHT', 'rotateY(90deg)', Math.PI / 2, 0], ['LEFT', 'rotateY(-90deg)', -Math.PI / 2, 0],
  ['TOP', 'rotateX(90deg)', 0, Math.PI / 2], ['BOTTOM', 'rotateX(-90deg)', 0, -Math.PI / 2],
];
let cubeMoved = false;
function initCube() {
  const cb = document.querySelector('#vcube .cb');
  for (const [name, rot, yaw, pitch] of CUBE_FACES) {
    const f = document.createElement('div'); f.className = 'cf'; f.textContent = name;
    f.style.transform = rot + ' translateZ(var(--ch))';
    f.onclick = e => { e.stopPropagation(); if (cubeMoved) return; strictView(yaw, pitch); };
    cb.appendChild(f);
  }
  // потянуть кубик — вращать модель (и выйти из строгого вида)
  const w = $('vcube'); let st = null;
  // палец/мышь захватываем только когда кубик потянули: захват сразу при нажатии забирал щелчок у грани
  w.addEventListener('pointerdown', e => { e.stopPropagation(); st = { x: e.clientX, y: e.clientY }; cubeMoved = false; });
  w.addEventListener('pointermove', e => {
    if (!st) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!cubeMoved && Math.hypot(dx, dy) < 5) return;
    if (drawOn && (drawLines || metalCur !== null)) return;   // креслення: только строгие виды, кубик не вращает (и на листе в цвете)
    if (!cubeMoved) try { w.setPointerCapture(e.pointerId); } catch (er) {}
    cubeMoved = true; st = { x: e.clientX, y: e.clientY };
    if (view.strict) view.strict = false;
    leaveStrict();
    orbit(dx * 1.6, dy * 1.6); place();
  });
  const end = () => { st = null; };
  w.addEventListener('pointerup', end); w.addEventListener('pointercancel', end);
  w.addEventListener('pointerleave', e => { if (!cubeMoved) st = null; });
}
// r, u, b — направления «вправо», «вверх» и «на смотрящего» в осях модели
function updCube(r, u, b) {
  const cb = document.querySelector('#vcube .cb'); if (!cb) return;
  // грани кубика заданы в осях страницы (вниз — плюс), модель — вверх плюс: y переворачиваем
  const m = [r.x, -u.x, b.x, 0, -r.y, u.y, -b.y, 0, r.z, -u.z, b.z, 0, 0, 0, 0, 1];
  cb.style.transform = 'matrix3d(' + m.map(v => Math.abs(v) < 1e-9 ? 0 : v.toFixed(6)).join(',') + ')';
  // оси из переднего нижнего левого угла кубика
  const H = 22, L = 36, P = v => [v.dot(r), -v.dot(u)];
  const o = new THREE.Vector3(-H, -H, H), [ox, oy] = P(o);
  const ax = [['X', new THREE.Vector3(1, 0, 0), '#e0301e'], ['Y', new THREE.Vector3(0, 1, 0), '#2e9a3a'], ['Z', new THREE.Vector3(0, 0, 1), '#2b6cb0']];
  let s = '';
  for (const [n, d, c] of ax) {
    const [x, y] = P(o.clone().addScaledVector(d, L));
    s += `<line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>` +
         `<text x="${(ox + (x - ox) * 1.18).toFixed(1)}" y="${(oy + (y - oy) * 1.18 + 3.5).toFixed(1)}" fill="${c}" font-size="10" font-weight="700" text-anchor="middle">${n}</text>`;
  }
  $('vaxes').innerHTML = s;
}
function freeRect() {
  const t = $('tree');
  const open = t && !t.classList.contains('hidden');
  // значки наверху лежат поверх модели маленькой строкой — модель под них не сдвигаем
  // структура слева; на телефоне она прозрачная и модель под ней не двигаем (иначе модель уезжает за край)
  const x0 = open && !TOUCH ? t.offsetWidth : 0;
  // креслення: сверху лента и строка значков, справа панель листов, снизу строка-подсказка — лист посередине
  if (drawOn) return { x0, x1: innerWidth - $('dpanel').offsetWidth - 12, y0: ribBottom() + 8 + $('dstrip').offsetHeight + 8, y1: barTop() - 10 };
  return { x0, x1: innerWidth, y0: 0, y1: innerHeight };
}
// «нажата» — только пометка on; остальные пометки кнопки (например «прятать в ⋯») не трогаем
const setOn = (id, v) => $(id).classList.toggle('on', !!v);
function setPersp(on) { view.persp = on; setIcon('bCam', on ? 'persp' : 'ortho'); place(); }
// строгий вид (грань кубика): на телефоне не поворачивается — один палец двигает, два приближают;
// обратно к вращению — потянуть кубик или «камера» → перспектива / без перспективы
// Повернул модель из прямого вида — снова перспектива: вращать без перспективы (аксонометрией) нельзя, кнопку убрали
// (Алексей 11.12). В кресленні вид свой — не трогаем.
function leaveStrict() { if (drawOn) return; view.strict = false; if (!view.persp) setPersp(true); }
function strictView(yaw, pitch) { view.strict = true; view.yaw = yaw; view.pitch = pitch; setPersp(false); if (drawOn) fitSheet(); else fitVisible(); }

// точка под курсором на плоскости цели (для масштаба к курсору и сдвига)
function onTargetPlane(cx, cy) {
  const ndc = new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, cam);
  const n = cam.getWorldDirection(new THREE.Vector3());
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, view.target);
  return rc.ray.intersectPlane(pl, new THREE.Vector3());
}

function visibleBox(onlySel) {
  const b = new THREE.Box3();
  root.updateMatrixWorld(true);
  const list = onlySel ? selSet : parts.map((p, i) => i);
  for (const i of list) {
    const p = parts[i];
    if (!onlySel && !p.g.visible) continue;
    b.expandByObject(p.g);
  }
  return b;
}
function fitBox(b) {
  if (b.isEmpty()) return;
  const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  view.target.copy(c);
  // по экранной проекции рамки: сколько места она занимает по ширине и высоте окна
  const r = Math.max(s.x, s.y, s.z, 100) * 0.5;
  const pts = [];
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z));
  const f = new THREE.Vector3(Math.cos(view.pitch) * Math.sin(view.yaw), Math.sin(view.pitch), Math.cos(view.pitch) * Math.cos(view.yaw));
  const right = new THREE.Vector3(Math.cos(view.yaw), 0, -Math.sin(view.yaw));
  const up = new THREE.Vector3().crossVectors(right, f.clone().negate()).normalize();
  let w = 0, h = 0;
  for (const p of pts) { const d = p.clone().sub(c); w = Math.max(w, Math.abs(d.dot(right))); h = Math.max(h, Math.abs(d.dot(up))); }
  const fr = freeRect(), fw = fr.x1 - fr.x0, fh = fr.y1 - fr.y0;
  const hView = Math.max(h, w * fh / fw) * 2 * 1.08 * innerHeight / fh;   // с полями 8 % в свободном месте
  view.dist = hView / (2 * Math.tan(THREE.MathUtils.degToRad(persp.fov / 2))) + (view.persp ? r : 0);
  place();
}
function fitVisible() { fitBox(visibleBox(false)); }

// ---------------- видимость ----------------
// «сховати фасади»: всё, что внутри блока с дверной меткой салона (выгрузка пишет их в M.door), — целиком,
// с петлями, линиями и демпферами внутри; фальш-панели и внутренние ящики меток не имеют (Алексей 29.09)
let hideFac = false;
function effVisible(p) {
  if (p.hidden) return false;
  if (hideFac && p.isDoor) return false;
  if (p.isF && !showF) return false;
  if (p.isB && !showB) return false;
  if (p.isL && !showL) return false;
  for (const id of p.v) if (nodes[id].hidden) return false;
  return true;
}
function applyVis() {
  let any = false;
  for (const p of parts) { p.g.visible = effVisible(p); if (p.hidden) any = true; }
  for (const k in nodes) if (nodes[k].hidden) any = true;
  const b = $('bShowAll'); if (b) b.style.display = any ? '' : 'none';   // «показать всё» — только когда что-то скрыто
  syncRoom(); syncTools(); need();
}
function showAll() {
  pushUndo();                                               // в кресленні — для Ctrl+Z
  for (const p of parts) p.hidden = false;
  for (const k in nodes) nodes[k].hidden = false;
  applyVis(); renderTree();
}
function hideSel() {
  pushUndo();
  if (selMany.length || selOne.length) { for (const id of selMany) nodes[id].hidden = true; for (const i of selOne) parts[i].hidden = true; }
  else if (selNode !== null) nodes[selNode].hidden = true;
  else for (const i of selSet) parts[i].hidden = true;
  clearSel(); applyVis(); renderTree();
}
function isolateSel() {
  if (!selSet.length) return;
  pushUndo();
  const keep = new Set(selSet);
  for (const k in nodes) nodes[k].hidden = false;
  parts.forEach((p, i) => { p.hidden = !keep.has(i); });
  applyVis(); renderTree();
}

// ---------------- выделение ----------------
let selIdx = -1, selLevel = -1, selSet = [], selNode = null, selMany = [], selOne = [];   // набор: шкафы (Shift) + отдельные детали (Ctrl)
const NCNT = {}, REP = {};
function initLevels() { for (const p of parts) for (const id of p.h) NCNT[id] = (NCNT[id] || 0) + 1; }
// уровни — по показанной цепочке v (без пустых обёрток), в ней объём растёт с каждым звеном
function sizeAt(i, k) { return k < 0 ? 1 : (NCNT[parts[i].v[k]] || 1); }
function upLevel(i, from) {
  const v = parts[i].v, cur = sizeAt(i, from);
  for (let k = from + 1; k < v.length; k++) if ((NCNT[v[k]] || 0) > cur) return k;
  return v.length ? v.length - 1 : -1;
}
function downLevel(i, from) {
  if (from < 0) return -1;
  const cur = sizeAt(i, from);
  for (let k = from - 1; k >= 0; k--) if ((NCNT[parts[i].v[k]] || 0) < cur) return k;
  return -1;
}
function partsUnder(id) { const out = []; parts.forEach((p, i) => { if (p.h.includes(id)) out.push(i); }); return out; }
// деталь, от которой построена цепочка в карточке: щелчки по звеньям цепочки её не меняют
let chainPart = -1;
function selectPart(i, level) {
  selIdx = i; selLevel = level; chainPart = i; selMany = []; selOne = [];
  const v = parts[i].v;
  if (level < 0 || !v.length) { selNode = null; selSet = [i]; selLevel = -1; }
  else { selNode = v[Math.min(level, v.length - 1)]; selSet = partsUnder(selNode); }
  paint(); revealInTree();
}
function selectNode(id) { selNode = id; selIdx = -1; chainPart = -1; selMany = []; selOne = []; selSet = partsUnder(id); paint(); renderTree(); }
// звено цепочки карточки: узел (блок, ящик, модуль…) или сама деталь
function selectChain(id) {
  const i = chainPart;
  if (id === null) { selectPart(i, -1); return; }
  const k = parts[i].v.indexOf(id);
  selIdx = i; selLevel = k; selNode = id; selMany = []; selOne = []; selSet = partsUnder(id);
  paint(); revealInTree();
}
function clearSel() { selIdx = -1; selSet = []; selNode = null; chainPart = -1; selMany = []; selOne = []; addMode = false; paint(); renderTree(); }
// Телефон: кнопка «＋ додати» в карточке — пока включена, касание работает как Shift на компьютере (Алексей 01.10).
// Снятое выделение выключает её.
let addMode = false;
function tapPick(i) { if (addMode) shiftPick(i); else stepSel(i); }
// Лестница сборочных единиц (Алексей 01.10): от детали вверх только по галочкам «сборочная единица» из Базиса —
// самая нижняя, потом та, в которую она входит, и так до верха. Нет галочек (выгрузки до 29.09 вечера) — подъёма нет.
function asmChain(i) {
  const out = [];
  if (!M.nasm) return out;
  const A = new Set(M.nasm), h = parts[i].h;
  for (let k = 0; k < h.length; k++) {
    if (!A.has(h[k])) continue;
    const r = REP[h[k]];
    if (r !== undefined && r >= 0 && !out.includes(r)) out.push(r);
  }
  return out;
}
// ступень выше: первая единица над деталью i, которая больше нынешнего выделения (cur — узел или null = сама деталь)
function asmAbove(i, cur) {
  const n0 = cur === null ? 1 : (NCNT[cur] || 0);
  for (const c of asmChain(i)) if (c !== cur && (NCNT[c] || 0) > n0) return c;
  return -1;
}
function rebuildMany() {
  selIdx = -1; selNode = null; chainPart = -1; selLevel = -1;
  const all = new Set(selOne); for (const n of selMany) for (const j of partsUnder(n)) all.add(j);
  selSet = [...all];
  if (!selSet.length) addMode = false;
  paint(); renderTree();
}
function seedMany() {                                       // уже выделенное обычным щелчком — первым в набор
  if (selMany.length || selOne.length) return;
  if (selNode !== null) selMany.push(selNode); else if (selIdx >= 0) selOne.push(selIdx);
}
// Набор (компьютер, показ через проектор): Ctrl+щелчок — добавить/убрать одну деталь; Delete прячет все.
function toggleOne(i) {
  const fresh = !selMany.length && !selOne.length;
  seedMany();
  if (fresh && selOne.length === 1 && selOne[0] === i) { rebuildMany(); return; }   // Ctrl по уже выделенной — остаётся
  const at = selOne.indexOf(i);
  if (at >= 0) selOne.splice(at, 1); else selOne.push(i);
  rebuildMany();
}
// Shift+щелчок: по невыделенной детали — добавить её самую нижнюю сборочную единицу; по выделенной — поднять ту
// единицу на ступень выше (выделенное внутри неё вливается); выше некуда — снять её из набора (Алексей 01.10).
function shiftPick(i) {
  seedMany();
  const own = selMany.find(n => partsUnder(n).includes(i));
  const cur = own !== undefined ? own : (selOne.includes(i) ? null : undefined);
  if (cur === undefined) {                                  // ещё не выделена
    const c = asmAbove(i, null);
    if (c < 0) selOne.push(i); else addUnit(c);
  } else {
    const c = asmAbove(i, cur);
    if (cur === null) selOne.splice(selOne.indexOf(i), 1); else selMany.splice(selMany.indexOf(cur), 1);
    if (c >= 0) addUnit(c);
  }
  rebuildMany();
}
function addUnit(c) {                                       // единица поглощает выделенное внутри себя
  const inside = new Set(partsUnder(c));
  selMany = selMany.filter(n => !partsUnder(n).every(j => inside.has(j)));
  selOne = selOne.filter(j => !inside.has(j));
  selMany.push(c);
}
// Телефон: касание детали — деталь, каждое следующее по ней же — сборочная единица ступенью выше, после самой
// верхней — снять (Алексей 01.10). У дверей и ящиков — долгим нажатием (короткое открывает).
function stepSel(i) {
  const plain = !selMany.length && !selOne.length;
  let cur;
  if (plain && selNode === null && selIdx === i) cur = null;
  else if (plain && selNode !== null && selSet.includes(i)) cur = selNode;
  else { selectPart(i, -1); return; }
  const c = asmAbove(i, cur);
  if (c < 0) { clearSel(); return; }
  const k = parts[i].v.indexOf(c);
  if (k >= 0) selectPart(i, k); else selectNode(c);
}
function paint() {
  if (findHi >= 0 && !(selNode === null && selSet.length === 1 && selSet[0] === findHi && !selMany.length && !selOne.length)) findOff();
  if (NOTE.on) notePick();
  const on = new Set(selSet);
  parts.forEach((p, i) => {
    for (const m of p.meshes) {
      if (drawOn && m.userData.mat) { if (!m.userData.glass) m.material = on.has(i) ? DRAW_SEL : DRAW_MAT; continue; }
      if (isFound(i) || p.noteOn) continue;              // найденная поиском / с заметкой — свой сплошной цвет (findLook, noteLook)
      if (m.userData.led && LED.on) continue;              // горящая лента — своим светом
      m.material.emissive.setHex(on.has(i) ? 0x2b6cb0 : 0x000000);
      m.material.emissiveIntensity = on.has(i) ? 0.45 : 0;
    }
  });
  const d = $('card');
  if (!selSet.length) { d.style.display = 'none'; need(); gabShow(); if (!drawOn) placeTools(); return; }
  d.style.display = 'block';
  let title, sub;
  const num = d => d ? ' · № ' + d : '';                 // обозначение из Базиса — номер как на этикетке
  if (selMany.length || selOne.length) {
    title = 'вибрано: ' + (selMany.length + selOne.length);
    sub = selMany.map(id => nodes[id].name).concat(selOne.map(i => parts[i].n + num(parts[i].d))).join('; ');
  } else if (selNode === null) {
    const p = parts[selSet[0]];
    title = p.n; sub = (KIND[p.kind] || '') + num(p.d);
  } else {
    title = nodes[selNode].name; sub = selSet.length + ' об’єктів' + num(M.ndes && M.ndes[selNode]);
  }
  // одна деталь: ссылка поставщика (фурнитура / профиль) и чертёж панели во весь экран (монтажники 30.10)
  const one = !selMany.length && !selOne.length ? (selNode === null ? selSet[0] : -1) : -1;
  const url = one >= 0 ? linkOf(one) : (selNode !== null && !selMany.length && !selOne.length ? nodeLink(selNode) : '');
  const canPd = one >= 0 && (parts[one].kind === 'p' || parts[one].kind === 'b');   // панель и профиль (вырезы в профиле, 30.10)
  d.innerHTML = '<b></b><small></small><div class="chain"></div><div class="cbtn">' + (TOUCH ? '<button title="сховати">' + ICON.hide + '</button><button title="тільки це">' + ICON.only + '</button>' : '<button>сховати</button><button>тільки це</button>') +
    (TOUCH ? '<button title="додати до вибраного" class="add' + (addMode ? ' on' : '') + '">' + ICON.plus + '</button>' : '') +
    (canPd ? '<button title="креслення" class="pd">' + ICON.sheet + '<span>креслення</span></button>' : '') +
    (url ? '<button title="сайт" class="url">' + ICON.link + '<span>сайт</span></button>' : '') + '</div>';
  d.children[0].textContent = title || '(без назви)';
  d.children[1].textContent = sub || '';
  // телефон: карточка низкая — номер в строке названия, материал одной строкой, касание по нему раскрывает (Алексей 21.12)
  if (TOUCH && one >= 0) { d.children[0].textContent = (title || '(без назви)') + num(parts[one].d); d.children[1].style.display = 'none'; }
  // материал детали одной строкой: «ДСП 18 мм · Кроношпан K003 PW Дуб Крафт золотой» + краска (Алексей 10.12: менеджеры
  // спрашивают «это ДСП или МДФ, какой цвет», а в карточке не было ничего)
  if (one >= 0) { const t = matLine(one); if (t) { const el = document.createElement('div'); el.className = 'mt'; el.textContent = t; if (TOUCH) el.onclick = e => { e.stopPropagation(); el.classList.toggle('open'); placeTools(); }; d.insertBefore(el, d.children[2]); } }
  // облицована по пласти (сэндвич, сращивание): толщина по слоям и их материалы (выгрузка с 30.10, od.ly снизу вверх)
  const ly = one >= 0 && M.objs[one].ly;
  if (ly && ly.length > 1) {
    const sum = ly.reduce((s, x) => s + x[0], 0), el = document.createElement('div'); el.className = 'ly';
    el.innerHTML = '<span></span><small></small>';
    el.children[0].textContent = 'шари: ' + ly.map(x => fmtN(x[0])).join(' + ') + ' = ' + fmtN(sum) + ' мм';
    el.children[1].textContent = ly.map(x => fmtN(x[0]) + ' — ' + (x[1] || '?').replace(/\s*\|.*$/, '')).join(' · ');
    el.title = ly.map(x => fmtN(x[0]) + ' мм — ' + x[1] + (x[2] ? ' (основа)' : '')).join('\n');
    d.insertBefore(el, d.children[2]);
  }
  // цепочка «изделие ▸ модуль ▸ ящик ▸ фасад»: щелчок по звену выделяет весь этот узел,
  // «скрыть» / «только это» работают для выделенного звена; цепочка остаётся, можно ходить вверх-вниз
  const ch = d.querySelector('.chain');
  const add = (text, on, cur) => {
    if (ch.childNodes.length) ch.appendChild(document.createTextNode(' ▸ '));
    const a = document.createElement('span'); a.className = 'lnk' + (cur ? ' cur' : ''); a.textContent = text || '(без назви)';
    a.onclick = e => { e.stopPropagation(); on(); };
    ch.appendChild(a);
  };
  if (selMany.length || selOne.length) {
    // набор шкафов и деталей: цепочки нет
  } else if (chainPart >= 0 && selSet.includes(chainPart)) {
    const p = parts[chainPart];
    for (const id of p.v.slice().reverse()) add(M.names[id], () => selectChain(id), selNode === id);
    add(p.n, () => selectChain(null), selNode === null);
  } else {
    const any = parts[selSet[0]], chainOf = selNode === null ? any.v : any.v.slice(Math.max(0, any.v.indexOf(selNode)));
    for (const id of chainOf.slice().reverse()) add(M.names[id], () => selectNode(id), selNode === id);
  }
  const bs = d.querySelectorAll('.cbtn button');
  bs[0].onclick = () => hideSel();
  bs[1].onclick = () => { isolateSel(); clearSel(); fitVisible(); };
  zvCardBtn(d); const bz = d.querySelector('.zvc'); if (bz) bz.title = 'зауваження';
  const ba = d.querySelector('.cbtn .add'); if (ba) ba.onclick = e => { e.stopPropagation(); addMode = !addMode; ba.classList.toggle('on', addMode); };
  const bp = d.querySelector('.cbtn .pd'); if (bp) bp.onclick = e => { e.stopPropagation(); pdOpen(one); };
  const bu = d.querySelector('.cbtn .url'); if (bu) bu.onclick = e => { e.stopPropagation(); window.open(url, '_blank', 'noopener'); };
  need(); gabShow(); if (!drawOn) placeTools();
}
// вид материала: класс из базы (выгрузка с 10.12, M.mcl); у плит («листовые») ДСП / МДФ / ДВП — по имени, как торцы в выгрузке;
// старая выгрузка без классов — только если вид есть в самом имени
const MAT_CLS = { 'КАМЕНЬ': 'камінь', 'МЕТАЛ': 'метал', 'СТЕКЛО И ЗЕРКАЛО': 'скло', 'ДЕРЕВО': 'дерево', 'ФАНЕРА': 'фанера', 'ТЕКСТИЛЬ': 'текстиль' };
function matClean(s) {
  return String(s || '').split(/[\r\n]/)[0].replace(/^\s*\[#\]\s*/, '').replace(/\s+\d{4,}\s*$/, '')
    .replace(/\s*\d{3,4}\s*[xх×*]\s*\d{3,4}(\s*[xх×*]\s*[\d.,]+)?\s*мм(?![а-яa-z])/i, '').replace(/\s+/g, ' ').trim();
}
function plateKind(n) {
  if (/ХДФ|HDF/i.test(n)) return 'ХДФ';
  if (/ДВП/i.test(n)) return 'ДВП';
  if (/AGT/i.test(n)) return 'МДФ (AGT)';
  if (/МДФ|MDF/i.test(n)) return 'МДФ';
  if (/HPL|компакт|Fenix/i.test(n)) return 'HPL';
  if (/ДСП|ЛДСП/i.test(n)) return 'ДСП';
  return '';
}
function matLine(i) {
  const od = M.objs[i]; if (!od || od.mn === undefined || !M.mnames) return '';
  const raw = String(M.mnames[od.mn] || ''), name = matClean(raw); if (!name) return '';
  const cls = M.mcl ? M.mcl[od.mn] : undefined;
  let kind = cls ? (MAT_CLS[cls] || (cls === 'ЛИСТОВЫЕ МАТЕРИАЛЫ' ? (plateKind(raw) || 'ДСП') : '')) : plateKind(raw);
  if (kind && name.toUpperCase().startsWith(kind.toUpperCase())) kind = '';   // «МДФ 19 …» — вид уже в имени
  const th = od.k === 'p' && od.th ? fmtN(od.th) + ' мм' : '';
  let s = (kind ? kind + (th ? ' ' + th : '') + ' · ' : th ? th + ' · ' : '') + name;
  if (od.pt !== undefined && M.mnames[od.pt]) s += '\nфарба: ' + matClean(M.mnames[od.pt]);
  return s;
}
// ссылка поставщика: своя у детали (выгрузка — od.u), иначе от ближайшей сборки фурнитуры над ней (петля для «основы»)
function linkOf(i) {
  if (!M.urls) return '';
  const od = M.objs[i]; if (od.u !== undefined) return M.urls[od.u] || '';
  for (const id of parts[i].h) { const r = nodeLink(id); if (r) return r; }
  return '';
}
function nodeLink(id) { return M.urls && M.nurl && M.nurl[id] !== undefined ? M.urls[M.nurl[id]] || '' : ''; }
// любая смена выделения (щелчок, Tab, Ctrl, дерево, цепочка карточки) проходит через paint → габарит следует за ней

// ---------------- дерево ----------------
const tbody = $('tbody');
function nodeRow(nd, depth) {
  const r = document.createElement('div');
  r.className = 'tr' + (selNode === nd.id || selMany.includes(nd.id) ? ' sel' : '') + (nodeOff(nd) ? ' off' : '');
  r.style.paddingLeft = (4 + depth * 14) + 'px';
  const hasKids = nd.kids.length + nd.parts.length > 0;
  r.innerHTML = '<span class="cr"></span><input type="checkbox"><span class="nm"></span><span class="tp"></span>';
  r.children[0].textContent = hasKids ? (nd.open ? '▾' : '▸') : '';
  r.children[1].checked = !nd.hidden;
  r.children[2].textContent = nd.name;
  r.children[3].textContent = ((M.ntype && NTYPE[M.ntype[nd.id]]) || 'вузол') + ' · ' + nd.count;
  r.children[0].onclick = e => { e.stopPropagation(); nd.open = !nd.open; renderTree(); };
  r.children[1].onclick = e => { e.stopPropagation(); pushUndo(); nd.hidden = !r.children[1].checked; applyVis(); renderTree(); };
  r.onclick = () => selectNode(nd.id);
  r.ondblclick = () => { selectNode(nd.id); fitBox(visibleBox(true)); };
  return r;
}
function partRow(i, depth) {
  const p = parts[i];
  const r = document.createElement('div');
  r.className = 'tr' + ((selNode === null && !selMany.length && selSet.includes(i)) || selOne.includes(i) ? ' sel' : '') + (effVisible(p) ? '' : ' off');
  r.style.paddingLeft = (4 + depth * 14) + 'px';
  r.innerHTML = '<span class="cr"></span><input type="checkbox"><span class="nm"></span><span class="tp"></span>';
  r.children[1].checked = !p.hidden;
  r.children[2].textContent = p.n || '(без назви)';
  r.children[3].textContent = KIND[p.kind] || '';
  r.children[1].onclick = e => { e.stopPropagation(); pushUndo(); p.hidden = !r.children[1].checked; applyVis(); renderTree(); };
  r.onclick = () => selectPart(i, -1);
  r.ondblclick = () => { selectPart(i, -1); fitBox(visibleBox(true)); };
  return r;
}
function nodeOff(nd) {
  for (let id = nd.id; id !== -1; id = nodes[id].parent) if (nodes[id].hidden) return true;
  return false;
}
function renderTree() {
  if ($('tree').classList.contains('hidden')) return;
  const q = $('q').value.trim().toLowerCase();
  const frag = document.createDocumentFragment();
  if (q) {
    let n = 0;
    for (const k in nodes) if (nodes[k].name.toLowerCase().includes(q) && n++ < 300) frag.appendChild(nodeRow(nodes[k], 0));
    parts.forEach((p, i) => {
      if (n >= 300) return;
      if ((p.n || '').toLowerCase().includes(q)) { frag.appendChild(partRow(i, 0)); n++; }
    });
  } else {
    const walk = (ids, pis, depth) => {
      for (const id of ids) {
        const nd = nodes[id]; frag.appendChild(nodeRow(nd, depth));
        if (nd.open) walk(nd.kids, nd.parts, depth + 1);
      }
      for (const i of pis) frag.appendChild(partRow(i, depth));
    };
    walk(rootKids, rootParts, 0);
  }
  const st = tbody.scrollTop;
  tbody.replaceChildren(frag);
  tbody.scrollTop = st;
}
function revealInTree() {
  if (selIdx >= 0) {
    const h = parts[selIdx].v;
    const upto = selNode === null ? 0 : h.indexOf(selNode) + 1;
    for (let k = h.length - 1; k >= upto; k--) nodes[h[k]].open = true;
  }
  renderTree();
  const s = tbody.querySelector('.tr.sel');
  if (s) s.scrollIntoView({ block: 'nearest' });
}

// ---------------- линейка ----------------
let ruler = false, rp = [], rline = null;
// Точка рулетки — всегда угол (вершина) детали; в произвольное место поверхности точка не ставится.
// Углы берутся у ВСЕХ деталей рядом с курсором, а не только у той, что под ним (замечание 26.09: у раздвижки
// под курсором неподвижная часть — к двери было не прицепиться). Угол, закрытый от глаза другой поверхностью,
// не берётся (цепляло задний угол вместо переднего). Из видимых — ближайший к курсору; если несколько почти
// в одной точке экрана — тот, что ближе к смотрящему.
const SNAP_R = [40, 150];          // сначала ищем в круге 40 точек экрана, не нашли — в 150
let curMode = 1;
function uniqVerts(m) {            // у каждого угла несколько треугольников — считаем угол один раз
  if (m.userData.uv) return m.userData.uv;
  const pos = m.geometry.attributes.position, seen = new Set(), out = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = Math.round(x * 10) + ',' + Math.round(y * 10) + ',' + Math.round(z * 10);
    if (seen.has(k)) continue; seen.add(k); out.push(x, y, z);
  }
  return (m.userData.uv = new Float32Array(out));
}
function shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
const occRay = new THREE.Raycaster();
// угол виден, если между глазом и ним нет непрозрачной поверхности (в режимах «полупрозрачно» и «рёбра» видно всё)
function pointVisible(p) {
  if (curMode !== 1) return true;
  const dir = cam.getWorldDirection(new THREE.Vector3());
  let from, dist;
  if (cam.isPerspectiveCamera) { from = cam.position.clone(); dist = p.distanceTo(from); dir.copy(p).sub(from).normalize(); }
  else { dist = rad * 30; from = p.clone().addScaledVector(dir, -dist); }
  occRay.set(from, dir); occRay.near = 0; occRay.far = dist - (1 + dist * 0.0005);
  for (const h of occRay.intersectObjects(picks, false)) {
    const mt = h.object.material;
    if (!mt.visible || mt.transparent || cutAway(h.point)) continue;
    if (shown(h.object)) return false;
  }
  return true;
}
let snapHole = false;              // последняя точка snapAt — центр отверстия (для подписи «центр отвору»)
// Разбор набора рёбер детали (один раз, в его осях):
// circ — круглые отверстия, вырезанные в самой детали (не сверление из выгрузки): замкнутые кольца рёбер, все точки на одном
//   расстоянии от середины; центр кольца — точка рулетки «центр отвору» (19.11: у трубы с дыркой цеплялся край круга);
// corn — настоящие углы: где сходятся рёбра разных направлений. Точки посреди прямого ребра (их даёт разбивка грани
//   на треугольники) и точки колец углами не считаются.
function edgeGraph(ln) {
  if (ln.userData.eg) return ln.userData.eg;
  const pos = ln.geometry.attributes.position, nodes = new Map(), circ = [], corn = [];
  const node = i => {
    const k = Math.round(pos.getX(i) * 100) + ',' + Math.round(pos.getY(i) * 100) + ',' + Math.round(pos.getZ(i) * 100);
    let n = nodes.get(k); if (!n) nodes.set(k, n = { p: new THREE.Vector3().fromBufferAttribute(pos, i), nb: [] });
    return n;
  };
  for (let i = 0; i + 1 < pos.count; i += 2) { const a = node(i), b = node(i + 1); if (a !== b) { a.nb.push(b); b.nb.push(a); } }
  const seen = new Set(), ring = new Set();
  for (const n of nodes.values()) {
    if (seen.has(n) || n.nb.length !== 2) continue;
    const loop = [n]; seen.add(n);
    let prev = n, cur = n.nb[0], closed = false;
    while (cur && cur.nb.length === 2 && loop.length < 720) {
      if (cur === n) { closed = true; break; }
      if (seen.has(cur)) break;
      seen.add(cur); loop.push(cur);
      const nx = cur.nb[0] === prev ? cur.nb[1] : cur.nb[0]; prev = cur; cur = nx;
    }
    if (!closed || loop.length < 8) continue;
    const c = new THREE.Vector3(); for (const q of loop) c.add(q.p); c.divideScalar(loop.length);
    let r = 0; for (const q of loop) r += q.p.distanceTo(c); r /= loop.length;
    if (r < 0.5 || loop.some(q => Math.abs(q.p.distanceTo(c) - r) > Math.max(0.05, r * 0.03))) continue;
    circ.push(c.x, c.y, c.z, r); for (const q of loop) ring.add(q);
  }
  const u = new THREE.Vector3(), w = new THREE.Vector3();
  for (const n of nodes.values()) {
    if (ring.has(n)) continue;
    let corner = false;
    for (let i = 0; i < n.nb.length && !corner; i++) {
      u.subVectors(n.nb[i].p, n.p).normalize();
      for (let j = i + 1; j < n.nb.length; j++) { w.subVectors(n.nb[j].p, n.p).normalize(); if (Math.abs(u.dot(w)) < 0.9998) { corner = true; break; } }
    }
    if (corner || n.nb.length === 1) corn.push(n.p.x, n.p.y, n.p.z);   // конец одиночного отрезка — тоже край
  }
  return (ln.userData.eg = { circ, corn });
}
// strict (рулетка «міряти»): углы — только настоящие, из рёбер детали (edgeGraph), а не любая вершина сетки
function snapAt(cx, cy, radii, strict) {
  root.updateMatrixWorld(true);
  const persp = cam.isPerspectiveCamera, fwd = cam.getWorldDirection(new THREE.Vector3());
  const pxPerMm = d => persp ? innerHeight / 2 / (d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)))
                             : innerHeight / (cam.top - cam.bottom);
  const toPx = s => [(s.x + 1) / 2 * innerWidth, (1 - s.y) / 2 * innerHeight];
  const c = new THREE.Vector3(), v = new THREE.Vector3(), s = new THREE.Vector3();
  for (const R of (radii || SNAP_R)) {
    // в одной точке экрана (сетка 2×2) держим только ближний к глазу угол: дальние за ним всё равно не видны,
    // а у мелкой фурнитуры сотни углов — без этого проверка видимости тонула в них
    const cell = new Map();
    for (const pr of parts) {
      if (pr.isL || !pr.g.visible || strict) continue;
      for (const m of pr.meshes) {
        if (!shown(m)) continue;
        // сначала грубо: шар вокруг куска на экране далеко от курсора — пропускаем весь кусок
        const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        c.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld);
        const depth = c.clone().sub(cam.position).dot(fwd), r = g.boundingSphere.radius;
        if (persp && depth <= r) { /* кусок у самого глаза — проверяем целиком */ }
        else {
          const [sx, sy] = toPx(s.copy(c).project(cam));
          if (Math.hypot(sx - cx, sy - cy) > r * pxPerMm(persp ? depth - r : 1) + R) continue;
        }
        const uv = uniqVerts(m), mw = m.matrixWorld;
        for (let i = 0; i < uv.length; i += 3) {
          v.set(uv[i], uv[i + 1], uv[i + 2]).applyMatrix4(mw);
          if (cutAway(v)) continue;
          s.copy(v).project(cam);
          if (s.z > 1 || s.z < -1) continue;
          const [px, py] = toPx(s), d = Math.hypot(px - cx, py - cy);
          if (d > R) continue;
          const key = Math.round(px / 2) + ',' + Math.round(py / 2), z = v.clone().sub(cam.position).dot(fwd), o = cell.get(key);
          if (!o || z < o.z) cell.set(key, { p: v.clone(), d, z });
        }
      }
    }
    // центры отверстий на поверхности (вход и выход оси) — тоже точки рулетки: от центра заклёпочной гайки / отверстия до
    // края трубы (Алексей 19.11: «гайку вижу, а как померить, где она — нет»). Точка в отверстии ближе к курсору — она
    for (const h of M.holes || []) for (const o of [0, 3]) {
      v.set(h[o], h[o + 1], h[o + 2]).applyMatrix4(root.matrixWorld);
      if (cutAway(v)) continue;
      s.copy(v).project(cam);
      if (s.z > 1 || s.z < -1) continue;
      const [px, py] = toPx(s), d = Math.hypot(px - cx, py - cy);
      if (d > R) continue;
      const key = 'h' + Math.round(px / 2) + ',' + Math.round(py / 2), z = v.clone().sub(cam.position).dot(fwd), oc = cell.get(key);
      if (!oc || z < oc.z) cell.set(key, { p: v.clone(), d, z, hole: true });
    }
    // центры колец-отверстий, вырезанных в детали (кольца — у всех наборов рёбер рядом с курсором)
    const circ = [];
    for (const pr of parts) {
      if (pr.isL || !pr.g.visible || !pr.edges) continue;
      for (const ln of pr.edges) {
        if (!shown(ln.parent)) continue;
        const g = ln.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        const sc = ln.matrixWorld.getMaxScaleOnAxis(), r = g.boundingSphere.radius * sc;
        c.copy(g.boundingSphere.center).applyMatrix4(ln.matrixWorld);
        const depth = c.clone().sub(cam.position).dot(fwd);
        if (!(persp && depth <= r)) {
          const [sx, sy] = toPx(s.copy(c).project(cam));
          if (Math.hypot(sx - cx, sy - cy) > r * pxPerMm(persp ? depth - r : 1) + R) continue;
        }
        const eg = edgeGraph(ln), cc = eg.circ, mw = ln.matrixWorld;
        for (let i = 0; i < cc.length; i += 4) {
          v.set(cc[i], cc[i + 1], cc[i + 2]).applyMatrix4(mw);
          circ.push({ c: v.clone(), r: cc[i + 3] * sc });
          if (cutAway(v)) continue;
          s.copy(v).project(cam);
          if (s.z > 1 || s.z < -1) continue;
          const [px, py] = toPx(s), d = Math.hypot(px - cx, py - cy);
          if (d > R) continue;
          const key = 'h' + Math.round(px / 2) + ',' + Math.round(py / 2), z = v.clone().sub(cam.position).dot(fwd), oc = cell.get(key);
          if (!oc || z < oc.z) cell.set(key, { p: v.clone(), d, z, hole: true });
        }
        if (strict) for (let i = 0; i < eg.corn.length; i += 3) {
          v.set(eg.corn[i], eg.corn[i + 1], eg.corn[i + 2]).applyMatrix4(mw);
          if (cutAway(v)) continue;
          s.copy(v).project(cam);
          if (s.z > 1 || s.z < -1) continue;
          const [px, py] = toPx(s), d = Math.hypot(px - cx, py - cy);
          if (d > R) continue;
          const key = Math.round(px / 2) + ',' + Math.round(py / 2), z = v.clone().sub(cam.position).dot(fwd), o = cell.get(key);
          if (!o || z < o.z) cell.set(key, { p: v.clone(), d, z });
        }
      }
    }
    // точка на самом кольце отверстия — не угол
    for (const [key, k] of cell) if (!k.hole && circ.some(q => Math.abs(k.p.distanceTo(q.c) - q.r) < 0.1)) cell.delete(key);
    const cand = [...cell.values()];
    if (!cand.length) continue;
    cand.sort((a, b) => a.d - b.d);
    let best = null, d0 = 0, tested = 0;
    for (const k of cand) {
      if (best && k.d > d0 + 4) break;
      if (++tested > 250) break;
      if (!pointVisible(k.p)) continue;
      // центр отверстия рядом с курсором важнее угла, даже если угол ближе к глазу (иначе к гайке не прицепиться)
      if (!best) { best = k; d0 = k.d; } else if (k.hole && !best.hole) best = k; else if (k.hole === best.hole && k.z < best.z - 0.5) best = k;
    }
    if (best) { snapHole = !!best.hole; return best.p; }
  }
  return null;
}
// ---------------- рулетка по граням ----------------
// Способ «грани» (основной, замечание 27.09): коснулся грани детали — она подсвечена и держится, на детали
// появляются два её больших размера (толщину не показываем). Ведёшь палец ко второй грани — подсвечивается
// только грань, параллельная первой; отпустил на ней — размер строго поперёк граней (на сколько утоплена полка
// от стойки). Коснулся пустого места — замер сброшен. Способ «точки» — прежний, от угла до угла.
let rmode = 'easy';                                    // для заказчика по умолчанию — лёгкие размеры
try { rmode = localStorage.getItem('viewerRMode2') || 'easy'; } catch (e) {}
// грани, рёбра и точки слиты в один способ «міряти» (19.11) — запомненный старый способ открывается как он
// «до стін» влит в «міряти» 11.12 — тоже
if (rmode === 'face' || rmode === 'edge' || rmode === 'point' || rmode === 'wall') rmode = 'meas';
let face1 = null, faceHov = null;
const partDims = [];
const PAR = 0.9995;                                   // «параллельно» — расхождение меньше 2°
function faceAt(cx, cy) {
  const h = pick(cx, cy); if (!h || !h.face) return null;
  const m = h.object, nl = h.face.normal.clone().normalize();
  const pl = m.worldToLocal(h.point.clone());
  const n = nl.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(m.matrixWorld)).normalize();
  return { m, nl, dl: nl.dot(pl), n, p: h.point.clone(), idx: m.userData.idx };
}
function sameFace(a, b) { return a.m.parent === b.m.parent && Math.abs(a.nl.dot(b.nl)) > PAR && Math.abs(Math.abs(a.dl) - Math.abs(b.dl)) < 0.3; }
// подсветка грани: все треугольники детали в той же плоскости
function faceHL(f, color, opacity) {
  const out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  for (const mm of parts[f.idx].meshes) {
    if (mm.parent !== f.m.parent) continue;
    const pos = mm.geometry.attributes.position;
    for (let i = 0; i + 2 < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
      n.subVectors(b, a).cross(e.subVectors(c, a)); const L = n.length(); if (L < 1e-9) continue; n.divideScalar(L);
      if (Math.abs(n.dot(f.nl)) < PAR || Math.abs(f.nl.dot(a) - f.dl) > 0.3) continue;
      out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  const hl = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  hl.renderOrder = 5; f.m.parent.add(hl); f.hl = hl; need();
  return hl;
}
function dropHL(f) { if (f && f.hl) { f.hl.parent.remove(f.hl); f.hl.geometry.dispose(); f.hl = null; need(); } }
// ведём палец/мышь: подсветить грань под ним (при выбранной первой — только параллельную)
function faceHover(cx, cy) {
  const f = faceAt(cx, cy);
  const ok = !!f && (!face1 || Math.abs(f.n.dot(face1.n)) > PAR) && !(face1 && sameFace(f, face1));
  if (faceHov && !(ok && sameFace(faceHov, f))) { dropHL(faceHov); faceHov = null; }
  if (ok && !faceHov) { faceHov = f; faceHL(f, 0x2b6cb0, 0.35); }
  return f;
}
function faceHoverEnd() { dropHL(faceHov); faceHov = null; }
function setFace1(f) {
  clearFace1(); face1 = f; faceHL(f, DIMC, 0.45); showPartDims(f.idx);
  $('st').textContent += ' — торкніться другої грані, паралельної першій (порожнє місце — скинути)'; showPending();
}
function clearFace1() { dropHL(face1); face1 = null; showPending(); }
// отпустили на грани (или мимо)
function faceClick(f, mouse) {
  if (!f) { if (face1) { clearFace1(); $('st').textContent = 'рулетка: торкніться грані деталі'; } return; }
  if (!face1) { setFace1(f); return; }
  if (sameFace(f, face1)) return;
  if (Math.abs(f.n.dot(face1.n)) <= PAR) { toast('ця грань не паралельна першій — виберіть підсвічену паралельну'); return; }
  // расстояние между плоскостями — по нормали первой грани; размер от точки касания второй грани до первой плоскости
  const n1 = face1.n.clone(), d = f.p.clone().sub(face1.p).dot(n1);
  clearFace1(); $('st').textContent = 'рулетка: торкніться грані деталі';
  if (Math.abs(d) < 0.5) { toast('грані в одній площині — 0 мм'); return; }
  dropPartDims();                          // нужен зазор между гранями — размеры первой детали убираем
  const b = f.p.clone(), a = b.clone().addScaledVector(n1, -d);
  const dm = addDim(a, b);
  if (mouse && dm.axis) placing = { dm, base: a.clone().add(b).multiplyScalar(0.5) };
}
// два больших размера детали (толщину не показываем) — на рёбрах, ближних к смотрящему
function dropPartDims() { while (partDims.length) { const dm = partDims.pop(); if (dims.includes(dm)) removeDim(dm); } }
function showPartDims(i) {
  dropPartDims();
  const pr = parts[i]; if (!pr || !pr.meshes.length) return;
  const box = new THREE.Box3();
  for (const m of pr.meshes) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); box.union(g.boundingBox); }
  const mw = pr.meshes[0].parent.matrixWorld, s = box.getSize(new THREE.Vector3());
  const ks = ['x', 'y', 'z'].sort((p, q) => s[q] - s[p]).slice(0, 2);
  const eye = cam.position, fwd = cam.getWorldDirection(new THREE.Vector3());
  for (const k of ks) {
    const [o1, o2] = ['x', 'y', 'z'].filter(q => q !== k);
    let best = null, bz = Infinity;
    for (const u of [box.min[o1], box.max[o1]]) for (const w of [box.min[o2], box.max[o2]]) {
      const a = new THREE.Vector3(), b = new THREE.Vector3();
      a[k] = box.min[k]; b[k] = box.max[k]; a[o1] = b[o1] = u; a[o2] = b[o2] = w;
      a.applyMatrix4(mw); b.applyMatrix4(mw);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const z = cam.isPerspectiveCamera ? mid.distanceTo(eye) : mid.dot(fwd);
      if (z < bz) { bz = z; best = [a, b]; }
    }
    if (best && best[0].distanceTo(best[1]) > 0.5) partDims.push(addDim(best[0], best[1]));
  }
  $('st').textContent = 'деталь ' + fmt(s[ks[0]]) + ' × ' + fmt(s[ks[1]]) + ' мм';
}
// ---------------- габарит выделенного ----------------
// Способ рулетки «габарит» (Алексей 29.09): щелчок выделяет, Tab/Shift+Tab — выше/ниже, Ctrl — деталь, Shift — сборочная единица (ещё раз — выше);
// на экране ОДИН габарит (ширина, висота, глибина) — пересчитывается при каждой смене выделения.
// Поворот — по габаритной рамке ближайшего фрагмента (выгрузка: M.nfax), числа — по самим видимым деталям в том
// положении, что на экране. Нет рамки или шкафы набора стоят по-разному — по осям комнаты.
const gabDims = [];
function gabShow() {
  // рулетка выключена, другой способ или выделение снято — прежний габарит остаётся как есть (стереть — корзина)
  if (!ruler || rmode !== 'gab' || !selSet.length) return;
  while (gabDims.length) { const dm = gabDims.pop(); if (dims.includes(dm)) removeDim(dm); }
  const n0 = dims.length;
  selGab();
  for (let k = n0; k < dims.length; k++) gabDims.push(dims[k]);
}
function frameNodeFor(i, from) {
  const h = parts[i].h;
  for (let k = Math.max(0, from); k < h.length; k++) if (M.nfax && M.nfax[h[k]]) return h[k];
  return -1;
}
function frameAxesNow(i, fid) {             // оси рамки с учётом открытых дверей/ящиков над ней (и её самой)
  const h = parts[i].h, k = h.indexOf(fid), m = new THREE.Matrix4();
  for (const id of parts[i].chainA) if (h.indexOf(id) >= k) m.multiply(screwMatrix(animNode[id]));
  const q = new THREE.Quaternion(); m.decompose(new THREE.Vector3(), q, new THREE.Vector3());
  return M.nfax[fid].map(a => new THREE.Vector3(a[0], a[1], a[2]).normalize().applyQuaternion(q));
}
function selGab() {
  if (!selSet.length) return false;
  const ref = [];
  if (selMany.length || selOne.length) {
    for (const n of selMany) { const i = partsUnder(n)[0]; if (i !== undefined) ref.push([i, parts[i].h.indexOf(n)]); }
    for (const i of selOne) ref.push([i, 0]);
  } else if (selNode !== null) ref.push([selSet[0], parts[selSet[0]].h.indexOf(selNode)]);
  else ref.push([selSet[0], 0]);
  let ax = null;
  for (const [i, from] of ref) {
    const f = frameNodeFor(i, from); if (f < 0) { ax = null; break; }
    const a = frameAxesNow(i, f);
    if (!ax) ax = a; else if (!a.every((v, q) => Math.abs(v.dot(ax[q])) > 0.999)) { ax = null; break; }
  }
  if (ax) {                                  // выровнять в строгий прямой угол
    ax[1].addScaledVector(ax[0], -ax[1].dot(ax[0])).normalize();
    ax[2] = new THREE.Vector3().crossVectors(ax[0], ax[1]).normalize();
  } else ax = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity], v = new THREE.Vector3();
  for (const i of selSet) {
    const p = parts[i]; if (!effVisible(p)) continue;
    for (const m of p.meshes) {
      m.updateWorldMatrix(true, false);
      const pos = m.geometry.attributes.position;
      for (let t = 0; t < pos.count; t++) {
        v.fromBufferAttribute(pos, t).applyMatrix4(m.matrixWorld);
        for (let q = 0; q < 3; q++) { const d = v.dot(ax[q]); if (d < mn[q]) mn[q] = d; if (d > mx[q]) mx[q] = d; }
      }
    }
  }
  if (!isFinite(mn[0])) return false;
  const P = c => ax[0].clone().multiplyScalar(c[0]).addScaledVector(ax[1], c[1]).addScaledVector(ax[2], c[2]);
  const up = ax.map(a => Math.abs(a.y)), hi = up.indexOf(Math.max(...up)), rest = [0, 1, 2].filter(q => q !== hi);
  const label = []; label[hi] = 'висота'; label[rest[0]] = 'ширина'; label[rest[1]] = 'глибина';
  // Разводка как на чертеже (замечание 29.09: размеры сквозь шкаф, надписи друг на друге): ширина — по нижнему
  // ребру ближней к смотрящему стороны, высота — по вертикальному ребру ближнего бока, глибина — по нижнему ребру
  // этого бока; каждый отнесён наружу от габарита, надписи на трёх разных рёбрах.
  const W = rest[0], D = rest[1], H = hi;
  const eye = cam.position, fwd = cam.getWorldDirection(new THREE.Vector3());
  const near = (k) => {                        // какой из двух краёв по оси k ближе к смотрящему
    const c = [0, 1, 2].map(q => (mn[q] + mx[q]) / 2);
    const a = c.slice(), b = c.slice(); a[k] = mn[k]; b[k] = mx[k];
    const za = cam.isPerspectiveCamera ? P(a).distanceTo(eye) : P(a).dot(fwd), zb = cam.isPerspectiveCamera ? P(b).distanceTo(eye) : P(b).dot(fwd);
    return za <= zb ? mn[k] : mx[k];
  };
  const low = ax[H].y >= 0 ? mn[H] : mx[H];     // низ габарита
  const out = (k, at) => ax[k].clone().multiplyScalar(at === mn[k] ? -1 : 1);   // наружу от края at по оси k
  const gap = Math.max(40, Math.min(150, 0.05 * Math.max(mx[W] - mn[W], mx[H] - mn[H], mx[D] - mn[D])));
  const dF = near(D), wS = near(W);
  const put = (k, fix, off) => {
    if (mx[k] - mn[k] < 0.5) return;
    const c1 = [0, 0, 0], c2 = [0, 0, 0]; c1[k] = mn[k]; c2[k] = mx[k];
    for (const [q, v] of fix) { c1[q] = c2[q] = v; }
    let a = P(c1), b = P(c2);
    const dm = addDim(a, b, { label: label[k] });
    if (dm.axis) { dm.off.copy(off); buildDim(dm); }         // по оси комнаты — выносные линии с отступом
    else { dm.a.add(off); dm.b.add(off); buildDim(dm); }     // косой (развёрнутое изделие) — сам отодвинут
  };
  put(W, [[H, low], [D, dF]], out(H, low).multiplyScalar(gap));
  put(H, [[W, wS], [D, dF]], out(W, wS).multiplyScalar(gap));
  put(D, [[H, low], [W, wS]], out(H, low).multiplyScalar(gap).addScaledVector(out(W, wS), gap));
  updRuler(); need();
  $('st').textContent = 'габарит: ширина ' + fmt(mx[rest[0]] - mn[rest[0]]) + ', висота ' + fmt(mx[hi] - mn[hi]) + ', глибина ' + fmt(mx[rest[1]] - mn[rest[1]]) + ' мм';
  return true;
}
// ---------------- рулетка по рёбрам ----------------
// Способ «рёбра» (замечание 27.09): в строгом виде грань видна линией — коснулся ребра, оно подсвечено;
// коснулся второго, параллельного — размер поперёк между ними. В строгом виде (без перспективы) мерим
// в плоскости экрана: сверху — только расстояние по плану, разница по высоте не подмешивается.
let edge1 = null, edgeHov = null;
function edgeAt(cx, cy) {
  root.updateMatrixWorld(true);
  const R = TOUCH ? 24 : 12, A = new THREE.Vector3(), B = new THREE.Vector3(), sa = new THREE.Vector3(), sb = new THREE.Vector3();
  const toPx = s => [(s.x + 1) / 2 * innerWidth, (1 - s.y) / 2 * innerHeight];
  // сначала грубо, как у углов: шар вокруг набора рёбер на экране далеко от курсора — весь набор мимо
  // (08.10: в гардеробной 050_8 — 462 тыс. рёбер, полный перебор на каждое движение мыши давал ~0,25 с и дёрганый прицел)
  const persp = cam.isPerspectiveCamera, fwd = cam.getWorldDirection(new THREE.Vector3()), c = new THREE.Vector3(), s = new THREE.Vector3();
  const pxPerMm = d => persp ? innerHeight / 2 / (d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) : innerHeight / (cam.top - cam.bottom);
  const near = ln => {
    const g = ln.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const sc = ln.matrixWorld.getMaxScaleOnAxis(), r = g.boundingSphere.radius * sc;
    c.copy(g.boundingSphere.center).applyMatrix4(ln.matrixWorld);
    const depth = c.clone().sub(cam.position).dot(fwd);
    if (persp && depth <= r) return true;
    const [sx, sy] = toPx(s.copy(c).project(cam));
    return Math.hypot(sx - cx, sy - cy) <= r * pxPerMm(persp ? depth - r : 1) + R;
  };
  const cand = [];
  for (let pi = 0; pi < parts.length; pi++) {
    const pr = parts[pi];
    // в кресленні цепляемся ещё за рёбра фурнитуры (ножка) и отрезки помещения (линия чистого пола)
    const src = drawOn ? (pr.isL ? pr.g.children.filter(o => o.isLineSegments) : pr.edges.concat(pr.dEdges || [])) : pr.edges;
    if (!pr.g.visible || !src.length) continue;
    for (const ln of src) {
      if (ln.userData.mark && drawOn) continue;               // значки крепежа в кресленні спрятаны — к ним не цепляемся
      if (!near(ln)) continue;
      const pos = ln.geometry.attributes.position, mw = ln.matrixWorld;
      for (let i = 0; i + 1 < pos.count; i += 2) {
        A.fromBufferAttribute(pos, i).applyMatrix4(mw); B.fromBufferAttribute(pos, i + 1).applyMatrix4(mw);
        sa.copy(A).project(cam); sb.copy(B).project(cam);
        if (sa.z > 1 || sb.z > 1) continue;
        const [ax, ay] = toPx(sa), [bx, by] = toPx(sb), vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy;
        if (L2 < 4) continue;                                   // ребро смотрит на нас — точка, не линия
        const t = Math.max(0, Math.min(1, ((cx - ax) * vx + (cy - ay) * vy) / L2));
        const d = Math.hypot(ax + vx * t - cx, ay + vy * t - cy);
        if (d <= R) { const z = A.clone().lerp(B, t).sub(cam.position).dot(fwd); cand.push({ d, a: A.clone(), b: B.clone(), t, z, pi, ln }); }
      }
    }
  }
  // линии, легшие на экране одна на другую (в строгом виде их десятки — Алексей 11.11: «непонятно, за что цепляется»):
  // из почти одинаково близких к курсору (полтора пикселя) берётся ближняя к глазу — та, что и видна на листе
  cand.sort((p, q) => Math.abs(p.d - q.d) < 1.5 ? p.z - q.z : p.d - q.d);
  for (const k of cand.slice(0, 40)) {
    const p = k.a.clone().lerp(k.b, k.t);
    if (cutAway(p) || !pointVisible(p)) continue;
    return { a: k.a, b: k.b, p, dir: k.b.clone().sub(k.a).normalize(), pi: k.pi, ln: k.ln };
  }
  return null;
}
function edgeHL(e, color) {
  // толщина подсветки — около 3 точек экрана
  const mid = e.a.clone().add(e.b).multiplyScalar(0.5);
  const mmPx = cam.isPerspectiveCamera ? 2 * mid.distanceTo(cam.position) * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / innerHeight
                                       : (cam.top - cam.bottom) / innerHeight;
  const len = e.a.distanceTo(e.b), r = mmPx * 1.8;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), new THREE.MeshBasicMaterial({ color, depthTest: false }));
  m.position.copy(mid); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), e.dir); m.renderOrder = 12;
  scene.add(m); e.hl = m; need();
}
function dropEdge(e) { if (e && e.hl) { scene.remove(e.hl); e.hl.geometry.dispose(); e.hl = null; need(); } }
const sameEdge = (e, f) => e.a.distanceTo(f.a) + e.b.distanceTo(f.b) < 0.5 || e.a.distanceTo(f.b) + e.b.distanceTo(f.a) < 0.5;
function edgeHover(cx, cy) {
  const e = edgeAt(cx, cy);
  const ok = !!e && (!edge1 || (Math.abs(e.dir.dot(edge1.dir)) > PAR && !sameEdge(e, edge1)));
  if (edgeHov && !(ok && sameEdge(edgeHov, e))) { dropEdge(edgeHov); edgeHov = null; }
  if (ok && !edgeHov) { edgeHov = e; edgeHL(e, 0x2b6cb0); }
  return e;
}
function edgeHoverEnd() { dropEdge(edgeHov); edgeHov = null; }
function clearEdge1() { dropEdge(edge1); edge1 = null; showPending(); }
function edgeClick(e, mouse) {
  if (!e) { if (edge1) { clearEdge1(); $('st').textContent = 'рулетка: торкніться ребра деталі'; } return; }
  if (!edge1) {
    edge1 = e; edgeHL(e, DIMC); showPending();
    $('st').textContent = 'рулетка: торкніться другого ребра, паралельного першому (порожнє місце — скинути)'; return;
  }
  if (sameEdge(e, edge1)) return;
  if (Math.abs(e.dir.dot(edge1.dir)) <= PAR) { toast('це ребро не паралельне першому — виберіть підсвічене паралельне'); return; }
  // поперёк рёбер; в строгом виде без перспективы — ещё и без составляющей «к смотрящему»
  const w = e.p.clone().sub(edge1.p), d = edge1.dir;
  const perp = w.clone().addScaledVector(d, -w.dot(d));
  if (!cam.isPerspectiveCamera) {
    const v = cam.getWorldDirection(new THREE.Vector3()), vp = v.clone().addScaledVector(d, -v.dot(d));
    if (vp.lengthSq() > 1e-6) { vp.normalize(); perp.addScaledVector(vp, -perp.dot(vp)); }
  }
  clearEdge1(); $('st').textContent = 'рулетка: торкніться ребра деталі';
  if (perp.length() < 0.5) { toast('ребра на одній лінії — 0 мм'); return; }
  const b = e.p.clone(), a = b.clone().sub(perp);
  const dm = addDim(a, b);
  if (mouse && dm.axis) placing = { dm, base: a.clone().add(b).multiplyScalar(0.5) };
}
// ---------------- рулетка «міряти» ----------------
// Один способ вместо «граней», «рёбер» и «точек» (Алексей 19.11: «выбрал центр — до грани, до точки, до чего угодно»).
// Касание берёт по порядку: центр отверстия / гайки рядом, угол детали рядом, ребро прямо под пальцем, иначе плоская
// грань под ним (круглая — не грань). Второе: точка–точка — расстояние; точка–ребро/грань — по перпендикуляру;
// ребро/грань — до параллельного ребра/грани; не параллельные — размер не ставится, подсветка красная.
// Прямой вид (спереди / сверху / сбоку без перспективы) — мерим то, что видно на экране: глубина вида в размер не входит,
// а грань, смотрящая на нас, не берётся (на ней ничего не померить — берётся ребро рядом). Повёрнутый вид — в пространстве.
let meas1 = null, measHov = null, mline = null;
const MPAR = Math.sin(THREE.MathUtils.degToRad(2));      // ребро «параллельно грани» — до 2°
const MNAME = { pt: 'кут', hole: 'центр отвору', edge: 'ребро', face: 'грань', round: 'кругла поверхня' };
const MROOM = { wall: 'стіна', floor: 'підлога', ceil: 'стеля', tile: 'плитка', glass: 'скло' };
const mName = it => it.kind === 'room' ? (it.w.s ? MROOM[it.w.s.s.kind] || 'стіна' : 'лінія приміщення')
  : it.kind === 'pt' && it.hole ? MNAME.hole : MNAME[it.kind];
function straightView() {
  if (cam.isPerspectiveCamera) return null;
  const v = cam.getWorldDirection(new THREE.Vector3());
  return Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) > 0.9995 ? v : null;
}
// круглая поверхность: нормали в углах треугольника расходятся с его собственной (гладкое затенение)
function curvedHit(h) {
  const nA = h.object.geometry.attributes.normal; if (!nA || !h.face) return false;
  const v = new THREE.Vector3();
  for (const k of [h.face.a, h.face.b, h.face.c]) { v.fromBufferAttribute(nA, k).normalize(); if (v.dot(h.face.normal) < 0.9986) return true; }
  return false;
}
function measAt(cx, cy) {
  const V = straightView();
  const scr = v => { const s = v.clone().project(cam); return [(s.x + 1) / 2 * innerWidth, (1 - s.y) / 2 * innerHeight]; };
  const p = snapAt(cx, cy, [TOUCH ? 22 : 12], true);
  if (p) return { kind: 'pt', p, hole: snapHole };
  const e = edgeAt(cx, cy);
  // край круглого отверстия — это не ребро, а его центр
  const near = e && (() => {         // точка ребра под курсором и её расстояние до курсора на экране
    ray.setFromCamera(new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1), cam);
    const q = new THREE.Vector3(); ray.ray.distanceSqToSegment(e.a, e.b, null, q);
    const [x, y] = scr(q); return { q, d: Math.hypot(x - cx, y - cy) };
  })();
  const tight = V ? (TOUCH ? 24 : 12) : (TOUCH ? 10 : 6);
  if (e && e.ln && near.d <= tight) {
    const cc = edgeGraph(e.ln).circ, la = e.ln.worldToLocal(e.a.clone()), lb = e.ln.worldToLocal(e.b.clone()), c = new THREE.Vector3();
    for (let i = 0; i < cc.length; i += 4) {
      c.set(cc[i], cc[i + 1], cc[i + 2]); const r = cc[i + 3], tol = Math.max(0.05, r * 0.03);
      if (Math.abs(la.distanceTo(c) - r) < tol && Math.abs(lb.distanceTo(c) - r) < tol) return { kind: 'pt', p: c.applyMatrix4(e.ln.matrixWorld), hole: true };
    }
  }
  // точка ребра — та, что под курсором (в перспективе середина по экрану — не середина в пространстве)
  if (e && near.d <= tight) return { kind: 'edge', p: near.q, e };
  // помещение (бывший способ «до стін», склеен с «міряти» 11.12 по замечанию менеджеров): линия «Слоя 0» рядом с курсором,
  // иначе стена / пол / потолок / плитка / стекло, если они ближе к глазу, чем деталь под курсором. Линия, закрытая деталью
  // (пол под шкафом), берётся, только если под курсором нет детали — иначе низ шкафа у пола не взять
  const rl = roomLineAt(cx, cy, null), h = pick(cx, cy);
  if (rl && (!h || pointVisible(rl.p))) return { kind: 'room', p: rl.p, w: { e: rl } };
  const rs = roomSurfAt(cx, cy);
  if (rs && (!h || rs.dist < h.distance - 1)) return { kind: 'room', p: rs.p, w: { s: rs } };
  if (!h || !h.face || !parts[h.object.userData.idx] || parts[h.object.userData.idx].isL) return null;
  if (curvedHit(h)) return { kind: 'round', p: h.point.clone() };
  const m = h.object, nl = h.face.normal.clone().normalize(), pl = m.worldToLocal(h.point.clone());
  const n = nl.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(m.matrixWorld)).normalize();
  if (V && Math.abs(n.dot(V)) > 0.9) return null;
  return { kind: 'face', p: h.point.clone(), f: { m, nl, dl: nl.dot(pl), n, p: h.point.clone(), idx: m.userData.idx } };
}
function measSame(a, b) {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'pt') return a.p.distanceTo(b.p) < 0.5;
  if (a.kind === 'edge') return sameEdge(a.e, b.e);
  if (a.kind === 'face') return sameFace(a.f, b.f);
  if (a.kind === 'room') return sameWall(a.w, b.w);
  return false;
}
// размер, где одно из взятых — помещение: грань детали / стена — тем же расчётом, что был у «до стін»; угол или ребро до
// стены, пола, потолка — поперёк их плоскости (ребро — только вдоль неё); до линии помещения — только от грани или стены
function measRoom(i1, i2) {
  const r1 = i1.kind === 'room', r2 = i2.kind === 'room';
  if (r1 && r2) return wallPair(i1.w, i2.w);
  const rm = r1 ? i1 : i2, o = r1 ? i2 : i1;
  if (o.kind === 'face') return wallPair({ f: o.f }, rm.w);
  if (!rm.w.s) return { err: 'до лінії приміщення — від грані деталі або від стіни' };
  const s = rm.w.s, n = s.n.clone();
  if (o.kind === 'edge' && Math.abs(o.e.dir.dot(n)) >= WPAR) return { err: 'ребро не йде вздовж цієї поверхні — виберіть інше' };
  const a = o.p.clone(), t = n.dot(s.p.clone().sub(a));
  if (Math.abs(t) < 0.5) return { err: 'на самій поверхні — 0 мм' };
  return { a, b: a.clone().addScaledVector(n, t), label: ROOM_LABEL[s.s.kind] || 'до стіни' };
}
// размер между двумя взятыми: { a, b } — концы размера, или { err } — почему нельзя
function measCalc(i1, i2) {
  if (i1.kind === 'room' || i2.kind === 'room') return measRoom(i1, i2);
  const V = straightView(), flat = w => V ? w.addScaledVector(V, -w.dot(V)) : w;
  const pl = [i1, i2].filter(i => i.kind === 'face'), ln = [i1, i2].filter(i => i.kind === 'edge');
  let a, w;
  if (pl.length) {
    const n = pl[0].f.n;
    if (pl.length === 2 && Math.abs(pl[1].f.n.dot(n)) <= PAR) return { err: 'грані не паралельні — виберіть іншу' };
    for (const l of ln) if (Math.abs(l.e.dir.dot(n)) >= MPAR) return { err: 'ребро не паралельне грані — виберіть інше' };
    // размер ведём от того, что не грань (от точки, от ребра); две грани — от места касания второй
    const from = pl.length === 2 ? i2 : (i1.kind === 'face' ? i2 : i1), plane = from === i1 ? i2 : i1;
    a = from.p.clone(); w = flat(n.clone().multiplyScalar(n.dot(plane.p.clone().sub(a))));
  } else if (ln.length) {
    const d = ln[0].e.dir;
    if (ln.length === 2 && Math.abs(ln[1].e.dir.dot(d)) <= PAR) return { err: 'ребра не паралельні — виберіть інше' };
    const from = ln.length === 2 ? i2 : (i1.kind === 'edge' ? i2 : i1), line = from === i1 ? i2 : i1;
    a = from.p.clone(); w = line.p.clone().sub(a); w.addScaledVector(d, -w.dot(d));
    if (V) { flat(w); const dd = flat(d.clone()); if (dd.lengthSq() > 0.01) { dd.normalize(); w.addScaledVector(dd, -w.dot(dd)); } }
  } else { a = i1.p.clone(); w = flat(i2.p.clone().sub(a)); }
  if (w.length() < 0.5) return { err: V ? 'на цьому виді тут 0 мм — виберіть інше або поверніть модель' : 'тут 0 мм — виберіть інше' };
  return { a, b: a.clone().add(w) };
}
// подсветка взятого / того, что возьмётся; возвращает, чем её снять
function measHL(it, col, first) {
  if (it.kind === 'room') { const w = Object.assign({}, it.w); wallHL(w, col); return () => wallDrop(w); }
  if (it.kind === 'edge') { const e = { a: it.e.a, b: it.e.b, dir: it.e.dir }; edgeHL(e, col); return () => dropEdge(e); }
  if (it.kind === 'face') { const f = Object.assign({}, it.f); faceHL(f, col, first ? 0.45 : 0.35); return () => dropHL(f); }
  if (!first && col !== WBAD) return null;                  // точка под мышью — её показывает крестик (на телефоне — лупа)
  const dot = new THREE.Points(new THREE.BufferGeometry().setFromPoints([it.p]),
    new THREE.PointsMaterial({ color: col, size: TOUCH ? 14 : 10, sizeAttenuation: false, depthTest: false }));
  dot.renderOrder = 11; scene.add(dot); need();
  return () => { scene.remove(dot); dot.geometry.dispose(); need(); };
}
function measLine(r) {
  if (mline) { scene.remove(mline); mline.geometry.dispose(); mline = null; }
  if (r && !r.err) {
    mline = new THREE.Line(new THREE.BufferGeometry().setFromPoints([r.a, r.b]), new THREE.LineDashedMaterial({ color: DIMC, depthTest: false, dashSize: 10, gapSize: 6 }));
    mline.computeLineDistances(); mline.renderOrder = 10; scene.add(mline);
  }
  need();
}
// ведём мышь / палец: подсветить, что возьмётся; при взятом первом — сразу пунктир и число (или почему нельзя)
function measHover(cx, cy) {
  const it = measAt(cx, cy);
  let col = 0x2b6cb0, r = null;
  if (it && it.kind !== 'round' && meas1) { if (measSame(it, meas1)) col = 0; else { r = measCalc(meas1, it); if (r.err) col = WBAD; } }
  const ok = !!it && it.kind !== 'round' && !!col;
  if (measHov && !(ok && measSame(measHov, it) && measHov.col === col)) { if (measHov.undo) measHov.undo(); measHov = null; }
  if (ok && !measHov) { measHov = it; it.col = col; it.undo = measHL(it, col, false); }
  measLine(r);
  const st = $('st');
  if (!it) st.textContent = meas1 ? 'від: ' + mName(meas1) + ' — торкніться другого (порожнє місце — скинути)' : RHINT.meas;
  else if (it.kind === 'round') st.textContent = 'кругла поверхня — візьміть центр отвору, ребро або плоску грань';
  else if (r && r.err) st.textContent = mName(it) + ': ' + r.err;
  else if (r) st.textContent = mName(meas1) + ' → ' + mName(it) + ': ' + fmt(r.a.distanceTo(r.b)) + ' мм';
  else st.textContent = mName(it);
  return { it, r };
}
function measHoverEnd() { if (measHov && measHov.undo) measHov.undo(); measHov = null; measLine(null); }
function measClear() { if (meas1 && meas1.undo) meas1.undo(); meas1 = null; measLine(null); showPending(); }
function measClick(it, mouse) {
  measHoverEnd();
  if (!it) { if (meas1) measClear(); $('st').textContent = RHINT.meas; return; }
  if (it.kind === 'round') { toast('кругла поверхня — візьміть центр отвору, ребро або плоску грань'); return; }
  if (!meas1) {
    meas1 = it; it.undo = measHL(it, DIMC, true); showPending();
    $('st').textContent = 'від: ' + mName(it) + ' — торкніться другого (порожнє місце — скинути)'; return;
  }
  if (measSame(it, meas1)) return;
  const r = measCalc(meas1, it);
  if (r.err) { toast(r.err); return; }
  measClear();
  const dm = r.label ? addDim(r.a, r.b, { label: r.label }) : addDim(r.a, r.b);
  if (mouse && dm.axis) placing = { dm, base: r.a.clone().add(r.b).multiplyScalar(0.5) };
}
// ---------------- рулетка «до стін» ----------------
// Способ «до стін» (Алексей 08.10): заказчик спрашивает, на какой высоте полка и сколько от неё до стены, а пола и
// стен в модели нет — есть только линии помещения («Слой 0»: зелёная линия пола, чёрные рёбра стен). Указал
// плоскость детали и линию помещения, в любом порядке, — размер поперёк плоскости до этой линии. Годятся только пары
// «плоскость примерно параллельна линии»: низ полки — к линии пола (высота), бок полки — к ребру стены или к линии
// пола вдоль стены (до стены). Подсвечивается только указанное (30.10, Алексей: «зачем все линии стен?»); второе под
// пальцем / курсором — зелёным, если до него можно мерить, красным, если нет (касание по красному размер не ставит).
// Линия к плоскости наискосок (стена завалена) — размер до середины линии, то есть средний; погрешность до 10 мм
// Алексея устраивает.
const WPAR = Math.sin(THREE.MathUtils.degToRad(10));    // «примерно параллельно» — до 10°
const WBAD = 0xe0301e;
const lineFits = (e, f) => Math.abs(e.dir.dot(f.n)) < WPAR;
// линия помещения под курсором (fit — только подходящие); видимая — в первую очередь, но линия пола под шкафом
// тоже берётся: за неё и меряют
function roomLineAt(cx, cy, fit) {
  root.updateMatrixWorld(true);
  const R = TOUCH ? 24 : 12, A = new THREE.Vector3(), B = new THREE.Vector3(), sa = new THREE.Vector3(), sb = new THREE.Vector3();
  const toPx = s => [(s.x + 1) / 2 * innerWidth, (1 - s.y) / 2 * innerHeight];
  const cand = [];
  for (const pr of parts) {
    if (!pr.isL || !pr.g.visible) continue;
    for (const ln of pr.g.children) {
      if (!ln.isLineSegments) continue;
      const pos = ln.geometry.attributes.position, mw = ln.matrixWorld;
      for (let i = 0; i + 1 < pos.count; i += 2) {
        A.fromBufferAttribute(pos, i).applyMatrix4(mw); B.fromBufferAttribute(pos, i + 1).applyMatrix4(mw);
        if (A.distanceTo(B) < 1) continue;
        const e = { a: A.clone(), b: B.clone(), dir: B.clone().sub(A).normalize() };
        if (fit && !fit(e)) continue;
        sa.copy(A).project(cam); sb.copy(B).project(cam);
        if (sa.z > 1 || sb.z > 1) continue;
        const [ax, ay] = toPx(sa), [bx, by] = toPx(sb), vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy;
        let d, t = 0;
        if (L2 < 4) d = Math.hypot(ax - cx, ay - cy);              // ребро стены сверху — точка
        else { t = Math.max(0, Math.min(1, ((cx - ax) * vx + (cy - ay) * vy) / L2)); d = Math.hypot(ax + vx * t - cx, ay + vy * t - cy); }
        if (d <= R) { e.d = d; e.p = e.a.clone().lerp(e.b, t); cand.push(e); }
      }
    }
  }
  if (!cand.length) return null;
  cand.sort((p, q) => p.d - q.d);
  for (const k of cand.slice(0, 20)) if (pointVisible(k.p)) return k;
  return cand[0];
}
const sameWall = (p, q) => !!p && !!q && (p.f ? !!q.f && sameFace(p.f, q.f) : p.e ? !!q.e && sameEdge(p.e, q.e) : !!q.s && p.s.s === q.s.s);
function wallHL(w, color) {
  if (w.f) faceHL(w.f, color, 0.35);
  else if (w.e) edgeHL(w.e, color);
  else { const m = w.s.s.m, hl = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
    hl.renderOrder = 6; m.parent.add(hl); w.hl = hl; need(); }
}
function wallDrop(w) { if (!w) return; if (w.f) dropHL(w.f); else if (w.e) dropEdge(w.e); else if (w.hl) { w.hl.parent.remove(w.hl); w.hl.material.dispose(); w.hl = null; need(); } }
// плоскость детали и поверхность помещения — параллельны (до 10°)
const surfFits = (s, f) => Math.abs(s.n.dot(f.n)) > Math.cos(THREE.MathUtils.degToRad(10));
// Размер между деталью и помещением или между двумя частями помещения ({ f } — грань детали, { s } — стена / пол / потолок,
// { e } — линия «Слоя 0»). Возвращает { a, b, label } или { err } — почему нельзя. Бывший способ «до стін», с 11.12 считает
// его «міряти». Стена — стена: ширина проёма, с перекосом — среднее по обеим; стена — линия (проём двери без второй стены):
// поперёк стены до середины линии; грань — поверхность: поперёк грани до её плоскости; грань — линия: до середины линии.
function wallPair(w1, w2) {
  if (w1.f && w2.f) return { err: 'дві грані деталей — це звичайний розмір' };
  if (w1.s && w2.s) {
    if (!surfFits(w2.s, w1.s)) return { err: 'стіни не паралельні — ширини між ними немає' };
    const cen = s => { const a = s.m.geometry.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
      for (let k = 0; k < a.count; k++) c.add(s.m.localToWorld(v.fromBufferAttribute(a, k)));
      return c.divideScalar(Math.max(1, a.count)); };
    const s1 = w1.s, s2 = w2.s, n1 = s1.n.clone(), n2 = s2.n.clone();
    const d1 = cen(s2.s).sub(s1.p).dot(n1), d2 = cen(s1.s).sub(s2.p).dot(n2), avg = (Math.abs(d1) + Math.abs(d2)) / 2;
    if (avg < 0.5) return { err: 'стіни на одній площині — 0 мм' };
    const a = s1.p.clone();
    return { a, b: a.clone().addScaledVector(n1, Math.sign(d1) * avg), label: 'між стінами' };
  }
  if (!w1.f && !w2.f) {
    if (w1.e && w2.e) return { err: 'дві лінії приміщення — вкажіть стіну або грань деталі' };
    const sw = w1.s || w2.s, e = w1.e || w2.e;
    if (!lineFits(e, sw)) return { err: 'ця лінія не йде вздовж стіни — розміру до неї немає' };
    const n = sw.n.clone(), d = e.a.clone().add(e.b).multiplyScalar(0.5).sub(sw.p).dot(n);
    if (Math.abs(d) < 0.5) return { err: 'лінія на самій стіні — 0 мм' };
    const a = sw.p.clone();
    return { a, b: a.clone().addScaledVector(n, d), label: 'між стінами' };
  }
  const f = w1.f || w2.f, e = w1.e || w2.e, sw = w1.s || w2.s;
  if (sw) {
    if (!surfFits(sw, f)) return { err: 'ця поверхня не паралельна грані деталі — розміру до неї немає' };
    const n = f.n.clone(), den = n.dot(sw.n), t = sw.p.clone().sub(f.p).dot(sw.n) / (Math.abs(den) < 1e-6 ? 1 : den);
    if (Math.abs(t) < 0.5) return { err: 'грань на самій поверхні — 0 мм' };
    const a = f.p.clone();
    return { a, b: a.clone().addScaledVector(n, t), label: ROOM_LABEL[sw.s.kind] || 'до стіни' };
  }
  if (!lineFits(e, f)) return { err: 'ця лінія не паралельна грані — розміру до неї немає' };
  const n = f.n.clone(), d = e.a.clone().add(e.b).multiplyScalar(0.5).sub(f.p).dot(n);
  if (Math.abs(d) < 0.5) return { err: 'грань на самій лінії — 0 мм' };
  const a = f.p.clone(), b = a.clone().addScaledVector(n, d);
  return { a, b, label: Math.abs(n.y) > 0.9 ? (b.y < a.y ? 'від підлоги' : 'до стелі') : 'до стіни' };
}
// ---------------- помещение: стены, пол, потолок из линий «Слоя 0» (Алексей 30.10) ----------------
// Цвет линии — смысл (Проектирование\База знаний\reference_room_lines_colors.md): зелёный низ — чистовой пол, красный низ —
// черновой (берётся, только если чистового нет), чёрный верх — чистовой потолок (нет — красный верх, черновой), жёлтый — плитка,
// синий — стекло, фиолетовый — переход материала в той же плоскости (только линия). Стены встают на каждый отрезок пола до
// чёрной верхней линии над ним (ниша под дверь — до своей), пол и потолок — по контуру пола. Бледные, полупрозрачные, видны
// только дальние (ближняя стена между смотрящим и мебелью не рисуется — смотрит «изнутри»). Погасили «Слой 0» — пропали.
// «До стін» мерит до поверхности целиком: стена, пол, потолок, плитка, стекло.
const ROOM = { groups: [], surfs: [] };
const ROOM_MAT = {
  wall: new THREE.MeshBasicMaterial({ color: 0xc9d0d8, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.FrontSide }),
  wallSoft: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }),   // стена замера без верхней линии — тает кверху
  reveal: new THREE.MeshBasicMaterial({ color: 0xc3cad3, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }),   // откосы окна
  floor: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.FrontSide }),   // прозрачность — по краю (тает)
  pick: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false, side: THREE.FrontSide }),   // потолок — только мишень
  tile: new THREE.MeshBasicMaterial({ color: 0xe8d77a, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }),
  glass: new THREE.MeshBasicMaterial({ color: 0x8ec3ee, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }),
};
const ROOM_LABEL = { wall: 'до стіни', floor: 'від підлоги', ceil: 'до стелі', tile: 'до плитки', glass: 'до скла' };
function lineKind(c) {
  const [r, g, b] = c || [0, 0, 0];
  if (g > 180 && r < 120 && b < 120) return 'green';
  if (r > 180 && g < 100 && b < 100) return 'red';
  if (r > 180 && g > 180 && b < 120) return 'yellow';
  if (b > 180 && r < 120) return 'blue';
  if (r > 90 && b > 90 && g < 60) return 'purple';
  return 'black';
}
// Стены замера другой конторы (Алексей 19.11, трибуна 002_11): верхней чёрной / красной линии нет (верх фиолетовый или
// никакой), стены бывают наклонные и трапецией (скошенный угол). Стена — плоскость через линию пола и угловую линию,
// поднимающуюся от её конца («через три отрезка провести плоскость»); форма — выпуклая оболочка всех линий, лежащих в этой
// плоскости и сцепленных с её линией пола концами (наклонные кромки всех боковых стенок лежат в одной общей плоскости —
// без сцепки передняя грань выступа 80 мм растягивалась на всю трибуну); допуск 30 мм — замер неровный. Видна с обеих
// сторон (выступ: две стенки друг к другу), кверху тает.
function hull2(p) {
  const q = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const x of q) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], x) <= 0) lo.pop(); lo.push(x); }
  for (const x of q.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], x) <= 0) up.pop(); up.push(x); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function clipPoly(poly, k, lim, keepAbove) {   // выпуклый многоугольник [[a,b]] по линии «координата k = lim»
  const out = [], ins = p => keepAbove ? p[k] >= lim : p[k] <= lim;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if (ins(a)) out.push(a);
    if (ins(a) !== ins(b)) { const t = (lim - a[k]) / (b[k] - a[k]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
function softWalls(segs, floor, fy, grp) {
  const TOL = 30, J = 8, planes = [], covered = new Set();
  const touch = (a, b) => a.A.distanceTo(b.A) < J || a.A.distanceTo(b.B) < J || a.B.distanceTo(b.A) < J || a.B.distanceTo(b.B) < J;
  for (const s of floor) {
    if (covered.has(s)) continue;
    const d = s.B.clone().sub(s.A); if (d.length() < 20) continue; d.normalize();
    let C = null, best = 50;
    for (const t of segs) for (const [p, q] of [[t.A, t.B], [t.B, t.A]]) {
      if (p.distanceTo(s.A) > J && p.distanceTo(s.B) > J) continue;
      if (q.y - fy < 200) continue;                        // угловая линия — та, что поднимается от пола
      const w = q.clone().sub(s.A), off = w.addScaledVector(d, -w.dot(d)).length();
      if (off > best) { best = off; C = q; }
    }
    if (!C) continue;
    const n = d.clone().cross(C.clone().sub(s.A)).normalize(), c = n.dot(s.A);
    const inP = t => Math.abs(n.dot(t.A) - c) < TOL && Math.abs(n.dot(t.B) - c) < TOL;
    const comp = [s], seen = new Set([s]);
    for (let k = 0; k < comp.length; k++) for (const t of segs) if (!seen.has(t) && inP(t) && touch(comp[k], t)) { seen.add(t); comp.push(t); }
    for (const t of comp) covered.add(t);
    planes.push({ n, c, d, comp });
  }
  let top = null;
  const cw = new THREE.Color(0xc9d0d8), A0 = 0.32, N = 10;
  for (const P of planes) {
    const pts = [];
    for (const t of P.comp) pts.push(t.A, t.B);
    if (pts.length < 3) continue;
    const u = P.d.clone(), v = P.n.clone().cross(u).normalize(); if (v.y < 0) v.negate();
    const o = pts[0].clone().addScaledVector(P.n, P.c - P.n.dot(pts[0]));
    const hull = hull2(pts.map(p => { const w = p.clone().sub(o); return [w.dot(u), w.dot(v)]; }));
    if (hull.length < 3) continue;
    const b0 = Math.min(...hull.map(h => h[1])), b1 = Math.max(...hull.map(h => h[1])); if (b1 - b0 < 50) continue;
    const to3 = h => o.clone().addScaledVector(u, h[0]).addScaledVector(v, h[1]);
    const yt = Math.max(...hull.map(h => to3(h).y)); if (top === null || yt > top) top = yt;
    // полосы по высоте: нижние 55 % — как обычная стена, выше тает до нуля у верха
    const al = b => { const t = (b - b0) / (b1 - b0); return A0 * (t < 0.55 ? 1 : Math.max(0, 1 - (t - 0.55) / 0.45)); };
    const pos = [], col = [];
    for (let k = 0; k < N; k++) {
      const lo = b0 + (b1 - b0) * k / N, hi = b0 + (b1 - b0) * (k + 1) / N;
      const band = clipPoly(clipPoly(hull, 1, lo, true), 1, hi, false); if (band.length < 3) continue;
      for (let i = 1; i + 1 < band.length; i++) for (const h of [band[0], band[i], band[i + 1]]) { const p = to3(h); pos.push(p.x, p.y, p.z); col.push(cw.r, cw.g, cw.b, al(h[1])); }
    }
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, ROOM_MAT.wallSoft); m.renderOrder = -1; grp.add(m);
    ROOM.surfs.push({ m, kind: 'wall', n: P.n.clone(), p: o.clone(), g: grp });
  }
  return top;
}
// выпуклый многоугольник: оставить часть, где f(p) <= 0 (f — линейная)
function clipLin(poly, f) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa <= 0) out.push(a);
    if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
// высота ската над точкой плана (x, z)
function roofY(R, q) { return (R.c - R.n.x * q.x - R.n.z * q.z) / R.n.y; }
// скат над точкой плана: внутри его следа в плане или ближе 60 мм к краю (фронтон стоит ровно по краю ската)
function roofNear(R, q) {
  const x = q.x, z = q.z, pl = R.plan; let inside = false, dmin = 1e9;
  for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) {
    const [xi, zi] = pl[i], [xj, zj] = pl[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
    const ex = xj - xi, ez = zj - zi, L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - xi) * ex + (z - zi) * ez) / L2));
    dmin = Math.min(dmin, Math.hypot(x - xi - ex * t, z - zi - ez * t));
  }
  return inside || dmin < 60;
}
function roofPlanes(segs, cen, fy, grp) {
  const J = 12, TOL = 30, roofs = [];
  const touch = (a, b) => a.A.distanceTo(b.A) < J || a.A.distanceTo(b.B) < J || a.B.distanceTo(b.A) < J || a.B.distanceTo(b.B) < J;
  for (const s of segs) {
    if (s.hor || s.kind !== 'black') continue;
    const dd = s.B.clone().sub(s.A); if (Math.hypot(dd.x, dd.z) < 100 || Math.abs(dd.y) < 100) continue;   // косая: и вбок, и вверх
    const low = s.A.y < s.B.y ? s.A : s.B;
    for (const h of segs) {
      if (!h.hor || h.kind !== 'black' || h === s) continue;
      if (low.distanceTo(h.A) > J && low.distanceTo(h.B) > J) continue;
      const hd = h.B.clone().sub(h.A); if (hd.length() < 200) continue;
      const n = hd.normalize().cross(dd.clone().normalize());
      if (n.length() < 0.3) continue; n.normalize();
      if (Math.abs(n.y) < 0.05) continue;                   // вертикальная плоскость — стена, не скат
      const c = n.dot(h.A);
      if (roofs.some(R => Math.abs(R.n.dot(n)) > 0.995 && Math.abs(R.n.dot(h.A) - R.c) < TOL)) continue;
      // линии ската: сцепленные концами, обоими концами в плоскости
      const inP = t => Math.abs(n.dot(t.A) - c) < TOL && Math.abs(n.dot(t.B) - c) < TOL;
      const comp = [h], seen = new Set([h]);
      for (let k = 0; k < comp.length; k++) for (const t of segs) if (!seen.has(t) && inP(t) && touch(comp[k], t)) { seen.add(t); comp.push(t); }
      const u = h.B.clone().sub(h.A).normalize(), v = n.clone().cross(u).normalize(), o = h.A.clone();
      const pts = []; for (const t of comp) pts.push(t.A, t.B);
      const hull = hull2(pts.map(p => { const w = p.clone().sub(o); return [w.dot(u), w.dot(v)]; }));
      if (hull.length < 3) continue;
      let area = 0; for (let i = 0; i < hull.length; i++) { const a = hull[i], b = hull[(i + 1) % hull.length]; area += a[0] * b[1] - b[0] * a[1]; }
      if (Math.abs(area) / 2 < 0.2e6) continue;             // меньше 0,2 м² — не скат
      const P3 = hull.map(hp => o.clone().addScaledVector(u, hp[0]).addScaledVector(v, hp[1]));
      // лицом в комнату (материал стен виден только с лица — как стены, смотрим изнутри)
      const inward = n.clone().multiplyScalar(Math.sign(n.dot(new THREE.Vector3(cen.x, fy + 1200, cen.z)) - c) || 1);
      let q = P3; if (q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).dot(inward) < 0) q = q.slice().reverse();
      const tri = []; for (let i = 1; i + 1 < q.length; i++) tri.push(q[0], q[i], q[i + 1]);
      const g = new THREE.BufferGeometry().setFromPoints(tri); g.computeVertexNormals();
      const m = new THREE.Mesh(g, ROOM_MAT.wall); m.renderOrder = -1; grp.add(m);
      ROOM.surfs.push({ m, kind: 'wall', n: inward.clone(), p: q[0].clone(), g: grp });
      roofs.push({ n, c, pts: P3, plan: hull2(P3.map(p => [p.x, p.z])) });
    }
  }
  return roofs;
}
// низ и верх проёма — одна рамка: в одном месте стены вертикаль от низа до верха, из кусков (фартук делит её); от низа, а не от пола
function isFramed(P, mids) {
  return P.verts.some(v => {
    if (v.u < Math.min(mids[0].u0, mids[1].u0) - 30 || v.u > Math.max(mids[0].u1, mids[1].u1) + 30) return false;
    const col = P.verts.filter(q => Math.abs(q.u - v.u) < 30 && q.y1 > mids[0].y - 30).sort((a, b) => a.y0 - b.y0);
    let reach = mids[0].y + 30; for (const q of col) if (q.y0 <= reach + 30) reach = Math.max(reach, q.y1);
    return col.length && col[0].y0 <= mids[0].y + 30 && reach >= mids[1].y - 30;
  });
}
// Контур пола (Алексей 22.12, 061_4: у стены слева от входа лицо смотрело наружу, а пол заходил за стены): линии пола сцепляются
// концами в цепочку, комната — внутри неё. Лицо стены — по обходу контура, а не «к середине комнаты» (в комнате с выступом середина
// бывает по другую сторону стены). Верим контуру, только если одна цепочка держит почти все линии, не пересекает себя и занимает
// не меньше половины габарита; иначе null — стены и пол по-старому. gap — незамкнутое место (дверь или незамеренная сторона).
function roomOutline(floor) {
  const J = 30, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), S = floor.map(s => [[s.A.x, s.A.z], [s.B.x, s.B.z]]);
  const left = new Set(S.keys()), len = i => D(S[i][0], S[i][1]), all = S.reduce((q, _, i) => q + len(i), 0);
  let best = null;
  while (left.size) {
    const i0 = [...left][0]; left.delete(i0);
    const pts = S[i0].slice(), own = [[i0, 1]];
    for (const front of [false, true]) for (;;) {
      const e = front ? pts[0] : pts[pts.length - 1]; let b = null, bd = J;
      for (const k of left) for (const w of [0, 1]) { const d = D(S[k][w], e); if (d < bd) { bd = d; b = [k, S[k][1 - w], w ? -1 : 1]; } }
      if (!b) break; left.delete(b[0]);
      if (front) { pts.unshift(b[1]); own.push([b[0], -b[2]]); } else { pts.push(b[1]); own.push([b[0], b[2]]); }
    }
    const L = own.reduce((q, o) => q + len(o[0]), 0); if (!best || L > best.L) best = { pts, own, L };
  }
  if (!best || best.L < all * 0.85 || best.pts.length < 4) return null;
  const pts = best.pts, a = pts[0], b = pts[pts.length - 1], gap = D(a, b); if (gap < J) pts.pop();
  const n = pts.length, cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  if (n < 3) return null;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (!i && j === n - 1) continue;
    const p = pts[i], q = pts[i + 1], r = pts[j], s = pts[(j + 1) % n];
    if (cr(p, q, r) * cr(p, q, s) < 0 && cr(r, s, p) * cr(r, s, q) < 0) return null;
  }
  let ar = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; ar += (p[0] * q[1] - q[0] * p[1]) / 2; }
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
  if (Math.abs(ar) < 0.5 * (Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs))) return null;
  const sg = Math.sign(ar), inn = new Map();   // отрезок пола → направление в комнату
  for (const [i, w] of best.own) { const dx = (S[i][1][0] - S[i][0][0]) * w * sg, dz = (S[i][1][1] - S[i][0][1]) * w * sg; inn.set(floor[i], new THREE.Vector3(-dz, 0, dx).normalize()); }
  return { pts, a, b, gap: gap < J ? 0 : gap, door: gap <= 1800 && gap * gap * 1.3 < Math.abs(ar), sg, inn };
}
// куски пола (выпуклые, [[x, z]]): комната внутри контура; дальше незамкнутого места — дверь: полоса в её ширину,
// незамеренная сторона (шире 1,8 м или широкая против самой комнаты — замерена одна ниша, 059_2): всё, что за ней, как раньше
function floorPieces(O, x0, x1, z0, z1) {
  const res = THREE.ShapeUtils.triangulateShape(O.pts.map(p => new THREE.Vector2(p[0], p[1])), []).map(t => t.map(i => O.pts[i]));
  if (O.gap) {
    const u = [(O.b[0] - O.a[0]) / O.gap, (O.b[1] - O.a[1]) / O.gap], al = p => (p[0] - O.a[0]) * u[0] + (p[1] - O.a[1]) * u[1];
    // замыкающий отрезок идёт b → a: комната от него по ту же сторону, что и от остальных
    const inside = p => (-(p[0] - O.a[0]) * u[1] + (p[1] - O.a[1]) * u[0]) * -O.sg;
    let q = clipLin([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], inside);
    if (O.door) { q = clipLin(q, p => -al(p)); q = clipLin(q, p => al(p) - O.gap); }
    if (q.length > 2) res.push(q);
    // открытая сторона: за габаритом замера комната во всю ширину (059_2 — вдоль стеллажа оставался клин без пола)
    if (!O.door) {
      const nx = -u[1] * O.sg, nz = u[0] * O.sg, xs = O.pts.map(p => p[0]), zs = O.pts.map(p => p[1]);   // наружу из комнаты
      const X = nx > 0 ? Math.max(...xs) : Math.min(...xs), Z = nz > 0 ? Math.max(...zs) : Math.min(...zs), sx = Math.sign(nx), sz = Math.sign(nz);
      let r = clipLin([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], p => -inside(p));   // куски не должны перекрываться: пол полупрозрачный
      if (Math.abs(nx) > 0.3) { const e = clipLin(r, p => (X - p[0]) * sx); if (e.length > 2) res.push(e); r = clipLin(r, p => (p[0] - X) * sx); }
      if (Math.abs(nz) > 0.3) { const e = clipLin(r, p => (Z - p[1]) * sz); if (e.length > 2) res.push(e); }
    }
  }
  return res;
}
function buildRoom() {
  // линии по слоям помещения: выгрузка с 21.11 называет их сама (rooml — видимые слои со снятыми галками «учитывать в…»,
  // у коллег слой помещения назван по-своему); старые страницы — по имени («Слой 0», «Слой 0_1»…)
  const byLayer = new Map();
  const isRoomL = nm => M.rooml ? M.rooml.includes(nm) : /^слой\s*0/i.test(nm);
  parts.forEach((p, i) => {
    if (!p.isL) return;
    const top = p.h[p.h.length - 1]; if (!isRoomL(M.names[top] || '')) return;
    const od = M.objs[i], kind = lineKind(od.c), a = od.l;
    if (!byLayer.has(top)) byLayer.set(top, []);
    for (let k = 0; k + 5 < a.length; k += 6) {
      const A = new THREE.Vector3(a[k], a[k + 1], a[k + 2]), B = new THREE.Vector3(a[k + 3], a[k + 4], a[k + 5]);
      if (A.distanceTo(B) < 15) continue;
      // горизонталь — перепад до 2 % длины (низ окна 030_6 нарисован 480 → 486 на 725 мм; при допуске 6 мм окно не вырезалось)
      byLayer.get(top).push({ A, B, kind, i, hor: Math.abs(B.y - A.y) <= Math.max(6, 0.02 * A.distanceTo(B)) });
    }
  });
  for (const [layerId, segs] of byLayer) {
    const grp = new THREE.Group(); grp.userData.layer = layerId; root.add(grp);
    ROOM.groups.push({ g: grp, layer: layerId, lines: [...new Set(segs.map(s => s.i))] });
    const ys = segs.map(s => Math.min(s.A.y, s.B.y)); if (!ys.length) continue;
    // пол: зелёные нижние, нет — красные нижние
    const lowOf = kind => { const hs = segs.filter(s => s.kind === kind && s.hor); if (!hs.length) return null;
      const y0 = Math.min(...hs.map(s => s.A.y)); const fl = hs.filter(s => s.A.y < y0 + 60); return fl.length ? fl : null; };
    const floor = lowOf('green') || lowOf('red'); if (!floor) continue;
    const fy = floor.reduce((s, x) => s + (x.A.y + x.B.y) / 2, 0) / floor.length;
    // середина помещения в плане — по отрезкам пола (для «внутрь»)
    const cen = new THREE.Vector3(); let wsum = 0;
    for (const s of floor) { const L = s.A.distanceTo(s.B); cen.addScaledVector(s.A.clone().add(s.B).multiplyScalar(0.5), L); wsum += L; }
    cen.divideScalar(wsum || 1);
    const OUTL = roomOutline(floor); (ROOM.outl = ROOM.outl || []).push(OUTL ? Math.round(OUTL.gap) : null);
    const addQuad = (P0, P1, P2, P3, kind, inward) => {   // четырёхугольник, нормаль — к inward
      const n = P1.clone().sub(P0).cross(P3.clone().sub(P0)).normalize();
      let q = [P0, P1, P2, P3]; if (inward && n.dot(inward) < 0) q = [P0, P3, P2, P1];
      const g = new THREE.BufferGeometry().setFromPoints([q[0], q[1], q[2], q[0], q[2], q[3]]); g.computeVertexNormals();
      const m = new THREE.Mesh(g, ROOM_MAT[kind]); m.renderOrder = -1; grp.add(m);
      const nn = q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0])).normalize();
      ROOM.surfs.push({ m, kind, n: nn, p: q[0].clone(), g: grp });
    };
    // Стены — по плоскостям, в которых лежат линии пола (030_6, 30.10: стена по одному отрезку пола не доходила до потолка —
    // высоту брала по верху откоса окна — и обрывалась у проёма двери). В плоскость собираются все горизонтальные линии
    // (пол, потолок, верх двери, низ / верх окна). Стена режется на полосы по концам линий; в каждой полосе:
    //  · под полосой есть пол — стена от пола до самой верхней линии (потолок; есть чёрный чистовой не ниже 250 мм от
    //    чернового — до него); две линии между полом и потолком — низ и верх окна, между ними вырез;
    //  · пола нет (проём двери) — стена от нижней линии (верх двери) до потолка.
    const planes = [];
    const offOf = (P, q) => { const v = q.clone().setY(0).sub(P.o); return Math.abs(v.x * P.d.z - v.z * P.d.x); };
    for (const s of floor) {
      const d = s.B.clone().sub(s.A).setY(0), L = d.length(); if (L < 20) continue; d.divideScalar(L);
      if (planes.some(P => Math.abs(P.d.dot(d)) > 0.995 && offOf(P, s.A) < 40)) continue;
      planes.push({ o: s.A.clone().setY(0), d, lines: [], wins: [], verts: [] });
    }
    // вертикали в плоскостях стен (чёрные) — для проверки, что низ и верх проёма — одна рамка
    for (const s of segs) {
      if (!(s.kind === 'black' || s.kind === 'yellow') || Math.abs(s.B.y - s.A.y) < 10) continue;   // фартук делит вертикаль рамки окна на куски (059)
      for (const P of planes) {
        if (offOf(P, s.A) > 40 || offOf(P, s.B) > 40) continue;
        const uA = s.A.clone().setY(0).sub(P.o).dot(P.d), uB = s.B.clone().setY(0).sub(P.o).dot(P.d);
        P.verts.push({ u: (uA + uB) / 2, y0: Math.min(s.A.y, s.B.y), y1: Math.max(s.A.y, s.B.y), st: Math.abs(uA - uB) < 30 });
      }
    }
    for (const s of segs) {
      if (!s.hor || !(s.kind === 'black' || s.kind === 'red' || s.kind === 'green')) continue;
      const d = s.B.clone().sub(s.A).setY(0), L = d.length(); if (L < 20) continue; d.divideScalar(L);
      for (const P of planes) {
        if (Math.abs(P.d.dot(d)) < 0.995 || offOf(P, s.A) > 40 || offOf(P, s.B) > 40) continue;
        const u0 = s.A.clone().setY(0).sub(P.o).dot(P.d), u1 = s.B.clone().setY(0).sub(P.o).dot(P.d);
        const ym = (s.A.y + s.B.y) / 2;
        P.lines.push({ u0: Math.min(u0, u1), u1: Math.max(u0, u1), y: ym, floor: floor.includes(s), inn: OUTL ? OUTL.inn.get(s) : undefined, kind: s.kind, low: s.kind === 'red' && Math.abs(ym - fy) < 80 });
      }
    }
    let cyAll = fy + 2500, gotTop = false;
    const pb = new THREE.Box3();
    // замер без верхней чёрной / красной линии (другая контора, 19.11, трибуна 002_11) — стены строятся иначе, см. softWalls
    const softLayer = !segs.some(s => s.hor && (s.kind === 'black' || s.kind === 'red' || s.kind === 'green') && Math.min(s.A.y, s.B.y) > fy + 100);
    if (softLayer) { const t = softWalls(segs, floor, fy, grp); if (t !== null) { cyAll = t; gotTop = true; } }
    // Скаты мансарды (Алексей 30.11, 062_9 гардеробная 2 пов): косая чёрная линия, поднимающаяся от конца горизонтальной
    // чёрной (верх стенки под скатом), задаёт плоскость ската; форма — оболочка сцепленных линий в этой плоскости (конёк,
    // изломы стен). Стены под скатом обрезаются им сверху (фронтон — трапецией, раньше — прямоугольник до горизонтальных
    // линий или ничего). Замер без верхних линий (softWalls) — как был.
    const roofs = softLayer ? [] : roofPlanes(segs, cen, fy, grp);
    for (const R of roofs) for (const q of R.pts) pb.expandByPoint(q);
    ROOM.roofs = (ROOM.roofs || 0) + roofs.length;
    for (const P of planes) {
      if (softLayer) break;
      const us = [...new Set(P.lines.flatMap(l => [Math.round(l.u0), Math.round(l.u1)]))].sort((a, b) => a - b);
      const mid = P.o.clone().addScaledVector(P.d, ((us[0] || 0) + (us[us.length - 1] || 0)) / 2).setY(fy), nIn = cen.clone().setY(fy).sub(mid);
      const perp = new THREE.Vector3(-P.d.z, 0, P.d.x), sgCen = Math.sign(perp.dot(nIn)) || 1;
      let inward = perp.clone().multiplyScalar(sgCen), tri = [];
      // скаты над куском стены ua…ub: высота ската вдоль стены — прямая y = a + b·u
      const roofsOver = (ua, ub) => roofs.filter(R => roofNear(R, P.o.clone().addScaledVector(P.d, (ua + ub) / 2)))
        .map(R => { const y = u => roofY(R, P.o.clone().addScaledVector(P.d, u)); const a = y(0); return { a, b: y(1) - a }; });
      const roofTop = (ua, ub) => { const rs = roofsOver(ua, ub); return rs.length ? Math.max(...rs.map(r => Math.max(r.a + r.b * ua, r.a + r.b * ub))) : null; };
      const quad = (ua, ub, y0, y1) => {
        let poly = [[ua, y0], [ub, y0], [ub, y1], [ua, y1]];
        for (const r of roofsOver(ua, ub)) poly = clipLin(poly, p => p[1] - (r.a + r.b * p[0]));
        if (poly.length < 3) return;
        let q = poly.map(([u, y]) => P.o.clone().addScaledVector(P.d, u).setY(y));
        if (q[1].clone().sub(q[0]).cross(q[q.length - 1].clone().sub(q[0])).dot(inward) < 0) q = q.reverse();
        for (let i = 1; i + 1 < q.length; i++) tri.push(q[0], q[i], q[i + 1]);
        pb.expandByPoint(P.o.clone().addScaledVector(P.d, ua)); pb.expandByPoint(P.o.clone().addScaledVector(P.d, ub));
      };
      // полосы: сначала высота каждой (потолок), полосе без своей линии потолка — высота соседней (030_6: 13 мм у угла между
      // концами потолков 2610 и 2689 — стены там не было, белая полоса на всю высоту)
      const cells = [];
      for (let k = 0; k + 1 < us.length; k++) {
        const ua = us[k], ub = us[k + 1]; if (ub - ua < 1) continue;
        const um = (ua + ub) / 2, cov = P.lines.filter(l => l.u0 <= um + 1 && l.u1 >= um - 1);
        const hl = cov.filter(l => !l.floor && !l.low && l.y > fy + 20).sort((a, b) => a.y - b.y);
        const hs = []; for (const l of hl) if (!hs.length || l.y - hs[hs.length - 1].y > 5) hs.push(l);
        let top = hs.length ? hs[hs.length - 1].y : null;
        const rawTop = top;
        if (top !== null) {
          const clean = hs.filter(l => l.kind === 'black' && l.y > top - 250 && l.y < top - 5);   // чистовой потолок под черновым
          if (hs[hs.length - 1].kind === 'red' && clean.length) top = clean[clean.length - 1].y;
        }
        // под скатом стена доходит до ската (обрежет quad), горизонтальные линии ниже — проёмы, если это рамка
        const rt = roofTop(ua, ub); if (rt !== null && (top === null || rt > top)) top = rt;
        cells.push({ ua, ub, onFloor: cov.some(l => l.floor), onRed: cov.some(l => l.low), hs, top, rawTop, own: top !== null, sg: ((cov.find(l => l.inn) || {}).inn || null) });
      }
      cells.forEach((c, k) => {
        if (c.top !== null) return;
        const L = cells.slice(0, k).reverse().find(x => x.top !== null), R = cells.slice(k + 1).find(x => x.top !== null);
        c.top = Math.max(L ? L.top : -1e9, R ? R.top : -1e9); if (c.top < -1e8) c.top = null;
      });
      // куски без своей линии потолка (высота взята у соседнего) — рисуются, но для «перевірки відкривання» не стена: контур пола
      // закрывает устье ниши, и «стена» вставала поперёк шкафа (061_3: ящики «впирались» на 33 мм)
      // лицо куска — по контуру пола под ним; над дверью (пола нет) — как у соседнего куска; контура нет — к середине комнаты
      for (const c of cells) c.sg = c.sg ? (Math.sign(perp.dot(c.sg)) || sgCen) : 0;
      const sgKnown = cells.filter(c => c.sg);
      for (const c of cells) if (!c.sg) { let b = null, bd = 1e9; for (const q of sgKnown) { const d = Math.max(q.ua - c.ub, c.ua - q.ub); if (d < bd) { bd = d; b = q; } } c.sg2 = b ? b.sg : sgCen; }
      for (const c of cells) if (!c.sg) c.sg = c.sg2;
      for (const side of [...new Set(cells.map(c => c.sg))]) {   // на одной прямой бывают стены лицом в разные стороны — отдельными поверхностями
      inward = perp.clone().multiplyScalar(side); tri = []; P.wins = [];
      const weak = [];
      for (const c of cells) {
        if (c.sg !== side) continue;
        if (c.top === null) continue;
        if (!c.own && c.ub - c.ua > 60) weak.push({ from: tri.length, ua: c.ua, ub: c.ub });
        else if (weak.length && weak[weak.length - 1].to === undefined) weak[weak.length - 1].to = tri.length;
        if (weak.length > 1 && weak[weak.length - 2].to === undefined) weak[weak.length - 2].to = tri.length;
        // проёмы — только по чёрным линиям: красная коробочка коммуникаций под окном (030_6, 72…116 мм) давала «проём» вместо окна
        const { ua, ub } = c; let top = c.top, mids = c.hs.filter(l => l.y < top - 5 && l.kind === 'black');
        const midsRaw = c.rawTop === null ? mids : c.hs.filter(l => l.y < c.rawTop - 5 && l.kind === 'black');
        if (midsRaw.length >= 2 && mids.length < 2 && isFramed(P, midsRaw)) { mids = midsRaw; top = c.rawTop; }
        // окно — только настоящая рамка: низ и верх соединены хотя бы одной вертикалью в плоскости стены (Алексей 30.10)
        const framed = mids.length >= 2 && isFramed(P, mids);
        // окно до потолка / ската (Алексей 01.12, 062_10 — окно во фронтоне): верхней линии нет, есть низ и от ОБОИХ его концов
        // вверх стоячие вертикали (не косые) — вырез от низа до верха стены
        const lo = mids.length === 1 ? mids[0] : null;
        const upAt = u => P.verts.some(v => v.st && Math.abs(v.u - u) < 40 && Math.abs(v.y0 - lo.y) < 30 && v.y1 - lo.y > 300);
        const openTop = !framed && lo && lo.y > fy + 150 && upAt(lo.u0) && upAt(lo.u1);   // низкая черта (037_1: 39 мм) — не подоконник
        if (c.onFloor && openTop) { quad(ua, ub, fy, lo.y); P.wins.push({ ua, ub, y0: lo.y, y1: top, open: true }); }
        else if (c.onFloor) {
          if (framed) { quad(ua, ub, fy, mids[0].y); quad(ua, ub, mids[1].y, top); P.wins.push({ ua, ub, y0: mids[0].y, y1: mids[1].y }); }   // окно
          else quad(ua, ub, fy, top);
        } else if (mids.length) quad(ua, ub, mids[0].y, top);                                     // над проёмом двери
        else if (c.onRed && ub - ua < 500) quad(ua, ub, fy, top);                                // короткий кусок только с черновым полом, двери нет — стена; шире — проход
        if (top > cyAll || !gotTop) { cyAll = gotTop ? Math.max(cyAll, top) : top; gotTop = true; }
      }
      if (!tri.length) continue;
      const g = new THREE.BufferGeometry().setFromPoints(tri); g.computeVertexNormals();
      const m = new THREE.Mesh(g, ROOM_MAT.wall); m.renderOrder = -1; grp.add(m);
      ROOM.surfs.push({ m, kind: 'wall', n: inward.clone().normalize(), p: P.o.clone().setY(fy), g: grp, weak });
      // откосы окна (Алексей 30.10: «откосы тоже создают свою плоскость»): глубина — по линиям ниши поперёк стены, начатым у
      // стены в пределах проёма (030_6: 195 мм до окна); низ, верх и бок, у которого есть такая линия (окно в угол — без бока)
      const wins = [];
      for (const w of P.wins.sort((a, b) => a.ua - b.ua)) {
        const last = wins[wins.length - 1];
        if (last && Math.abs(last.ub - w.ua) < 2 && Math.abs(last.y0 - w.y0) < 5 && Math.abs(last.y1 - w.y1) < 5) last.ub = w.ub; else wins.push({ ...w });
      }
      const out = inward.clone().normalize().negate();
      for (const w of wins) {
        const deep = [];
        for (const s of segs) {
          const dd = s.B.clone().sub(s.A).setY(0), L = dd.length(); if (L < 30 || Math.abs(dd.normalize().dot(P.d)) > 0.15) continue;
          const [nA, fA] = offOf(P, s.A) <= offOf(P, s.B) ? [s.A, s.B] : [s.B, s.A]; if (offOf(P, nA) > 40) continue;
          const u = nA.clone().setY(0).sub(P.o).dot(P.d), y = (nA.y + fA.y) / 2;
          if (u < w.ua - 40 || u > w.ub + 40 || y < w.y0 - 30 || y > w.y1 + 30) continue;
          const t = fA.clone().setY(0).sub(P.o).dot(out); if (t > 20) deep.push({ u, t });
        }
        if (!deep.length) continue;
        const D = Math.max(...deep.map(x => x.t));
        const at = (u, t, y) => P.o.clone().addScaledVector(P.d, u).addScaledVector(out, t).setY(y);
        const rv = (q, n) => {
          const gq = new THREE.BufferGeometry().setFromPoints([q[0], q[1], q[2], q[0], q[2], q[3]]); gq.computeVertexNormals();
          const mq = new THREE.Mesh(gq, ROOM_MAT.reveal); mq.renderOrder = -1; grp.add(mq);
          ROOM.surfs.push({ m: mq, kind: 'wall', n, p: q[0].clone(), g: grp });
        };
        rv([at(w.ua, 0, w.y0), at(w.ub, 0, w.y0), at(w.ub, D, w.y0), at(w.ua, D, w.y0)], new THREE.Vector3(0, 1, 0));    // низ (подоконник)
        if (w.open) continue;   // окно до потолка / ската: только подоконник (верх — сам скат, бок по плоской высоте вылез бы за него)
        rv([at(w.ua, 0, w.y1), at(w.ub, 0, w.y1), at(w.ub, D, w.y1), at(w.ua, D, w.y1)], new THREE.Vector3(0, -1, 0));   // верх
        for (const [ue, sgn] of [[w.ua, 1], [w.ub, -1]]) {
          if (!deep.some(x => Math.abs(x.u - ue) < 40)) continue;                                                       // бок — только с линией
          rv([at(ue, 0, w.y0), at(ue, D, w.y0), at(ue, D, w.y1), at(ue, 0, w.y1)], P.d.clone().multiplyScalar(sgn));
        }
      }
      }
    }
    for (const s of floor) { pb.expandByPoint(s.A); pb.expandByPoint(s.B); }
    // пол — прямоугольник на всю комнату; у краёв, где стены нет, плавно тает (Алексей 30.10: «видно, что пол есть и где
    // обрывается»); он же мишень «від підлоги». Потолок — невидимая мишень «до стелі»
    {
      let x0 = pb.min.x, x1 = pb.max.x, z0 = pb.min.z, z1 = pb.max.z;
      const walled = side => planes.some(P => {   // вдоль этого края стоит стена
        const along = side === 'x0' || side === 'x1' ? Math.abs(P.d.z) > 0.99 : Math.abs(P.d.x) > 0.99;
        if (!along) return false;
        const c = side === 'x0' ? x0 : side === 'x1' ? x1 : side === 'z0' ? z0 : z1, v = side[0] === 'x' ? P.o.x : P.o.z;
        return Math.abs(v - c) < 200;   // линия пола заходит в проём двери на глубину откоса (062_10: 139 мм) — стена всё равно есть
      });
      const open = { x0: !walled('x0'), x1: !walled('x1'), z0: !walled('z0'), z1: !walled('z1') };
      // Пол не уже мебели (Алексей 19.11, трибуна 002_11: линии пола замера — узкая полоска 400 мм, трибуна вылезала за край):
      // где стены нет, пол идёт за мебель ещё на полметра и там тает; вдоль стены — до стены, как было
      // матрица модели — обновить ДО обратной: иначе обратная от старой (без центровки) и мебель «съезжала» на полмодели —
      // пол уходил в одну сторону в полтора раза дальше (Алексей 01.12, 062_10: пол до x 2699 при стене на 0)
      root.updateMatrixWorld(true);
      const MARG = 500, fb = new THREE.Box3(), inv = root.matrixWorld.clone().invert(), bb = new THREE.Box3(), mm = new THREE.Matrix4();
      for (const p of parts) {
        if (p.isL || !p.meshes) continue;
        // слои помещения (коммуникации: розетки, трубы, подрозетники) — не мебель: на 030_6 «Объект_1» в 6 м от комнаты тянул пол
        // (страницы до 21.11 без списка слоёв помещения — по имени «коммуникации»)
        const topNm = p.h && p.h.length ? M.names[p.h[p.h.length - 1]] || '' : '';
        if (isRoomL(topNm) || (!M.rooml && /ком+ун[иі]к/i.test(topNm))) continue;
        for (const m of p.meshes) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); fb.union(bb.copy(g.boundingBox).applyMatrix4(mm.multiplyMatrices(inv, m.matrixWorld))); }
      }
      const ext = { x0: false, x1: false, z0: false, z1: false };
      if (!fb.isEmpty()) {
        if (open.x0 && fb.min.x - MARG < x0) { x0 = fb.min.x - MARG; ext.x0 = true; }
        if (open.x1 && fb.max.x + MARG > x1) { x1 = fb.max.x + MARG; ext.x1 = true; }
        if (open.z0 && fb.min.z - MARG < z0) { z0 = fb.min.z - MARG; ext.z0 = true; }
        if (open.z1 && fb.max.z + MARG > z1) { z1 = fb.max.z + MARG; ext.z1 = true; }
      }
      const W = x1 - x0, D = z1 - z0;
      // тает на открытом краю: за мебелью — на полосе MARG, по линиям пола — как было (до 1 м)
      const fx = Math.min(1000, W * 0.35) || 1, fz = Math.min(1000, D * 0.35) || 1, N = 16, pos = [], col = [];
      const fe = { x0: ext.x0 ? MARG : fx, x1: ext.x1 ? MARG : fx, z0: ext.z0 ? MARG : fz, z1: ext.z1 ? MARG : fz };
      const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
      const alpha = (x, z) => 0.36 * (open.x0 ? sm((x - x0) / fe.x0) : 1) * (open.x1 ? sm((x1 - x) / fe.x1) : 1) * (open.z0 ? sm((z - z0) / fe.z0) : 1) * (open.z1 ? sm((z1 - z) / fe.z1) : 1);
      const P = (i, j) => [x0 + W * i / N, z0 + D * j / N];
      const c3 = new THREE.Color(0xb9c0c8);
      const pieces = OUTL ? floorPieces(OUTL, x0, x1, z0, z1) : null;   // пол — только там, где он есть (22.12)
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
        if (pieces) {
          for (const pc of pieces) {
            let r = pc; const [ax, az] = q[0], [bx, bz] = q[2];
            r = clipLin(r, p => ax - p[0]); r = clipLin(r, p => p[0] - bx); r = clipLin(r, p => az - p[1]); r = clipLin(r, p => p[1] - bz);
            if (r.length < 3) continue;
            let s2 = 0; for (let k = 0; k < r.length; k++) { const a = r[k], b = r[(k + 1) % r.length]; s2 += a[0] * b[1] - b[0] * a[1]; }
            if (Math.abs(s2) < 1) continue; if (s2 > 0) r = r.slice().reverse();                 // лицом вверх
            for (let k = 1; k + 1 < r.length; k++) for (const p of [r[0], r[k], r[k + 1]]) { pos.push(p[0], fy, p[1]); col.push(c3.r, c3.g, c3.b, alpha(p[0], p[1])); }
          }
          continue;
        }
        for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(q[k][0], fy, q[k][1]); col.push(c3.r, c3.g, c3.b, alpha(q[k][0], q[k][1])); }   // лицом вверх
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      const m = new THREE.Mesh(g, ROOM_MAT.floor); m.renderOrder = -2; grp.add(m);
      ROOM.surfs.push({ m, kind: 'floor', n: new THREE.Vector3(0, 1, 0), p: new THREE.Vector3(x0, fy, z0), g: grp });
      const q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => new THREE.Vector3(x, cyAll, z));
      const gc = new THREE.BufferGeometry().setFromPoints([q[0], q[1], q[2], q[0], q[2], q[3]]); gc.computeVertexNormals();   // лицом вниз
      const mc = new THREE.Mesh(gc, ROOM_MAT.pick); grp.add(mc);
      ROOM.surfs.push({ m: mc, kind: 'ceil', n: new THREE.Vector3(0, -1, 0), p: q[0].clone(), g: grp });
    }
    // плитка и стекло — замкнутые четырёхугольники своего цвета
    for (const [col, kind] of [['yellow', 'tile'], ['blue', 'glass']]) {
      const ss = segs.filter(s => s.kind === col), rr = rectsOf(ss, cen), mid = q => q[0].clone().add(q[2]).multiplyScalar(0.5);
      // старый поиск оставлен для нарисованных не под прямым углом (051_1, 030_6)
      // только плоские: на угловом фартуке (две стены) цепочка из 4 отрезков обходила угол — косой жёлтый «треугольник»
      // через столешницу (030_2, скрин Алексея 10.12); такие не рисуем, считаем в ROOM.skewQuads
      // и только стоячие: фартук и стекло — на стене; нижние линии двух стен через угол давали лежачий кусок на уровне
      // столешницы (030_2: y 905, от стены до стены) — это и был треугольник
      const flat = q => { const n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])); if (n.lengthSq() < 1e-6) return false; n.normalize(); return Math.abs(n.dot(q[3].clone().sub(q[0]))) < 10 && Math.abs(n.y) < 0.3; };
      for (const q of loops4(ss)) { if (rr.some(r => mid(r).distanceTo(mid(q)) < 80)) continue; if (!flat(q)) { ROOM.skewQuads = (ROOM.skewQuads || 0) + 1; (ROOM.skewList = ROOM.skewList || []).push(kind + ': ' + q.map(v => v.toArray().map(Math.round).join(' ')).join(' | ')); console.warn('фартук/скло: косий чотирикутник не малюється', q.map(v => v.toArray().map(Math.round))); continue; } rr.push(q); }
      for (const loop of rr) addQuad(loop[0], loop[1], loop[2], loop[3], kind, cen.clone().sub(loop[0]));
    }
  }
  syncRoom();
}
// замкнутые четырёхугольники из отрезков (плитка, стекло): 4 отрезка, концы сходятся в пределах 15 мм
function loops4(segs) {
  const res = [], used = new Set(), near = (p, q) => p.distanceTo(q) < 15;
  for (let a = 0; a < segs.length; a++) {
    if (used.has(a)) continue;
    const chain = [a], pts = [segs[a].A, segs[a].B];
    for (let step = 0; step < 3; step++) {
      const end = pts[pts.length - 1]; let f = -1, rev = false;
      for (let k = 0; k < segs.length; k++) { if (used.has(k) || chain.includes(k)) continue; if (near(segs[k].A, end)) { f = k; break; } if (near(segs[k].B, end)) { f = k; rev = true; break; } }
      if (f < 0) break;
      chain.push(f); pts.push(rev ? segs[f].A : segs[f].B);
    }
    if (chain.length === 4 && near(pts[4], pts[0])) { chain.forEach(k => used.add(k)); res.push(pts.slice(0, 4)); }
  }
  return res;
}
// прямоугольники из отрезков (фартук, стекло). Они нарисованы коробочкой с толщиной: лицо и тыл в 15 мм, поэтому точки сливаются только
// вплотную (8 мм), из двух параллельных лиц берётся ближнее к комнате
function rectsOf(segs, cen) {
  const pts = [], at = p => { let i = pts.findIndex(q => q.distanceTo(p) < 8); if (i < 0) { i = pts.length; pts.push(p); } return i; };
  const adj = new Map(), link = (a, b) => { if (a === b) return; if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); };
  for (const s of segs) { const a = at(s.A), b = at(s.B); link(a, b); link(b, a); }
  const out = [], seen = new Set(), ang = (p, q, r) => { const u = pts[p].clone().sub(pts[q]).normalize(), v = pts[r].clone().sub(pts[q]).normalize(); return Math.abs(u.dot(v)); };
  for (const [a, na] of adj) for (const b of na) for (const c of adj.get(b) || []) {
    if (c === a || ang(a, b, c) > 0.08) continue;
    for (const d of adj.get(c) || []) {
      if (d === b || d === a || !(adj.get(d) || new Set()).has(a) || ang(b, c, d) > 0.08 || ang(c, d, a) > 0.08 || ang(d, a, b) > 0.08) continue;
      const key = [a, b, c, d].sort((x, y) => x - y).join(','); if (seen.has(key)) continue; seen.add(key);
      const P = [a, b, c, d].map(i => pts[i]); if (P[0].distanceTo(P[1]) < 100 || P[1].distanceTo(P[2]) < 100) continue;
      const n = P[1].clone().sub(P[0]).cross(P[3].clone().sub(P[0])).normalize(); if (Math.abs(n.dot(P[2].clone().sub(P[0]).normalize())) > 0.05) continue;
      out.push({ P, n, c: P[0].clone().add(P[2]).multiplyScalar(0.5) });
    }
  }
  return out.filter(r => !out.some(q => q !== r && Math.abs(q.n.dot(r.n)) > 0.98 && Math.abs(q.c.clone().sub(r.c).dot(r.n)) < 60 && q.c.clone().sub(r.c).length() < 80 && q.c.distanceTo(cen) < r.c.distanceTo(cen))).map(r => r.P);
}
// видимость помещения — вместе с линиями своего слоя (погасили «Слой 0» в структуре — пропали и стены); в кресленні — нет
function syncRoom() {
  for (const R of ROOM.groups) R.g.visible = !drawOn && R.lines.some(i => effVisible(parts[i]));
  need();
}
// поверхность помещения под курсором (стена, пол, потолок, плитка, стекло) — только видимая и «лицом» к смотрящему
const roomRay = new THREE.Raycaster();
function roomSurfAt(cx, cy) {
  const ms = ROOM.surfs.filter(s => s.g.visible).map(s => s.m); if (!ms.length) return null;
  roomRay.setFromCamera(new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1), cam);
  const h = roomRay.intersectObjects(ms, false)[0]; if (!h) return null;
  const s = ROOM.surfs.find(q => q.m === h.object);
  return { s, p: h.point.clone(), n: s.n.clone(), dist: h.distance };
}

// ---------------- лёгкие размеры (для заказчика) ----------------
// Способ по умолчанию (ТЗ-дополнение 28.09, раздел 3.2–3.3). Одно касание — один замер, новое гасит прежний.
//  • кромка панели или фурнитура — размеры этой детали;
//  • большая грань изнутри (задняя стенка, бок, полка) — ячейка в свету: от места касания лучи в стороны
//    до ближайших деталей; не упёрся луч — размера в эту сторону нет;
//  • дверь — открывается, после остановки размеры ячейки за ней; повторное касание — закрыть;
//  • ящик — открывается; ширина и глубина внутри коробки как есть, высота полезная: от верха дна до низа
//    ближайшего, что нависает над ящиком (с его фасадом), минус 6 мм, до целого; считается закрытым.
// Штанга и подсветка — позже (нужна отметка в выгрузке).
const easyDims = [];
let easyCollect = null;   // креслення: размеры ячейки не ставятся, а собираются сюда (щелчковая цепочка выбирает нужный)
let easyOpen = [];   // детали, чьи звенья открыли лёгкие размеры: ящик и дверь перед ним держатся вместе (05.10)
function dropEasy() { while (easyDims.length) { const dm = easyDims.pop(); if (dims.includes(dm)) removeDim(dm); } dropPartDims(); }
function easyDim(a, b, label, text) {
  if (a.distanceTo(b) < 1) return;
  // креслення: размер вдоль взгляда (глубина на виде спереди) на листе — точка, не ставим
  if (drawOn && Math.abs(b.clone().sub(a).normalize().dot(cam.getWorldDirection(new THREE.Vector3()))) > 0.9) return;
  if (easyCollect) { easyCollect.push({ a, b, label, text }); return; }   // креслення: только собрать, ставит цепочка
  easyDims.push(addDim(a, b, { label, text }));
}
function mainAxis(v) { const a = ['x', 'y', 'z'].map(k => Math.abs(v[k])); return ['x', 'y', 'z'][a.indexOf(Math.max(...a))]; }
function vec(o) { return new THREE.Vector3(o.x || 0, o.y || 0, o.z || 0); }
const easyRay = new THREE.Raycaster();
// ближайшая видимая деталь по лучу (линии «Слоя 0» и сам палец-деталь не в счёт)
function rayHit(o, dir, skip) {
  easyRay.set(o, dir); easyRay.near = 0.5; easyRay.far = rad * 10;
  for (const h of easyRay.intersectObjects(picks, false)) {
    if (!shown(h.object)) continue;
    const pr = parts[h.object.userData.idx]; if (pr.isL || (skip && skip.has(h.object.userData.idx))) continue;
    return h.point.clone();
  }
  return null;
}
function geomBox(i) {
  const b = new THREE.Box3();
  for (const m of parts[i].meshes) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); b.union(g.boundingBox); }
  return b;
}
// ---------------- ячейка: коробка из стенок вокруг щелчка (29.09, вместо лучей из одной точки) ----------------
// Всё считается в координатах модели при закрытых дверях и ящиках. Направления берутся от щёлкнутой детали,
// не от камеры: у полки длинная горизонталь — ширина, короткая — глубина; у стенки — по соседям.
// Стенки ячейки — неподвижные панели (двери не в счёт). Внутри ячейки ищутся препятствия — всё, что стоит в ней
// (брючница, корзина, ящик, вешалка — по форме, не по названию); крепёж, петли, полкодержатели не в счёт.
// Штанга (тип «труба») — отдельно: до верха штанги и от штанги до полки над ней.
let BOX = null;
function boxOf(j) {   // в координатах модели, закрытое положение; у фурнитуры форма стоит через свою матрицу
  if (!BOX) BOX = [];
  if (BOX[j]) return BOX[j];
  const b = new THREE.Box3(), pr = parts[j];
  for (const m of pr.meshes) {
    const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox.clone(); if (m.parent !== pr.g) bb.applyMatrix4(m.parent.matrix);
    b.union(bb);
  }
  return (BOX[j] = b);
}
const toModel = p => root.worldToLocal(p.clone()), toWorld = p => root.localToWorld(p.clone());
function chainFt(j) { return M.nft ? parts[j].h.map(id => M.nft[id] || '') : []; }
const SMALL_RX = /петл|стяжк|полкодерж|заглушк|саморез|конфирмат|эксцентр|минификс|шкант|шуруп|ламел|демпф|tip-on|ручк/i;
function isHardwareSmall(j) {
  const ft = chainFt(j);
  if (ft.includes('Петля') || ft.includes('стяжки межсекционные')) return true;
  if (SMALL_RX.test(parts[j].n)) return true;
  const s = boxOf(j).getSize(new THREE.Vector3());
  return Math.max(s.x, s.y, s.z) < 60;
}
function isTube(j) { const ft = chainFt(j); return ft.includes('труба') || (!M.nft && /труба|штанг/i.test(parts[j].n)); }
const isWall = j => { const p = parts[j]; return p.kind === 'p' && !p.chainA.length && !p.isDoor && !p.isL; };
// ближайшая стенка от точки P по оси ax в сторону s (±1): её плоскость должна перекрывать P по двум другим осям
function wallBound(P, ax, s, skip) {
  const [o1, o2] = ['x', 'y', 'z'].filter(k => k !== ax);
  let best = null, bj = -1;
  parts.forEach((p, j) => {
    if (!isWall(j) || (skip && skip.has(j))) return;
    const b = boxOf(j);
    if (P[o1] < b.min[o1] - 0.5 || P[o1] > b.max[o1] + 0.5 || P[o2] < b.min[o2] - 0.5 || P[o2] > b.max[o2] + 0.5) return;
    const f = s > 0 ? b.min[ax] : b.max[ax];
    if (s * (f - P[ax]) < -0.5) return;
    if (best === null || s * (f - best) < 0) { best = f; bj = j; }
  });
  return best === null ? null : { v: best, j: bj };
}
function easyCell(pW, n, i) {
  const P = toModel(pW), k = mainAxis(n), sn = Math.sign(n[k]) || 1, cb = boxOf(i), cs = cb.getSize(new THREE.Vector3());
  const P0 = P.clone(); P0[k] += sn * 1;
  let wAx, dAx;
  if (k === 'y') {
    // полка: ширина — где стенки с обеих сторон вплотную к полке, глубина — где стенка только одна (задняя);
    // «длинная сторона = ширина» ошибалась у узкого глубокого шкафа (Шкаф 7: полка 464×537, 29.09)
    const both = a => {
      const lo = wallBound(P0, a, -1, new Set([i])), hi = wallBound(P0, a, 1, new Set([i]));
      return !!(lo && hi && cb.min[a] - lo.v < 40 && hi.v - cb.max[a] < 40);
    };
    const bx = both('x'), bz = both('z');
    wAx = bx && !bz ? 'x' : bz && !bx ? 'z' : (cs.x >= cs.z ? 'x' : 'z');
    dAx = wAx === 'x' ? 'z' : 'x';
  }
  else {
    // вертикальная стенка: напротив (по нормали) есть параллельная стенка — это боковина, иначе — задняя стенка
    const opp = wallBound(P0, k, sn, new Set([i]));
    const h2 = k === 'x' ? 'z' : 'x';
    if (opp && Math.abs(opp.v - P0[k]) < 2500) { wAx = k; dAx = h2; } else { dAx = k; wAx = h2; }
  }
  // высота и ширина — до стенок
  const skipMe = new Set([i]);
  const yLo = k === 'y' && sn > 0 ? { v: P[k], j: i } : wallBound(P0, 'y', -1, skipMe);
  const yHi = k === 'y' && sn < 0 ? { v: P[k], j: i } : wallBound(P0, 'y', 1, skipMe);
  const wLo = k === wAx && sn > 0 ? { v: P[k], j: i } : wallBound(P0, wAx, -1, skipMe);
  const wHi = k === wAx && sn < 0 ? { v: P[k], j: i } : wallBound(P0, wAx, 1, skipMe);
  if (!yLo || !wLo || !wHi) { toast('тут немає комірки: не знайшов стінок навколо'); return; }
  // глубина: вдоль боковин (или щёлкнутой детали); задняя стенка — внутри этого отрезка, перед — открытый край
  const sides = [wLo.j, wHi.j].map(j => boxOf(j));
  let dMin = Math.max(sides[0].min[dAx], sides[1].min[dAx]), dMax = Math.min(sides[0].max[dAx], sides[1].max[dAx]);
  if (!(dMax - dMin > 50)) { dMin = cb.min[dAx]; dMax = cb.max[dAx]; }
  const Pm = P0.clone(); Pm[dAx] = (dMin + dMax) / 2;
  const bLo = wallBound(Pm, dAx, -1, skipMe), bHi = wallBound(Pm, dAx, 1, skipMe);
  const inLo = bLo && bLo.v >= dMin - 1, inHi = bHi && bHi.v <= dMax + 1;
  let back, front, fs;
  if (k === dAx) { back = P[k]; fs = sn; front = sn > 0 ? dMax : dMin; }
  else if (inLo && !inHi) { back = bLo.v; front = dMax; fs = 1; }
  else if (inHi && !inLo) { back = bHi.v; front = dMin; fs = -1; }
  else { // обе или ни одной — задняя та, что ближе к краю отрезка
    const lo = inLo ? bLo.v : dMin, hi = inHi ? bHi.v : dMax;
    if (Math.abs(lo - dMin) <= Math.abs(dMax - hi)) { back = lo; front = dMax; fs = 1; } else { back = hi; front = dMin; fs = -1; }
  }
  const y0 = yLo.v, y1 = yHi ? yHi.v : null, w0 = wLo.v, w1 = wHi.v;
  const d0 = Math.min(back, front), d1 = Math.max(back, front);
  // препятствия внутри ячейки (при закрытых ящиках): всё, что не стенка, не дверь, не мелкий крепёж
  const C = { min: { y: y0 + 2, [wAx]: w0 + 2, [dAx]: d0 + 2 }, max: { y: (y1 ?? y0 + 3000) - 2, [wAx]: w1 - 2, [dAx]: d1 - 2 } };
  const inside = [];
  parts.forEach((p, j) => {
    if (j === i || isWall(j) || p.isDoor || p.isL || isHardwareSmall(j)) return;
    const b = boxOf(j);
    if (b.max.y <= C.min.y || b.min.y >= C.max.y || b.max[wAx] <= C.min[wAx] || b.min[wAx] >= C.max[wAx] || b.max[dAx] <= C.min[dAx] || b.min[dAx] >= C.max[dAx]) return;
    inside.push({ j, b });
  });
  // что стоит на дне (зазор до 50 мм — ящик на направляющих, корзина) — занятое место: высоту мерим от его верха
  let base = y0;
  for (let grow = true; grow;) {   // стопка ящиков: поднимаемся, пока следующий стоит вплотную к предыдущему
    grow = false;
    for (const o of inside) if (!isTube(o.j) && o.b.min.y <= base + 50 && o.b.max.y > base + 0.5) { base = o.b.max.y; grow = true; }
  }
  let obst = null, tube = null;
  for (const o of inside) {
    if (o.b.min.y <= base + 5) continue;
    if (isTube(o.j)) { if (!tube || o.b.min.y < tube.min.y) tube = o.b; continue; }
    if (!obst || o.b.min.y < obst.min.y) obst = o.b;
  }
  const H = (y1 ?? y0 + 1000) - y0, W = w1 - w0;
  const pt = (w, y, d) => { const q = { y }; q[wAx] = w; q[dAx] = d; return toWorld(vec(q)); };
  const dF = front - fs * 30;                                  // линии — у переднего края, внутри
  const topY = obst && (!tube || obst.min.y < tube.min.y) ? obst.min.y : y1;
  // креслення: проём целиком, от полки до полки (на ручных листах 050 — так, штанга не в счёт)
  if (easyCollect && y1 != null) easyDim(pt(w0 + 0.15 * W, y0, dF), pt(w0 + 0.15 * W, y1, dF), 'проріз');
  easyDim(pt(w0, y0 + Math.min(0.25 * H, 250), dF), pt(w1, y0 + Math.min(0.25 * H, 250), dF), 'ширина');
  easyDim(pt(w0 + 0.5 * W, y0 + 0.12 * H, back), pt(w0 + 0.5 * W, y0 + 0.12 * H, front), 'глибина');
  if (tube && (!obst || tube.min.y < obst.min.y)) {
    const wt = w0 + 0.3 * W;
    // штанга: от полки/дна под ней — какой длины вещь повесить; от пола (низ ножек) — достанет ли человек (29.09)
    easyDim(pt(wt, base, dF), pt(wt, tube.max.y, dF), 'до штанги');
    easyDim(pt(w0 + 0.6 * W, floorY(), dF), pt(w0 + 0.6 * W, tube.max.y, dF), 'штанга від підлоги');
  } else if (topY != null) {
    // над тем, что стоит на дне, почти пусто (ящик под полкой) — показываем нишу целиком, от дна
    const from = topY - base < 50 ? y0 : base;
    easyDim(pt(w0 + 0.15 * W, from, dF), pt(w0 + 0.15 * W, topY, dF), 'висота');
  }
}
// пол — низ ножек: самая нижняя точка изделия (отрезки помещения не в счёт)
let FLOOR = null;
function floorY() {
  if (FLOOR === null) { FLOOR = Infinity; parts.forEach((p, j) => { if (!p.isL) FLOOR = Math.min(FLOOR, boxOf(j).min.y); }); }
  return FLOOR;
}
// щелчок по самой штанге: от полки/дна под ней до верха штанги и от пола до верха штанги
function tubeDims(i) {
  const b = boxOf(i), c = b.getCenter(new THREE.Vector3());
  const lo = wallBound(new THREE.Vector3(c.x, b.min.y - 1, c.z), 'y', -1);
  const s = b.getSize(new THREE.Vector3()), along = s.x >= s.z ? 'x' : 'z';
  const at = (f, y) => { const q = c.clone(); q[along] = b.min[along] + f * s[along]; q.y = y; return toWorld(q); };
  if (lo) easyDim(at(0.3, lo.v), at(0.3, b.max.y), 'до штанги');
  easyDim(at(0.6, floorY()), at(0.6, b.max.y), 'штанга від підлоги');
}
// части подвижной системы (ящик + его направляющие) — как при открывании касанием
function scopeOf(i) {
  const ch = parts[i].chainA, top = ch[0], h = parts[i].h;
  const pIdx = h.indexOf(top) + 1, P = pIdx < h.length ? h[pIdx] : null;
  if (P !== null && (!M.ntype || M.ntype[P] !== 'layer') && partsUnder(P).length <= 2.5 * partsUnder(top).length) return P;
  return top;
}
// ящик: всё считается в закрытом положении (в координатах модели), показывается на открытом
function drawerDims(i) {
  const top = parts[i].chainA[0], nd = animNode[top];
  // детали фасада ящика (блоки типа «фасад»/«фронт», метка двери) в коробку не берём: кромка рамочного фасада
  // оказывалась «самой нижней плоской» и считалась дном — «корисна висота 12» (050_8, 29.09)
  const inFac = j => parts[j].isDoor || chainFt(j).some(t => t === 'фасад' || /^фронт/i.test(t));
  const all = partsUnder(top).filter(j => !parts[j].isF && !parts[j].isL && !parts[j].isB);
  const own = all.filter(j => !inFac(j));
  if (own.length < 3) return null;
  const v = nd.a.clone().multiplyScalar(Math.sign(nd.d) || 1);          // куда выезжает
  const kD = Math.abs(v.x) >= Math.abs(v.z) ? 'x' : 'z', kW = kD === 'x' ? 'z' : 'x', s = Math.sign(v[kD]) || 1;
  const bx = own.map(j => ({ j, b: geomBox(j) }));
  bx.forEach(o => { o.s = o.b.getSize(new THREE.Vector3()); o.u0 = Math.min(s * o.b.min[kD], s * o.b.max[kD]); o.u1 = Math.max(s * o.b.min[kD], s * o.b.max[kD]); });
  // фасад уже отброшен по типу; если типов нет (старая выгрузка) — отбрасываем самую переднюю деталь, как раньше
  const hasFt = !!M.nft && all.length > own.length;
  const fac = bx.reduce((p, q) => q.u1 > p.u1 ? q : p);
  const rest = hasFt ? bx : bx.filter(o => o !== fac);
  const thin = (o, k) => o.s[k] <= Math.min(o.s.x, o.s.y, o.s.z) + 0.01;
  // дно — самая большая горизонтальная панель, а не самая нижняя
  const bottoms = rest.filter(o => thin(o, 'y')).sort((p, q) => q.s.x * q.s.z - p.s.x * p.s.z);
  const sides = rest.filter(o => thin(o, kW)).sort((p, q) => (p.b.min[kW] + p.b.max[kW]) - (q.b.min[kW] + q.b.max[kW]));
  const walls = rest.filter(o => thin(o, kD)).sort((p, q) => (p.u0 + p.u1) - (q.u0 + q.u1));
  if (!bottoms.length || sides.length < 2 || !walls.length) return null;
  const bot = bottoms[0], y0 = bot.b.max.y;
  const w0 = sides[0].b.max[kW], w1 = sides[sides.length - 1].b.min[kW];
  const uB = walls[0].u1, uF = walls.length > 1 ? walls[walls.length - 1].u0 : hasFt ? fac.u1 : fac.u0;
  // что нависает над ящиком (над его коробкой с фасадом), в закрытом положении; свою систему не считаем
  const mine = new Set(partsUnder(scopeOf(i)));
  const fp = new THREE.Box3(); for (const o of bx) fp.union(o.b);  let yTop = Infinity;
  parts.forEach((pr, j) => {
    if (mine.has(j) || pr.isL || !pr.g.visible) return;
    const b = geomBox(j);
    if (b.max[kW] <= fp.min[kW] + 1 || b.min[kW] >= fp.max[kW] - 1 || b.max[kD] <= fp.min[kD] + 1 || b.min[kD] >= fp.max[kD] - 1) return;
    if (b.min.y >= y0 + 5 && b.min.y < yTop) yTop = b.min.y;
  });
  const P = (w, u, y) => { const o = { y }; o[kW] = w; o[kD] = u * s; return vec(o); };
  const wm = Math.min(w0, w1) + 15, uf = uF - 15, ub = uB + 15, ym = y0 + 1;
  const out = [
    [P(Math.min(w0, w1), uf, ym), P(Math.max(w0, w1), uf, ym), 'ширина', null],
    [P(wm, uB, ym), P(wm, uF, ym), 'глибина', null],
  ];
  // полезная высота = до того, что над ящиком, минус 6 мм; линия — ровно под число (замечание 29.09)
  if (isFinite(yTop)) out.push([P(wm, ub, y0), P(wm, ub, yTop - 6), 'корисна висота', String(Math.round(yTop - y0 - 6))]);
  return { g: parts[bot.j].g, out };
}
let easyTimer = null;
// закрыть то, что открыли лёгкие размеры (кроме звеньев из keep), и отменить отложенные размеры
function closeEasyOpen(keep) {
  clearTimeout(easyTimer);
  const K = keep instanceof Set ? keep : new Set(keep !== undefined ? [keep] : []), rest = [];
  for (const j of easyOpen) {
    const t = parts[j].chainA[0];
    if (K.has(t)) { rest.push(j); continue; }
    if (openTarget(t)) toggleAt(j, 0);
  }
  easyOpen = rest;
}
// подвижные детали, которые в ЗАКРЫТОМ положении стоят на луче щелчка перед попаданием (дверь перед ящиком):
// по одной детали на звено. Луч — от последнего pick (05.10: щелчок по ящику за дверью закрывал дверь)
function doorsInFront(i, h) {
  const own = parts[i].chainA[0], seen = new Map(), v = new THREE.Vector3();
  root.updateMatrixWorld(true);
  for (const pr of moving) {
    if (pr.kind !== 'p') continue;
    const t0 = pr.chainA[0];
    if (t0 === own || seen.has(t0) || parts[i].chainA.includes(t0)) continue;
    const b = panelBox(pr, poseOf(pr, () => 0)).applyMatrix4(root.matrixWorld);
    if (ray.ray.intersectBox(b, v) && ray.ray.origin.distanceTo(v) < h.distance - 0.5) seen.set(t0, pr.i);
  }
  return [...seen.values()];
}
// открыть деталь i вместе с дверьми перед ней: сначала двери, ящик — когда они отойдут
function openWithFront(i, front) {
  const doors = front.filter(j => !openTarget(parts[j].chainA[0]));
  if (!doors.length) { if (!openTarget(parts[i].chainA[0])) toggleAt(i, 1); else lastOpenDelay = 0; return; }
  let delay = 0;
  for (const j of doors) { toggleAt(j, 1); delay = Math.max(delay, lastOpenDelay); }
  delay += 600;
  const list = [...scopeIds(i)];
  for (const id of list) pendingOpen.add(id);
  setTimeout(() => { for (const id of list) pendingOpen.delete(id); startAnim(list, 1); }, delay);
  lastOpenDelay = delay;
}
let easySeq = 0;
function easyMoving(i, cx, cy, front = []) {
  const top = parts[i].chainA[0], nd = animNode[top];
  // креслення: ничего не открываем — ящик меряется закрытым, на своём месте; двери — спрятать фасады
  if (drawOn) {
    if (!(Math.abs(nd.ang) < 1e-3 && Math.abs(nd.d) > 0)) { toast('у кресленні двері не відкриваються — сховайте фасади'); return; }
    let dd = drawerDims(i);
    if (!dd) { const S = scopeIds(i); for (const pr of moving) if (pr.chainA[0] !== top && S.has(pr.chainA[0]) && pr.kind === 'p') { dd = drawerDims(pr.i); if (dd) break; } }
    if (!dd) { toast('не розібрав шухляду'); return; }
    root.updateMatrixWorld(true);
    for (const [a, b, l, t] of dd.out) easyDim(a.applyMatrix4(dd.g.matrixWorld), b.applyMatrix4(dd.g.matrixWorld), l, t);
    return;
  }
  const keep = new Set([top, ...front.map(j => parts[j].chainA[0])]);      // дверь перед ящиком не закрываем
  // повторное касание открытого ЛЁГКИМИ размерами — закрыть; открытое иначе («відкрити все», касание) — размеры (05.10)
  if (openTarget(top) && easyOpen.some(j => parts[j].chainA[0] === top)) {
    clearTimeout(easyTimer); toggleAt(i, 0); easyOpen = easyOpen.filter(j => parts[j].chainA[0] !== top); return;   // дверь перед ним остаётся
  }
  closeEasyOpen(keep);
  const isDrawer = Math.abs(nd.ang) < 1e-3 && Math.abs(nd.d) > 0;
  let dd = isDrawer ? drawerDims(i) : null;
  // щёлкнули по направляющей (едет вместе с ящиком) — размеры берём у ящика той же системы (29.09, Шкаф 8)
  if (isDrawer && !dd) {
    const S = scopeIds(i);
    for (const pr of moving) if (pr.chainA[0] !== top && S.has(pr.chainA[0]) && pr.kind === 'p') { dd = drawerDims(pr.i); if (dd) break; }
  }
  openWithFront(i, front);
  for (const j of [...front, i]) if (!easyOpen.some(q => parts[q].chainA[0] === parts[j].chainA[0])) easyOpen.push(j);
  const mark = ++easySeq;
  const fire = n => {                                                       // после остановки
    if (easySeq !== mark || !openTarget(top) || !ruler || rmode !== 'easy') return;
    // ещё едет (тяжёлая модель, медленные кадры) — подождать, иначе размеры встанут посреди хода,
    // а щелчок за дверью попадёт в саму дверь (05.10)
    if (n < 15 && (pendingOpen.has(top) || anims.some(a => a.ids.includes(top)))) { easyTimer = setTimeout(() => fire(n + 1), 200); return; }
    root.updateMatrixWorld(true);
    if (dd) { for (const [a, b, l, t] of dd.out) easyDim(a.applyMatrix4(dd.g.matrixWorld), b.applyMatrix4(dd.g.matrixWorld), l, t); return; }
    // дверь (в том числе раздвижная — она тоже едет прямо, но дна и боковин у неё нет): ячейка за ней
    const h = pickSolid(cx, cy); if (!h || !h.face) return;
    const pr = parts[h.object.userData.idx]; if (pr.chainA.length) return;
    easyStatic(h);
  };
  easyTimer = setTimeout(() => fire(0), 980 + lastOpenDelay);
}
function easyStatic(h) {
  const i = h.object.userData.idx, pr = parts[i];
  const n = h.face.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(h.object.matrixWorld)).normalize();
  const k = mainAxis(n), s = geomBox(i).getSize(new THREE.Vector3());
  if (isTube(i)) { tubeDims(i); return; }
  // кромка: грань смотрит вдоль большого размера детали (не вдоль толщины) — размеры детали
  if (pr.isF || pr.isB || s[k] > Math.min(s.x, s.y, s.z) + 0.01) { if (!easyCollect) showPartDims(i); return; }
  easyCell(h.point, n, i);
}
function easyPick(x, y) {
  if (drawOn) dropPartDims(); else dropEasy();               // в кресленні размеры ячеек копятся — лист собирается из многих
  const h = pickSolid(x, y);                                 // стекло пропускаем: ящик за стеклянной дверью (05.10)
  if (!h || !h.face) { closeEasyOpen(); return; }
  const i = h.object.userData.idx; if (parts[i].isL) { closeEasyOpen(); return; }
  const front = doorsInFront(i, h);
  if (parts[i].chainA.length) { easyMoving(i, x, y, front); return; }
  // щелчок мимо открытого ящика/двери — закрыть его (замечание 29.09), кроме двери, за которой щёлкнули;
  // размеры считаем уже по тому, что щёлкнули
  closeEasyOpen(new Set(front.map(j => parts[j].chainA[0])));
  easyStatic(h);
}

const RHINT = { easy: 'легкі розміри: торкніться полиці, стінки, дверцят або шухляди', meas: 'міряти: торкніться центру отвору, кута, ребра, грані, стіни чи підлоги', face: 'рулетка: торкніться грані деталі', edge: 'рулетка: торкніться ребра деталі', point: 'рулетка: вкажіть першу точку',
  gab: matchMedia('(pointer: coarse)').matches ? 'габарит: торкніться деталі; ще раз — збірна одиниця, далі — вища'
    : 'габарит: виділіть деталь; Tab — вище, Shift+Tab — нижче, Ctrl — додати деталь, Shift — збірна одиниця (ще раз — вища)' };
function setRMode(m) {
  rmode = m; try { localStorage.setItem('viewerRMode2', m); } catch (e) {}
  rp = []; clearFace1(); faceHoverEnd(); clearEdge1(); edgeHoverEnd(); measClear(); measHoverEnd(); hideHover(); dropEasy();
  $('st').textContent = RHINT[m];
  if (m === 'meas' && !showL && parts.some(p => p.isL)) { showL = true; applyVis(); renderTree(); }   // «міряти» берёт и линии помещения — спрятаны, показать
  syncTools();
  if (ruler) cv.style.cursor = m === 'gab' ? '' : 'none';
  if (m === 'gab') gabShow();
}
// выбор под пальцем/курсором по текущему способу
function rulerPick(x, y, mouse) {
  if (rmode === 'gab') { const h = pick(x, y); if (h) tapPick(h.object.userData.idx); else clearSel(); return; }   // только телефон
  if (rmode === 'easy') { easyPick(x, y); return; }
  if (rmode === 'meas') { measHoverEnd(); measClick(measAt(x, y), mouse); return; }
  if (rmode === 'face') { faceHoverEnd(); faceClick(faceAt(x, y), mouse); }
  else if (rmode === 'edge') { edgeHoverEnd(); edgeClick(edgeAt(x, y), mouse); }
  else { const p = snapAt(x, y); if (!p) toast('точку не поставлено: поруч немає кута деталі чи центру отвору'); else addPoint(p, mouse); }
}
// ---------------- размеры ----------------
// Две точки вдоль ширины, высоты или глубины → размер с выносными «лапками», его можно оттащить:
// точки на месте, линия с числом уезжает (вверх-вниз — читается спереди, к себе-от себя — сверху).
// Точки наискосок (отличаются больше чем по одному направлению) → прямая линия с числом, без лапок.
// Размеры остаются на модели; удалить — правой кнопкой по числу (на телефоне — подержать палец на числе).
// цвет размеров — тёмно-синий: «ядовито-красный» не понравился (29.09)
const DIMC = 0x1f5fbf, AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const dims = [];
const fmt = x => String(Math.round(Math.abs(x) * 10) / 10).replace('.', ',');
function axisOf(a, b) {
  const d = b.clone().sub(a), big = ['x', 'y', 'z'].filter(k => Math.abs(d[k]) > 0.5);
  return big.length === 1 ? big[0] : null;
}
function lineMat() { return new THREE.LineBasicMaterial({ color: DIMC, depthTest: false }); }
function buildDim(dm) {
  if (dm.g) scene.remove(dm.g);
  const g = new THREE.Group(); g.renderOrder = 10;
  const seg = pts => { const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lineMat()); l.renderOrder = 10; g.add(l); };
  if (!dm.axis) { seg([dm.a, dm.b]); dm.mid = dm.a.clone().add(dm.b).multiplyScalar(0.5); }
  else {
    // размерная линия — вдоль оси от смещённой первой точки; лапки идут поперёк оси от обеих точек
    // (для размера «по ширине/высоте/глубине» из косого лапки получаются разной длины — как в чертеже)
    const u0 = AX[dm.axis], tlen = dm.b.clone().sub(dm.a).dot(u0);
    const a2 = dm.a.clone().add(dm.off), b2 = a2.clone().addScaledVector(u0, tlen);
    const pts = [a2, b2];
    const ext = (p, q) => { const d = q.clone().sub(p); if (d.lengthSq() > 1) pts.push(p, q.clone().addScaledVector(d.normalize(), 8)); };
    ext(dm.a, a2); ext(dm.b, b2);
    // стрелки на концах, остриём в выносную линию (29.09: вместо косых засечек)
    const L = Math.max(10, Math.min(45, Math.abs(tlen) * 0.04));
    const u = AX[dm.axis].clone().multiplyScalar(Math.sign(tlen) || 1);
    const w = dm.off.lengthSq() > 1 ? dm.off.clone().normalize() : new THREE.Vector3().crossVectors(u, cam.getWorldDirection(new THREE.Vector3())).normalize();
    for (const [p, s] of [[a2, 1], [b2, -1]]) {
      const back = p.clone().addScaledVector(u, s * L);
      pts.push(p, back.clone().addScaledVector(w, L * 0.3), p, back.clone().addScaledVector(w, -L * 0.3));
    }
    seg(pts);
    dm.mid = a2.clone().add(b2).multiplyScalar(0.5);
  }
  dm.g = g; g.visible = dimsShown && !drawOn; scene.add(g);   // в кресленні размеры рисует лист (по правилам чертежа)
  // лёгкие размеры подписаны словом («ширина 564»), у ящика число — расчётное («корисна висота 187»)
  dm.el.textContent = (dm.label ? dm.label + ' ' : '') + (dm.text != null ? dm.text : fmt(dm.axis ? dm.b.clone().sub(dm.a).dot(AX[dm.axis]) : dm.a.distanceTo(dm.b)));
}
// косой размер: щелчок по числу — перевести в размер по одной оси
function axisMenu(dm) {
  closeAxisMenu();
  const m = document.createElement('div'); m.id = 'axmenu';
  const r = dm.el.getBoundingClientRect();
  m.style.left = r.left + 'px'; m.style.top = (r.bottom + 4) + 'px';
  const dv = dm.b.clone().sub(dm.a);
  for (const [k, t] of [['x', 'по ширині'], ['y', 'по висоті'], ['z', 'по глибині']]) {
    if (Math.abs(dv[k]) < 0.5) continue;
    const b = document.createElement('button'); b.textContent = t + ' ' + fmt(dv[k]);
    b.onclick = e => { e.stopPropagation(); dm.axis = k; dm.off.set(0, 0, 0); buildDim(dm); updRuler(); closeAxisMenu(); need();
      $('st').textContent = 'розмір ' + t + ' — потягніть число, щоб відсунути'; };
    m.appendChild(b);
  }
  document.body.appendChild(m);
  // закрыть — нажатием мимо меню (нажатие по самому меню раньше закрывало его до выбора)
  const off = ev => { if (m.contains(ev.target)) return; removeEventListener('pointerdown', off, true); closeAxisMenu(); };
  setTimeout(() => addEventListener('pointerdown', off, true), 0);
}
function closeAxisMenu() { const m = $('axmenu'); if (m) m.remove(); }
// кнопка «размеры»: короткое нажатие — спрятать/показать, долгое (или правой кнопкой) — удалить все
let dimsShown = true;
function syncDimBtn() {
  const b = $('bDims'); if (!b) return;
  b.style.display = 'none';          // кнопка «размеры» внизу убрана (29.09): прячет/показывает рулетка, стереть — значок справа вверху
  b.classList.toggle('on', dimsShown);
  syncTools();                                             // значок «стереть все размеры»
}
function setDimsShown(on) {
  dimsShown = on;
  for (const dm of dims) dm.g.visible = on && !drawOn;
  updRuler(); syncDimBtn(); need();
}
function addDim(a, b, opt) {
  const dm = Object.assign({ a, b, axis: axisOf(a, b), off: new THREE.Vector3(), el: document.createElement('div') }, opt || {});
  dm.el.className = 'dim';
  if (drawOn && !dm.vdir) dm.vdir = viewDir();             // в кресленні размер принадлежит виду, на котором поставлен
  if (drawOn && dm.fs === undefined) dm.fs = hideFac;      // …и листу с фасадами / без фасадов
  if (drawOn && dm.mk === undefined && metalCur !== null) dm.mk = metalCur;   // …и листу металла, на котором поставлен рукой
  document.body.appendChild(dm.el);
  dims.push(dm); if (!dimsShown) setDimsShown(true); buildDim(dm); hookDim(dm); updRuler(); syncDimBtn(); need();
  const dv = b.clone().sub(a);
  $('st').textContent = dm.axis ? 'розмір ' + fmt(a.distanceTo(b)) + ' мм — потягніть число, щоб відсунути'
    : 'по прямій ' + fmt(a.distanceTo(b)) + ' мм  (ширина ' + fmt(dv.x) + ', висота ' + fmt(dv.y) + ', глибина ' + fmt(dv.z) + ')';
  return dm;
}
// удалить рукой: авторазмер листа металла не удаляется, а прячется — перекладка листа и перевыгрузка его не вернут,
// «показать скрытые размеры» (меню «Металл») — вернёт (ТЗ v3, п. 12)
function dimDelete(dm) { if (dm.auto === true && dm.id && (dm.mk ?? null) !== null) { dm.hid = true; if (dm === selDim) selDim = null; need(); } else removeDim(dm); }
function removeDim(dm) { if (dm === selDim) selDim = null; scene.remove(dm.g); dm.el.remove(); dims.splice(dims.indexOf(dm), 1); syncDimBtn(); need(); }
// оттаскивание: смещение — по одной из двух осей поперёк размера, какая лучше совпадает с движением
function dragDim(dm, cx, cy, sdx, sdy) {
  if (!dm.axis) return;
  const ndc = new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, cam);
  const others = ['x', 'y', 'z'].filter(k => k !== dm.axis);
  // экранное направление каждой оси-кандидата
  const base = dm.mid.clone().project(cam);
  let best = null, bestScore = -1;
  for (const c of others) {
    const q = dm.mid.clone().add(AX[c].clone().multiplyScalar(100)).project(cam);
    const vx = (q.x - base.x) * innerWidth / 2, vy = -(q.y - base.y) * innerHeight / 2, vl = Math.hypot(vx, vy) || 1;
    const score = Math.abs((vx * sdx + vy * sdy) / vl);
    if (score > bestScore) { bestScore = score; best = c; }
  }
  const third = others.find(k => k !== best);
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(AX[third], dm.a);
  const P = rc.ray.intersectPlane(pl, new THREE.Vector3());
  if (!P) return;
  dm.off = AX[best].clone().multiplyScalar(P.clone().sub(dm.a).dot(AX[best]));
  buildDim(dm); updRuler(); need();
}
function hookDim(dm) {
  let st = null, lp = null;
  dm.el.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    try { dm.el.setPointerCapture(e.pointerId); } catch (err) {}
    st = { x: e.clientX, y: e.clientY, moved: false };
    if (e.button === 2) { removeDim(dm); st = null; return; }
    if (e.pointerType === 'touch') lp = setTimeout(() => { if (st && !st.moved) { removeDim(dm); st = null; } }, 650);
  });
  dm.el.addEventListener('pointermove', e => {
    if (!st) return;
    const sdx = e.clientX - st.x, sdy = e.clientY - st.y;
    if (!st.moved && Math.hypot(sdx, sdy) < 5) return;
    st.moved = true; clearTimeout(lp);
    dragDim(dm, e.clientX, e.clientY, sdx, sdy);
  });
  const end = e => { const was = st; st = null; clearTimeout(lp); if (was && !was.moved && e.type === 'pointerup' && !dm.axis) axisMenu(dm); };
  dm.el.addEventListener('pointerup', end); dm.el.addEventListener('pointercancel', end);
  dm.el.addEventListener('contextmenu', e => e.preventDefault());
}
// число размера показываем, только когда середина размера на экране и перед глазом
// (замечание 27.09: число «висело» у края и на строке кнопок, когда сам размер ушёл за экран)
function updRuler() {
  if (drawOn) { for (const dm of dims) dm.el.style.display = 'none'; drawOverlay(); return; }   // в кресленні — числа на листе
  const fwd = cam.getWorldDirection(new THREE.Vector3());
  for (const dm of dims) {
    const s = dm.mid.clone().project(cam);
    const x = (s.x + 1) / 2 * innerWidth, y = (1 - s.y) / 2 * innerHeight;
    const front = !cam.isPerspectiveCamera || dm.mid.clone().sub(cam.position).dot(fwd) > 0;
    const vis = front && s.z < 1 && x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight;
    dm.el.style.display = vis && dimsShown ? 'block' : 'none';
    dm.el.style.left = x + 'px';
    dm.el.style.top = y + 'px';
    dm._x = x; dm._y = y; dm._vis = vis && dimsShown;
  }
  // подписи не ложатся друг на друга: наехавшую сдвигаем вниз, пока не освободится место (ТЗ 3.5, замечание 29.09)
  const placed = [];
  for (const dm of dims) {
    if (!dm._vis) continue;
    const w = dm.el.offsetWidth, h = dm.el.offsetHeight;
    let y = dm._y;
    for (let t = 0; t < 8; t++) {
      const hit = placed.find(r => Math.abs(r.x - dm._x) < (r.w + w) / 2 + 2 && Math.abs(r.y - y) < (r.h + h) / 2 + 2);
      if (!hit) break;
      y = hit.y + (hit.h + h) / 2 + 3;
    }
    if (y !== dm._y) dm.el.style.top = y + 'px';
    placed.push({ x: dm._x, y, w, h });
  }
}
// первая точка ждёт вторую; вторая — ставит размер
function addPoint(p, mouse) {
  if (!p) return;
  if (!rp.length) { rp = [p]; $('st').textContent = 'рулетка: вкажіть другу точку'; showPending(); return; }
  const a = rp[0]; rp = []; showPending();
  if (a.distanceTo(p) < 0.5) { toast('розмір не поставлено: друга точка потрапила в той самий кут, що й перша'); return; }
  const dm = addDim(a, p);
  if (mouse && dm.axis) placing = { dm, base: a.clone().add(p).multiplyScalar(0.5) };
}
// первая точка и резиновая линия до курсора (на компьютере)
let pend = null;
function cancelPoint() { rp = []; clearFace1(); clearEdge1(); measClear(); $('st').textContent = RHINT[rmode]; }
function showPending(hover) {
  $('bUndo').style.display = ruler && (rp.length || face1 || edge1 || meas1) ? '' : 'none';
  if (pend) { scene.remove(pend); pend = null; }
  if (!rp.length) { need(); return; }
  const pts = [rp[0], hover || rp[0]];
  const mk = new THREE.Group();
  // первая точка видна яркой отметкой, пока не поставлена вторая (на телефоне раньше не было видно ничего)
  const dot = new THREE.Points(new THREE.BufferGeometry().setFromPoints([rp[0]]),
    new THREE.PointsMaterial({ color: DIMC, size: TOUCH ? 14 : 10, sizeAttenuation: false, depthTest: false }));
  dot.renderOrder = 11; mk.add(dot);
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: DIMC, depthTest: false, dashSize: 10, gapSize: 6 }));
  l.computeLineDistances(); l.renderOrder = 10; mk.add(l);
  pend = mk; scene.add(pend); need();
}
function clearDims() { while (dims.length) removeDim(dims[0]); rp = []; showPending(); }
function stopRuler() {
  ruler = false; rp = []; placing = null; dropEasy(); clearFace1(); faceHoverEnd(); clearEdge1(); edgeHoverEnd(); measClear(); measHoverEnd(); showPending(); hideHover(); syncTools();
  cv.style.cursor = '';
  setOn('bRuler', false); $('st').textContent = ''; need();
  // рулетку погасили — размеры спрятаны до следующего включения (29.09); в кресленні размеры — часть листа, остаются
  if (dims.length && !drawOn) setDimsShown(false);
}
// компьютер: крестик всегда на месте курсора; у угла детали прыгает на угол ещё до щелчка.
// После второго щелчка размер «висит на мыши»: ведёшь — лапки отъезжают, третий щелчок фиксирует.
let placing = null;
function hover(cx, cy) {
  if (rmode === 'gab' && !placing) { hideHover(); cv.style.cursor = ''; return; }   // габарит — обычный курсор, щелчок выделяет
  const mk = $('snapmk');
  mk.style.display = 'block';
  if (placing) {
    const s = placing.base.clone().project(cam);
    const bx = (s.x + 1) / 2 * innerWidth, by = (1 - s.y) / 2 * innerHeight;
    mk.classList.remove('snapped'); mk.style.left = cx + 'px'; mk.style.top = cy + 'px';
    dragDim(placing.dm, cx, cy, cx - bx, cy - by);
    $('st').textContent = 'розмір ' + fmt(placing.dm.a.distanceTo(placing.dm.b)) + ' мм — відведіть мишу, клацання фіксує (Esc — без відступу)';
    return;
  }
  if (rmode === 'meas') {                                  // міряти: крестик прыгает на точку, ребро/грань — подсветкой
    const { it } = measHover(cx, cy);
    let x = cx, y = cy, sn = false;
    if (it && it.kind === 'pt') { const s = it.p.clone().project(cam); x = (s.x + 1) / 2 * innerWidth; y = (1 - s.y) / 2 * innerHeight; sn = true; }
    mk.classList.toggle('snapped', sn); mk.style.left = x + 'px'; mk.style.top = y + 'px';
    return;
  }
  if (rmode !== 'point') {                                 // грани/рёбра: крестик на курсоре, под ним подсветка
    mk.classList.remove('snapped'); mk.style.left = cx + 'px'; mk.style.top = cy + 'px';
    if (rmode === 'face') faceHover(cx, cy); else if (rmode === 'edge') edgeHover(cx, cy);
    return;
  }
  const p = snapAt(cx, cy);
  let x = cx, y = cy, snapped = false;
  if (p) {
    const s = p.clone().project(cam), px = (s.x + 1) / 2 * innerWidth, py = (1 - s.y) / 2 * innerHeight;
    x = px; y = py; snapped = true;
  }
  mk.classList.toggle('snapped', snapped);
  mk.style.left = x + 'px'; mk.style.top = y + 'px';
  if (rp.length && p) { showPending(p); $('st').textContent = 'рулетка: ' + fmt(rp[0].distanceTo(p)) + ' мм'; }
  else if (!rp.length) $('st').textContent = 'рулетка: вкажіть першу точку';
}
function finishPlacing() { placing = null; $('st').textContent = RHINT[rmode]; }
function hideHover() { const mk = $('snapmk'); if (mk) mk.style.display = 'none'; if (snapNow) { snapNow = null; if (drawOn) requestAnimationFrame(drawOverlay); } }

// ---------------- мышь ----------------
const ray = new THREE.Raycaster();
function pick(cx, cy) {
  ray.setFromCamera(new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1), cam);
  const hs = ray.intersectObjects(picks, false);
  for (const h of hs) { if (cutAway(h.point)) continue; let o = h.object, vis = true; while (o) { if (!o.visible) { vis = false; break; } o = o.parent; } if (vis) return h; }
  return null;
}
// то же, но сквозь стекло (лёгкие размеры: ящик и полки за стеклянной дверью)
function pickSolid(cx, cy) {
  ray.setFromCamera(new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1), cam);
  const hs = ray.intersectObjects(picks, false);
  for (const h of hs) { if (isGlassMesh(h.object) || cutAway(h.point)) continue; let o = h.object, vis = true; while (o) { if (!o.visible) { vis = false; break; } o = o.parent; } if (vis) return h; }
  return null;
}
const cv = rend.domElement;
let drag = null, hoverAt = null;
cv.addEventListener('contextmenu', e => e.preventDefault());

// ---------------- пальцы ----------------
// один палец — вращение (с докруткой после отпускания), два — приближение щипком и сдвиг,
// короткое касание — открыть/закрыть дверь или ящик, долгое — выделить деталь и показать карточку
const touches = new Map();
let tState = null, spin = null, pressTimer = null;
function orbit(dx, dy) {
  view.yaw -= dx * 0.006;
  // на телефоне снизу не заглянуть (чтобы пальцем случайно не перевернуть модель); пока включено «міряти» (с 11.12 в нём
  // и бывшее «до стін») — можно,
  // иначе низ полки не указать (Алексей 28.10). Выключил, глядя снизу, — подняться можно, ниже нельзя, без рывка.
  // считается только при включённой рулетке: «до стін» запоминается и при выключенных размерах (бой 28.10)
  const lo = !TOUCH || (ruler && rmode === 'meas') ? -Math.PI / 2 : Math.min(0, view.pitch);
  view.pitch = Math.max(lo, Math.min(Math.PI / 2, view.pitch + dy * 0.006));
}
// вращение вокруг точки P: вся камера поворачивается вокруг неё на тот же угол, что и взгляд (точка на экране стоит на месте)
function rotAround(P, y0, p0, y1, p1) {
  if (!P) return;
  const d = (y, p) => new THREE.Vector3(Math.cos(p) * Math.sin(y), Math.sin(p), Math.cos(p) * Math.cos(y));
  const q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), y1 - y0);
  const q2 = new THREE.Quaternion().setFromUnitVectors(d(y1, p0), d(y1, p1));
  const v = view.target.clone().sub(P).applyQuaternion(q1).applyQuaternion(q2);   // сначала сдвиг, потом — новая цель
  view.target.copy(P).add(v);
}
function panBy(dx, dy) {
  const k = viewHeight() / innerHeight;
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  view.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
}
function zoomAt(k, cx, cy) {
  const nd = Math.max(50, Math.min(rad * 5, view.dist * k));   // ближе 50 мм не подойти (одинаково для любого изделия), дальше 5 габаритов не улететь
  k = nd / view.dist;
  const p = onTargetPlane(cx, cy); if (p) view.target.lerp(p, 1 - k);
  view.dist = nd;
}
function twoInfo() {
  const [a, b] = [...touches.values()];
  return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
function spinLoop() {
  if (!spin || touches.size) { spin = null; return; }
  spin.vx *= 0.92; spin.vy *= 0.92;
  if (Math.abs(spin.vx) + Math.abs(spin.vy) < 0.3) { spin = null; return; }
  orbit(spin.vx, spin.vy); place();
  requestAnimationFrame(spinLoop);
}
// ---------------- рулетка под палец: лупа ----------------
// Одним пальцем в режиме рулетки модель не вращается: ведём палец, над ним круг с увеличенной картинкой
// и отметкой точки (с прилипанием к углу), отпустили — точка поставлена. Два пальца — как обычно.
const loupe = $('loupe'), lctx = loupe.getContext('2d');
let aim = null;
function aimAt(x, y) {
  const mh = rmode === 'meas' ? measHover(x, y) : null;
  aim = mh ? { x, y, kind: 'meas', it: mh.it, p: mh.it && mh.it.kind === 'pt' ? mh.it.p : null }
      : rmode === 'face' ? { x, y, kind: 'face', f: faceHover(x, y) }
      : rmode === 'edge' ? { x, y, kind: 'edge', e: edgeHover(x, y) } : { x, y, p: snapAt(x, y) };
  rend.render(scene, cam);                                  // свежий кадр — сразу копируем из него кусок
  // круг 120 точек экрана (внутри 240 — для чёткости), увеличение 2,5
  const cw = rend.domElement.width / innerWidth, Z = 2.5, S = loupe.width, C = 120, k = S / C;
  const src = C / Z * cw;
  lctx.save(); lctx.clearRect(0, 0, S, S);
  lctx.beginPath(); lctx.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); lctx.clip();
  lctx.fillStyle = '#eef2f6'; lctx.fillRect(0, 0, S, S);
  lctx.drawImage(rend.domElement, x * cw - src / 2, y * cw - src / 2, src, src, 0, 0, S, S);
  // точка, к которой прилипло (или сам палец)
  let mx = S / 2, my = S / 2;
  if (aim.p) { const s = aim.p.clone().project(cam); mx = S / 2 + (((s.x + 1) / 2 * innerWidth) - x) * Z * k; my = S / 2 + (((1 - s.y) / 2 * innerHeight) - y) * Z * k; }
  lctx.strokeStyle = '#1f5fbf'; lctx.lineWidth = 2;
  lctx.beginPath(); lctx.moveTo(mx - 14, my); lctx.lineTo(mx + 14, my); lctx.moveTo(mx, my - 14); lctx.lineTo(mx, my + 14); lctx.stroke();
  if (aim.kind === 'meas') {                                // что возьмётся, словом — внизу круга
    const t = aim.it ? mName(aim.it) : 'нічого';
    lctx.font = 'bold 22px sans-serif'; lctx.textAlign = 'center';
    const tw = lctx.measureText(t).width;
    lctx.fillStyle = 'rgba(255,255,255,.88)'; lctx.fillRect(S / 2 - tw / 2 - 8, S - 62, tw + 16, 32);
    lctx.fillStyle = aim.it && aim.it.kind !== 'round' ? '#1f5fbf' : '#c0392b'; lctx.fillText(t, S / 2, S - 38);
  }
  lctx.restore();
  lctx.strokeStyle = '#2b2f36'; lctx.lineWidth = 3; lctx.beginPath(); lctx.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); lctx.stroke();
  // лупа вверху слева; палец зашёл в этот угол — перескакивает вправо
  // (над пальцем у верхнего края экрана она пряталась под палец — замечание 27.09)
  const L = 120, G = 10, sf = safe(), top = G + sf.t, zone = L + 2 * G + 40;
  const right = x < zone + sf.l && y < top + zone;
  loupe.style.display = 'block';
  loupe.style.left = (right ? innerWidth - L - G - sf.r : G + sf.l) + 'px';
  loupe.style.top = top + 'px';
}
// верхний край строки значков внизу — до него доходят структура и язычок
function barTop() { return (drawOn ? $('dstat') : $('bar')).getBoundingClientRect().top; }   // креслення: строка-подсказка внизу
function ribBottom() { return drawOn ? $('drib').getBoundingClientRect().bottom : 0; }
function isLand() { return innerWidth > innerHeight; }
// отпустили палец: точка ставится; не поставилась — сказать почему (замечание 27.09: «ставятся не всегда»)
function aimEnd(place, cancelled) {
  loupe.style.display = 'none';
  const a = aim; aim = null; faceHoverEnd(); edgeHoverEnd(); measHoverEnd();
  if (cancelled) toast('не поставлено: телефон перервав дотик — спробуйте ще раз, трохи далі від краю екрана');
  else if (place && a && a.kind === 'meas') measClick(a.it);
  else if (place && a && a.kind === 'face') faceClick(a.f);
  else if (place && a && a.kind === 'edge') edgeClick(a.e);
  else if (place && a && !a.p) toast('точку не поставлено: поруч із пальцем немає кута деталі');
  else if (place && a) addPoint(a.p);
  need();
}
let toastT = null;
function toast(text) {
  const t = $('toast'); t.textContent = text; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3500);
}

function touchDown(e) {
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  spin = null; clearTimeout(pressTimer);
  if (aim) aimEnd(false);                                  // второй палец — отмена прицела, дальше щипок
  if (touches.size === 1) {
    tState = { one: true, x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: false, vx: 0, vy: 0, long: false };
    // С рулеткой (замечание 27.09: «выбрал грань — не могу развернуть»): палец повёл — модель вращается,
    // короткое касание — выбор грани/ребра/точки, подержал на месте — лупа для точного прицела.
    if (ruler) {
      if (rmode === 'easy' || rmode === 'gab') return;     // лёгким размерам и габариту лупа не нужна — касание и есть выбор
      pressTimer = setTimeout(() => {
        if (!tState || tState.moved || touches.size !== 1) return;
        tState = { aim: true }; aimAt(e.clientX, e.clientY);
      }, 350);
      return;
    }
    pressTimer = setTimeout(() => {                        // долгое нажатие — выделить (повторное — шкаф)
      if (!tState || tState.moved || touches.size !== 1) return;
      tState.long = true;
      const h = pick(tState.x0, tState.y0);
      if (h) tapPick(h.object.userData.idx); else clearSel();
    }, 550);
  } else if (touches.size === 2) {
    tState = { one: false, ...twoInfo() };
  }
}
function touchMove(e) {
  const p = touches.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (!tState) return;
  if (tState.aim) { aimAt(e.clientX, e.clientY); return; }
  if (tState.one && touches.size === 1) {
    if (Math.hypot(e.clientX - tState.x0, e.clientY - tState.y0) > 8) tState.moved = true;   // мёртвая зона дрожания
    if (!tState.moved) return;
    if (view.strict) { panBy(dx, dy); place(); return; }
    orbit(dx, dy); tState.vx = dx; tState.vy = dy; place();
  } else if (!tState.one && touches.size === 2) {
    const n = twoInfo();
    if (n.d > 10 && tState.d > 10) zoomAt(tState.d / n.d, n.x, n.y);
    panBy(n.x - tState.x, n.y - tState.y);
    tState.d = n.d; tState.x = n.x; tState.y = n.y; place();
  }
}
function touchUp(e) {
  touches.delete(e.pointerId); clearTimeout(pressTimer);
  if (tState && tState.aim) { tState = null; aimEnd(e.type === 'pointerup', e.type !== 'pointerup'); return; }
  const s = tState;
  if (touches.size === 1) { const [q] = [...touches.values()]; tState = { one: true, x0: q.x, y0: q.y, t0: 0, moved: true, vx: 0, vy: 0 }; return; }
  tState = null;
  if (!s || !s.one) return;
  if (s.moved) { if (!view.strict) { spin = { vx: s.vx, vy: s.vy }; requestAnimationFrame(spinLoop); } return; }
  if (s.long || performance.now() - s.t0 > 500) return;
  // короткое касание
  if (ruler) { rulerPick(e.clientX, e.clientY); return; }
  const h = pick(e.clientX, e.clientY);
  if (h) { if (!toggleAt(h.object.userData.idx)) tapPick(h.object.userData.idx); }
  else clearSel();
}

cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') { touchDown(e); return; }
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  drag = { b: e.button, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
  // точка вращения (Алексей 11.11, как у Юдина): там, где нажал на деталь; мимо деталей — середина выделенного; иначе как было
  if (e.button === 0 && !(drawOn && (drawLines || metalCur !== null))) {
    const h = pick(e.clientX, e.clientY);
    drag.piv = h ? h.point.clone() : selSet.length ? visibleBox(true).getCenter(new THREE.Vector3()) : null;
  }
  // креслення, щелчковая цепочка: нажали на модуль/фасад/проём — это размер, а не сдвиг листа
  if (drawOn && e.button === 0 && PRESS.has(drawTool)) { const t = pressTarget(e.clientX, e.clientY); if (t) drag.press = { t, ax: null, line: 0 }; }
  if (e.button === 1) {
    e.preventDefault();
    const h = pick(e.clientX, e.clientY);
    if (h && !toggleAt(h.object.userData.idx)) $('st').textContent = 'ця деталь нерухома';
  }
});
cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hideHover(); faceHoverEnd(); edgeHoverEnd(); measHoverEnd(); } });
cv.addEventListener('pointercancel', e => { if (e.pointerType === 'touch') touchUp(e); });
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') { touchMove(e); return; }
  if (!drag) {
    // курсор показывает, что сделает щелчок: креслення — прицел инструмента / палец над деталью; рулетка — свой крестик;
    // обычный просмотр — палец над деталью (Алексей 04.10). Поиск — не чаще одного раза за кадр.
    if (e.pointerType === 'mouse') {
      const first = !hoverAt; hoverAt = [e.clientX, e.clientY];
      if (first) requestAnimationFrame(() => {
        const [x, y] = hoverAt; hoverAt = null;
        if (drawOn) drawHover(x, y); else if (ruler) hover(x, y); else cv.style.cursor = pick(x, y) ? 'pointer' : '';
      });
    }
    return;
  }
  if (drag.press) { pressMove(drag, e.clientX, e.clientY); return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  // креслення: лист двигается, не вращается; лист «свой» / металл — тоже и в цвете (Алексей 11.11: «один вращается, другой двигается»)
  if (drag.b === 0 && drawOn && (drawLines || metalCur !== null)) { panBy(dx, dy); place(); cv.style.cursor = 'grabbing'; }
  else if (drag.b === 0) {
    if (view.strict && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) return;   // дрожь руки при щелчке не выводит из прямого вида
    leaveStrict();
    const y0 = view.yaw, p0 = view.pitch;
    view.yaw -= dx * 0.006;
    view.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, view.pitch + dy * 0.006));
    rotAround(drag.piv, y0, p0, view.yaw, view.pitch);
    place();
  } else if (drag.b === 2) {
    const k = viewHeight() / innerHeight;
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    view.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
    place();
    if (drawOn) cv.style.cursor = 'grabbing';
  }
});
cv.addEventListener('pointerup', e => {
  if (e.pointerType === 'touch') { touchUp(e); return; }
  const d = drag; drag = null;
  if (drawOn) cv.style.cursor = toolCur('default');
  if (d && d.press && drawOn) { pressUp(d); return; }
  if (!d || Math.abs(e.clientX - d.x0) > 4 || Math.abs(e.clientY - d.y0) > 4) return;
  // креслення с инструментом: левая — точка, правая — закончить цепочку (габаритный и «без инструмента» — выделение, как обычно)
  if (drawOn && snapTool()) { if (d.b === 2) endTool(); else if (d.b === 0) toolClick(e.clientX, e.clientY); return; }
  if (drawOn && d.b === 0 && (selDim || selSec || selNote)) { selDim = selSec = selNote = null; drawOverlay(); }
  if (drawOn && PRESS.has(drawTool)) return;                // щелчок мимо модуля/проёма — ничего не выделяем
  if (d.b === 2) { if (ruler && (rp.length || face1 || edge1 || meas1)) cancelPoint(); return; }   // правая кнопка без сдвига — убрать первую точку
  if (d.b !== 0) return;
  if (ruler && rmode !== 'gab') {                           // «габарит» — щелчок выделяет, как без рулетки (с Ctrl)
    if (placing) { finishPlacing(); return; }
    rulerPick(e.clientX, e.clientY, true); return;
  }
  const h = pick(e.clientX, e.clientY);
  if (h) {
    const i = h.object.userData.idx;
    if (e.shiftKey) shiftPick(i);
    else if (e.ctrlKey || e.metaKey) toggleOne(i);
    else selectPart(i, e.altKey ? upLevel(i, -1) : -1);
  }
  else if (!(e.ctrlKey || e.metaKey || e.shiftKey)) clearSel();
});
cv.addEventListener('wheel', e => {
  e.preventDefault();
  let k = e.deltaY > 0 ? 1.12 : 1 / 1.12;
  if (k < 1 && view.persp) {                               // приближение — к детали под курсором, а не к середине модели
    const h = pick(e.clientX, e.clientY);
    if (h && !parts[h.object.userData.idx].isL) {
      const fwd = cam.getWorldDirection(new THREE.Vector3());
      const d = h.point.clone().sub(cam.position).dot(fwd);   // глубина детали по направлению взгляда
      if (d > 0) { view.target.copy(cam.position).addScaledVector(fwd, d); view.dist = d; }
    }
    k = Math.min(1, Math.max(50, view.dist * k) / view.dist);   // ближе 50 мм к детали не подойти
  }
  const p = onTargetPlane(e.clientX, e.clientY);          // масштаб к курсору
  if (p) view.target.lerp(p, 1 - k);
  view.dist *= k; place();
}, { passive: false });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if (drawOn) {                                             // креслення: отмена/возврат, удалить размер, Enter, Esc
    const ctl = e.ctrlKey || e.metaKey;
    if (ctl && e.code === 'KeyZ') { e.preventDefault(); if (e.shiftKey) drawRedo(); else drawUndo(); return; }
    if (ctl && e.code === 'KeyY') { e.preventDefault(); drawRedo(); return; }
    if (e.key === 'Delete' && selDim) { pushUndo(); dimDelete(selDim); drawOverlay(); return; }
    if (e.key === 'Delete' && selSec) { secAct('del', selSec); return; }
  if (e.key === 'Delete' && selNote) { pushUndo(); noteDel(selNote); return; }
    if (e.key === 'Delete' && metalSelV && metalSelV !== '#grp' && metalCur !== null) { const un = metalData().all.find(x => x.u === metalCur); if (un) metalDelView(un, metalSelV); return; }
    if (e.key === 'Enter') { if (drawTool === 'gab') gabCommit(); else if (drawTool) endTool(); return; }
    if (e.key === 'Escape') {
      if (tpts.length || tAxis !== null || (sd && sd.a) || (sd && sd.sec) || (cd && cd.a)) { endTool(); if (drawTool === 'sect' || drawTool === 'clip') $('st').textContent = L('h_' + drawTool); return; }
      if (drawTool) { setTool(null); return; }
      if (selDim || selSec || metalSelV) { selDim = selSec = metalSelV = null; drawOverlay(); return; }
    }
  }
  if (e.key === 'Tab') {
    e.preventDefault(); if (selIdx < 0) return;
    selectPart(selIdx, e.shiftKey ? downLevel(selIdx, selLevel) : upLevel(selIdx, selLevel));
  }
  if (e.key === 'Delete') hideSel();
  if (e.key === 'Escape') {
    if (placing) { placing.dm.off.set(0, 0, 0); buildDim(placing.dm); updRuler(); finishPlacing(); need(); return; }
    if (ruler && (rp.length || face1 || edge1 || meas1)) { cancelPoint(); return; }
    stopRuler(); clearSel();
  }
});
addEventListener('resize', () => { rend.setSize(innerWidth, innerHeight); layout(); });

// ---------------- кнопки ----------------
function mode(m) {
  if (drawOn) return;                                       // в кресленні материалы свои, показ не переключается
  curMode = m;
  for (const p of parts) if (!isFound(p.i) && !p.noteOn) for (const x of p.meshes) {
    const mt = x.material, b = mt.userData.base || mt;   // стекло остаётся прозрачным и в обычном режиме
    // «линии»: детали не рисуются, но закрывают собой то, что за ними (для светлых скрытых линий);
    // чуть отодвинуты вглубь, чтобы рёбра на их же поверхности считались видимыми
    mt.colorWrite = m !== 3;
    mt.polygonOffset = m === 3; mt.polygonOffsetFactor = 1; mt.polygonOffsetUnits = 1;
    mt.transparent = m === 2 || (m !== 3 && b.transparent);
    mt.opacity = m === 2 ? Math.min(0.32, b.opacity) : b.opacity;
    mt.depthWrite = m === 3 || (m !== 2 && b.depthWrite); mt.needsUpdate = true;
  }
  for (const l of hidEdges) l.visible = m === 3 && !l.userData.mark;
  for (const p of parts) if (p.dHid) for (const l of p.dHid) l.visible = m === 3;
  monoApply(m === 4);
  setIcon('bMode', ['solid', 'ghost', 'wire', 'mono'][m - 1]);
  need();
}
// «монохром» (Алексей 11.12, понравилось у FurniDraft): сплошной вид, но детали серые — светлота серого от настоящего цвета
// детали (белый корпус — светло-серый, тёмный дуб — тёмно-серый), рисунок текстуры убран. Материал детали меняется на месте
// (подсветка выделения / поиска / заметок его подменяет и возвращает — так он остаётся серым и после них), прежние цвет и
// картинка лежат в userData.mono0. Средний цвет картинки считает видеокарта (256 проб), картинка не догрузилась — средний
// серый, счёт в консоли.
const MONO = { on: false, avg: new Map(), rt: null, sc: null, cm: null, mat: null };
function texAvg(tx) {
  if (MONO.avg.has(tx)) return MONO.avg.get(tx);
  const im = tx.image; if (!im || !(im.width > 0)) return null;
  if (!MONO.rt) {
    MONO.rt = new THREE.WebGLRenderTarget(1, 1);
    MONO.mat = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D t;\nvoid main() { vec3 s = vec3(0.0);\nfor (int i = 0; i < 16; i++) for (int j = 0; j < 16; j++) s += texture2D(t, vec2((float(i) + 0.5) / 16.0, (float(j) + 0.5) / 16.0)).rgb;\ngl_FragColor = vec4(s / 256.0, 1.0); }' });
    MONO.sc = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), MONO.mat); q.frustumCulled = false; MONO.sc.add(q);
    MONO.cm = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  MONO.mat.uniforms.t.value = tx;
  const prev = rend.getRenderTarget(), px = new Uint8Array(4);
  rend.setRenderTarget(MONO.rt); rend.render(MONO.sc, MONO.cm); rend.readRenderTargetPixels(MONO.rt, 0, 0, 1, 1, px); rend.setRenderTarget(prev);
  const c = new THREE.Color(px[0] / 255, px[1] / 255, px[2] / 255);   // уже линейный (картинка sRGB раскодирована при чтении)
  MONO.avg.set(tx, c); return c;
}
function monoApply(on) {
  if (on === MONO.on) return;
  MONO.on = on;
  const seen = new Set(); let n = 0, miss = 0;
  for (const p of parts) {
    if (p.isL) continue;
    for (const x of p.meshes) {
      const mt = x.userData.noteMat || x.userData.findMat || x.userData.mat || x.material;
      if (!mt || !mt.color || seen.has(mt)) continue; seen.add(mt);
      if (on) {
        if (mt.userData.mono0) continue;
        mt.userData.mono0 = { c: mt.color.clone(), map: mt.map || null };
        const c = mt.color.clone();
        if (mt.map) { const a = texAvg(mt.map); if (a) c.multiply(a); else { c.multiplyScalar(0.45); miss++; } }
        const lin = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
        const s = lin <= 0.0031308 ? lin * 12.92 : 1.055 * Math.pow(lin, 1 / 2.4) - 0.055;   // светлота как видит глаз
        const g = 0.3 + 0.62 * Math.min(1, s);                     // ни чёрного, ни белого: от тёмно- до светло-серого
        mt.color.setRGB(g, g, g, THREE.SRGBColorSpace); mt.map = null; mt.needsUpdate = true; n++;
      } else if (mt.userData.mono0) {
        mt.color.copy(mt.userData.mono0.c); mt.map = mt.userData.mono0.map; delete mt.userData.mono0; mt.needsUpdate = true; n++;
      }
    }
  }
  console.log('монохром ' + (on ? 'увімкнено' : 'вимкнено') + ': матеріалів ' + n + (miss ? ', картинка ще не завантажилась у ' + miss + ' (взято середній сірий)' : ''));
}
// Найденная поиском деталь (Алексей 30.10: «блеклая, непонятно где»): модель — полупрозрачно, деталь — сплошной оранжевой,
// без света (свет у сцены яркий — светлая деталь и так почти белая, подкраска в ней тонула) и видна сквозь остальные.
// Сняли выделение / выбрали другое — прежний вид и материалы возвращаются.
let findHi = -1, findPrev = 1, findMore = [];   // findMore — остальные найденные по размеру, светятся вместе с findHi
const isFound = i => i === findHi || findMore.includes(i);
// «прозрачная» с непрозрачностью 1 — чтобы рисовалась последней, поверх полупрозрачных (иначе они её выбеливали)
const FIND_MAT = new THREE.MeshBasicMaterial({ color: 0xff5a00, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, opacity: 1 });
function findLook(on) {
  for (const p of [findHi, ...findMore].map(i => parts[i]).filter(Boolean)) for (const x of p.meshes) {
    if (on) { if (!x.userData.findMat) x.userData.findMat = x.material; x.material = FIND_MAT; x.renderOrder = 20; }
    else if (x.userData.findMat) { x.material = x.userData.findMat; delete x.userData.findMat; x.renderOrder = 0; }
  }
  need();
}
function findOff() {
  if (findHi < 0) return;
  findLook(false); findHi = -1; findMore = []; mode(findPrev);
}
// Заметки конструктора (Алексей 30.11): поле «Заметки» детали / сборочной единицы / проекта из Базиса. Кнопка спрятана в
// окошке «вигляд» (заказчик туда не полезет, монтажнику показать) — пункт есть, только если в выгрузке заметки есть.
// Включил: модель полупрозрачная, детали с заметками — оранжевые сквозь всё, на них номера; панель — текст заметки,
// ◀ ▶ по очереди, «список» — все сразу. Касание детали с заметкой — её заметка в панели.
const NOTE = { on: false, list: [], cur: -1, set: new Set(), prev: 1, base: [], src: 'n' };
const NOTE_MAT = new THREE.MeshBasicMaterial({ color: 0xff7a00, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, opacity: 0.85 });
const NOTE_CUR = new THREE.MeshBasicMaterial({ color: 0xc81e00, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, opacity: 1 });   // текущая — темнее и поверх
function setIcon(id, key) { const b = $(id); if (b) b.innerHTML = ICON[key]; }

// ---------------- окошко выбора рядом с кнопкой ----------------
// Как у рулетки: одна кнопка, нажал — рядом варианты; выбрал — окошко закрылось.
// Пункт: {icon, label, on, act, keep} — keep: окошко не закрывать (переключатели фурнитуры и т. п.)
let popFor = null;
function openPop(btn, items) {
  const p = $('pop');
  if (popFor === btn) { closePop(); return; }
  popFor = btn; p.replaceChildren();
  for (const it of items) {
    if (it === '-') { const s = document.createElement('div'); s.className = 'psep'; p.appendChild(s); continue; }
    const b = document.createElement('button');
    b.className = it.on ? 'on' : '';
    b.innerHTML = ICON[it.icon] + '<span></span>'; b.lastChild.textContent = it.label;
    b.onclick = e => { e.stopPropagation(); it.act(); if (it.keep) { popFor = null; openPop(btn, btn._items()); } else closePop(); };
    p.appendChild(b);
  }
  p.style.display = 'flex';
  const r = btn.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  // значки внизу — окошко над своей кнопкой
  p.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
  p.style.top = Math.max(6, r.top - h - 6) + 'px';
}
function closePop() { popFor = null; const p = $('pop'); if (p) p.style.display = 'none'; }
function modeItems() {
  const it = [
    { icon: 'solid', label: 'суцільно', on: curMode === 1, act: () => mode(1) },
    { icon: 'ghost', label: 'напівпрозоро', on: curMode === 2, act: () => mode(2) },
    { icon: 'wire', label: 'лінії', on: curMode === 3, act: () => mode(3) },
    { icon: 'mono', label: 'монохром', on: curMode === 4, act: () => mode(4) },
  ];
  if (SERVICE) it.push('-',
    { icon: 'hw', label: 'фурнітура', on: showF, keep: true, act: () => { showF = !showF; applyVis(); renderTree(); } },
    { icon: 'prof', label: 'профілі', on: showB, keep: true, act: () => { showB = !showB; applyVis(); renderTree(); } },
    { icon: 'lines', label: 'відрізки', on: showL, keep: true, act: () => { showL = !showL; applyVis(); renderTree(); } });
  if (NOTE.base.length) it.push('-', { icon: 'note', label: 'нотатки (' + NOTE.base.length + ')', on: NOTE.on && NOTE.src === 'n', act: () => { const was = NOTE.on && NOTE.src === 'n'; if (NOTE.on) noteSet(false); if (!was) { NOTE.src = 'n'; NOTE.list = NOTE.base; noteSet(true); } } });
  if (moving.length) { if (!NOTE.base.length) it.push('-'); it.push({ icon: 'hod', label: 'перевірка відкривання', on: HOD.on, act: () => hodSet(!HOD.on) }); }
  return it;
}
function camItems() {
  return [
    // «без перспективи» (аксонометрия) убрана — Алексей 11.12, лишняя кнопка; прямые виды кубика остаются без перспективы,
    // «перспектива» возвращает к обычному вращению
    { icon: 'persp', label: 'перспектива', on: view.persp, act: () => { view.strict = false; setPersp(true); } },
    '-',
    { icon: 'fit', label: 'вписати', act: fitVisible },
  ];
}

// ---------------- структура: язычок у левого края ----------------
// Кнопки нет (замечание 29.09): у левого края маленький язычок со значком. Нажал — структура выехала,
// язычок встал на её правый край; нажал ещё раз — уехала. Потянул язычок — ширина структуры.
function treeOpen() { return !$('tree').classList.contains('hidden'); }
function setTree(open) {
  $('tree').classList.toggle('hidden', !open);
  if (open) renderTree();
  placeTab(); place(); syncTools();
}
function placeTab() {
  const tab = $('ttab'), t = $('tree'), s = safe(), open = treeOpen();
  tab.innerHTML = ICON.tree + '<b>' + (open ? '‹' : '›') + '</b>';
  tab.classList.toggle('open', open);
  tab.style.left = (open ? t.offsetWidth : s.l) + 'px';
  tab.style.top = Math.round((ribBottom() + barTop()) / 2 - tab.offsetHeight / 2) + 'px';   // середина места над значками
}
function wireTab() {
  const tab = $('ttab'), t = $('tree');
  let st = null;
  tab.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { tab.setPointerCapture(e.pointerId); } catch (er) {} st = { x: e.clientX, moved: false }; });
  tab.addEventListener('pointermove', e => {
    if (!st) return;
    if (!st.moved && Math.abs(e.clientX - st.x) < 6) return;
    st.moved = true;
    if (!treeOpen()) setTree(true);
    const w = Math.max(0.2, Math.min(0.95, e.clientX / innerWidth));
    t.style.width = Math.round(w * innerWidth) + 'px'; st.w = w; placeTab();
  });
  const end = () => {
    if (!st) return;
    if (!st.moved) setTree(!treeOpen());
    else if (st.w) { try { localStorage.setItem('viewerTreeW' + (isLand() ? 'L' : 'P'), String(st.w)); } catch (e) {} place(); }
    st = null;
  };
  tab.addEventListener('pointerup', end); tab.addEventListener('pointercancel', () => { st = null; });
  placeTab();
}
function wireIcons() {
  for (const id in BTN_ICON) {
    const b = $(id); if (!b) continue;
    const [k, label] = BTN_ICON[id];
    b.innerHTML = ICON[k]; b.title = label; b.setAttribute('aria-label', label); b.classList.add('ic');
  }
  // телефон: подержал палец на кнопке — всплыла подпись, нажатие при этом не срабатывает
  if (!TOUCH) return;
  for (const bar of [$('bar'), $('card')]) { let t = null, shownOn = null;
  bar.addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); if (!b || !b.title || b.id === 'bDims') return;
    clearTimeout(t); t = setTimeout(() => { shownOn = b; tip(b); }, 450);
  });
  const stop = () => clearTimeout(t);
  bar.addEventListener('pointerup', stop); bar.addEventListener('pointercancel', stop); bar.addEventListener('pointerleave', stop);
  bar.addEventListener('click', e => { if (shownOn && e.target.closest('button') === shownOn) { e.stopPropagation(); e.preventDefault(); } shownOn = null; }, true); }
}
function tip(b) {
  let el = $('tip'); if (!el) { el = document.createElement('div'); el.id = 'tip'; document.body.appendChild(el); }
  el.textContent = b.title; el.style.display = 'block';
  const r = b.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
  const x = r.left + r.width / 2 - w / 2, y = r.top - h - 8 < 6 ? r.bottom + 8 : r.top - h - 8;   // значки внизу — подпись над кнопкой, карточка вверху — под ней
  el.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + 'px'; el.style.top = Math.max(6, y) + 'px';
  clearTimeout(tip.t); tip.t = setTimeout(() => { el.style.display = 'none'; }, 1600);
}
function wire() {
  wireIcons();
  wireTab(); initCube();
  const mb = $('bMode'), cb = $('bCam');
  mb._items = modeItems; cb._items = camItems;
  mb.onclick = e => { e.stopPropagation(); openPop(mb, modeItems()); };
  cb.onclick = e => { e.stopPropagation(); openPop(cb, camItems()); };
  // окошко закрывается касанием мимо него
  document.addEventListener('pointerdown', e => {
    if (!popFor || e.target.closest('#pop') || e.target.closest('button') === popFor) return;
    closePop();
  }, true);
  { const DS = new Set(M.door || []); parts.forEach(p => { p.isDoor = p.h.some(id => DS.has(id)); });
    const b = $('bFac'); b.style.display = DS.size ? '' : 'none';
    b.onclick = () => { pushUndo(); hideFac = !hideFac; setOn('bFac', hideFac); if (!drawOn) dropEasy(); applyVis(); }; }
  $('bUndo').onclick = cancelPoint;
  // подсказка по жестам — при первом открытии на телефоне
  const hint = $('hint');
  let seen = false; try { seen = localStorage.getItem('viewerHint') === '1'; } catch (e) {}
  if (TOUCH && !seen) hint.classList.add('show');
  hint.onclick = () => { hint.classList.remove('show'); try { localStorage.setItem('viewerHint', '1'); } catch (e) {} };
  $('q').oninput = renderTree;
  $('tOnly').onclick = isolateSel; $('tHide').onclick = hideSel; $('tAll').onclick = showAll;
  $('tFit').onclick = () => { if (selSet.length) fitBox(visibleBox(true)); };
  // Рулетка — только вкл/выкл (29.09): выключил — размеры спрятаны, включил — вернулись; габарит — её способ справа вверху
  $('bRuler').onclick = () => {
    if (ruler) { stopRuler(); return; }
    ruler = true; rp = []; setOn('bRuler', true); cv.style.cursor = 'none'; $('st').textContent = RHINT[rmode]; syncTools();
    if (dims.length) setDimsShown(true);
    if (rmode === 'gab') gabShow();
  };
  { let t = null, long = false; const b = $('bDims');
    b.addEventListener('pointerdown', () => { long = false; t = setTimeout(() => { long = true; clearDims(); }, 650); });
    b.addEventListener('pointerup', () => { clearTimeout(t); if (!long) setDimsShown(!dimsShown); });
    b.addEventListener('pointerleave', () => clearTimeout(t));
    b.addEventListener('contextmenu', e => { e.preventDefault(); clearTimeout(t); clearDims(); }); }
  $('bShowAll').onclick = showAll;
  wireHintFade(); wireFind(); wirePd(); wireFull(); wireLed(); wireRoom(); wireNotes(); wireHod(); zvStart();
  // какая это модель и когда выгружена — одной строкой вверху структуры (на экране места не занимает; Алексей 30.10)
  { const t = /^\d{4}-\d\d-\d\d \d\d:\d\d/.test(M.date || '') ? new Date(M.date.replace(' ', 'T') + 'Z') : null;   // выгрузка пишет время по Гринвичу
    const z = n => String(n).padStart(2, '0');
    $('minfo').textContent = (M.title || '') + (t && !isNaN(t) ? ' · вигрузка ' + z(t.getDate()) + '.' + z(t.getMonth() + 1) + '.' + t.getFullYear() + ' ' + z(t.getHours()) + ':' + z(t.getMinutes()) : ''); }
  if (DRAW_OK) { $('bDraw').style.display = ''; $('bDraw').onclick = () => setDraw(!drawOn); wireOverlay(); wireDraw(); }
}

// ---------------- настоящие вырезы отверстий на компьютере (Алексей 30.10) ----------------
// Телефон — как было (правило 07.10: крепёж значком, дыры под него не прорезаны — вес и пестрота). На компьютере после
// открытия модели проигрыватель сам прорезает в панелях и профилях отверстия крепежа из выгрузки: круглые — цилиндром,
// с изменённым контуром (паз, замочная скважина, карман) — по контуру; понемногу, смотреть не мешает. «Отв.…» без крепежа
// выгрузка прорезала сама — их не трогаем. Режет библиотека three-bvh-csg (MIT, lib/csg.module.js; в файл-странице — __CSG).
const CUT = { done: 0, all: 0 };
const v3a = (h, o) => new THREE.Vector3(h[o], h[o + 1], h[o + 2]);
function rawBox(p) {
  const b = new THREE.Box3();
  for (const m of p.meshes) { if (m.userData.mark) continue; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox); }
  return b.isEmpty() ? null : b;
}
// длина куска отрезка A→E внутри габарита b, ужатого на s (метод плит)
function segIn(A, E, b, s) {
  let t0 = 0, t1 = 1;
  for (const k of ['x', 'y', 'z']) {
    const lo = b.min[k] + s, hi = b.max[k] - s, a = A[k], d = E[k] - a;
    if (Math.abs(d) < 1e-9) { if (a < lo || a > hi) return 0; continue; }
    let u = (lo - a) / d, v = (hi - a) / d; if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return 0;
  }
  return (t1 - t0) * A.distanceTo(E);
}
// отверстие правда задевает материал детали: ось A→E подходит к её поверхности ближе радиуса. Одного габарита мало —
// гнутый лист / уголок огибает соседнюю деталь, и её крепёж попадает в габарит листа, не касаясь его (03.11, ресепшн
// 001_R1: шпилька эксцентрика в фальш-панели «записывалась» на гнутую нержавейку, вырез ломал лист — проступал антрацит)
const _tri = new THREE.Triangle(), _tb = new THREE.Box3(), _q = new THREE.Vector3(), _c = new THREE.Vector3();
const _ta = new THREE.Vector3(), _tb2 = new THREE.Vector3(), _tc = new THREE.Vector3();
function holeTouches(p, A, E, R) {
  const L = A.distanceTo(E), n = Math.max(1, Math.ceil(L / Math.min(1, R / 2))), lim = R + 0.5;
  const step = L / n, _d = E.clone().sub(A).normalize(), _v = new THREE.Vector3();
  _tb.setFromPoints([A, E]).expandByScalar(lim);
  for (const m of p.meshes) {
    if (m.userData.mark) continue;
    const pos = m.geometry.attributes.position;
    for (let i = 0; i + 2 < pos.count; i += 3) {
      _tri.a.fromBufferAttribute(pos, i); _tri.b.fromBufferAttribute(pos, i + 1); _tri.c.fromBufferAttribute(pos, i + 2);
      const lo = [Math.min(_tri.a.x, _tri.b.x, _tri.c.x), Math.min(_tri.a.y, _tri.b.y, _tri.c.y), Math.min(_tri.a.z, _tri.b.z, _tri.c.z)];
      const hi = [Math.max(_tri.a.x, _tri.b.x, _tri.c.x), Math.max(_tri.a.y, _tri.b.y, _tri.c.y), Math.max(_tri.a.z, _tri.b.z, _tri.c.z)];
      if (lo[0] > _tb.max.x || hi[0] < _tb.min.x || lo[1] > _tb.max.y || hi[1] < _tb.min.y || lo[2] > _tb.max.z || hi[2] < _tb.min.z) continue;
      for (let s = 0; s <= n; s++) {
        _q.lerpVectors(A, E, s / n); _tri.closestPointToPoint(_q, _c);
        // рядом с поверхностью — только поперёк оси; за концом отверстия не считается: конфирмат спинки в 1 мм от тонкого листа «ткань»
        // (трибуна 002_1) лист не задевает, а считался задевшим — вырез ломал лист
        _v.subVectors(_c, _q); const ax = Math.abs(_v.dot(_d)), rad = Math.sqrt(Math.max(0, _v.lengthSq() - ax * ax));
        if (rad <= lim && ax <= step * 0.75) return true;
      }
    }
  }
  return false;
}
// контур отверстия (выгрузка) → замкнутые обходы точек в осях контура
function contourLoops(c) {
  const segs = [];
  for (const e of c.e) {
    const [t, x1, y1, x2, y2, cx, cy, r0] = e, ccw = e[8] === true;
    if (t === 1 && x1 !== null) segs.push([[x1, y1], [x2, y2]]);
    else if ((t === 2 || t === 3) && cx !== null) {
      const r = t === 3 ? r0 : Math.hypot(x1 - cx, y1 - cy); if (!(r > 0)) continue;
      const a1 = t === 3 ? 0 : Math.atan2(y1 - cy, x1 - cx); let sw;
      if (t === 3) sw = Math.PI * 2;
      else { const a2 = Math.atan2(y2 - cy, x2 - cx); sw = ccw ? a2 - a1 : a1 - a2; while (sw <= 1e-9) sw += Math.PI * 2; if (!ccw) sw = -sw; }
      const n = Math.max(6, Math.ceil(Math.abs(sw) / (Math.PI / 16))), pts = [];
      for (let k = 0; k <= n; k++) { const u = a1 + sw * k / n; pts.push([cx + r * Math.cos(u), cy + r * Math.sin(u)]); }
      if (t !== 3) { pts[0] = [x1, y1]; pts[n] = [x2, y2]; }
      for (let k = 0; k < n; k++) segs.push([pts[k], pts[k + 1]]);
    }
  }
  // сцепить отрезки в обходы по общим концам (элементы в выгрузке идут вперемешку)
  const near = (p, q) => Math.abs(p[0] - q[0]) < 0.02 && Math.abs(p[1] - q[1]) < 0.02, loops = [], used = new Array(segs.length).fill(false);
  for (let s = 0; s < segs.length; s++) {
    if (used[s]) continue;
    used[s] = true; const loop = [segs[s][0], segs[s][1]];
    for (let guard = 0; guard < segs.length; guard++) {
      const end = loop[loop.length - 1]; if (near(end, loop[0]) && loop.length > 2) break;
      let f = -1, rev = false;
      for (let q = 0; q < segs.length && f < 0; q++) { if (used[q]) continue; if (near(segs[q][0], end)) f = q; else if (near(segs[q][1], end)) { f = q; rev = true; } }
      if (f < 0) break;
      used[f] = true; loop.push(rev ? segs[f][0] : segs[f][1]);
    }
    if (loop.length > 3 && near(loop[0], loop[loop.length - 1])) { loop.pop(); loops.push(loop); }
  }
  return loops;
}
// инструмент-«сверло» для отверстия: цилиндр или призма по контуру; дно — ровно на глубине, снаружи запас 0,3 мм
function holeTool(h, c) {
  const A = v3a(h, 0), E = v3a(h, 3), d = E.clone().sub(A), L = d.length(); d.normalize();
  let g, rim;   // rim — обвод края отверстия: обходы точек в плоскости входа (мир = A + x·X + y·Y)
  if (c) {
    const X = new THREE.Vector3(...c.x).normalize(), Y = new THREE.Vector3(...c.y).normalize(), Z = X.clone().cross(Y);
    const loops = contourLoops(c); if (!loops.length) return null;
    rim = { X, Y, loops };
    const shapes = loops.map(l => new THREE.Shape(l.map(p => new THREE.Vector2(p[0], p[1]))));
    // глубина — как в Базисе: дно ровно на глубине отверстия; 0,3 мм запаса только наружу, со стороны входа
    g = new THREE.ExtrudeGeometry(shapes, { depth: L + 0.3, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, Z.dot(d) > 0 ? -0.3 : -L);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(A));
  } else {
    const sg = h[6] <= 5 ? 10 : h[6] <= 12 ? 16 : 24;   // мелкие — меньше граней: на глаз круглые, режутся в разы быстрее
    g = new THREE.CylinderGeometry(h[6] / 2, h[6] / 2, L + 0.3, sg);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
    const m = (L - 0.3) / 2; g.translate(A.x + d.x * m, A.y + d.y * m, A.z + d.z * m);
    const X = Math.abs(d.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    X.addScaledVector(d, -X.dot(d)).normalize();
    const r = h[6] / 2, loop = [];
    for (let k = 0; k < sg; k++) loop.push([r * Math.cos(k * 2 * Math.PI / sg), r * Math.sin(k * 2 * Math.PI / sg)]);
    rim = { X, Y: d.clone().cross(X), loops: [loop] };
  }
  g = g.index ? g.toNonIndexed() : g;
  g.deleteAttribute('uv'); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  g.computeVertexNormals(); g.computeBoundingBox();
  g.userData.cut = { A, d, L, rim };
  return g;
}
// обвод краёв отверстий детали: на входе и, если насквозь, на выходе (рёбра самого разреза — косая сетка треугольников,
// их не рисуем: у детали остаются её прежние рёбра)
function rimLines(tools, box) {
  const out = [], cs = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) cs.push(new THREE.Vector3(x, y, z));
  for (const g of tools) {
    const { A, d, L, rim } = g.userData.cut; if (!rim) continue;
    let tmax = -1e9; for (const c of cs) tmax = Math.max(tmax, c.clone().sub(A).dot(d));
    const at = [A]; if (L >= tmax - 0.3) at.push(A.clone().addScaledVector(d, tmax));
    for (const O of at) for (const loop of rim.loops) for (let k = 0; k < loop.length; k++) {
      const p = loop[k], q = loop[(k + 1) % loop.length];
      out.push(O.x + p[0] * rim.X.x + p[1] * rim.Y.x, O.y + p[0] * rim.X.y + p[1] * rim.Y.y, O.z + p[0] * rim.X.z + p[1] * rim.Y.z,
               O.x + q[0] * rim.X.x + q[1] * rim.Y.x, O.y + q[0] * rim.X.y + q[1] * rim.Y.y, O.z + q[0] * rim.X.z + q[1] * rim.Y.z);
    }
  }
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return eg;
}
// склеить геометрии (без индексов) в одну; groups — по одной на геометрию с её номером материала
function mergeGeoms(list, mats) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), out = new THREE.BufferGeometry();
  let o = 0;
  list.forEach((g, k) => {
    const c = g.attributes.position.count;
    P.set(g.attributes.position.array, o * 3);
    if (g.attributes.normal) N.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2);
    if (mats) out.addGroup(o, c, mats[k]);
    o += c;
  });
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  return out;
}
async function cutHolesSoon() {
  if (TOUCH || !(M.holes || []).length) return;
  let lib;
  try { lib = await import(window.__CSG || new URL('./lib/csg.module.js', import.meta.url).href); }
  catch (e) { console.warn('вырезы: библиотека не загрузилась —', e && e.message); return; }
  const { Brush, Evaluator, SUBTRACTION, ADDITION } = lib;
  const ev = new Evaluator(); ev.useGroups = true; ev.attributes = ['position', 'uv', 'normal'];
  const hcont = new Map(); for (const c of M.hcont || []) hcont.set(c.h, c);
  const boxes = parts.map(p => (p.kind === 'p' || p.kind === 'b') ? rawBox(p) : null);
  const jobs = new Map();
  M.holes.forEach((h, hk) => {
    if (/^Отв/i.test((M.hnames || [])[h[8]] || '') || !(h[6] > 0)) return;
    const A = v3a(h, 0), E = v3a(h, 3); if (A.distanceTo(E) < 0.05) return;
    const c = hcont.get(hk); let R = h[6] / 2;
    if (c) for (const e of c.e) for (const k of [1, 3, 5]) if (e[k] !== null) R = Math.max(R, Math.hypot(e[k], e[k + 1]) + (e[7] || 0));
    const tb = new THREE.Box3().setFromPoints([A, E]).expandByScalar(R);
    // деталь — только та, в тело которой отверстие уходит (ось внутри габарита, ужатого на 0,2 мм, длиной больше 0,3 мм);
    // касание торцом (шкант соседней перегородки у края полки) — мимо
    boxes.forEach((b, i) => { if (b && b.intersectsBox(tb) && segIn(A, E, b, 0.2) > 0.3 && holeTouches(parts[i], A, E, R)) { if (!jobs.has(i)) jobs.set(i, []); jobs.get(i).push(hk); } });
  });
  // тяжёлые детали первыми — ядра загружены ровнее
  const list = [...jobs].sort((a, b) => b[1].length - a[1].length); CUT.all = list.length;
  const jobOf = ([i, hks]) => ({ i, geoms: parts[i].meshes.filter(m => !m.userData.mark).map(m => { const a = m.geometry.attributes; return { p: a.position.array, n: a.normal ? a.normal.array : null, u: a.uv ? a.uv.array : null }; }),
    hs: hks.map(hk => [M.holes[hk], hcont.get(hk) || null]) });
  // результаты кладём в модель, только когда чертёжный стол закрыт (как раньше: на столе деталь не меняется под руками)
  const pend = []; let waitDraw = false;
  const flush = () => {
    if (drawOn) { if (!waitDraw) { waitDraw = true; setTimeout(() => { waitDraw = false; flush(); }, 800); } return; }
    while (pend.length) { const r = pend.shift(); try { cutApply(r.i, r.r); } catch (e) { console.warn('вырезы: деталь', r.i, e && e.message); } CUT.done++; }
    need();
  };
  // Алексей 10.11: остров 002_7 (2584 отверстия) держал вращение — одна деталь режется до 40 с подряд. Режут помощники на других ядрах,
  // сюда приходит готовая форма детали; не завелись помощники — режем здесь, как раньше
  const ws = await cutWorkers(Math.min(list.length, cutCores()));
  if (ws) {
    let next = 0;
    const feed = w => { if (next >= list.length) { w.terminate(); return; } const j = jobOf(list[next++]); w.postMessage(j); };
    for (const w of ws) {
      w.onmessage = e => {
        const d = e.data; if (d.err) console.warn('вырезы: деталь', d.i, d.err);
        if (d.ms != null) { CUT.ms = (CUT.ms || 0) + d.ms; if (!CUT.max || d.ms > CUT.max[0]) CUT.max = [Math.round(d.ms), d.i, d.n]; }
        pend.push({ i: d.i, r: d.r }); flush(); feed(w);
      };
      w.onerror = e => console.warn('вырезы: помощник упал —', e && e.message);
      feed(w);
    }
    return;
  }
  const lib2 = Object.assign({}, lib); let k = 0;
  const step = () => {
    const t0 = performance.now();
    while (k < list.length && !drawOn && performance.now() - t0 < 30) {
      const t1 = performance.now(), j = jobOf(list[k]);
      let r = null; try { r = cutCompute(j.geoms, j.hs, lib2); } catch (e) { console.warn('вырезы: деталь', j.i, e && e.message); }
      const dt = performance.now() - t1; CUT.ms = (CUT.ms || 0) + dt; if (!CUT.max || dt > CUT.max[0]) CUT.max = [Math.round(dt), j.i, j.hs.length];
      pend.push({ i: j.i, r }); k++;
    }
    flush();
    if (k < list.length) setTimeout(step, drawOn ? 800 : 0);
  };
  setTimeout(step, 300);
}
// сколько ядер отдать вырезам: все, кроме двух (одно — вращению модели, одно — системе), не больше 8
function cutCores() { return Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 2)); }
// помощники на других ядрах: та же библиотека вырезов и те же функции расчёта, что здесь (текст функций берётся отсюда же — одна копия)
async function cutWorkers(n) {
  if (!window.Worker || !window.Blob || !(n > 0)) return null;
  const made = [];
  try {
    const im = document.querySelector('script[type=importmap]');
    const threeU = new URL(JSON.parse(im.textContent).imports.three, document.baseURI).href;
    const csgU = window.__CSG || new URL('./lib/csg.module.js', import.meta.url).href;
    // библиотека вырезов берёт части three по имени модуля — у помощника такого имени нет: её ссылки на three заменяем
    // на одну общую выдачу в самом начале (сам three помощник грузит до неё)
    const binds = [];
    const csgTxt = 'const {' + '\u0000' + '} = self.THREE;\n' + (await (await fetch(csgU)).text()).replace(/import\s*\{([^}]*)\}\s*from\s*["']three["']\s*;?/g,
      (_, b) => { binds.push(b.replace(/([\w$]+)\s+as\s+([\w$]+)/g, '$1: $2')); return ''; });
    const csgFull = csgTxt.replace('\u0000', binds.join(', '));
    // страница с диска (file://): браузер пускает помощника только из ссылки-«data:», из интернета — обычным путём
    const disk = location.protocol === 'file:';
    const asUrl = s => disk ? 'data:text/javascript,' + encodeURIComponent(s) : URL.createObjectURL(new Blob([s], { type: 'text/javascript' }));
    const csgB = asUrl(csgFull);
    const src = [
      'import * as THREE from ' + JSON.stringify(threeU) + ';',
      'self.THREE = THREE;',
      // приём сообщений — сразу, библиотека догружается следом (иначе первое сообщение теряется, проба 10.11 по ссылке из интернета)
      'const ready = import(' + JSON.stringify(csgB) + ').then(CSG => Object.assign({}, CSG));',
      'const v3a = ' + v3a.toString() + ';',
      'const _ta = new THREE.Vector3(), _tb2 = new THREE.Vector3(), _tc = new THREE.Vector3();',
      contourLoops.toString(), holeTool.toString(), rimLines.toString(), mergeGeoms.toString(), cutCompute.toString(),
      'onmessage = async e => { const j = e.data; let lib;',
      '  try { lib = await ready; } catch (err) { postMessage({ fail: String(err && err.message || err) }); return; }',
      '  if (j === "ping") { postMessage("pong"); return; } const t = performance.now();',
      '  try { const r = cutCompute(j.geoms, j.hs, lib), tr = [];',
      '    if (r && r.out) { for (const o of r.out) tr.push(o.P.buffer, o.N.buffer, o.U.buffer); tr.push(r.rim.buffer); }',
      '    postMessage({ i: j.i, r, ms: performance.now() - t, n: j.hs.length }, tr); }',
      '  catch (err) { postMessage({ i: j.i, r: null, err: String(err && err.message || err), ms: performance.now() - t, n: j.hs.length }); } };'
    ].join('\n');
    const url = asUrl(src);
    for (let k = 0; k < n; k++) made.push(new Worker(url, { type: 'module' }));
    // помощник поднялся — отвечает; не ответил за 15 с (не загрузилась библиотека) — режем по-старому
    await Promise.all(made.map(w => new Promise((ok, bad) => {
      const tm = setTimeout(() => bad(new Error('помощник не ответил')), 15000);
      w.onmessage = e => { if (e.data === 'pong') { clearTimeout(tm); ok(); } else if (e.data && e.data.fail) { clearTimeout(tm); bad(new Error(e.data.fail)); } };
      w.onerror = e => { clearTimeout(tm); bad(new Error(e && e.message || 'не загрузился')); };
      w.postMessage('ping');
    })));
    return made;
  } catch (e) {
    for (const w of made) w.terminate();
    console.warn('вырезы: помощники не завелись, режу здесь —', e && e.message); return null;
  }
}
// расчёт выреза одной детали — без сцены: на входе куски детали (точки, нормали, развёртка) и отверстия, на выходе новые куски
// по номеру исходного куска + обвод краёв отверстий. Работает и у помощника на другом ядре, и здесь запасным путём
function cutCompute(geoms, hs, lib) {
  if (!geoms.length) return null;
  const { Brush, SUBTRACTION, ADDITION } = lib;
  if (!lib.ev) { lib.ev = new lib.Evaluator(); lib.ev.useGroups = true; lib.ev.attributes = ['position', 'uv', 'normal']; }
  const ev = lib.ev;
  const tools = hs.map(([h, c]) => holeTool(h, c)).filter(Boolean); if (!tools.length) return null;
  // куски детали; материал — метка с номером куска (настоящие материалы подставляются при раскладке в модель)
  const src = geoms.map(q => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q.p, 3));
    if (q.n) g.setAttribute('normal', new THREE.BufferAttribute(q.n, 3)); if (q.u) g.setAttribute('uv', new THREE.BufferAttribute(q.u, 2));
    g.computeBoundingBox(); return g;
  });
  const mats = src.map((g, k) => { const m = new THREE.MeshBasicMaterial(); m.userData.k = k; return m; });
  // пересекающиеся свёрла (карман Cabineo — три ⌀15 внахлёст) сначала сливаются, иначе вырез считается неверно
  const groups = [];
  for (const g of tools) {
    const hit = groups.filter(G => G.box.intersectsBox(g.boundingBox));
    const G = { geoms: [g], box: g.boundingBox.clone() };
    for (const H of hit) { G.geoms.push(...H.geoms); G.box.union(H.box); groups.splice(groups.indexOf(H), 1); }
    groups.push(G);
  }
  const toolGeoms = groups.map(G => {
    if (G.geoms.length === 1) return G.geoms[0];
    let b = new Brush(G.geoms[0], mats[0]); b.updateMatrixWorld();
    for (let q = 1; q < G.geoms.length; q++) { const t = new Brush(G.geoms[q], mats[0]); t.updateMatrixWorld(); b = ev.evaluate(b, t, ADDITION); }
    const g = b.geometry.index ? b.geometry.toNonIndexed() : b.geometry; return g;
  });
  const A = new Brush(mergeGeoms(src, src.map((g, k) => k)), mats);
  const B = new Brush(mergeGeoms(toolGeoms), mats[0]);
  A.updateMatrixWorld(); B.updateMatrixWorld();
  const res = ev.evaluate(A, B, SUBTRACTION), rg = res.geometry, rm = Array.isArray(res.material) ? res.material : [res.material];
  if (!rg.attributes.position.count) return null;
  // вырез не должен съедать деталь: отверстие снимает крохи площади, а тонкий гнутый лист он терял целиком (трибуна 002_1, «ткань»: вырез
  // под конфирмат убрал 1,48 м² из 2,26). Площадь упала — деталь остаётся целой, без выреза
  { const sq = g => { const P = g.attributes.position; let s = 0; for (let q = 0; q + 2 < P.count; q += 3) { _ta.fromBufferAttribute(P, q); _tb2.fromBufferAttribute(P, q + 1); _tc.fromBufferAttribute(P, q + 2); s += _tb2.sub(_ta).cross(_tc.sub(_ta)).length() / 2; } return s; };
    const was = src.reduce((s, g) => s + sq(g), 0), now = sq(rg);
    if (now < was * 0.9) return { kept: [was, now] }; }
  // результат — снова по куску на материал (остальной проигрыватель ждёт у детали один материал на кусок)
  const byMat = new Map();
  for (const gr of rg.groups.length ? rg.groups : [{ start: 0, count: rg.attributes.position.count, materialIndex: 0 }]) {
    const mt = rm[gr.materialIndex], k = mt && mt.userData && mt.userData.k != null ? mt.userData.k : 0;
    if (!byMat.has(k)) byMat.set(k, []);
    byMat.get(k).push([gr.start, gr.count]);
  }
  const out = [];
  for (const [k, ranges] of byMat) {
    let n = 0; for (const [, c] of ranges) n += c;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
    for (const [s, c] of ranges) {
      P.set(rg.attributes.position.array.subarray(s * 3, (s + c) * 3), o * 3);
      N.set(rg.attributes.normal.array.subarray(s * 3, (s + c) * 3), o * 3);
      if (rg.attributes.uv) U.set(rg.attributes.uv.array.subarray(s * 2, (s + c) * 2), o * 2);
      o += c;
    }
    out.push({ k, P, N, U });
  }
  const box = new THREE.Box3(); for (const g of src) box.union(g.boundingBox);
  return { out, rim: new Float32Array(rimLines(tools, box).attributes.position.array) };
}
// готовый вырез — в модель: старые куски детали долой, новые с её же материалами, обвод краёв отверстий
function cutApply(i, r) {
  const p = parts[i], ms = p.meshes.filter(m => !m.userData.mark);
  if (!r || !ms.length) return;
  if (r.kept) { CUT.kept = (CUT.kept || 0) + 1; console.warn('вырез пропущен, деталь', i, Math.round(r.kept[0] / 1e4) / 100, '→', Math.round(r.kept[1] / 1e4) / 100); return; }
  // куски с одним материалом — в один (как было)
  const byMat = new Map();
  // настоящий материал детали, а не подсветка поиска / заметок (вырез мог прийти, пока она горит)
  for (const o of r.out) { const m0 = ms[o.k] || ms[0], mt = m0.userData.noteMat || m0.userData.findMat || m0.material; if (!byMat.has(mt)) byMat.set(mt, []); byMat.get(mt).push(o); }
  const old = new Set(ms);
  for (const m of ms) { p.g.remove(m); const k2 = picks.indexOf(m); if (k2 >= 0) picks.splice(k2, 1); }
  const keep = p.meshes.filter(m => !old.has(m)); p.meshes.length = 0; p.meshes.push(...keep);
  { const rg2 = new THREE.BufferGeometry(); rg2.setAttribute('position', new THREE.BufferAttribute(r.rim, 3));
    const ln = new THREE.LineSegments(rg2, EDGE); p.g.add(ln); p.edges.push(ln);
    const lh = new THREE.LineSegments(rg2, EDGE_HID); lh.visible = curMode === 3; lh.renderOrder = -1; p.g.add(lh); hidEdges.push(lh); }
  for (const [mt, os] of byMat) {
    const cat = key => { if (os.length === 1) return os[0][key]; let n = 0; for (const o of os) n += o[key].length; const a = new Float32Array(n); let s = 0; for (const o of os) { a.set(o[key], s); s += o[key].length; } return a; };
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(cat('P'), 3)); g.setAttribute('normal', new THREE.BufferAttribute(cat('N'), 3)); g.setAttribute('uv', new THREE.BufferAttribute(cat('U'), 2));
    g.computeBoundingBox();
    const m = new THREE.Mesh(g, mt); m.userData.idx = i; p.g.add(m); p.meshes.push(m); picks.push(m);
    if (p.noteOn) { m.userData.noteMat = mt; m.material = NOTE_MAT; m.renderOrder = 19; }
    else if (isFound(i)) { m.userData.findMat = mt; m.material = FIND_MAT; m.renderOrder = 20; }
  }
  for (const m of old) m.geometry.dispose();
  pdHwMemo.delete(i); pdHwEdgeMemo.delete(i);
}

// ---------------- на весь экран (30.10) ----------------
// Телефон лёжа: строка адреса и вкладки браузера съедают полэкрана (скрин Алексея). Android-браузер умеет их убрать —
// кнопка в строке значков; айфон (Safari) не умеет — кнопки нет, в «Як дивитися» строка про «на экран Додому».
// ---------------- подсветка LED (06.11) ----------------
// Лента в модели — блок с типом «Led лента» (тот же признак, что у расчёта блока питания). Кнопка-лампочка: общий свет гаснет до
// вечернего, лента горит. Компьютер: свет с тенями записывается на поверхности деталей, поэтому вращение ничего не пересчитывает
// (Алексей 06.11: «источник никуда не меняется — зачем пересчёт»); заново — только при открывании дверей. Яркость и цвет — на лету,
// свет умножается при показе. Телефон: только свечение ленты с ореолом, без расчёта света.
const LED_MAX = TOUCH ? 2 : 4;
function ledCanBake() { const gl = rend.getContext(); return !!(rend.capabilities.isWebGL2 && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))); }
// цвет и вид — из материала ленты (база Алексея: «…теплый свет, 3000К», «COB…», «Neon…», «…RGB…»), в Базисе отдельно не задаётся
function kelvinColor(K) {
  const k = K / 100, r = k <= 66 ? 255 : 329.7 * Math.pow(k - 60, -0.1332), g = k <= 66 ? 99.47 * Math.log(k) - 161.1 : 288.1 * Math.pow(k - 60, -0.0755), b = k >= 66 ? 255 : k <= 19 ? 0 : 138.5 * Math.log(k - 10) - 305;
  const c = v => Math.max(0, Math.min(255, v)) / 255; return new THREE.Color().setRGB(c(r), c(g), c(b), THREE.SRGBColorSpace);
}
// цветная лента — словом в названии материала: Red / Green / Blue (Алексей 01.12); «RGB» — по-прежнему колесо
const LED_NAMED = { red: [255, 40, 25], green: [40, 255, 70], blue: [45, 95, 255] };
function ledKind(name) {
  const K = /(\d{4})\s*(?:-\s*\d{4}\s*)?[kк]/i.exec(name), w = /(?:^|[^a-z])(red|green|blue)(?![a-z])/i.exec(name);
  const col = w ? new THREE.Color().setRGB(...LED_NAMED[w[1].toLowerCase()].map(v => v / 255), THREE.SRGBColorSpace) : kelvinColor(K ? +K[1] : 4000);
  return { cob: /\bcob\b|neon/i.test(name), rgb: !w && /rgb/i.test(name), col };
}
// лента по материалу — тот же признак, что у расчёта трансформаторов: LED / Neon / COB + ватты + вольты в имени. Так находится и
// гибкая лента телом по траектории без блока «Led лента» (барная стойка River Padel 002_1, Алексей 01.12)
const ledMatName = p => M.mnames && M.objs[p.i] && M.objs[p.i].mn !== undefined ? String(M.mnames[M.objs[p.i].mn]) : '';
const ledByMat = nm => /LED|Neon|COB/i.test(nm) && /\d\s*(?:W|Вт)(?![A-Za-zА-Яа-я])/i.test(nm) && /\d\s*(?:V|В)(?![A-Za-zА-Яа-я])/i.test(nm);
// изогнутая лента: куски по кубикам 60 мм, у каждого своё направление света и вдоль; прямая — null (как было)
function ledChunks(pos) {
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), tris = [];
  let big = 0;
  for (let i = 0; i + 2 < pos.count; i += 3) {
    A.fromBufferAttribute(pos, i); B.fromBufferAttribute(pos, i + 1); C.fromBufferAttribute(pos, i + 2);
    const nr = new THREE.Vector3().crossVectors(e1.subVectors(B, A), e2.subVectors(C, A)), ar = nr.length() / 2; if (ar < 1e-6) continue;
    let top = 0, dir = null; for (const [P, Q] of [[A, B], [B, C], [C, A]]) { const l = P.distanceTo(Q); if (l > top) { top = l; dir = Q.clone().sub(P).normalize(); } }
    const wd = 2 * ar / top;   // ширина грани поперёк длинного ребра: лицо ленты широкое, бок узкий — по площади нельзя, дуги мелко нарезаны
    tris.push({ i, ar, wd, n: nr.normalize(), dir, c: A.clone().add(B).add(C).divideScalar(3) }); big = Math.max(big, wd);
  }
  // лицо ленты: прямая — все его грани смотрят в одну сторону или идут вдоль одной линии
  const face = tris.filter(t => t.wd >= big * 0.6), n0 = face.length ? face[0].n : null, d0 = face.length ? face[0].dir : null;
  if (!n0 || face.every(t => Math.abs(t.n.dot(n0)) > 0.99) || face.every(t => Math.abs(t.dir.dot(d0)) > 0.996)) return null;
  const cells = new Map(), S = 60;
  for (const t of tris) { const k = Math.floor(t.c.x / S) + ',' + Math.floor(t.c.y / S) + ',' + Math.floor(t.c.z / S); (cells.get(k) || cells.set(k, []).get(k)).push(t); }
  const out = [];
  for (const ts of cells.values()) {
    const ref = ts.reduce((a, t) => t.wd > a.wd ? t : a), n = new THREE.Vector3(), ctr = new THREE.Vector3(); let w = 0;
    for (const t of ts) { if (Math.abs(t.n.dot(ref.n)) > 0.8) n.addScaledVector(t.n, t.ar * Math.sign(t.n.dot(ref.n))); ctr.addScaledVector(t.c, t.ar); w += t.ar; }
    if (n.lengthSq() < 1e-9 || !w) continue; n.normalize(); ctr.divideScalar(w);
    const lt = ts.reduce((a, t) => Math.abs(t.dir.dot(n)) < 0.3 && (!a || t.ar > a.ar) ? t : a, null); if (!lt) continue;
    const dir = lt.dir.clone().addScaledVector(n, -lt.dir.dot(n)).normalize();
    let lo = 1e9, hi = -1e9; for (const t of ts) for (let k = 0; k < 3; k++) { const s = A.fromBufferAttribute(pos, t.i + k).sub(ctr).dot(dir); lo = Math.min(lo, s); hi = Math.max(hi, s); }
    if (hi - lo > 0.5) out.push({ ctr, n, dir, lo, hi });
  }
  return out.length ? out : null;
}
function ledFind() {
  const ids = new Set(Object.keys(M.nft || {}).filter(k => /led\s*лент/i.test(String(M.nft[k]))).map(Number)), out = [];
  const isLed = p => p.meshes.length && (p.h.some(id => ids.has(id)) || ledByMat(ledMatName(p)));
  const tapes = new Set(parts.filter(isLed));
  for (const p of tapes) {
    const pos = p.meshes[0].geometry.attributes.position;
    // светильник — соседи ленты по её сборке (профиль, линза): по блоку «Led лента» — его владелец, по материалу — свой блок
    const bi = p.h.findIndex(id => ids.has(id)), up = bi >= 0 ? p.h[bi + 1] : p.h[0];
    const fix0 = up === undefined ? [] : parts.filter(q => q !== p && !tapes.has(q) && q.h.includes(up)), fixL = fix0.length <= 6 ? fix0 : [];
    const nm = ledMatName(p), kind = ledKind(nm), ch = ledChunks(pos);
    if (ch) { for (const c of ch) out.push({ p, ...c, len: c.hi - c.lo, chunk: true, fix: fixL, name: nm, ...kind }); continue; }
    let best = 0, n = null, dir = null, top = 0;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nr = new THREE.Vector3();
    for (let i = 0; i + 2 < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
      nr.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)); const s = nr.length();
      if (s > best) { best = s; n = nr.clone().normalize(); }
      for (const [P, Q] of [[a, b], [b, c], [c, a]]) { const l = P.distanceTo(Q); if (l > top) { top = l; dir = Q.clone().sub(P).normalize(); } }
    }
    if (!n || !dir) continue;
    const box = rawBox(p), ctr = box.getCenter(new THREE.Vector3()); let lo = 1e9, hi = -1e9;
    for (let i = 0; i < pos.count; i++) { const s = a.fromBufferAttribute(pos, i).sub(ctr).dot(dir); lo = Math.min(lo, s); hi = Math.max(hi, s); }
    out.push({ p, ctr, n, dir, lo, hi, len: hi - lo, fix: fixL, name: nm, ...kind });
  }
  return out;
}
// куда светит: ленту (профиль) клеят на деталь — с той стороны рядом деталь, свет в обратную; свой светильник не в счёт
function ledFacing(s) {
  const rc = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(), own = new Set(s.p.meshes.concat(s.fix.flatMap(q => q.meshes))), others = picks.filter(m => !own.has(m));
  const near = sign => {
    d.copy(s.n).multiplyScalar(sign).transformDirection(s.p.g.matrixWorld);
    o.copy(s.ctr).addScaledVector(s.n, sign * 0.1); s.p.g.localToWorld(o);
    rc.set(o, d); rc.near = 0; rc.far = 40; const h = rc.intersectObjects(others, false)[0]; return h ? h.distance : 1e9;
  };
  // есть линза в светильнике — свет выходит через неё, без догадок. Без этого лента в профиле без соседей рядом
  // (GOLA под верхним модулем у Володимира 23.11) светила как попало: из двух одинаковых лент одна вниз, другая вверх в шкаф
  const lens = s.fix.filter(q => rawBox(q) && (q.meshes.some(m => m.material.transparent) || /линз/i.test(String(q.n))));
  // кусок изогнутой ленты: линза и светильник — только их точки возле этого куска (у гнутого профиля центр коробки далеко в стороне)
  const nearPts = qs => { const out = [], v = new THREE.Vector3(), side = s.n.clone().cross(s.dir).normalize();
    for (const q of qs) for (const m of q.meshes) { const P = m.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) { s.p.g.worldToLocal(q.g.localToWorld(v.fromBufferAttribute(P, i))); const r = v.clone().sub(s.ctr), a = r.dot(s.dir);
        if (a >= s.lo - 5 && a <= s.hi + 5 && Math.abs(r.dot(side)) < 40 && Math.abs(r.dot(s.n)) < 60) out.push(r); } }
    return out; };
  // лента стоит ребром в пазу (неон 4×10 в столешнице, 002_5): широкая сторона с обеих сторон упёрта в стенки паза — свет выходит
  // через узкую, открытую. Обе узкие тоже закрыты или есть линза — как было
  if (!s.keepN && !lens.length && near(1) < 12 && near(-1) < 12) {
    const was = s.n.clone(); s.n.cross(s.dir).normalize();
    const up = near(1), dn = near(-1);
    if (Math.max(up, dn) < 12) s.n.copy(was); else { if (up < dn) s.n.negate(); s.keepN = s.edge = true; }
  }
  if (s.keepN) { /* направление уже выбрано по соседним кускам той же ленты (ledPrepare) или по открытой стороне паза */ }
  else if (s.chunk) {
    const lp = nearPts(lens);
    if (lp.length) { const m = lp.reduce((a, r) => a + r.dot(s.n), 0) / lp.length; if (Math.abs(m) > 0.3) { if (m < 0) s.n.negate(); } else { const up = near(1), dn = near(-1); if (up < dn) s.n.negate(); } }
    else { const up = near(1), dn = near(-1); if (up < dn) s.n.negate(); }
  } else if (lens.length) {
    const lc = new THREE.Vector3();
    for (const q of lens) lc.add(s.p.g.worldToLocal(q.g.localToWorld(rawBox(q).getCenter(new THREE.Vector3()))));
    lc.divideScalar(lens.length);
    if (lc.sub(s.ctr).dot(s.n) < 0) s.n.negate();
  } else {
    const up = near(1), dn = near(-1);
    if (up < dn) s.n.negate();
    // рядом с обеих сторон пусто — лежащая лента светит вниз
    else if (up === dn && Math.abs(s.n.y) > 0.7 && s.n.y > 0) s.n.negate();
  }
  // стенка сбоку от ленты: ровная лента (COB, неон) светит как от широкого рассеивателя — источник дальше от стенки, бусинок нет
  s.off = new THREE.Vector3();
  s.wide = s.cob || TOUCH;   // на телефоне любая лента ровной полосой: Алексей 06.11 — точки на малом экране не нравятся
  if (s.wide) {
    const side = s.n.clone().cross(s.dir).normalize(), sideHit = sg => {
      d.copy(side).multiplyScalar(sg).transformDirection(s.p.g.matrixWorld); o.copy(s.ctr).addScaledVector(s.n, 12); s.p.g.localToWorld(o);
      rc.set(o, d); rc.near = 0; rc.far = 80; const h = rc.intersectObjects(others, false)[0]; return h ? h.distance : 1e9;
    };
    const a = sideHit(1), b = sideHit(-1), m = Math.min(a, b);
    if (m < 45) s.off.copy(side).multiplyScalar((a < b ? -1 : 1) * (45 - m));
  }
  // свет выходит за светильником: сразу за самой дальней его точкой по направлению света
  s.out = 12;
  const v = new THREE.Vector3();
  if (s.chunk) { for (const r of nearPts(s.fix.filter(q => !q.isF))) s.out = Math.max(s.out, r.dot(s.n) + 6); }
  else for (const q of s.fix) if (!q.isF) for (const m of q.meshes) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) s.out = Math.max(s.out, v.fromBufferAttribute(P, i).sub(s.ctr).dot(s.n) + 6); }
}
function ledGlowTex() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 16, 128); return new THREE.CanvasTexture(c);
}
function ledPrepare() {
  if (LED.ready) return; LED.ready = true;
  LED.strips.forEach(ledFacing);
  // кусок изогнутой ленты светит туда же, куда соседние куски той же ленты: на тугой дуге у пола (002_1, R80) линза
  // захватывала точки соседней части дуги, и один кусок разворачивался в тело — «фонарь» в нержавейку (Алексей 15.12)
  const byTape = new Map(); for (const s of LED.strips) if (s.chunk) (byTape.get(s.p) || byTape.set(s.p, []).get(s.p)).push(s);
  for (const cs of byTape.values()) {
    if (cs.length < 3) continue;
    // куски по порядку вдоль ленты: от крайнего (дальнего от середины) — к ближайшему следующему
    const mid = cs.reduce((v, c) => v.add(c.ctr), new THREE.Vector3()).divideScalar(cs.length);
    const chain = [cs.reduce((a, c) => c.ctr.distanceTo(mid) > a.ctr.distanceTo(mid) ? c : a)], left = new Set(cs); left.delete(chain[0]);
    while (left.size) { const last = chain[chain.length - 1]; let nx = null; for (const c of left) if (!nx || c.ctr.distanceTo(last.ctr) < nx.ctr.distanceTo(last.ctr)) nx = c; chain.push(nx); left.delete(nx); }
    // опора — самый длинный кусок (прямой участок, линза решает надёжно); дальше в обе стороны: соседние куски дуги
    // поворачивают плавно, свет соседа не может смотреть в обратную сторону
    const k0 = chain.reduce((b, c, i) => c.len > chain[b].len ? i : b, 0), flip = [];
    const pass = (from, to, st) => { for (let i = from; i !== to; i += st) { const c = chain[i], p = chain[i - st]; if (c.n.dot(p.n) < -0.2) { c.n.negate(); flip.push(c); } } };
    pass(k0 + 1, chain.length, 1); pass(k0 - 1, -1, -1);
    for (const c of flip) { c.keepN = true; ledFacing(c); console.warn('подсветка: кусок ленты развёрнут по соседям', c.ctr.toArray().map(v => Math.round(v)).join(',')); }
  }
  // линза — полупрозрачная часть светильника, или с самой маленькой глубиной по свету, если прозрачной нет
  for (const s of LED.strips) s.lens = s.fix.flatMap(q => q.meshes).filter(m => m.material.transparent || /линз/i.test(String(parts[m.userData.idx].n)));
  LED.simple = TOUCH && !ledCanBake();
  if (LED.simple) {
    const tex = ledGlowTex();
    for (const s of LED.strips) {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(s.len + (s.chunk ? 10 : 120), 300), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, side: THREE.DoubleSide }));
      const X = s.dir.clone(), Z = s.n.clone(), Y = Z.clone().cross(X);
      g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      g.position.copy(s.ctr).addScaledVector(X, (s.lo + s.hi) / 2).addScaledVector(Z, 1.5); g.visible = false; g.raycast = () => {}; s.p.g.add(g); s.glow = g;
    }
    return;
  }
  // вырезы отверстий заменяют детали — карту света строить после них
  if (CUT.done < CUT.all) { LED.ready = false; setTimeout(() => { if (LED.on) { ledPrepare(); ledApply(); } }, 400); return; }
  const total = LED.strips.reduce((a, s) => a + s.len, 0) || 1;
  rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap; rend.shadowMap.autoUpdate = false;
  LED.lights = [];
  for (let i = 0; i < LED_MAX; i++) {
    const l = new THREE.SpotLight(0xffffff, 0, 2800, 1.3, 1, 1.5);
    l.castShadow = true; l.shadow.mapSize.set(TOUCH ? 1024 : 1536, TOUCH ? 1024 : 1536); l.shadow.camera.near = 3; l.shadow.camera.far = 2800; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.6; l.shadow.radius = 5;
    l.layers.set(1); root.add(l); root.add(l.target); LED.lights.push(l);
  }
  ledAtlas(); ledBakeInit(); LED.baked = true; LED.n = 0;
}
// Карта света: у каждой плоскости детали своё место на общей большой картинке. Плоскости — по направлению и положению; перевёрнутые
// Базисом треугольники идут вместе с соседями, поэтому направление у группы одно
function ledAtlas() {
  const S = Math.min(TOUCH ? 1536 : 4096, rend.capabilities.maxTextureSize), own = new Set(LED.strips.flatMap(s => s.p.meshes.concat(s.fix.flatMap(q => q.meshes))));
  const v = i => new THREE.Vector3(), charts = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nr = new THREE.Vector3();
  const none = g => { if (!g.attributes.uvLed) { g.setAttribute('uvLed', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2).fill(-2), 2)); g.setAttribute('nLed', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); } };
  const near = box => LED.strips.some(s => { const c = box.clampPoint(s.ctr, new THREE.Vector3()); return c.distanceTo(s.ctr) < 3000 + s.len / 2; });
  const meshes = [];
  const chart = g => {
    const pos = g.attributes.position, groups = new Map();
    for (let i = 0; i + 2 < pos.count; i += 3) {
      A.fromBufferAttribute(pos, i); B.fromBufferAttribute(pos, i + 1); C.fromBufferAttribute(pos, i + 2);
      nr.crossVectors(e1.subVectors(B, A), e2.subVectors(C, A)); const area = nr.length() / 2; if (area < 1e-6) continue;
      nr.normalize(); let sg = 1; const big = Math.abs(nr.x) >= Math.abs(nr.y) && Math.abs(nr.x) >= Math.abs(nr.z) ? nr.x : Math.abs(nr.y) >= Math.abs(nr.z) ? nr.y : nr.z; if (big < 0) sg = -1;
      const nx = nr.x * sg, ny = nr.y * sg, nz = nr.z * sg, d = A.x * nx + A.y * ny + A.z * nz;
      const key = Math.round(nx * 6) + ',' + Math.round(ny * 6) + ',' + Math.round(nz * 6) + ',' + Math.round(d / 2);
      let G = groups.get(key); if (!G) { G = { idx: [], sum: 0, best: 0, n: new THREE.Vector3(1, 0, 0) }; groups.set(key, G); }
      G.idx.push(i); G.sum += area * sg; if (area > G.best) { G.best = area; G.n.set(nx, ny, nz); }
    }
    const uvA = new Float32Array(pos.count * 2).fill(-2), nA = new Float32Array(pos.count * 3);
    g.setAttribute('uvLed', new THREE.BufferAttribute(uvA, 2)); g.setAttribute('nLed', new THREE.BufferAttribute(nA, 3));
    for (const G of groups.values()) {
      const n = G.n.clone().multiplyScalar(G.sum >= 0 ? 1 : -1), u = Math.abs(n.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); u.addScaledVector(n, -u.dot(n)).normalize(); const w = n.clone().cross(u);
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (const i of G.idx) for (let k = 0; k < 3; k++) { A.fromBufferAttribute(pos, i + k); const a = A.dot(u), b = A.dot(w); a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
      charts.push({ g, G, n, u, w, a0, b0, W: a1 - a0, H: b1 - b0, uvA, nA, pos });
    }
  };
  for (const p of parts) for (const m of p.meshes) {
    m.frustumCulled = false; m.layers.enable(1); m.castShadow = !m.userData.mark && !own.has(m); m.receiveShadow = true;
    const g = m.geometry;
    if (p.isF || p.isL || m.userData.mark || own.has(m) || !near((g.computeBoundingBox(), g.boundingBox))) { none(g); continue; }
    meshes.push(m); chart(g);
  }
  // комната: пол и стены получают свет, тень на них падает, сами не отбрасывают
  roomSkinInit();
  for (const s of ROOM.surfs) {
    const m = s.m, g = m.geometry; m.frustumCulled = false; m.layers.enable(1); m.castShadow = false; m.receiveShadow = true;
    if (s.kind === 'wall' || s.kind === 'floor' || s.kind === 'tile') chart(g); else none(g);
  }
  // раскладка рядами: высокие первыми; не влезло — крупнее клетка
  charts.sort((p, q) => q.H - p.H);
  const areaSum = charts.reduce((s, c) => s + (c.W + 40) * (c.H + 40), 0); let T = Math.max(3, Math.sqrt(areaSum / (0.55 * S * S)));
  const PAD = 3;
  for (let tr = 0; tr < 12; tr++) {
    let x = PAD, y = PAD, row = 0, ok = true;
    for (const c of charts) {
      const w = Math.ceil(c.W / T) + 2, h = Math.ceil(c.H / T) + 2;
      if (x + w + PAD > S) { x = PAD; y += row + PAD; row = 0; }
      if (y + h + PAD > S || w + 2 * PAD > S) { ok = false; break; }
      c.x = x; c.y = y; x += w + PAD; row = Math.max(row, h);
    }
    if (ok) break; T *= 1.2;
  }
  for (const c of charts) for (const i of c.G.idx) for (let k = 0; k < 3; k++) {
    A.fromBufferAttribute(c.pos, i + k);
    c.uvA[(i + k) * 2] = (c.x + 1 + (A.dot(c.u) - c.a0) / T) / S; c.uvA[(i + k) * 2 + 1] = (c.y + 1 + (A.dot(c.w) - c.b0) / T) / S;
    c.nA[(i + k) * 3] = c.n.x; c.nA[(i + k) * 3 + 1] = c.n.y; c.nA[(i + k) * 3 + 2] = c.n.z;
  }
  LED.S = S; LED.T = T; LED.charts = charts.length;
  LED.u = { uLedW: { value: null }, uLedR: { value: null }, uLedK: { value: 0 }, uLedC: { value: new THREE.Color() } };
  const patch = mat => {
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, LED.u);
      sh.vertexShader = 'attribute vec2 uvLed; varying vec2 vLed;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLed = uvLed;');
      sh.fragmentShader = 'varying vec2 vLed; uniform sampler2D uLedW, uLedR; uniform float uLedK; uniform vec3 uLedC;\n' +
        sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += uLedK * (texture2D(uLedW, vLed).rgb + uLedC * texture2D(uLedR, vLed).rgb) * material.diffuseColor;');
    };
    mat.customProgramCacheKey = () => 'led'; mat.needsUpdate = true;
  };
  for (const m of meshes) patch(m.material);
  for (const mat of Object.values(SKIN.mats)) patch(mat);
}
function ledBakeInit() {
  const S = LED.S, hf = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  LED.rt = new THREE.WebGLRenderTarget(S, S, { type: THREE.HalfFloatType });
  LED.aw = new THREE.WebGLRenderTarget(S, S, hf); LED.ar = new THREE.WebGLRenderTarget(S, S, hf); LED.dw = new THREE.WebGLRenderTarget(S, S, hf); LED.dr = new THREE.WebGLRenderTarget(S, S, hf);
  LED.u.uLedW.value = LED.dw.texture; LED.u.uLedR.value = LED.dr.texture;
  LED.cam = new THREE.PerspectiveCamera(); LED.cam.layers.set(1); LED.cam.updateMatrixWorld();
  LED.bm = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  LED.bm.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec2 uvLed; attribute vec3 nLed;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = nLed;').replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position = vec4(uvLed * 2.0 - 1.0, 0.0, 1.0);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
  };
  LED.qs = new THREE.Scene(); LED.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  LED.qm = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  // края мест на карте: пустые клетки берут цвет соседней заполненной, иначе на стыках тёмные линии
  LED.dm = new THREE.ShaderMaterial({
    uniforms: { t: { value: null }, px: { value: 1 / S } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform float px;\nvoid main() { vec4 c = texture2D(t, vUv); if (c.a < 0.5) { vec3 s = vec3(0.0); float n = 0.0;\nfor (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec4 q = texture2D(t, vUv + vec2(float(x), float(y)) * px); if (q.a > 0.5) { s += q.rgb; n += 1.0; } }\nif (n > 0.0) c = vec4(s / n, 1.0); }\ngl_FragColor = c; }'
  });
  LED.qp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), LED.qm); LED.qp.frustumCulled = false; LED.qs.add(LED.qp);
}
function ledApply() {
  const on = LED.on, k = LED.k, d = on ? (LED.simple ? 0.4 : 0.1) : 1;
  amb.intensity = 1.9 * d; d1.intensity = 1.5 * d; d2.intensity = 0.6 * d; scene.background = on ? LED_NIGHT : null;
  document.body.classList.toggle('night', on);   // вечером панели тёмные: тёмные надписи на чёрном фоне не читались
  ledEmit(); ledUniforms();
  for (const s of LED.strips) {
    for (const m of s.p.meshes.concat(s.lens || [])) m.userData.led = true;
    if (s.glow) { s.glow.visible = on; s.glow.material.opacity = 0.55 * k + 0.15; s.glow.material.color.copy(s.col); }
  }
  $('bLed').classList.toggle('on', on); $('ledK').style.display = on ? '' : 'none';
  const W = $('ledW'); if (W) { W.style.display = on ? '' : 'none'; if (on) { const B = $('bLed').getBoundingClientRect(); W.style.left = (B.left + B.width / 2 - 60) + 'px'; W.style.top = (B.top - 132) + 'px'; } }
  need();
}
const LED_ZERO = new THREE.Vector3(), LED_WHITE = new THREE.Color(0xffffff), LED_BLACK = new THREE.Color(0), LED_NIGHT = new THREE.Color(0x0d0e11);
const LED_FRAMES = TOUCH ? 96 : 192, LED_SHOW = TOUCH ? 48 : 64, LED_BUDGET = TOUCH ? 10 : 12, ledFrames = () => LED.strips.some(s => s.wide) ? LED_FRAMES * 2 : LED_FRAMES;
function ledEmit() {
  for (const s of LED.strips) for (const m of s.p.meshes.concat(s.lens || [])) { m.material.emissive.copy(LED.on ? s.col : LED_BLACK); m.material.emissiveIntensity = LED.on ? 1.2 + LED.k * 1.6 : 0; }
}
function ledUniforms() {
  if (!LED.u) return;
  const rs = LED.strips.find(s => s.rgb); LED.u.uLedK.value = LED.on && LED.shown ? LED.k : 0; if (rs) LED.u.uLedC.value.copy(rs.col);
}
function ledPlace(j, rgb) {
  const list = LED.strips.filter(s => s.rgb === rgb), sum = list.reduce((a, s) => a + s.len, 0) || 1;
  LED.lights.forEach((l, k) => {
    // доля по общей длине лент этой группы; золотое сечение — вперемешку, не слева направо
    let w = (j * 0.61803398875 + k / LED.lights.length + Math.random() * 0.002) % 1 * sum, s = list[0];
    for (const q of list) { s = q; if (w <= q.len) break; w -= q.len; }
    const at = s.ctr.clone().addScaledVector(s.dir, s.lo + w).addScaledVector(s.n, s.out + (s.wide ? 30 : 0)).add(s.off || LED_ZERO);
    l.intensity = 60000 * (sum / 1000) / LED.lights.length; l.color.copy(rgb ? LED_WHITE : s.col);
    l.position.copy(at); l.target.position.copy(at).add(s.n);
    if (s.off && s.off.lengthSq() > 0) l.target.position.addScaledVector(s.off.clone().normalize(), -0.8);   // отодвинутый источник — лицом к стенке, иначе под профилем тёмная полоса
    l.target.updateMatrixWorld();
  });
}
function ledSample() {
  if (!LED.baked || LED.n >= ledFrames() || drawOn) return;
  const t0 = performance.now(), ac = rend.autoClear, ccol = new THREE.Color(), ca = rend.getClearAlpha(), bg = scene.background; rend.getClearColor(ccol);
  rend.setClearColor(0, 0); scene.background = null;
  if (LED.n === 0) for (const q of [LED.aw, LED.ar]) { rend.setRenderTarget(q); rend.autoClear = true; rend.clear(); }
  const anyRgb = LED.strips.some(s => s.rgb), anyW = LED.strips.some(s => !s.rgb);
  const pass = (rgb, acc) => {
    ledPlace(LED.n, rgb); rend.shadowMap.needsUpdate = true;
    scene.overrideMaterial = LED.bm; rend.setRenderTarget(LED.rt); rend.autoClear = true; rend.render(scene, LED.cam); scene.overrideMaterial = null;
    LED.qp.material = LED.qm; LED.qm.map = LED.rt.texture; LED.qm.opacity = 1 / (LED.n + 1); LED.qm.needsUpdate = true;
    rend.setRenderTarget(acc); rend.autoClear = false; rend.render(LED.qs, LED.qc);
  };
  do { if (anyW) pass(false, LED.aw); if (anyRgb) pass(true, LED.ar); LED.n++; } while (LED.n < ledFrames() && performance.now() - t0 < LED_BUDGET);
  if (LED.n >= LED_SHOW && (LED.n >= ledFrames() || LED.n - (LED.lastShow || 0) >= 32 || !LED.shown)) {
    LED.qp.material = LED.dm; rend.autoClear = true;
    LED.dm.uniforms.t.value = LED.aw.texture; rend.setRenderTarget(LED.dw); rend.render(LED.qs, LED.qc);
    LED.dm.uniforms.t.value = LED.ar.texture; rend.setRenderTarget(LED.dr); rend.render(LED.qs, LED.qc);
    LED.lastShow = LED.n; LED.shown = true; ledUniforms(); need();
  }
  // телефон: посчитал — черновики сразу из памяти
  if (TOUCH && LED.n >= ledFrames()) { LED.rt.dispose(); LED.aw.dispose(); LED.ar.dispose(); }
  rend.setRenderTarget(null); rend.autoClear = ac; rend.setClearColor(ccol, ca); scene.background = bg;
}
// ползунок и колесо: готовый свет только умножается, ничего не считается заново
function ledLive() { if (!LED.on) return; ledEmit(); ledUniforms(); if (LED.simple) ledApply(); need(); }
function ledSet(on) { if (on && NOTE.on) noteSet(false); if (on) ledPrepare(); LED.on = on; if (!LED.shown) LED.n = 0; ledApply(); }
// цветовое колесо RGB-ленты: кольцо над кнопкой, тянешь — меняется цвет свечения
function ledWheel() {
  const c = document.createElement('canvas'); c.id = 'ledW'; c.width = c.height = 240; c.style.cssText = 'display:none;position:fixed;width:120px;height:120px;z-index:30;cursor:pointer;touch-action:none';
  document.body.appendChild(c); const x = c.getContext('2d'), g = x.createConicGradient(0, 120, 120);
  for (let i = 0; i <= 12; i++) g.addColorStop(i / 12, 'hsl(' + i * 30 + ',100%,50%)');
  x.strokeStyle = g; x.lineWidth = 42; x.beginPath(); x.arc(120, 120, 97, 0, Math.PI * 2); x.stroke();
  const set = e => {
    const b = c.getBoundingClientRect(), a = Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2), h = (a / (Math.PI * 2) + 1) % 1;
    for (const s of LED.strips) if (s.rgb) s.col.setHSL(h, 1, 0.5);
    ledLive();
  };
  let drag = false;
  c.onpointerdown = e => { drag = true; c.setPointerCapture(e.pointerId); set(e); };
  c.onpointermove = e => { if (drag) set(e); };
  c.onpointerup = () => { drag = false; };
  for (const s of LED.strips) if (s.rgb) s.col.setHSL(0.6, 1, 0.5);
}
function wireLed() {
  LED.strips = ledFind(); if (!LED.strips.length) return;
  const b = $('bLed'), r = $('ledK'); b.style.display = '';
  b.onclick = () => ledSet(!LED.on);
  r.oninput = () => { LED.k = +r.value / 100; ledLive(); };
  if (LED.strips.some(s => s.rgb)) ledWheel();
}

// ---------------- комната с покрытием (06.11, для показа заказчику) ----------------
// Пол и стены из линий «Слоя 0» обычно бледные, для замеров. Кнопка-домик делает их настоящими: набор полов и цвет стен выбирается на
// странице, в Базисе ничего не задаётся. Картинки полов рисуются здесь же, файлов не нужно. Ближняя стена по-прежнему не мешает смотреть.
const SKIN = { on: false, floor: 0, wall: 0, tile: 1, mats: {}, tex: [] };
const ROOM_TILES = [['білий', 0xf2f0ea], ['сірий', 0x9ea2a8], ['чорний', 0x2a2b2e], ['беж', 0xd9cdb8]];
const ROOM_FLOORS = [['дуб світлий', 'plank', ['#cdaa7d', '#c19a6b', '#d8ba90', '#bb9262']], ['дуб темний', 'plank', ['#5d4432', '#6b4f3a', '#513b2b', '#74563f']], ['бетон', 'conc', ['#9b9c9b']], ['плитка', 'tile', ['#d9d6cf']]];
const ROOM_WALLS = [['білий', 0xece9e3], ['сірий', 0xb9bcc0], ['беж', 0xd8cbb6], ['графіт', 0x55585e]];
function floorTex(i) {
  if (SKIN.tex[i]) return SKIN.tex[i];
  const [, kind, cols] = ROOM_FLOORS[i], S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  let seed = 7 + i; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (kind === 'plank') {
    const H = S / 8;
    for (let r = 0; r < 8; r++) {
      const off = r % 2 ? S * 0.37 : S * 0.05;
      for (let k = -1; k < 3; k++) {
        const x0 = off + k * S / 2; x.fillStyle = cols[Math.floor(rnd() * cols.length)]; x.fillRect(x0, r * H, S / 2, H);
        x.strokeStyle = 'rgba(0,0,0,.09)'; x.lineWidth = 1;
        for (let g = 0; g < 26; g++) { const y = r * H + rnd() * H; x.beginPath(); x.moveTo(x0, y); x.bezierCurveTo(x0 + S / 6, y + rnd() * 8 - 4, x0 + S / 3, y + rnd() * 8 - 4, x0 + S / 2, y); x.stroke(); }
        x.strokeStyle = 'rgba(0,0,0,.35)'; x.strokeRect(x0, r * H, S / 2, H);
      }
    }
  } else if (kind === 'conc') {
    x.fillStyle = cols[0]; x.fillRect(0, 0, S, S);
    for (let k = 0; k < 9000; k++) { const v = rnd() > 0.5 ? 255 : 0; x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (rnd() * 0.05) + ')'; x.beginPath(); x.arc(rnd() * S, rnd() * S, rnd() * 10, 0, 7); x.fill(); }
  } else {
    const N = 2, W = S / N; x.fillStyle = '#8e8c87'; x.fillRect(0, 0, S, S);
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const v = 6 * (rnd() - 0.5); x.fillStyle = 'rgb(' + (217 + v) + ',' + (214 + v) + ',' + (207 + v) + ')'; x.fillRect(a * W + 3, b * W + 3, W - 6, W - 6); }
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4;
  return (SKIN.tex[i] = tx);
}
function roomSkinInit() {
  if (SKIN.mats.wall) return;
  SKIN.mats.wall = new THREE.MeshLambertMaterial({ color: ROOM_WALLS[0][1], side: THREE.FrontSide });
  SKIN.mats.reveal = new THREE.MeshLambertMaterial({ color: ROOM_WALLS[0][1], side: THREE.DoubleSide });
  SKIN.mats.floor = new THREE.MeshLambertMaterial({ map: floorTex(0), side: THREE.FrontSide });
  SKIN.mats.tile = new THREE.MeshLambertMaterial({ color: ROOM_TILES[1][1], side: THREE.DoubleSide });
  for (const s of ROOM.surfs) {
    s.m0 = s.m.material; const g = s.m.geometry; if (!g.attributes.normal) g.computeVertexNormals();
    if (s.kind === 'floor') { const P = g.attributes.position, U = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { U[i * 2] = P.getX(i) / 1520; U[i * 2 + 1] = P.getZ(i) / 1520; } g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); }
  }
}
function roomSkin() {
  roomSkinInit();
  SKIN.mats.floor.map = floorTex(SKIN.floor); SKIN.mats.floor.needsUpdate = true;
  SKIN.mats.wall.color.setHex(ROOM_WALLS[SKIN.wall][1]); SKIN.mats.reveal.color.setHex(ROOM_WALLS[SKIN.wall][1]); SKIN.mats.tile.color.setHex(ROOM_TILES[SKIN.tile][1]);
  for (const s of ROOM.surfs) {
    if (s.kind === 'floor') s.m.material = SKIN.on ? SKIN.mats.floor : s.m0;
    else if (s.kind === 'wall') s.m.material = SKIN.on ? (s.m0 === ROOM_MAT.reveal ? SKIN.mats.reveal : SKIN.mats.wall) : s.m0;
    else if (s.kind === 'tile') s.m.material = SKIN.on ? SKIN.mats.tile : s.m0;
    if (s.kind !== 'glass') s.m.renderOrder = SKIN.on ? 0 : (s.kind === 'floor' ? -2 : -1);
  }
  $('bRoom').classList.toggle('on', SKIN.on); if (!SKIN.on) roomPanel(false);
  need();
}
function roomPanel(show) { SKIN.panel = show; $('roomP').style.display = show ? '' : 'none'; }
function wireRoom() {
  if (!ROOM.surfs.some(s => s.kind === 'floor')) return;
  const b = $('bRoom'); b.style.display = '';
  const p = document.createElement('div'); p.id = 'roomP'; p.style.cssText = 'display:none;position:fixed;left:12px;bottom:76px;z-index:30;background:rgba(255,255,255,.92);border-radius:10px;padding:8px;font-size:13px;color:#222;max-width:calc(100vw - 24px)';
  const row = (title, list, key) => {
    const d = document.createElement('div'); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:3px 0';
    const s = document.createElement('span'); s.textContent = title; s.style.width = '46px'; d.appendChild(s);
    list.forEach((it, i) => { const q = document.createElement('button'); q.textContent = it[0]; q.style.cssText = 'padding:4px 8px;border-radius:7px;border:1px solid #bbb;background:' + (i === SKIN[key] ? '#2b6cb0;color:#fff' : '#fff'); q.onclick = () => { SKIN[key] = i; [...d.querySelectorAll('button')].forEach((z, n) => { z.style.background = n === i ? '#2b6cb0' : '#fff'; z.style.color = n === i ? '#fff' : '#222'; }); roomSkin(); }; d.appendChild(q); });
    p.appendChild(d);
  };
  row('підлога', ROOM_FLOORS, 'floor'); row('стіни', ROOM_WALLS, 'wall'); if (ROOM.surfs.some(s => s.kind === 'tile')) row('фартук', ROOM_TILES, 'tile');
  document.body.appendChild(p);
  // домик: включить с выбором; выбор спрятан — показать; показан — выключить комнату. Коснулся модели — выбор прячется, комната остаётся
  b.onclick = () => { if (!SKIN.on) { SKIN.on = true; roomSkin(); roomPanel(true); } else if (!SKIN.panel) roomPanel(true); else { SKIN.on = false; roomSkin(); } };
  rend.domElement.addEventListener('pointerdown', () => { if (SKIN.panel) roomPanel(false); });
}

function wireFull() {
  const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!TOUCH || !req || standalone) return;
  const b = document.createElement('button'); b.id = 'bFull'; b.className = 'ic';
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const sync = () => { const on = !!fsEl(); b.innerHTML = on ? ICON.unfull : ICON.full; b.title = on ? 'вийти з повного екрана' : 'на весь екран'; };
  const fail = () => toast('браузер не дав відкрити на весь екран');
  b.onclick = () => {
    if (fsEl()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    try { const r = req.call(el); if (r && r.catch) r.catch(fail); } catch (e) { fail(); }
  };
  document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync);
  sync(); $('bar').insertBefore(b, $('st'));
}

// ---------------- поиск детали по номеру (монтажники 30.10) ----------------
// Номер с этикетки — «Обозначение» Базиса («1-7», «2.1-15», «1.1.1-8»); монтажник знает последнее число. Набрал — через
// 0,7 с (или Enter) одно совпадение: деталь выделена, камера подлетает, в карточке как всегда «сховати / тільки це».
// Несколько (номера повторяются по модулям, разные изделия) — список, касание — выбор. Полное обозначение тоже находит.
const numTail = d => { const m = /(\d+)\s*$/.exec(d); return m ? m[1] : ''; };
function findByNum(s) {
  const k = s.replace(/\s+/g, '').toLowerCase(), full = /\D/.test(k), out = [];
  parts.forEach((p, i) => {
    if (!p.d) return;
    const d = p.d.replace(/\s+/g, '').toLowerCase();
    if (d === k || (!full && numTail(d) === k)) out.push(i);
  });
  return out;
}
function placeFind() {
  const b = $('nfind'), s = safe();
  b.style.top = (6 + s.t) + 'px'; b.style.left = (10 + s.l) + 'px';
  if (TOUCH) b.style.right = (16 + s.r + $('vcube').offsetWidth) + 'px';
}
function goPart(i) {
  if (NOTE.on) noteSet(false);                              // поиск — свой оранжевый, с подсветкой заметок не смешивать
  const p = parts[i];
  if (hideFac && p.isDoor) { hideFac = false; setOn('bFac', false); applyVis(); }
  if (!effVisible(p)) showAll();
  if (findHi >= 0 && (findHi !== i || findMore.length)) findOff();
  if (findHi < 0) findPrev = curMode;
  findHi = i;
  mode(2); findLook(true);
  selectPart(i, -1);
  // подлететь, но оставить вокруг детали обстановку — видно, где она лежит и как стоит
  const b = new THREE.Box3().expandByObject(p.g), sz = b.getSize(V3());
  b.expandByScalar(Math.max(250, Math.max(sz.x, sz.y, sz.z) * 0.35));
  fitBox(b);
}
// ---------------- поиск по размеру и материалу (монтажники 050, 28.12) ----------------
// Деталь без этикетки: намерил рулеткой одну или две стороны, порядок любой, допуск 3 мм. Сравниваются все три стороны детали.
// Размер — по самой детали в её осях; метки крепежа на пласти не считаются (выступают за край на 1 мм). Фурнитура не ищется.
const FIND_TOL = 3, FIND_TOL_T = 1; let findSz = null;   // толщина строже: 16 и 18 — разные плиты, 18 со шпоном = 18,4
function partSizes() {
  if (findSz) return findSz;
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  findSz = parts.map((p, i) => {
    const od = M.objs[i]; if (!od || !(p.kind === 'p' || p.kind === 'b') || !p.meshes.length) return null;
    p.g.updateMatrixWorld(true);
    let G = p.meshes.filter(m => !m.userData.mark).map(m => m.geometry.attributes.position); if (!G.length) return null;
    const n = od.nz ? unit(od.nz) : null; let U = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const ext = (pos, u) => { let lo = Infinity, hi = -Infinity; for (let k = 0; k < pos.count; k++) { const t = pos.getX(k) * u[0] + pos.getY(k) * u[1] + pos.getZ(k) * u[2]; if (t < lo) lo = t; if (t > hi) hi = t; } return [lo, hi]; };
    if (n) {
      const thick = G.filter(q => { const [lo, hi] = ext(q, n); return hi - lo > 0.2; }); if (thick.length) G = thick;   // плоские куски — тоже метки
      if (Math.max(...n.map(Math.abs)) < 0.9999 || od.ax) {                      // косая деталь: ось — вдоль самого длинного ребра
        let best = 0, dir = null;
        for (const q of G) for (let k = 0; k + 2 < q.count; k += 3) for (const [s, t] of [[0, 1], [1, 2], [2, 0]]) {
          const e = [q.getX(k + t) - q.getX(k + s), q.getY(k + t) - q.getY(k + s), q.getZ(k + t) - q.getZ(k + s)], l = Math.hypot(...e);
          if (l < 1 || Math.abs(dot(e, n)) > 0.01 * l) continue;
          const w = l + (Math.max(...e.map(Math.abs)) > 0.9999 * l ? 1e6 : 0); if (w > best) { best = w; dir = unit(e); }
        }
        if (dir) U = [dir, [n[1] * dir[2] - n[2] * dir[1], n[2] * dir[0] - n[0] * dir[2], n[0] * dir[1] - n[1] * dir[0]], n];
      }
    }
    return U.map(u => { let lo = Infinity, hi = -Infinity; for (const q of G) { const r = ext(q, u); lo = Math.min(lo, r[0]); hi = Math.max(hi, r[1]); } return hi - lo; }).sort((x, y) => y - x);
  });
  return findSz;
}
const matName = i => { const od = M.objs[i]; return od && od.mn !== undefined && M.mnames ? matClean(M.mnames[od.mn]) : ''; };
const matGroup = s => (/^[^\s\d]+/.exec(s.replace(/^\[[^\]]*\]\s*/, '')) || [''])[0].toLowerCase();
// want — одна или две стороны; th — толщина (наименьшая сторона), 0 — любая; mat: '' — любой, 'g:шпон' — все с этим первым словом, 'm:имя' — один материал. Ближайшие по размеру — первыми
function findBySize(want, mat, th) {
  const S = partSizes(), out = [];
  S.forEach((s, i) => {
    if (!s) return;
    if (mat) { const nm = matName(i); if (mat[0] === 'g' ? matGroup(nm) !== mat.slice(2) : nm !== mat.slice(2)) return; }
    if (th && Math.abs(s[2] - th) > FIND_TOL_T + 0.05) return;
    let err = 0;
    if (want.length === 1) err = Math.min(...s.map(x => Math.abs(x - want[0])));
    else if (want.length === 2) { err = Infinity; for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) if (x !== y) err = Math.min(err, Math.max(Math.abs(s[x] - want[0]), Math.abs(s[y] - want[1]))); }
    if (err <= FIND_TOL + 0.05) out.push([err, i]);
  });
  return out.sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(x => x[1]);
}
// показать все найденные сразу: модель полупрозрачная, они оранжевые, вид — на все
function showFound(hit) {
  if (NOTE.on) noteSet(false);
  if (selSet.length) clearSel();
  findOff(); if (!hit.length) return;
  if (hideFac && hit.some(i => parts[i].isDoor)) { hideFac = false; setOn('bFac', false); applyVis(); }
  if (hit.some(i => !effVisible(parts[i]))) showAll();
  findPrev = curMode; findHi = hit[0]; findMore = hit.slice(1);
  mode(2); findLook(true);
  const b = new THREE.Box3(); for (const i of hit) b.expandByObject(parts[i].g);
  b.expandByScalar(600); fitBox(b);
}
function wireFind() {
  const box = $('nfind'), q = $('nq'), na = $('na'), nb = $('nb'), nt = $('nt'), nm = $('nm'), res = $('nres'), x = $('nx'); let t = null;
  x.innerHTML = ICON.x; x.title = 'закрити пошук';
  const close = () => { clearTimeout(t); box.classList.remove('show'); for (const e of [q, na, nb, nt, nm]) e.blur(); setOn('bFind', false); };
  const mats = () => {
    if (nm.options.length) return;
    const cnt = {}, grp = {}; parts.forEach((p, i) => { if (p.kind !== 'p' && p.kind !== 'b') return; const s = matName(i); if (s) cnt[s] = (cnt[s] || 0) + 1; });
    for (const s in cnt) { const g = matGroup(s); if (g) (grp[g] = grp[g] || []).push(s); }
    const add = (v, s) => { const o = document.createElement('option'); o.value = v; o.textContent = s; nm.appendChild(o); };
    add('', 'будь-який матеріал');
    for (const g of Object.keys(grp).filter(g => grp[g].length > 1).sort()) add('g:' + g, g + ' — усі (' + grp[g].reduce((s, k) => s + cnt[k], 0) + ')');
    for (const s of Object.keys(cnt).sort((c, d) => c.localeCompare(d, 'uk'))) add('m:' + s, s + ' (' + cnt[s] + ')');
  };
  const bySize = () => na.value.trim() || nb.value.trim() || nt.value.trim() || nm.value;
  $('bFind').onclick = e => {
    e.stopPropagation();
    if (box.classList.contains('show')) { close(); return; }
    closePop(); mats(); placeFind(); box.classList.add('show'); setOn('bFind', true);
    q.value = '';
    if (!bySize()) { res.replaceChildren(); q.focus(); }                     // поиск по размеру остаётся со списком — смотреть найденные по очереди
  };
  x.onclick = close;
  const msg = text => { const m = document.createElement('div'); m.className = 'nmsg'; m.textContent = text; res.appendChild(m); };
  const row = (i, title, sub) => { const r = document.createElement('div'); r.className = 'nrow'; r.innerHTML = '<b></b><span></span>'; r.children[0].textContent = title; r.children[1].textContent = sub; r.onclick = e => { e.stopPropagation(); goPart(i); close(); }; res.appendChild(r); return r; };
  const top = (p, k) => p.v.length ? M.names[p.v[Math.max(0, p.v.length - k)]] : '';
  const run = () => {
    const s = q.value.trim(); res.replaceChildren();
    if (!s) return;
    if (!parts.some(p => p.d)) { msg('у цій вигрузці немає номерів деталей — потрібна нова вигрузка з Базиса'); return; }
    const hit = findByNum(s);
    if (!hit.length) { msg('деталі з номером ' + s + ' немає'); return; }
    if (hit.length === 1) { goPart(hit[0]); close(); return; }
    for (const i of hit.slice(0, 40)) row(i, '№ ' + parts[i].d, (parts[i].n || '(без назви)') + (top(parts[i], 2) ? ' · ' + top(parts[i], 2) : ''));   // изделие под общим «Модель»
    if (hit.length > 40) msg('ще ' + (hit.length - 40) + ' — уточніть номер');
  };
  const runSize = () => {
    res.replaceChildren();
    const raw = [na.value, nb.value].map(s => s.trim()).filter(Boolean), num = s => parseFloat(s.replace(',', '.')), want = raw.map(num), ts = nt.value.trim(), th = ts ? num(ts) : 0;
    if (!raw.length && !ts && !nm.value) { findOff(); return; }
    if (want.some(n => !(n > 0)) || (ts && !(th > 0))) { msg('розмір — число в міліметрах'); return; }
    const hit = findBySize(want, nm.value, th); showFound(hit);
    if (!hit.length) { msg('такої деталі в цій моделі немає (допуск ' + FIND_TOL + ' мм' + (th ? ', товщина ' + FIND_TOL_T + ' мм' : '') + ')'); return; }
    msg('знайдено: ' + hit.length);
    for (const i of hit.slice(0, 60)) {
      const p = parts[i], w = p.v.map(k => M.names[k]).reverse().slice(1, 4).join(' · ');
      const r = row(i, partSizes()[i].map(fmtN).join(' × ') + (p.d ? '  № ' + p.d : ''), (p.n || '(без назви)') + (w ? ' · ' + w : ''));
      const m = document.createElement('span'); m.textContent = matName(i); r.appendChild(m);
    }
    if (hit.length > 60) msg('у списку перші 60, підсвічені всі ' + hit.length + ' — уточніть розмір');
  };
  q.addEventListener('input', () => { clearTimeout(t); na.value = nb.value = nt.value = ''; nm.value = ''; res.replaceChildren(); t = setTimeout(run, 700); });
  for (const e of [na, nb, nt]) e.addEventListener('input', () => { clearTimeout(t); q.value = ''; res.replaceChildren(); t = setTimeout(runSize, 900); });
  nm.addEventListener('change', () => { clearTimeout(t); q.value = ''; runSize(); });
  for (const e of [q, na, nb, nt, nm]) e.addEventListener('keydown', ev => {
    ev.stopPropagation();
    if (ev.key === 'Enter' && e !== nm) { clearTimeout(t); if (e === q) run(); else { runSize(); e.blur(); } } else if (ev.key === 'Escape') close();
  });
}

// ---------------- заметки конструктора (Алексей 30.11) ----------------
// Одна мысль часто записана дважды — у детали и у её сборочной единицы (для печатных листов), слова чуть разные, начало строки
// одно («Досверлить: …»). Показывается ОДНА — у детали; выбрана деталь или сборка — та же самая (Алексей 21.12). Слова сборки, если они
// другие, — второй строкой той же заметки. Строки, которых у деталей внутри нет, остаются заметкой сборки.
// Список: заметка проекта («загальне по замовленню»), заметки сборочных единиц и блоков, заметки деталей. Одинаковый текст
// на одном и том же наборе деталей — один раз (блок-деталь бывает и узлом, и объектом).
function noteBuild() {
  const L = [], seen = new Set();
  const add = (text, idx, title, kind, ref) => {
    const key = text + '|' + idx.join(',');
    if (seen.has(key)) return; seen.add(key);
    L.push({ text, idx, title, kind, ref });
  };
  if (M.mnote) L.push({ text: M.mnote, idx: [], title: 'загальне по замовленню', kind: 'm' });
  const nn = M.nnote || {}, asm = [];
  for (const k in nn) {
    const id = +k, idx = partsUnder(id); if (!idx.length) continue;
    asm.push([nn[k], idx, (M.names[id] || '(без назви)') + (M.ndes && M.ndes[id] ? ' · № ' + M.ndes[id] : ''), 'n', id]);
  }
  parts.forEach((p, i) => { const t = M.objs[i] && M.objs[i].nt; if (t) add(t, [i], (p.n || '(без назви)') + (p.d ? ' · № ' + p.d : ''), 'p', i); });
  const line = t => t.split('\n').map(x => x.trim()).filter(Boolean), norm = x => x.toLowerCase().replace(/ё/g, 'е').replace(/[\s.;,]+/g, ' ').trim();
  const label = x => { const m = /^([^:]{4,40}):/.exec(x); return m ? norm(m[1]) : ''; };
  let glued = 0;
  for (const [text, idx, title, kind, ref] of asm.sort((a, b) => a[1].length - b[1].length)) {   // от мелких сборок к крупным
    const set = new Set(idx), under = L.filter(n => n.idx.length && n.idx.every(i => set.has(i))), rest = [];
    for (const x of line(text)) {
      const same = under.filter(n => line(n.text).some(y => norm(y) === norm(x))), hit = same.length ? same : label(x) ? under.filter(n => line(n.text).some(y => label(y) === label(x))) : [];
      if (!hit.length) { rest.push(x); continue; }
      glued++;
      for (const n of hit) { n.also = n.also || []; if (!n.also.includes(ref)) { n.also.push(ref); n.title += ' · ' + title; } }
      if (!same.length) hit[0].text += '\n' + x;
    }
    if (rest.length) add(rest.join('\n'), idx, title, kind, ref);
  }
  if (glued) console.info('нотатки: рядків збірок, показаних разом з деталлю:', glued);
  L.sort((a, b) => (a.kind === 'm' ? 0 : a.kind === 'n' ? 1 : 2) - (b.kind === 'm' ? 0 : b.kind === 'n' ? 1 : 2));
  NOTE.base = NOTE.list = L;
}
function noteLook(on) {
  NOTE.set.forEach(i => {
    const p = parts[i]; if (!p) return;
    p.noteOn = on;
    for (const x of p.meshes) {
      if (on) { if (!x.userData.noteMat) x.userData.noteMat = x.material; x.material = NOTE_MAT; x.renderOrder = 19; }
      else if (x.userData.noteMat) { x.material = x.userData.noteMat; delete x.userData.noteMat; x.renderOrder = 0; }
    }
  });
}
function noteSet(on) {
  if (on === NOTE.on || (on && drawOn)) return;
  if (on) {
    if (HOD.on) hodSet(false);
    findOff(); if (LED.on) { ledSet(false); setOn('bLed', false); }
    NOTE.prev = curMode; NOTE.on = true; NOTE.cur = -1; NOTE.all = !TOUCH;
    NOTE.set = new Set(); for (const n of NOTE.list) for (const i of n.idx) NOTE.set.add(i);
    noteLook(true); mode(2);
    $('nnote').classList.add('show'); noteRender();
  } else {
    NOTE.on = false; noteLook(false); mode(NOTE.prev); setOn('bZv', false); if (NOTE.src === 'z') ZV_PLAY.pause();
    $('nnote').classList.remove('show'); $('nmarks').replaceChildren();
  }
  need();
}
// перейти к заметке k: её детали видны, выделены, камера подлетает с обстановкой вокруг (как поиск)
function noteGo(k) {
  const n = NOTE.list[k]; if (!n) return;
  NOTE.cur = k;
  if (n.idx.length) {
    if (hideFac && n.idx.some(i => parts[i].isDoor)) { hideFac = false; setOn('bFac', false); applyVis(); }
    if (n.idx.some(i => !effVisible(parts[i]))) showAll();
    NOTE.going = true;
    if (n.kind === 'n') selectNode(n.ref); else selectPart(n.idx[0], -1);
    NOTE.going = false;
    const b = new THREE.Box3(); for (const i of n.idx) b.expandByObject(parts[i].g);
    const sz = b.getSize(V3()); b.expandByScalar(Math.max(250, Math.max(sz.x, sz.y, sz.z) * 0.35));
    fitBox(b);
  }
  noteRender(); if (n.z && n.z.voice) zvPlay(n.z);
}
// касание / щелчок по детали при включённых заметках: её заметка (самая узкая — деталь раньше блока) в панели
function notePick() {
  if (NOTE.going || !selSet.length) return;
  let best = -1, bn = 1e9;
  NOTE.list.forEach((n, k) => {
    if (!n.idx.length) return;
    const hit = selNode !== null ? ((n.kind === 'n' && n.ref === selNode) || (n.also && n.also.includes(selNode))) : n.idx.includes(selSet[0]);
    if (hit && n.idx.length < bn) { best = k; bn = n.idx.length; }
  });
  if (best >= 0 && best !== NOTE.cur) { NOTE.cur = best; noteRender(); const z = NOTE.list[best].z; if (z && z.voice) zvPlay(z); }
}
function noteRender() {
  const L = NOTE.list, k = NOTE.cur, cur = $('nnCur'), all = $('nnAll');
  $('nnK').textContent = k >= 0 ? (k + 1) + ' / ' + L.length : (NOTE.src === 'z' ? 'зауваження: ' : 'нотатки: ') + L.length;
  const row = (n, j) => {
    const r = document.createElement('div'); r.className = 'nnr' + (j === k ? ' on' : '');
    r.innerHTML = '<i></i><div><p></p><span></span></div>';
    r.children[0].textContent = j + 1; r.querySelector('p').textContent = n.text; r.querySelector('span').textContent = n.title;
    r.onclick = e => { e.stopPropagation(); noteGo(j); };
    if (n.z) zvRow(r, n);
    return r;
  };
  cur.replaceChildren(); all.replaceChildren();
  if (k >= 0 && !NOTE.all) cur.appendChild(row(L[k], k));
  else if (k < 0 && !NOTE.all) { const m = document.createElement('div'); m.className = 'nmsg'; m.textContent = NOTE.src === 'z' ? '› — до першого зауваження, ☰ — список' : '▶ — до першої нотатки, ☰ — список'; cur.appendChild(m); }
  if (NOTE.all) L.forEach((n, j) => all.appendChild(row(n, j)));
  setOn('nnList', NOTE.all);
  const curSet = new Set(k >= 0 ? L[k].idx : []);
  NOTE.set.forEach(i => { for (const x of parts[i].meshes) if (x.userData.noteMat) { const c = curSet.has(i); x.material = c ? NOTE_CUR : NOTE_MAT; x.renderOrder = c ? 21 : 19; } });
  notePlace(); noteMarks(); need();
  if (NOTE.all && k >= 0) { const r = all.children[k]; if (r) r.scrollIntoView({ block: 'nearest' }); }
}
// компьютер — вверху слева; телефон — внизу над значками (вверху карточка детали)
function notePlace() {
  const b = $('nnote'), s = safe();
  b.style.left = (10 + s.l) + 'px';
  if (TOUCH) { b.style.right = (10 + s.r) + 'px'; b.style.top = 'auto'; b.style.bottom = (innerHeight - barTop() + 8) + 'px'; }
  else { b.style.top = (12 + s.t) + 'px'; b.style.bottom = 'auto'; }
}
// номера заметок на модели — кружок в середине её деталей; касание — к этой заметке
function noteMarks() {
  const box = $('nmarks'); if (!NOTE.on) { box.replaceChildren(); return; }
  if (box.children.length !== NOTE.list.length) {
    box.replaceChildren();
    NOTE.list.forEach((n, j) => {
      const m = document.createElement('button'); m.className = 'nmk'; m.textContent = j + 1; m.title = n.text;
      m.addEventListener('pointerdown', e => e.stopPropagation());
      m.onclick = e => { e.stopPropagation(); noteGo(j); };
      box.appendChild(m);
    });
  }
  const b = new THREE.Box3(), c = V3();
  NOTE.list.forEach((n, j) => {
    const m = box.children[j];
    if (!n.idx.length || !n.idx.some(i => effVisible(parts[i]))) { m.style.display = 'none'; return; }
    b.makeEmpty(); for (const i of n.idx) b.expandByObject(parts[i].g);
    b.getCenter(c).project(cam);
    if (c.z > 1 || c.z < -1) { m.style.display = 'none'; return; }
    m.style.display = ''; m.classList.toggle('on', j === NOTE.cur);
    m.style.left = ((c.x + 1) / 2 * innerWidth) + 'px'; m.style.top = ((1 - c.y) / 2 * innerHeight) + 'px';
  });
}
function wireNotes() {
  noteBuild();
  $('nnPrev').innerHTML = ICON.prev; $('nnNext').innerHTML = ICON.next; $('nnList').innerHTML = ICON.list; $('nnX').innerHTML = ICON.x;
  $('nnPrev').title = 'попередня'; $('nnNext').title = 'наступна'; $('nnList').title = 'список усіх'; $('nnX').title = 'сховати нотатки';
  const N = () => NOTE.list.length;
  $('nnPrev').onclick = e => { e.stopPropagation(); noteGo(NOTE.cur <= 0 ? N() - 1 : NOTE.cur - 1); };
  $('nnNext').onclick = e => { e.stopPropagation(); noteGo(NOTE.cur < 0 || NOTE.cur >= N() - 1 ? 0 : NOTE.cur + 1); };
  $('nnList').onclick = e => { e.stopPropagation(); NOTE.all = !NOTE.all; noteRender(); };
  $('nnX').onclick = e => { e.stopPropagation(); noteSet(false); };
  $('nnote').addEventListener('pointerdown', e => e.stopPropagation());
  addEventListener('resize', () => { if (NOTE.on) notePlace(); });
}

// >>> замечания.js
// ---------------- зауваження до деталей (Алексей 17.12, план_замечания.md) ----------------
// Исходник — тема 50, замечания.js; сюда вшивает вшить_замечания.js, править там. Любой, кто открыл ссылку, говорит или пишет
// замечание к детали / блоку; видит только свои, конструктор (открыл ссылку с ключом) — все. Замечание сразу ложится в память
// телефона и уходит приёмщику в Google; не ушло — лежит «не надіслано» и пробует снова. Привязка — страница + дата выгрузки:
// новая выгрузка = чистый лист. Работает на всех страницах Алексея (a31, bro, …), у коллег — нет (решение 17.12).
// «<» сразу перед «/» в регулярках не писать — файл-страница ломается (27.10).
const ZV_URL = 'https://script.google.com/macros/s/AKfycbwgGpy-8boVZXcftoEszkI03No616tyBcQ2Och3VCWlt8jGHn_2sRA7V0X8kol1T-VOAg/exec';
const ZV_MAX = 180;                                           // с, дольше запись сама останавливается
const ZV = { page: '', ver: '', dev: '', key: '', srv: [], own: [], wav: new Map(), busy: false, rec: null, draft: null, at: null, mem: false, err: '' };
const ZV_PLAY = new Audio();                                  // один на всё: айфон разрешает звук тому, что уже играло по касанию
const zvLs = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (e) { /* память браузера закрыта */ } return v === undefined ? '' : v; };
const zvHex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const zvSec = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// ---- память телефона: неотправленное переживает закрытие страницы ----
function zvDb(mode, fn) {
  return new Promise((ok, no) => {
    const o = indexedDB.open('zv', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('q', { keyPath: 'id' });
    o.onerror = () => no(o.error);
    o.onsuccess = () => {
      const t = o.result.transaction('q', mode), r = fn(t.objectStore('q'));
      t.oncomplete = () => { o.result.close(); ok(r && r.result); }; t.onerror = t.onabort = () => { o.result.close(); no(t.error); };
    };
  });
}
const zvKeep = z => zvDb('readwrite', s => s.put(z)).catch(e => { ZV.mem = true; console.warn('зауваження не збереглося в телефоні:', e && e.message); });
const zvDrop = id => zvDb('readwrite', s => s.delete(id)).catch(e => console.warn('зауваження не прибралося з телефону:', e && e.message));

async function zvAsk(q) {
  const r = await fetch(ZV_URL, { method: 'POST', body: JSON.stringify(q) });   // без заголовков — иначе браузер шлёт предварительный запрос, Google на него не отвечает
  const s = await r.text(); let j; try { j = JSON.parse(s); } catch (e) { throw new Error('сервер відповів не те (' + r.status + ')'); }
  return j;
}

function zvStart() {
  let m = /^\/([A-Za-z0-9_.\-]+)\/([A-Za-z0-9_.\-]+)\//.exec(location.pathname);
  if (location.hostname !== 'olahrop2-rgb.github.io') m = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? /[?&]zvp=(temp)\/([A-Za-z0-9_.\-]+)/.exec(location.search) : null;   // проба на своём компьютере
  const ver = String(M.date || '').replace(/\D/g, '');
  if (!m || !ver || !window.indexedDB || !window.crypto) return;
  ZV.page = m[1] + '/' + m[2]; ZV.ver = ver;
  const k = /[?&]zk=([0-9a-f]{48})/.exec(location.search);
  if (k) {                                                    // ссылка конструктора: ключ запомнить, из адреса убрать — чтобы не ушёл дальше вместе со ссылкой
    zvLs('zvKey', k[1]);
    const s = location.search.replace(/([?&])zk=[0-9a-f]{48}&?/, '$1').replace(/[?&]$/, '');
    history.replaceState(null, '', location.pathname + s + location.hash);
  }
  ZV.key = zvLs('zvKey'); ZV.dev = zvLs('zvDev');
  $('bZv').onclick = () => zvShow(!(NOTE.on && NOTE.src === 'z'));
  wireZv();
  zvDb('readonly', s => s.getAll()).then(a => { ZV.own = (a || []).filter(z => z.p === ZV.page && z.v === ZV.ver); zvFresh(); zvPush(); },
    e => { ZV.mem = true; console.warn('память браузера для зауважень закрыта:', e && e.message); }).then(() => zvLoad(true));
  addEventListener('online', zvPush); setInterval(zvPush, 60000);
}
// свежие с приёмщика; у посторонних без своих замечаний — не спрашивать
async function zvLoad(first) {
  if (!ZV.key && !ZV.dev) return;
  try {
    let r = await zvAsk({ a: 'list', p: ZV.page, v: ZV.ver, dev: ZV.dev, k: ZV.key });
    if (r.err === 'key') { zvLs('zvKey', ''); ZV.key = ''; toast('ключ конструктора не підійшов — відкрийте свіже посилання від бота'); r = await zvAsk({ a: 'list', p: ZV.page, v: ZV.ver, dev: ZV.dev }); }
    if (!r.ok) throw new Error(r.text);
    ZV.srv = r.items; ZV.err = '';
    const got = new Set(r.items.map(z => z.id)); for (const z of ZV.own.filter(q => got.has(q.id))) { ZV.own.splice(ZV.own.indexOf(z), 1); zvDrop(z.id); }
    zvFresh();
    if (first && ZV.key && r.items.length && !NOTE.on && !drawOn) { zvShow(true); toast('зауважень: ' + r.items.length); }
  } catch (e) {
    ZV.err = e.message; console.warn('зауваження не завантажились:', e.message);
    if (ZV.key) toast('зауваження не завантажились: немає зв’язку. Оновіть сторінку');
  }
}
// отправка по одному; сеть пропала — остаётся в очереди
async function zvPush() {
  if (ZV.busy) return; ZV.busy = true;
  try {
    for (const z of ZV.own.slice()) {
      if (z.bad || !ZV.own.includes(z)) continue;
      try {
        const r = await zvAsk({ a: 'add', id: z.id, p: z.p, v: z.v, dev: ZV.dev, who: z.who, obj: z.obj, name: z.name, text: z.text, audio: z.audio, mime: z.mime, sec: z.sec });
        if (!ZV.own.includes(z)) { if (r.ok) zvAsk({ a: 'del', id: z.id, dev: ZV.dev }).catch(() => toast('зауваження не знялося — спробуйте ще раз')); continue; }   // сняли, пока уходило
        if (r.ok) {
          ZV.own.splice(ZV.own.indexOf(z), 1); zvDrop(z.id);
          if (z.audio) ZV.wav.set(z.id, zvUrl(z.audio, z.mime));
          ZV.srv.push({ id: z.id, obj: z.obj, name: z.name, who: z.who, text: z.text, sec: z.sec, voice: !!z.audio, mine: true, ts: Date.now() });
          toast('зауваження надіслано конструктору');
        } else if (r.err === 'busy' || r.err === 'crash' || r.err === 'not-ready') { z.fail = r.text; break; }   // временное — попробуем ещё
        else { z.bad = r.text; toast('не прийнято: ' + r.text); zvKeep(z); }
      } catch (e) { z.fail = e.message; break; }
      zvFresh();
    }
  } finally { ZV.busy = false; zvFresh(); }
}
function zvUrl(b64, mime) { const s = atob(b64), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return URL.createObjectURL(new Blob([b], { type: mime.split(';')[0] })); }

// ---- показ: то же окно и та же подсветка, что у нотаток конструктора ----
function zvIdx(obj) { const n = +obj.slice(2); return obj[0] === 'n' ? (M.names[n] !== undefined ? partsUnder(n) : []) : (parts[n] ? [n] : []); }
function zvList() {
  return ZV.srv.concat(ZV.own.map(z => Object.assign({}, z, { voice: !!z.audio, mine: true, wait: true }))).map(z => ({
    text: z.text || 'голосове ' + zvSec(z.sec || 0), idx: zvIdx(z.obj), title: z.name + (z.who ? ' · ' + z.who : ''), kind: z.obj[0], ref: +z.obj.slice(2), z }));
}
function zvFresh() {
  const n = ZV.srv.length + ZV.own.length, b = $('bZv');
  b.style.display = n ? '' : 'none'; b.dataset.n = n; b.classList.toggle('wait', ZV.own.length > 0);
  if (NOTE.on && NOTE.src === 'z') {
    const id = NOTE.cur >= 0 && NOTE.list[NOTE.cur] ? NOTE.list[NOTE.cur].z.id : '';
    if (!n) { noteSet(false); return; }
    noteLook(false); NOTE.list = zvList(); NOTE.cur = NOTE.list.findIndex(x => x.z.id === id);
    NOTE.set = new Set(); for (const x of NOTE.list) for (const i of x.idx) NOTE.set.add(i);
    noteLook(true); mode(2); $('nmarks').replaceChildren(); noteRender();
  }
  if (ZV.at) zvMine();
}
function zvShow(on) {
  if (NOTE.on) noteSet(false);
  if (on) { NOTE.src = 'z'; NOTE.list = zvList(); noteSet(true); for (const x of NOTE.list) if (x.z.voice) zvSound(x.z).catch(() => {}); }   // голоса — заранее, чтобы касание сразу играло
  setOn('bZv', NOTE.on && NOTE.src === 'z');
}
async function zvSound(z) {
  if (ZV.wav.has(z.id)) return ZV.wav.get(z.id);
  if (z.audio) { ZV.wav.set(z.id, zvUrl(z.audio, z.mime)); return ZV.wav.get(z.id); }
  const p = zvAsk({ a: 'audio', id: z.id, dev: ZV.dev, k: ZV.key }).then(r => { if (!r.ok) throw new Error(r.text); const u = zvUrl(r.audio, r.mime); ZV.wav.set(z.id, u); return u; });
  ZV.wav.set(z.id, p); p.catch(() => ZV.wav.delete(z.id));
  return p;
}
function zvPlay(z) {
  if (ZV.now === z.id && !ZV_PLAY.paused) { ZV_PLAY.pause(); return; }
  const go = u => { ZV_PLAY.src = u; ZV.now = z.id; ZV_PLAY.play().catch(e => {
    if (e.name === 'NotAllowedError') toast('натисніть ▶, щоб прослухати'); else if (e.name !== 'AbortError') toast('цей телефон не відтворює запис — відкрийте на комп’ютері'); }); };
  const u = ZV.wav.get(z.id);
  if (typeof u === 'string') { go(u); return; }
  toast('завантажую голос…');
  zvSound(z).then(go, e => toast('голос не завантажився: ' + e.message));
}
// строка замечания в окне: голос и «зняти»
function zvRow(r, n) {
  const z = n.z, box = document.createElement('div'); box.className = 'zvb';
  if (z.voice) { const b = document.createElement('button'); b.className = 'zvp'; b.dataset.id = z.id; b.textContent = (ZV.now === z.id && !ZV_PLAY.paused ? '❚❚ ' : '▶ ') + zvSec(z.sec || 0); b.onclick = e => { e.stopPropagation(); zvPlay(z); }; box.appendChild(b); }
  if (z.wait) { const s = document.createElement('em'); s.textContent = z.bad ? 'не прийнято: ' + z.bad : 'ще не надіслано'; box.appendChild(s); }
  if (z.mine || ZV.key) { const b = document.createElement('button'); b.textContent = 'зняти'; b.onclick = e => { e.stopPropagation(); zvDel(z); }; box.appendChild(b); }
  r.lastChild.appendChild(box);
}
async function zvDel(z) {
  if (!confirm('Зняти це зауваження?')) return;
  if (ZV_PLAY && ZV.now === z.id) ZV_PLAY.pause();
  const q = ZV.own.find(x => x.id === z.id);
  if (q) { ZV.own.splice(ZV.own.indexOf(q), 1); zvDrop(q.id); zvFresh(); return; }
  try { const r = await zvAsk({ a: 'del', id: z.id, dev: ZV.dev, k: ZV.key }); if (!r.ok) throw new Error(r.text); ZV.srv = ZV.srv.filter(x => x.id !== z.id); zvFresh(); toast('зауваження знято'); }
  catch (e) { toast('не знялося: ' + e.message); }
}

// ---- окно «нове зауваження» ----
function zvOpen(obj, name) {
  if (NOTE.on) { noteSet(false); setOn('bZv', false); }
  ZV.at = { obj, name }; ZV.draft = null;
  $('zvT').textContent = name; $('zvTxt').value = ''; $('zvWho').value = zvLs('zvWho');
  $('zv').classList.add('show'); zvRec(); zvMine();
}
function zvClose(force) {
  if (!force && (ZV.rec || ZV.draft || $('zvTxt').value.trim()) && !confirm('Зауваження не збережено. Закрити без нього?')) return;
  if (ZV.rec) { ZV.rec.drop = true; ZV.rec.mr.stop(); }
  if (ZV.draft) URL.revokeObjectURL(ZV.draft.url);
  ZV_PLAY.pause(); ZV.draft = null; ZV.at = null; $('zv').classList.remove('show');
}
function zvMine() {                                           // уже сказанное про эту деталь
  const L = zvList().filter(n => n.z.obj === ZV.at.obj), box = $('zvOld'); box.replaceChildren();
  for (const n of L) { const r = document.createElement('div'); r.className = 'nnr'; r.innerHTML = '<div><p></p></div>'; r.querySelector('p').textContent = n.text; zvRow(r, n); box.appendChild(r); }
}
function zvRec() {                                            // вид окна по состоянию записи
  const r = ZV.rec, d = ZV.draft;
  $('zvMic').textContent = r ? '■ стоп · ' + zvSec((performance.now() - r.t0) / 1000) : d ? '🎤 записати заново' : '🎤 записати голос';
  $('zvMic').classList.toggle('on', !!r); $('zvEar').style.display = d && !r ? '' : 'none';
  if (d) $('zvEar').textContent = '▶ ' + zvSec(d.sec);
  $('zvOk').disabled = !!r;
}
async function zvMic() {
  if (ZV.rec) { ZV.rec.mr.stop(); return; }
  if (ZV.wake) return;
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast('цей браузер не вміє записувати голос — напишіть текстом'); return; }
  ZV_PLAY.pause(); ZV.wake = true; let st;
  try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { toast(e.name === 'NotAllowedError' ? 'мікрофон заборонено — дозвольте його в налаштуваннях браузера або напишіть текстом' : 'мікрофон не відкрився: ' + e.message); return; }
  finally { ZV.wake = false; }
  if (!ZV.at) { st.getTracks().forEach(t => t.stop()); return; }
  // mp4 первым: его проигрывают и айфон, и Андроид; webm старый айфон не играет
  const mime = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)) || '';
  const mr = new MediaRecorder(st, Object.assign({ audioBitsPerSecond: 48000 }, mime ? { mimeType: mime } : {})), bits = [], rec = { mr, t0: performance.now() };
  ZV.rec = rec; if (ZV.draft) URL.revokeObjectURL(ZV.draft.url); ZV.draft = null;
  mr.ondataavailable = e => { if (e.data && e.data.size) bits.push(e.data); };
  mr.onerror = e => toast('запис перервався: ' + (e.error && e.error.message || ''));
  mr.onstop = () => {
    clearInterval(rec.tick); st.getTracks().forEach(t => t.stop()); ZV.rec = null;
    if (rec.drop) return;
    const blob = new Blob(bits, { type: mr.mimeType || mime }), sec = (performance.now() - rec.t0) / 1000;
    if (!blob.size) toast('порожній запис — спробуйте ще раз'); else ZV.draft = { blob, mime: blob.type, sec: Math.max(1, Math.round(sec)), url: URL.createObjectURL(blob) };
    zvRec();
  };
  rec.tick = setInterval(() => { zvRec(); if (performance.now() - rec.t0 > ZV_MAX * 1000 && mr.state === 'recording') { toast('запис зупинено: довше трьох хвилин не можна, решту — окремим зауваженням'); mr.stop(); } }, 250);
  mr.start(1000); zvRec();
}
async function zvSave() {
  const who = $('zvWho').value.trim(), text = $('zvTxt').value.trim(), d = ZV.draft, at = ZV.at;
  if (!d && !text) { toast('скажіть або напишіть зауваження'); return; }
  if (!who) { toast('напишіть, хто ви, — конструктор має знати, від кого'); $('zvWho').focus(); return; }
  if (ZV.saving) return; ZV.saving = true;
  try {
    let audio = '';
    if (d) audio = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1]); f.onerror = () => no(f.error); f.readAsDataURL(d.blob); });
    zvLs('zvWho', who); if (!ZV.dev) { ZV.dev = zvHex(16); zvLs('zvDev', ZV.dev); }
    const z = { id: 'n' + zvHex(16), p: ZV.page, v: ZV.ver, obj: at.obj, name: at.name, who, text, audio, mime: d ? d.mime : '', sec: d ? d.sec : 0 };
    ZV.own.push(z); await zvKeep(z);
    zvClose(true); zvFresh();
    toast(ZV.mem ? 'надсилаю… не закривайте сторінку' : 'збережено, надсилаю конструктору…');
    zvPush();
  } catch (e) { toast('не збереглося: ' + e.message); } finally { ZV.saving = false; }
}
function wireZv() {
  $('zvX').innerHTML = ICON.x; $('zvX').onclick = () => zvClose(false); $('zvMic').onclick = zvMic; $('zvOk').onclick = zvSave;
  $('zvEar').onclick = () => { if (!ZV_PLAY.paused) { ZV_PLAY.pause(); return; } ZV.now = ''; ZV_PLAY.src = ZV.draft.url; ZV_PLAY.play().catch(e => toast('не відтворюється: ' + e.message)); };
  for (const t of ['pointerdown', 'keydown', 'keyup', 'wheel']) $('zv').addEventListener(t, e => e.stopPropagation());
  for (const t of ['play', 'pause', 'ended']) ZV_PLAY.addEventListener(t, () => document.querySelectorAll('.zvp').forEach(b => { b.textContent = (b.dataset.id === ZV.now && !ZV_PLAY.paused && !ZV_PLAY.ended ? '❚❚ ' : '▶ ') + b.textContent.slice(b.textContent.indexOf(' ') + 1); }));
  // свернули браузер посреди записи — телефон глушит микрофон: записанное сохраняем как есть
  document.addEventListener('visibilitychange', () => { if (document.hidden && ZV.rec && ZV.rec.mr.state === 'recording') { toast('запис зупинено: сторінку згорнуто'); ZV.rec.mr.stop(); } });
}
// кнопка в карточке: деталь или блок, не набор
function zvCardBtn(d) {
  if (!ZV.page || drawOn || selMany.length || selOne.length || !selSet.length) return;
  const obj = selNode === null ? 'p:' + selSet[0] : 'n:' + selNode, p = selNode === null ? parts[selSet[0]] : null, des = p ? p.d : M.ndes && M.ndes[selNode];
  const name = ((p ? p.n : M.names[selNode]) || '(без назви)') + (des ? ' · № ' + des : '');
  const b = document.createElement('button'); b.className = 'zvc'; b.innerHTML = ICON.zv + '<span>зауваження</span>';
  b.onclick = e => { e.stopPropagation(); zvOpen(obj, name); };
  d.querySelector('.cbtn').prepend(b);
}
window.__zv = { ZV, NOTE, list: zvList, push: zvPush, load: zvLoad };
// <<< замечания.js

// ---------------- перевірка відкривання ----------------
// Алексей 10.12 (кухня 030_2): дверь с сушкой на 155° упиралась в приоткрытую посудомойку соседнего ряда — не нашли ни он,
// ни разбор. Частные случаи не угадать, поэтому одно общее правило: всё, что движется (двери, откидные, подъёмники, ящики),
// проходит свой ход (1) против неподвижного — ручка духовки, соседний фасад, корпус, техника; (2) против каждого другого
// движущегося во всех его положениях. Детали — коробки по своим осям (дверь под углом — повёрнутая коробка, а не коробка
// вокруг неё), неподвижная фурнитура и техника — по своим треугольникам. Что касается уже в закрытом виде (петля на
// боковине, ручка в фасаде), не считается — счёт таких пар пишется в шапку, молча ничего не выкидывается.
// Красное — мешает, даже когда сосед лишь приоткрыт (до 15° / 60 мм) или упирается в неподвижное; жёлтое — мешают,
// только когда оба открыты широко (тесный угол — норма малого пространства, Алексей).
const HOD = { on: false, ran: false, list: [], cur: -1, all: true, prev: 1, units: [], stat: null };
const HOD_N = 36, HOD_TOL = 1, HOD_AJAR_DEG = 15, HOD_AJAR_MM = 60;
const HOD_A = new THREE.MeshBasicMaterial({ color: 0xd61f1f, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, opacity: 0.9 });
const HOD_B = new THREE.MeshBasicMaterial({ color: 0xff8a00, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, opacity: 0.9 });
// стена, до которой достаёт дверь: полупрозрачная, чтобы за ней и перед ней было видно мебель
const HOD_W = new THREE.MeshBasicMaterial({ color: 0xff8a00, side: THREE.DoubleSide, depthWrite: false, transparent: true, opacity: 0.4 });
const HOD_WALL = { wall: 'стіну', tile: 'плитку', glass: 'скло' };
// коробка детали в её собственных осях: панель — по своим точкам (они уже в осях модели), фурнитура — в осях формы + её матрица
function hodSolid(i) {
  const p = parts[i], B = new THREE.Matrix4(), bx = new THREE.Box3();
  if (!p.meshes.length) return null;
  const inst = p.isF || p.isB ? p.meshes[0].parent : null;
  if (inst && inst !== p.g) B.copy(inst.matrix);
  for (const me of p.meshes) { const g = me.geometry; if (!g.boundingBox) g.computeBoundingBox(); bx.union(g.boundingBox); }
  if (bx.isEmpty()) return null;
  return { i, B, min: bx.min.clone(), max: bx.max.clone(), tris: null };
}
// треугольники неподвижной фурнитуры / техники — в осях модели (ручка духовки торчит из её коробки, коробкой не обойтись)
function hodTris(s) {
  const p = parts[s.i], out = [], v = V3();
  for (const me of p.meshes) {
    const g = me.geometry, pos = g.attributes.position, idx = g.index;
    const n = idx ? idx.count : pos.count;
    for (let k = 0; k < n; k++) { v.fromBufferAttribute(pos, idx ? idx.getX(k) : k).applyMatrix4(s.B); out.push(v.x, v.y, v.z); }
  }
  return new Float32Array(out);
}
// коробка в положении P: центр, три оси, полуразмеры (минус допуск)
function hodObb(s, P) {
  const M4 = new THREE.Matrix4().multiplyMatrices(P, s.B), e = M4.elements;
  const hc = s.min.clone().add(s.max).multiplyScalar(0.5), hs = s.max.clone().sub(s.min).multiplyScalar(0.5);
  const c = hc.clone().applyMatrix4(M4), u = [], h = [hs.x, hs.y, hs.z];
  for (let k = 0; k < 3; k++) {
    const a = new THREE.Vector3(e[k * 4], e[k * 4 + 1], e[k * 4 + 2]), L = a.length() || 1;
    u.push(a.multiplyScalar(1 / L)); h[k] = Math.max(0.05, h[k] * L - HOD_TOL);
  }
  const ext = [0, 1, 2].map(j => Math.abs(u[0].getComponent(j)) * h[0] + Math.abs(u[1].getComponent(j)) * h[1] + Math.abs(u[2].getComponent(j)) * h[2]);
  const box = new THREE.Box3(new THREE.Vector3(c.x - ext[0], c.y - ext[1], c.z - ext[2]), new THREE.Vector3(c.x + ext[0], c.y + ext[1], c.z + ext[2]));
  return { c, u, h, box };
}
// две коробки — разделяющие оси (15 штук)
function hodObbHit(A, B) {
  if (!A.box.intersectsBox(B.box)) return false;
  const R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], AR = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], E = 1e-6;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { R[i][j] = A.u[i].dot(B.u[j]); AR[i][j] = Math.abs(R[i][j]) + E; }
  const d = B.c.clone().sub(A.c), t = [d.dot(A.u[0]), d.dot(A.u[1]), d.dot(A.u[2])], a = A.h, b = B.h;
  for (let i = 0; i < 3; i++) if (Math.abs(t[i]) > a[i] + b[0] * AR[i][0] + b[1] * AR[i][1] + b[2] * AR[i][2]) return false;
  for (let j = 0; j < 3; j++) if (Math.abs(t[0] * R[0][j] + t[1] * R[1][j] + t[2] * R[2][j]) > a[0] * AR[0][j] + a[1] * AR[1][j] + a[2] * AR[2][j] + b[j]) return false;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const i1 = (i + 1) % 3, i2 = (i + 2) % 3, j1 = (j + 1) % 3, j2 = (j + 2) % 3;
    const ra = a[i1] * AR[i2][j] + a[i2] * AR[i1][j], rb = b[j1] * AR[i][j2] + b[j2] * AR[i][j1];
    if (Math.abs(t[i2] * R[i1][j] - t[i1] * R[i2][j]) > ra + rb) return false;
  }
  return true;
}
// коробка против треугольников: каждый треугольник — в оси коробки, дальше проверка «коробка — треугольник» по 13 осям
function hodTriHit(A, tris, tb) {
  if (!A.box.intersectsBox(tb)) return false;
  const h = A.h, P = [V3(), V3(), V3()], e = [V3(), V3(), V3()], w = V3(), ax = V3(), n = V3();
  const bx = A.box;
  for (let k = 0; k < tris.length; k += 9) {
    const x0 = tris[k], y0 = tris[k + 1], z0 = tris[k + 2], x1 = tris[k + 3], y1 = tris[k + 4], z1 = tris[k + 5], x2 = tris[k + 6], y2 = tris[k + 7], z2 = tris[k + 8];
    if (Math.max(x0, x1, x2) < bx.min.x || Math.min(x0, x1, x2) > bx.max.x || Math.max(y0, y1, y2) < bx.min.y || Math.min(y0, y1, y2) > bx.max.y ||
        Math.max(z0, z1, z2) < bx.min.z || Math.min(z0, z1, z2) > bx.max.z) continue;
    for (let q = 0; q < 3; q++) {
      w.set(tris[k + q * 3] - A.c.x, tris[k + q * 3 + 1] - A.c.y, tris[k + q * 3 + 2] - A.c.z);
      P[q].set(w.dot(A.u[0]), w.dot(A.u[1]), w.dot(A.u[2]));
    }
    e[0].subVectors(P[1], P[0]); e[1].subVectors(P[2], P[1]); e[2].subVectors(P[0], P[2]);
    let sep = false;
    for (let j = 0; j < 3 && !sep; j++) {                   // оси коробки
      const a0 = P[0].getComponent(j), a1 = P[1].getComponent(j), a2 = P[2].getComponent(j);
      if (Math.min(a0, a1, a2) > h[j] || Math.max(a0, a1, a2) < -h[j]) sep = true;
    }
    if (sep) continue;
    n.crossVectors(e[0], e[1]);                              // нормаль треугольника
    { const r = h[0] * Math.abs(n.x) + h[1] * Math.abs(n.y) + h[2] * Math.abs(n.z), s = n.dot(P[0]); if (Math.abs(s) > r) continue; }
    for (let i = 0; i < 3 && !sep; i++) for (let j = 0; j < 3 && !sep; j++) {   // оси коробки × рёбра
      ax.set(0, 0, 0); ax.setComponent(i, 1); ax.cross(e[j]);
      if (ax.lengthSq() < 1e-12) continue;
      const p0 = ax.dot(P[0]), p1 = ax.dot(P[1]), p2 = ax.dot(P[2]);
      const r = h[0] * Math.abs(ax.x) + h[1] * Math.abs(ax.y) + h[2] * Math.abs(ax.z);
      if (Math.min(p0, p1, p2) > r || Math.max(p0, p1, p2) < -r) sep = true;
    }
    if (!sep) return true;
  }
  return false;
}
// подвижная панель с вырезом — несколько коробок по её форме (061_8: задняя стенка ящика срезана уступом под стойку, а целая
// коробка «цепляла»). Без выреза (лицо занимает почти всю коробку) или форма не читается — остаётся одной коробкой
function hodSplit(s) {
  if (parts[s.i].kind !== 'p' || !s.B.equals(new THREE.Matrix4())) return [s];
  const lo = s.min.toArray(), hi = s.max.toArray(), d = lo.map((x, k) => hi[k] - x), n = d.indexOf(Math.min(...d)), [a, b] = [0, 1, 2].filter(k => k !== n);
  const T = hodTris(s); let face = null, area = 0;
  let nMax = -1e9; for (let k = n; k < T.length; k += 3) nMax = Math.max(nMax, T[k]);
  face = [];
  for (let k = 0; k < T.length; k += 9) {
    if (Math.abs(T[k + n] - nMax) > 0.5 || Math.abs(T[k + 3 + n] - nMax) > 0.5 || Math.abs(T[k + 6 + n] - nMax) > 0.5) continue;
    const t = [T[k + a], T[k + b], T[k + 3 + a], T[k + 3 + b], T[k + 6 + a], T[k + 6 + b]];
    area += Math.abs((t[2] - t[0]) * (t[5] - t[1]) - (t[4] - t[0]) * (t[3] - t[1])) / 2; face.push(t);
  }
  const full = d[a] * d[b]; if (!face.length || area < 0.1 * full || area > 0.97 * full) return [s];
  const cuts = (ax, off) => {                                   // границы клеток — по вершинам контура; их очень много (дуга) — ровной сеткой
    const c = [...new Set(face.flatMap(t => [t[off], t[off + 2], t[off + 4]]).map(x => Math.round(x * 2) / 2))].filter(x => x > lo[ax] + 2 && x < hi[ax] - 2).sort((x, y) => x - y);
    const r = [lo[ax]]; for (const x of c) if (x - r[r.length - 1] > 2) r.push(x); r.push(hi[ax]);
    return r.length <= 40 ? r : Array.from({ length: 41 }, (_, k) => lo[ax] + d[ax] * k / 40);
  };
  const A = cuts(a, 0), B = cuts(b, 1);
  const inside = (x, y) => face.some(t => { const f = (i, j) => (t[j] - t[i]) * (y - t[i + 1]) - (t[j + 1] - t[i + 1]) * (x - t[i]), p = f(0, 2), q = f(2, 4), r = f(4, 0); return (p >= 0 && q >= 0 && r >= 0) || (p <= 0 && q <= 0 && r <= 0); });
  const out = []; let open = new Map();
  for (let j = 0; j + 1 < B.length; j++) {
    const runs = []; let st = -1;
    for (let i = 0; i + 1 < A.length; i++) { const on = inside((A[i] + A[i + 1]) / 2, (B[j] + B[j + 1]) / 2); if (on && st < 0) st = i; if (st >= 0 && (!on || i + 2 === A.length)) { runs.push([st, on ? i + 1 : i]); st = -1; } }
    const next = new Map();
    for (const [p, q] of runs) { const key = p + '_' + q, o = open.get(key); if (o) { o.b1 = B[j + 1]; next.set(key, o); } else { const c = { a0: A[p], a1: A[q], b0: B[j], b1: B[j + 1] }; out.push(c); next.set(key, c); } }
    open = next;
  }
  if (!out.length) return [s];
  return out.map(c => { const r = { i: s.i, B: s.B, min: s.min.clone(), max: s.max.clone(), tris: null };
    r.min.setComponent(a, c.a0); r.max.setComponent(a, c.a1); r.min.setComponent(b, c.b0); r.max.setComponent(b, c.b1); return r; });
}
// неподвижная панель — сперва коробкой (быстро), попал — по настоящей форме: ящик проходит под вырезом стойки (061_8, Т-образная)
function hodHit(A, f) {
  if (f.tris) return hodTriHit(A, f.tris, f.tbox);
  if (!hodObbHit(A, f.obb)) return false;
  if (!f.ptris) { f.ptris = hodTris(f); f.pbox = new THREE.Box3(); const v = V3(); for (let k = 0; k < f.ptris.length; k += 3) f.pbox.expandByPoint(v.set(f.ptris[k], f.ptris[k + 1], f.ptris[k + 2])); }
  return hodTriHit(A, f.ptris, f.pbox);
}
// подвижные «системы» — как по щелчку: фасад с петлями, ящик с направляющими (scopeIds); пересекающиеся — одна
function hodUnits() {
  const groups = [];
  for (const pr of moving) {
    const ids = scopeIds(pr.i);
    const hit = groups.filter(g => [...ids].some(id => g.has(id)));
    const g = new Set(ids); for (const o of hit) { for (const id of o) g.add(id); groups.splice(groups.indexOf(o), 1); }
    groups.push(g);
  }
  return groups.map(ids => {
    const mem = moving.filter(pr => pr.chainA.some(id => ids.has(id)));
    return { ids, mem: mem.map(pr => pr.i) };
  });
}
// положение члена системы, когда система открыта на долю t (остальное закрыто)
function hodPose(U, i, t) { return poseOf(parts[i], id => U.ids.has(id) ? t : 0); }
const HOD_TECH = /^(анимац|эластичн|блок\s*\d|s\.|k\.|p\.|b\.|m\.)/i;
function hodModule(i, skip) {
  const p = parts[i];
  for (const id of p.v || []) {
    if (skip && skip.has(id)) continue;
    const nm = String(M.names[id] || '').trim();
    if (!nm || HOD_TECH.test(nm) || /петл|направля|ограничит|фасад|^[\d\s]+$/i.test(nm)) continue;
    if (M.ntype && M.ntype[id] === 'layer') break;
    return nm;
  }
  return '';
}
// имя для человека: что это (двері / шухляда…) и в каком шкафу; служебные приставки Базиса (m. s. k. b.) — прочь;
// в шкафу с техникой — её имя (у посудомойки шкаф зовётся «НМ.ПМ.600», а фасад — просто «фасад»)
const hodClean = s => String(s || '').replace(/^\s*[msbkp]\.\s*/i, '').replace(/\s+/g, ' ').trim()
  .split(' ').filter((w, k, a) => a.indexOf(w) === k).join(' ');            // «SMV8ZCX07E SMV8ZCX07E» — одно слово дважды
const hodV = (U, one, many) => U.word === 'двері' ? many : one;              // двері — множина
function hodLabel(U) {
  if (U.label) return U.label;
  const cab = hodClean(U.ownName);
  let tech = '', tv = 0;
  for (const i of U.own) {
    const p = parts[i]; if (!p.isF || p.chainA.length) continue;
    const s = hodSolid(i); if (!s) continue;
    const d = s.max.clone().sub(s.min), v = d.x * d.y * d.z;
    if (v > tv && [d.x, d.y, d.z].filter(x => x > 300).length >= 2) { tv = v; tech = hodClean(p.n).replace(/^\[[^\]]*\]\s*/, ''); }
  }
  if (tech.length > 42) tech = tech.slice(0, 40) + '…';
  let what = U.word;
  if (U.word === 'шухляда') {
    const v = parts[U.main].v || [];
    for (const id of v) { const nm = hodClean(M.names[id]); if (!nm || (M.ntype && M.ntype[id] === 'layer') || /^подвижн|^блок\s*\d|^анимац|^эластичн|tandembox|legrabox|movento|tandem/i.test(nm) || nm === cab) continue; what = 'шухляда «' + nm + '»'; break; }
    if (what === 'шухляда' && v.some(id => /внутр/i.test(M.names[id] || ''))) what = 'внутрішня шухляда';
  }
  return what + (cab ? ' шафи «' + cab + '»' : '') + (tech ? ' (' + tech + ')' : '');
}
function hodPartLabel(i) {
  const p = parts[i], md = hodClean(hodModule(i));
  const nm = hodClean(p.n) || 'деталь';
  return '«' + nm + '»' + (md && md !== nm ? ' (' + md + ')' : '');
}
// одинаковые подписи (две двери холодильника) — различаем верх / низ / лево / право по середине главной детали
function hodNames(U) {
  const by = new Map();
  for (const u of U) { u.label = null; const l = hodLabel(u); if (!by.has(l)) by.set(l, []); by.get(l).push(u); }
  for (const [l, g] of by) {
    if (g.length < 2) { g[0].label = l; continue; }
    const c = g.map(u => { const s = hodSolid(u.main); return s.min.clone().add(s.max).multiplyScalar(0.5); });
    const dy = Math.max(...c.map(v => v.y)) - Math.min(...c.map(v => v.y));
    g.forEach((u, k) => {
      const ord = g.map((_, j) => j).sort((a, b) => dy > 50 ? c[b].y - c[a].y : c[a].x - c[b].x).indexOf(k);
      const end = u.word === 'двері' ? 'і' : /шухляда/.test(l) ? 'я' : 'ій';
      const tag = g.length === 2 ? (dy > 50 ? ['верхн', 'нижн'] : ['лів', 'прав'])[ord] + (dy > 50 ? end : end === 'ій' ? 'ий' : end === 'я' ? 'а' : 'і')
                                 : (ord + 1) + (dy > 50 ? '-а згори:' : '-а зліва:');
      u.label = tag + ' ' + l;
    });
  }
}
// как открыта система на шаге k: градусы поворота главной детали или миллиметры сдвига
function hodOpen(U, k) { return U.rot ? U.deg[k] : U.mm[k]; }
function hodFmt(U, k) { return U.rot ? Math.round(U.deg[k]) + '°' : Math.round(U.mm[k]) + ' мм'; }
function hodAjar(U, k) { return U.rot ? U.deg[k] <= HOD_AJAR_DEG : U.mm[k] <= HOD_AJAR_MM; }
// открыта достаточно для работы: дверь — от 90° (сушка, ящики за ней выходят — Алексей 10.12); остальное — до конца
function hodWide(U, k) { return k >= HOD_N || (U.word === 'двері' && U.deg[k] >= 89.5); }
// точное место упора между шагами k-1 (свободно) и k (упор): делением пополам, 10 раз (шаг 155° / 36 = 4° — грубо для «90 или 89»)
function hodRefine(U, k, test) {
  let lo = (k - 1) / HOD_N, hi = k / HOD_N;
  for (let n = 0; n < 10; n++) { const m = (lo + hi) / 2; if (test(U.sol.map(s => hodObb(s, hodPose(U, s.i, m))))) hi = m; else lo = m; }
  return lo;
}
function hodOpenT(U, t) {
  const P = hodPose(U, U.main, t);
  if (U.rot) { const q = new THREE.Quaternion(), pp = V3(), sc = V3(); P.decompose(pp, q, sc); return THREE.MathUtils.radToDeg(2 * Math.acos(Math.min(1, Math.abs(q.w)))); }
  const s = hodSolid(U.main), c0 = s.min.clone().add(s.max).multiplyScalar(0.5); return c0.clone().applyMatrix4(P).distanceTo(c0);
}
function hodFmtT(U, t) { const v = hodOpenT(U, t); return U.rot ? Math.floor(v) + '°' : Math.floor(v) + ' мм'; }
function hodWideT(U, t) { return t >= 0.999 || (U.word === 'двері' && hodOpenT(U, t) >= 89.5); }
const HOD_HINGE = 40;
// срезать у панели полосу HOD_HINGE со стороны оси поворота (ось a через точку c); панель уже — не трогаем
function hodTrimHinge(s, a, c, k) {
  const sz = q => s.max.getComponent(q) - s.min.getComponent(q);
  if (sz(k) < 3 * HOD_HINGE) return false;
  const ck = c.getComponent(k), dMin = Math.abs(ck - s.min.getComponent(k)), dMax = Math.abs(ck - s.max.getComponent(k));
  if (Math.min(dMin, dMax) > 80) return false;                 // ось не у края этой панели
  if (dMin < dMax) s.min.setComponent(k, s.min.getComponent(k) + HOD_HINGE); else s.max.setComponent(k, s.max.getComponent(k) - HOD_HINGE);
  return true;
}
function hodRun() {
  const t0 = performance.now(), st = { units: 0, fixed: 0, touch0: 0, noPanel: 0, pairs: 0, own: 0, inner: 0, trim: 0, hingeSkip: 0, coplanar: 0, sameCab: 0, innerY: 0, cut: 0 };
  const U = hodUnits().filter(u => {
    const pan = u.mem.filter(i => parts[i].kind === 'p');
    if (!pan.length) { st.noPanel++; return false; }
    // главная деталь — самая большая панель системы (фасад), по ней — сколько открыто
    let best = -1, bv = -1;
    for (const i of pan) { const s = hodSolid(i); if (!s) continue; const d = s.max.clone().sub(s.min), v = d.x * d.y + d.y * d.z + d.x * d.z; if (v > bv) { bv = v; best = i; } }
    u.main = best; return best >= 0;
  });
  // ход каждой системы: коробки членов на каждом шаге, общий охват пути
  for (const u of U) {
    u.sol = u.mem.map(hodSolid).filter(Boolean);
    u.obb = []; u.deg = []; u.mm = []; u.sweep = new THREE.Box3();
    const ms = hodSolid(u.main), c0 = ms.min.clone().add(ms.max).multiplyScalar(0.5);
    // полоса у петель не считается: Базис крутит фасад вокруг неподвижной оси, и край у петель «вдавливается» в соседа,
    // стоящего вровень (050_3: 9 дверей «упирались» в фальшпанели на 20–27°); настоящая петля выносит фасад вперёд
    { const q = new THREE.Quaternion(), pp = V3(), sc = V3(); hodPose(u, u.main, 1).decompose(pp, q, sc);
      if (THREE.MathUtils.radToDeg(2 * Math.acos(Math.min(1, Math.abs(q.w)))) > 5) {
        let L = null; for (const id of parts[u.main].chainA) { const n = animNode[id]; if (u.ids.has(id) && (!L || Math.abs(n.ang) > Math.abs(L.ang))) L = n; }
        if (L) {
          // ширина фасада — его большая сторона поперёк оси; у петли: полосу широких деталей срезать, мелкое (чашки петель,
          // торцы уголков вдоль кромки) — не считать вовсе
          const A3 = [Math.abs(L.a.x), Math.abs(L.a.y), Math.abs(L.a.z)], j = A3.indexOf(Math.max(...A3));
          const ks = [0, 1, 2].filter(q => q !== j), msz = q => ms.max.getComponent(q) - ms.min.getComponent(q);
          const k = msz(ks[0]) >= msz(ks[1]) ? ks[0] : ks[1], ck = L.c.getComponent(k);
          u.hingeK = k; u.hingeC = ck; u.axisJ = j;
          u.sol = u.sol.filter(s => {
            const ident = s.B.equals(new THREE.Matrix4());
            const bx = ident ? new THREE.Box3(s.min, s.max) : hodObb(s, hodPose(u, s.i, 0)).box;
            const lo = bx.min.getComponent(k), hi = bx.max.getComponent(k), near = Math.max(Math.abs(lo - ck), Math.abs(hi - ck));
            if (near <= 80) { st.hingeSkip++; return false; }
            if (ident && (parts[s.i].kind === 'p' || parts[s.i].kind === 'b') && hodTrimHinge(s, L.a, L.c, k)) st.trim++;
            return true;
          });
        }
      } }
    // после полосы у петель: куски подрезаются той же границей, что и целая деталь
    u.sol = u.sol.flatMap(s => { const w = hodSolid(s.i), q = hodSplit(w);
      if (q.length < 2) return [s];
      st.cut++; return q.map(c => { c.min.max(s.min); c.max.min(s.max); return c; }).filter(c => c.max.x - c.min.x > 0.5 && c.max.y - c.min.y > 0.5 && c.max.z - c.min.z > 0.5); });
    for (let k = 0; k <= HOD_N; k++) {
      const t = k / HOD_N, row = u.sol.map(s => hodObb(s, hodPose(u, s.i, t)));
      for (const o of row) u.sweep.union(o.box);
      u.obb.push(row);
      const P = hodPose(u, u.main, t), q = new THREE.Quaternion(), pp = V3(), sc = V3(); P.decompose(pp, q, sc);
      u.deg.push(THREE.MathUtils.radToDeg(2 * Math.acos(Math.min(1, Math.abs(q.w)))));
      u.mm.push(c0.clone().applyMatrix4(P).distanceTo(c0));
    }
    u.rot = u.deg[HOD_N] > 5;
    if (u.rot) {
      const P = hodPose(u, u.main, 1), q = new THREE.Quaternion(), pp = V3(), sc = V3(); P.decompose(pp, q, sc);
      const ax = new THREE.Vector3(q.x, q.y, q.z).normalize();
      const dy = c0.clone().applyMatrix4(hodPose(u, u.main, 0.3)).y - c0.y;
      u.word = Math.abs(ax.y) > 0.7 ? 'двері' : dy < 0 ? 'відкидний фасад' : 'підйомник';
    } else u.word = 'шухляда';
    // свой шкаф — ближайший владелец системы, в котором есть неподвижные панели. С ним система не сверяется: Базис крутит
    // фасад вокруг неподвижной оси, а настоящая петля выносит его вперёд (дверь «входила» в свою боковину на 101°, 030_2),
    // техника за своим фасадом (посудомойка, холодильник) в жизни открывается вместе с ним, а в модели стоит.
    const h = parts[u.main].h; let top = -1; for (let k = h.length - 1; k >= 0; k--) if (u.ids.has(h[k])) { top = k; break; }
    u.own = new Set();
    for (let k = top + 1; top >= 0 && k < h.length; k++) {
      if (M.ntype && M.ntype[h[k]] === 'layer') break;
      const under = partsUnder(h[k]);
      if (under.some(i => parts[i].kind === 'p' && !parts[i].chainA.length)) { u.own = new Set(under); u.ownName = M.names[h[k]] || ''; break; }
    }
  }
  st.units = U.length;
  hodNames(U);
  // неподвижное: всё, что не движется, кроме линий
  const MOV = new Set(moving.map(p => p.i)), FX = [];
  parts.forEach((p, i) => {
    if (MOV.has(i) || p.isL) return;
    const s = hodSolid(i); if (!s) return;
    s.obb = hodObb(s, p.g.matrix);
    if (p.isF) { s.tris = hodTris(s); s.tbox = new THREE.Box3(); const v = V3(); for (let k = 0; k < s.tris.length; k += 3) s.tbox.expandByPoint(v.set(s.tris[k], s.tris[k + 1], s.tris[k + 2])); }
    FX.push(s);
  });
  st.fixed = FX.length;
  const out = [];
  // (1) против неподвижного: первый шаг, где член системы входит в неподвижную деталь, которой не касался закрытым
  for (const u of U) {
    const cand = FX.filter(f => (f.tbox || f.obb.box).intersectsBox(u.sweep));
    const pairs = [];
    u.sol.forEach((s, m) => {
      for (const f of cand) {
        if (u.own.has(f.i)) { st.own++; continue; }
        if (!(f.tbox || f.obb.box).intersectsBox(u.sweep)) continue;
        if (hodHit(u.obb[0][m], f)) { st.touch0++; continue; }
        pairs.push([m, f]);
      }
    });
    let hit = null;
    for (let k = 1; k <= HOD_N && !hit; k++) for (const [m, f] of pairs) if (hodHit(u.obb[k][m], f)) { hit = { k, f, m }; break; }
    // дверь, которая встаёт хотя бы на 90°, работает — упор дальше 90° жёлтый (может быть и упрощением модели: Базис крутит
    // фасад вокруг неподвижной оси, настоящая петля выносит его вперёд)
    if (hit) {
      const tf = hodRefine(u, hit.k, row => pairs.some(([m, f]) => hodHit(row[m], f)));
      out.push({ red: !hodWideT(u, tf), a: u, ka: hit.k, fix: hit.f.i, who: u.sol[hit.m].i,
        text: hodLabel(u) + hodV(u, ' відчиняється', ' відчиняються') + ' лише до ' + hodFmtT(u, tf) + ' з ' + hodFmt(u, HOD_N) + ': далі' + hodV(u, ' впирається', ' впираються') + ' в ' + hodPartLabel(hit.f.i) + '.' });
    }
  }
  // (1б) против стен помещения (Алексей 22.12, санузел 061_7): всегда предупреждение (оранжевое), не красное — ограничитель на петлю
  // ставится не всегда, решает конструктор. Стена — поверхность, как нарисована; чего касается закрытым — в счёт подвала
  st.wallTouch = 0; st.wallWeak = 0; st.wallIn = 0;
  const WL = ROOM.surfs.filter(s => HOD_WALL[s.kind]).map(s => {
    const pos = s.m.geometry.attributes.position, tris = [], tbox = new THREE.Box3(), v = V3(), weak = (s.weak || []).filter(w => w.to !== w.from);
    st.wallWeak += weak.length;
    for (let k = 0; k < pos.count; k++) {
      if (weak.some(w => k >= w.from && (w.to === undefined || k < w.to))) continue;
      v.fromBufferAttribute(pos, k); tris.push(v.x, v.y, v.z); tbox.expandByPoint(v);
    }
    return { s, tris: new Float32Array(tris), tbox };
  }).filter(f => f.tris.length);
  st.walls = WL.length;
  for (const u of U) {
    const pairs = [];
    for (const f of WL) {
      if (!f.tbox.intersectsBox(u.sweep)) continue;
      u.sol.forEach((s, m) => { if (hodHit(u.obb[0][m], f)) st.wallTouch++; else pairs.push([m, f]); });
    }
    const first = () => { for (let k = 1; k <= HOD_N; k++) for (const [m, f] of pairs) if (hodHit(u.obb[k][m], f)) return { k, f, m }; return null; };
    let hit = first();
    // фасад стоит в самой плоскости стены (шкаф в толще стены, проём в замере не вырезан — 050_10): «упирается» с первых
    // градусов в то, из чего выходит. Не препятствие, но и не молча — в счёт подвала
    { const ms = hodSolid(u.main), d = ms.max.clone().sub(ms.min), a = [d.x, d.y, d.z], j = a.indexOf(Math.min(...a));
      const nf = V3().setComponent(j, 1).transformDirection(ms.B);
      while (hit && hodAjar(u, hit.k) && Math.abs(nf.dot(hit.f.s.n)) > 0.9) {   // эту стену — в счёт, остальные проверить дальше
        const w = hit.f; st.wallIn++;
        for (let q = pairs.length - 1; q >= 0; q--) if (pairs[q][1] === w) pairs.splice(q, 1);
        hit = first();
      } }
    if (!hit) continue;
    const tf = hodRefine(u, hit.k, row => pairs.some(([m, f]) => hodHit(row[m], f)));
    out.push({ red: false, wall: hit.f.s, a: u, ka: hit.k, who: u.sol[hit.m].i,
      text: hodLabel(u) + hodV(u, ' відчиняється', ' відчиняються') + ' лише до ' + hodFmtT(u, tf) + ' з ' + hodFmt(u, HOD_N) + ': далі' + hodV(u, ' впирається', ' впираються') + ' в ' + HOD_WALL[hit.f.s.kind] + '.' });
  }
  // (2) против другого движущегося: все пары положений
  for (let x = 0; x < U.length; x++) for (let y = x + 1; y < U.length; y++) {
    const A = U[x], B = U[y];
    if (!A.sweep.intersectsBox(B.sweep)) continue;
    if (A.mem.some(i => B.mem.includes(i))) continue;            // одна система внутри другой
    // двери в одном ряду (фасады в одной плоскости, оси параллельны): мешать друг другу могут только у петли — а там
    // модель врёт (неподвижная ось); 002_9: 30 пар соседних шкафчиков «заважали» на 3° и 99°
    if (A.word === 'двері' && B.word === 'двері' && A.axisJ === B.axisJ) {
      const sa = hodSolid(A.main), sb = hodSolid(B.main), da = sa.max.clone().sub(sa.min), db = sb.max.clone().sub(sb.min);
      const na = [da.x, da.y, da.z].indexOf(Math.min(da.x, da.y, da.z)), nb = [db.x, db.y, db.z].indexOf(Math.min(db.x, db.y, db.z));
      if (na === nb && Math.abs((sa.min.getComponent(na) + sa.max.getComponent(na)) - (sb.min.getComponent(nb) + sb.max.getComponent(nb))) / 2 < 40) { st.coplanar++; continue; }
    }
    st.pairs++;
    const mp = [];
    for (let a = 0; a < A.sol.length; a++) for (let b = 0; b < B.sol.length; b++) {
      if (hodObbHit(A.obb[0][a], B.obb[0][b])) { st.touch0++; continue; }
      mp.push([a, b]);
    }
    if (!mp.length) continue;
    const hits = [];
    for (let ka = 0; ka <= HOD_N; ka++) for (let kb = 0; kb <= HOD_N; kb++) {
      if (!ka && !kb) continue;
      for (const [a, b] of mp) if (hodObbHit(A.obb[ka][a], B.obb[kb][b])) { hits.push([ka, kb]); break; }
    }
    if (!hits.length) continue;
    const H = new Set(hits.map(([a, b]) => a * 1000 + b));
    // первый шаг G, на котором он упирается в S, стоящий на шаге ks (G — первый в паре, если ga)
    const firstG = (ga, ks) => { for (let k = 1; k <= HOD_N; k++) if (H.has(ga ? k * 1000 + ks : ks * 1000 + k)) return k; return -1; };
    const ajarK = S => { for (let k = 1; k <= HOD_N; k++) if (!hodAjar(S, k)) return k; return HOD_N; };
    // точное место упора G (S стоит на шаге ks) — между шагами c-1 и c
    const freeG = (G, S, ga, ks, c) => hodRefine(G, c, row => mp.some(([a, b]) => hodObbHit(row[ga ? a : b], S.obb[ks][ga ? b : a])));
    let done = false;
    for (const [G, S, ga] of [[A, B, true], [B, A, false]]) {
      const c0 = firstG(ga, 0);
      if (c0 < 0) continue;
      const gS = hodFmt(G, c0), sk = S.word === 'двері' ? 'закриті ' : 'закритий ';
      if (hodAjar(G, c0)) {
        // упирается сразу, с закрытым S: G стоит за ним (внутренний ящик за дверью) — так задумано; проверяем только,
        // что при открытом S он выходит свободно
        st.inner++; G.inner = true;
        const cN = firstG(ga, HOD_N);
        if (cN > 0) out.push({ red: true, a: G, b: S, ka: cN, kb: HOD_N,
          text: hodLabel(G) + ' стоїть за ' + hodLabel(S) + ' і навіть при повністю відчинених (' + hodFmt(S, HOD_N) + ') виходить лише на ' + hodFmt(G, cN) + '.' });
        done = true; break;
      }
      const t0f = freeG(G, S, ga, 0, c0);
      let txt = hodLabel(G) + hodV(G, ' відчиняється', ' відчиняються') + ' лише до ' + hodFmtT(G, t0f) + ' з ' + hodFmt(G, HOD_N) + ': далі' + hodV(G, ' впирається', ' впираються') + ' в ' + sk + hodLabel(S) + '.';
      let kb = 0, red = !hodWideT(G, t0f);
      if (S.word === 'відкидний фасад') {
        const ka = ajarK(S), cA = firstG(ga, ka);
        if (cA > 0 && cA < c0) {
          const tAf = freeG(G, S, ga, ka, cA);
          txt += ' А коли ' + (S.word === 'двері' ? 'їх' : 'його') + ' прочинено на ' + hodFmt(S, ka) + ' — лише до ' + hodFmtT(G, tAf) + '.'; kb = ka;
          if (!hodWideT(G, tAf)) red = true;
        }
      }
      out.push({ red, a: G, b: S, ka: kb ? firstG(ga, kb) : c0, kb, text: txt });
      done = true; break;
    }
    if (done) continue;
    // откидной фасад (посудомойка) в жизни стоит приоткрытым — мешать ему приоткрытому = красное (Алексей 10.12)
    for (const [G, S, ga] of [[A, B, true], [B, A, false]]) {
      if (S.word !== 'відкидний фасад') continue;
      const ka = ajarK(S); let best = null;
      for (let ks = 1; ks <= ka; ks++) { const c = firstG(ga, ks); if (c > 0) { best = { ks, c }; break; } }
      if (best) { const tb = freeG(G, S, ga, best.ks, best.c); out.push({ red: !hodWideT(G, tb), a: G, b: S, ka: best.c, kb: best.ks,
        text: hodLabel(G) + hodV(G, ' відчиняється', ' відчиняються') + ' лише до ' + hodFmtT(G, tb) + ', коли ' + hodLabel(S) + ' прочинено лише на ' + hodFmt(S, best.ks) + '.' }); done = true; break; }
    }
    if (done) continue;
    let ylw = null;
    for (const [ka, kb] of hits) { const s = ka + kb; if (!ylw || s < ylw.s) ylw = { s, ka, kb }; }
    out.push({ red: false, a: A, b: B, ka: ylw.ka, kb: ylw.kb,
      text: hodLabel(A) + ' і ' + hodLabel(B) + ' заважають одне одному, коли обидва відчинені (' + hodFmt(A, ylw.ka) + ' і ' + hodFmt(B, ylw.kb) + ') — відчиняти по черзі.' });
  }
  // жёлтое по одной паре шкафов — одной строкой (верхний и нижний ящик одного угла — одно и то же), остальные — «і ще N»
  const grp = new Map(), fin = [];
  // очевидное не пишем (Алексей 10.12: «внутренний ящик мешает, когда открыт внешний — это ж естественно»): жёлтое внутри
  // одного шкафа и жёлтое с внутренним ящиком (он выходит, только когда открыта его дверь) — только в счёт подвала
  const sameCab = x => x.b && x.a.ownName && x.a.ownName === x.b.ownName && x.a.own.size === x.b.own.size;
  for (const x of out) {
    if (!x.red && sameCab(x)) { st.sameCab++; continue; }
    if (!x.red && !x.wall && (x.a.inner || (x.b && x.b.inner))) { st.innerY++; continue; }
    if (x.red || x.wall) { fin.push(x); continue; }
    const key = [x.a.ownName || x.a.main, x.b ? x.b.ownName || x.b.main : 'f' + x.fix].sort().join('|');
    if (grp.has(key)) { grp.get(key).more++; continue; }
    x.more = 0; grp.set(key, x); fin.push(x);
  }
  for (const x of fin) if (x.more) x.text += ' (і ще ' + x.more + ' так само між цими шафами)';
  fin.sort((p, q) => (q.red - p.red) || (!!q.wall - !!p.wall));   // красные, за ними — стены, потом тесные углы
  HOD.units = U; HOD.list = fin; HOD.ran = true;
  HOD.stat = Object.assign(st, { ms: Math.round(performance.now() - t0) });
  return out;
}
function hodLook(item) {
  for (const p of parts) if (p.hodOn) {
    p.hodOn = false; p.noteOn = false;
    for (const x of p.meshes) if (x.userData.noteMat) { x.material = x.userData.noteMat; delete x.userData.noteMat; x.renderOrder = 0; }
  }
  if (HOD.wallM) { HOD.wallM.m.material = HOD.wallM.mat; HOD.wallM = null; }
  if (!item) return;
  const put = (i, mt) => { const p = parts[i]; p.hodOn = p.noteOn = true; for (const x of p.meshes) { if (!x.userData.noteMat) x.userData.noteMat = x.material; x.material = mt; x.renderOrder = 21; } };
  for (const i of item.a.mem) if (parts[i].kind === 'p') put(i, item.wall ? HOD_B : HOD_A);
  if (item.wall) { HOD.wallM = { m: item.wall.m, mat: item.wall.m.material }; item.wall.m.material = HOD_W; }
  else if (item.b) { for (const i of item.b.mem) if (parts[i].kind === 'p') put(i, HOD_B); }
  else put(item.fix, HOD_B);
}
function hodAllIds() { const s = new Set(); for (const u of HOD.units) for (const id of u.ids) s.add(id); return s; }
function hodGo(k) {
  const it = HOD.list[k]; if (!it) return;
  HOD.cur = k;
  if (hideFac) { hideFac = false; setOn('bFac', false); applyVis(); }
  const idx = it.a.mem.concat(it.b ? it.b.mem : it.wall ? [] : [it.fix]);
  if (idx.some(i => !effVisible(parts[i]))) showAll();
  const keep = new Set([...it.a.ids, ...(it.b ? it.b.ids : [])]);
  startAnim([...hodAllIds()].filter(id => !keep.has(id)), 0);
  startAnim([...it.a.ids], it.ka / HOD_N);
  if (it.b) startAnim([...it.b.ids], it.kb / HOD_N);
  hodLook(it);
  // камера — на место касания в его положении
  const b = new THREE.Box3();
  for (const o of it.a.obb[it.ka]) b.union(o.box);
  if (it.b) for (const o of it.b.obb[it.kb]) b.union(o.box);
  const box = b.applyMatrix4(root.matrixWorld);
  if (!it.b && !it.wall) box.union(new THREE.Box3().setFromObject(parts[it.fix].g));
  const sz = box.getSize(V3()); box.expandByScalar(Math.max(200, Math.max(sz.x, sz.y, sz.z) * 0.25));
  fitBox(box);
  hodRender();
}
function hodSet(on) {
  if (on === HOD.on || (on && drawOn)) return;
  if (on) {
    if (NOTE.on) noteSet(false);
    findOff(); if (LED.on) { ledSet(false); setOn('bLed', false); }
    clearSel();
    if (!HOD.ran) { $('hnK').textContent = 'перевіряю…'; $('hnote').classList.add('show'); }
    HOD.on = true; HOD.prev = curMode; HOD.cur = -1;
    setTimeout(() => { if (!HOD.ran) hodRun(); mode(2); $('hnote').classList.add('show'); hodRender(); need(); }, 30);
  } else {
    HOD.on = false; hodLook(null); mode(HOD.prev);
    startAnim([...hodAllIds()], 0);
    $('hnote').classList.remove('show');
  }
  need();
}
function hodRender() {
  const L = HOD.list, k = HOD.cur, cur = $('hnCur'), all = $('hnAll'), s = HOD.stat;
  const nr = L.filter(x => x.red).length;
  $('hnK').textContent = k >= 0 ? (k + 1) + ' / ' + L.length : (L.length ? 'заважає: ' + L.length + (nr ? ' (червоних ' + nr + ')' : '') : 'перешкод не знайдено');
  const row = (n, j) => {
    const r = document.createElement('div'); r.className = 'nnr' + (j === k ? ' on' : '');
    r.innerHTML = '<i></i><div><p></p></div>';
    r.children[0].textContent = j + 1; r.children[0].style.background = n.red ? '#d61f1f' : n.wall ? '#ff8a00' : '#e0a800';
    r.querySelector('p').textContent = n.text;
    // телефон: выбрал строку — список сворачивается до неё одной, модель видна; дальше стрелками, список — кнопкой (Алексей 10.12)
    r.onclick = e => { e.stopPropagation(); if (TOUCH && HOD.all) HOD.all = false; hodGo(j); };
    return r;
  };
  cur.replaceChildren(); all.replaceChildren();
  if (k >= 0 && !HOD.all) cur.appendChild(row(L[k], k));
  if (HOD.all) L.forEach((n, j) => all.appendChild(row(n, j)));
  const f = document.createElement('div'); f.className = 'nmsg';
  f.textContent = s ? 'перевірено: рухомих ' + s.units + ', нерухомих ' + s.fixed + ', пар рухомих ' + s.pairs +
    (s.noPanel ? '; без панелей (лише фурнітура) — ' + s.noPanel : '') + '. Не рахуються: торкаються вже закритими — ' + s.touch0 +
    '; зі своїм корпусом і технікою в ньому — ' + s.own + '; внутрішні за дверима — ' + s.inner +
    '; смуга фасаду ' + HOD_HINGE + ' мм біля петель (справжня петля виносить фасад вперед) — у ' + s.trim + ' деталей, дрібне біля петель — ' + s.hingeSkip +
    '; сусідні двері в одному ряду між собою — ' + s.coplanar + ' пар; очевидне (у межах однієї шафи — ' + s.sameCab +
    ', з внутрішніми шухлядами — ' + s.innerY + ')' +
    '. Техніка без анімації не відчиняється — її власні двері не перевіряються. ' + (s.walls ? 'Поверхонь стін перевірено — ' + s.walls + ' (торкаються стіни вже закритими — ' + s.wallTouch + ', не рахуються)' + (s.wallIn ? '; фасад у площині самої стіни — ' + s.wallIn + ', не рахується' : '') + (s.wallWeak ? '; без лінії стелі над ними, як-от устя ніші, — ' + s.wallWeak + ', не перевірялися' : '') : 'Стін у цій моделі немає — не перевірялися') + '. Підлога і стеля не перевіряються.' : '';
  if (HOD.all || k < 0) all.appendChild(f);   // подвал со счётом — только при списке
  setOn('hnList', HOD.all);
  const b = $('hnote'), sf = safe();
  b.style.left = (10 + sf.l) + 'px';
  if (TOUCH) { b.style.right = (10 + sf.r) + 'px'; b.style.top = 'auto'; b.style.bottom = (innerHeight - barTop() + 8) + 'px'; }
  else { b.style.top = (12 + sf.t) + 'px'; b.style.bottom = 'auto'; }
  if (HOD.all && k >= 0) { const r = all.children[k]; if (r) r.scrollIntoView({ block: 'nearest' }); }
  need();
}
function wireHod() {
  $('hnPrev').innerHTML = ICON.prev; $('hnNext').innerHTML = ICON.next; $('hnList').innerHTML = ICON.list; $('hnX').innerHTML = ICON.x;
  $('hnPrev').title = 'попередня'; $('hnNext').title = 'наступна'; $('hnList').title = 'список усіх'; $('hnX').title = 'закрити перевірку';
  const N = () => HOD.list.length;
  $('hnPrev').onclick = e => { e.stopPropagation(); if (N()) hodGo(HOD.cur <= 0 ? N() - 1 : HOD.cur - 1); };
  $('hnNext').onclick = e => { e.stopPropagation(); if (N()) hodGo(HOD.cur < 0 || HOD.cur >= N() - 1 ? 0 : HOD.cur + 1); };
  $('hnList').onclick = e => { e.stopPropagation(); HOD.all = !HOD.all; hodRender(); };
  $('hnX').onclick = e => { e.stopPropagation(); hodSet(false); };
  $('hnote').addEventListener('pointerdown', e => e.stopPropagation());
  addEventListener('resize', () => { if (HOD.on) hodRender(); });
}
window.__hod = { run: () => { hodRun(); return HOD.stat; }, list: () => HOD.list.map(x => (x.red ? 'RED ' : x.wall ? 'WALL ' : 'YLW ') + x.text), go: k => hodGo(k), on: v => hodSet(v),
  units: () => HOD.units.map(u => ({ label: hodLabel(u), mem: u.mem.length, rot: u.rot, max: u.rot ? Math.round(u.deg[HOD_N]) : Math.round(u.mm[HOD_N]) })),
  card: i => { selectPart(i, -1); return $('card').innerText; },
  tileQ: () => ROOM.surfs.filter(s => s.kind === 'tile').map(s => { const p = s.m.geometry.attributes.position; const o = []; for (let k = 0; k < p.count; k++) o.push([p.getX(k), p.getY(k), p.getZ(k)].map(Math.round).join(' ')); return [...new Set(o)]; }),
  skew: () => ROOM.skewList || [],
  room: () => ({ outl: ROOM.outl || [], tiles: ROOM.surfs.filter(s => s.kind === 'tile').length, glass: ROOM.surfs.filter(s => s.kind === 'glass').length, skew: ROOM.skewQuads || 0 }),
  why: k => { const x = HOD.list[k]; if (!x) return null; const L = []; for (const id of parts[x.a.main].chainA) { const n = animNode[id]; L.push({ id, nm: M.names[id], a: n.a, c: n.c, ang: Math.round(n.ang * 57.3), d: n.d, inU: x.a.ids.has(id) }); }
    const ms = hodSolid(x.a.main); let pr = null;
    if (x.b) for (let a = 0; a < x.a.sol.length && !pr; a++) for (let b = 0; b < x.b.sol.length; b++) if (hodObbHit(x.a.obb[x.ka][a], x.b.obb[x.kb][b])) { pr = { A: parts[x.a.sol[a].i].n + '/' + parts[x.a.sol[a].i].kind, Abox: [x.a.sol[a].min, x.a.sol[a].max], B: parts[x.b.sol[b].i].n + '/' + parts[x.b.sol[b].i].kind, Bbox: [x.b.sol[b].min, x.b.sol[b].max], ka: x.ka, kb: x.kb }; break; }
    return { pr, who: x.who !== undefined ? parts[x.who].n + ' / ' + parts[x.who].kind : null, main: parts[x.a.main].n, mainBox: [ms.min, ms.max], solMain: x.a.sol.find(s => s.i === x.a.main), links: L,
      fix: x.fix !== undefined ? { n: parts[x.fix].n, box: hodSolid(x.fix) } : null }; },
  mats: () => { const seen = new Set(), out = []; parts.forEach((p, i) => { const od = M.objs[i]; if ((p.kind === 'p' || p.kind === 'b') && od.mn !== undefined && !seen.has(od.mn + '|' + od.pt)) { seen.add(od.mn + '|' + od.pt); out.push(i); } }); return out; },
  dbg: () => ({ units: HOD.units.map(u => ({ main: parts[u.main].n, own: u.ownName, h: parts[u.main].h.map(id => M.names[id] + (M.ntype && M.ntype[id] ? ':' + M.ntype[id] : '')), v: parts[u.main].v.map(id => M.names[id]) })),
    fix: HOD.list.filter(x => !x.b && !x.wall).map(x => ({ n: parts[x.fix].n, h: parts[x.fix].h.map(id => M.names[id]), box: new THREE.Box3().setFromObject(parts[x.fix].g) })) }) };

// ---------------- чертёж детали во весь экран (монтажники 30.10, ТЗ 4.3) ----------------
// Карточка панели → «креслення»: деталь плашмя, сторона — та, что сейчас к смотрящему (кнопка — перевернуть). Контур и
// рёбра пласти (за деталью — пунктиром), отверстия кружками с ⌀ (отверстия крепежа из выгрузки — даже если в детали их
// не прорезали; в торец — пунктирным каналом), круглые вырезы контура; вторым слоем — фурнитура, что стоит на детали
// (рамкой; крестик — её точка установки). Автоматических размеров нет (с какой базы мерить — знает тот, кто меряет):
// два касания — размер. Точки прилипают: углы, центры отверстий, точки установки фурнитуры, края детали и пазов.
// Край + точка — размер поперёк края; две точки — по ширине и по высоте. Всё в осях проекта при закрытых дверях.
const PD = { on: false, i: -1, side: 1, segs: [], circs: [], slots: [], hw: [], pts: [], lines: [], dims: [], first: null, sc: 1, ox: 0, oy: 0, bb: null };
const pdC = () => $('pdc');
function pdFrame(i, eye) {
  const p = parts[i], od = M.objs[i], pos = [];
  for (const m of p.meshes) { if (m.userData.mark) continue; const a = m.geometry.attributes.position.array; for (let k = 0; k < a.length; k++) pos.push(a[k]); }
  let n = null;
  if (od.ax) n = new THREE.Vector3(od.ax[9], od.ax[10], od.ax[11]).normalize();
  else {                                                    // нормаль пласти: направление граней с наибольшей площадью
    const acc = new Map();
    for (let t = 0; t + 8 < pos.length; t += 9) {
      const a = new THREE.Vector3(pos[t], pos[t + 1], pos[t + 2]), b = new THREE.Vector3(pos[t + 3], pos[t + 4], pos[t + 5]), c = new THREE.Vector3(pos[t + 6], pos[t + 7], pos[t + 8]);
      const nn = b.sub(a).cross(c.sub(a)), ar = nn.length(); if (ar < 1e-6) continue;
      nn.divideScalar(ar);
      const big = Math.abs(nn.x) >= Math.abs(nn.y) && Math.abs(nn.x) >= Math.abs(nn.z) ? nn.x : Math.abs(nn.y) >= Math.abs(nn.z) ? nn.y : nn.z;
      if (big < 0) nn.negate();
      const key = [nn.x, nn.y, nn.z].map(v => Math.round(v * 50)).join(',');
      const r = acc.get(key); if (r) { r.a += ar; r.v.addScaledVector(nn, ar); } else acc.set(key, { a: ar, v: nn.clone().multiplyScalar(ar) });
    }
    let best = null; for (const r of acc.values()) if (!best || r.a > best.a) best = r;
    // у квадратного профиля грани равны — из почти таких же (≥ 60 % площади) берётся та, на которую смотрят (вырез в профиле, 30.10)
    if (best && eye) {
      let bd = -1;
      for (const r of acc.values()) if (r.a >= best.a * 0.6) { const d = Math.abs(r.v.clone().normalize().dot(eye)); if (d > bd) { bd = d; best = r; } }
    }
    n = best ? best.v.clone().normalize() : new THREE.Vector3(0, 0, 1);
  }
  const c = new THREE.Vector3(); for (let k = 0; k < pos.length; k += 3) c.x += pos[k], c.y += pos[k + 1], c.z += pos[k + 2];
  c.divideScalar(Math.max(1, pos.length / 3));
  return { n, c, pos };
}
function pdBuild() {
  const i = PD.i, p = parts[i], od = M.objs[i], { n, c, pos } = pdFrame(i, PD.eye);
  const s = n.clone().multiplyScalar(PD.side);
  const v = Math.abs(s.y) < 0.7 ? new THREE.Vector3(0, 1, 0).addScaledVector(s, -s.y).normalize()     // стоит — верх вверху
                                : new THREE.Vector3(0, 0, -1).addScaledVector(s, s.z).normalize();    // лежит — зад вверху, перёд внизу
  const u = v.clone().cross(s);
  const P = (x, y, z) => { const dx = x - c.x, dy = y - c.y, dz = z - c.z; return [dx * u.x + dy * u.y + dz * u.z, dx * v.x + dy * v.y + dz * v.z, dx * s.x + dy * s.y + dz * s.z]; };
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, d0 = 1e9, d1 = -1e9;
  for (let k = 0; k < pos.length; k += 3) { const q = P(pos[k], pos[k + 1], pos[k + 2]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); d0 = Math.min(d0, q[2]); d1 = Math.max(d1, q[2]); }
  const T = Math.max(0.1, d1 - d0), inBox = (x, y, e) => x >= x0 - e && x <= x1 + e && y >= y0 - e && y <= y1 + e;
  PD.bb = { x0, x1, y0, y1, T, W: x1 - x0, H: y1 - y0 }; PD.P = P;
  // заливка — треугольники пласти (не габарит: вырезы и выемки остаются пустыми)
  PD.fill = [];
  for (let k = 0; k + 8 < pos.length; k += 9) {
    const A = P(pos[k], pos[k + 1], pos[k + 2]), B = P(pos[k + 3], pos[k + 4], pos[k + 5]), C = P(pos[k + 6], pos[k + 7], pos[k + 8]);
    if (Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) < 0.01) continue;   // торец — ребром
    if (Math.min(A[2], B[2], C[2]) < (d0 + d1) / 2) continue;   // только ближняя пласть: у неё обход один, заливка без дыр
    PD.fill.push(A[0], A[1], B[0], B[1], C[0], C[1]);
  }
  // рёбра: ближняя половина толщины — сплошные, дальняя — пунктир (не дублируя сплошные); значки крепежа — тонко серым
  const seg = new Map();
  p.edges.forEach((ln, k) => {
    const a = ln.geometry.attributes.position.array, mk = !!ln.userData.mark;
    for (let t = 0; t + 5 < a.length; t += 6) {
      const A = P(a[t], a[t + 1], a[t + 2]), B = P(a[t + 3], a[t + 4], a[t + 5]);
      if (Math.hypot(B[0] - A[0], B[1] - A[1]) < 0.05) continue;
      const vis = (Math.min(A[2], B[2]) - d0) / T > 0.5, kind = mk ? 'mk' : vis ? 'v' : 'h';
      const r1 = v => Math.round(v * 10), k1 = r1(A[0]) + ',' + r1(A[1]), k2 = r1(B[0]) + ',' + r1(B[1]), key = k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1;
      const old = seg.get(key);
      if (!old || (old.k === 'h' && kind === 'v') || (old.k === 'mk' && kind !== 'mk')) seg.set(key, { a: [A[0], A[1]], b: [B[0], B[1]], k: kind });
    }
  });
  PD.segs = [...seg.values()];
  // отверстия крепежа выгрузки (с телом и без): поперёк пласти — кружок, вдоль (в торец) — канал. Только те, что на самой
  // детали: в выемках и вырезах (габарит, а материала нет) — крепёж соседей, мимо
  PD.circs = []; PD.slots = [];
  const ck = new Set(), addC = (x, y, r, solid, name, thr) => {
    if (pdGap(x, y) > r + 1) return;
    const key = Math.round(x * 10) + ',' + Math.round(y * 10) + ',' + Math.round(r * 20);
    if (ck.has(key)) return; ck.add(key); PD.circs.push({ x, y, r, solid, name, thr });
  };
  // отверстия с изменённым контуром (выгрузка с 30.10): форма вокруг точки отверстия в осях X/Y крепежа
  const hcont = new Map(); for (const c of M.hcont || []) hcont.set(c.h, c);
  PD.conts = [];
  (M.holes || []).forEach((h, hk) => {
    const A = P(h[0], h[1], h[2]), E = P(h[3], h[4], h[5]), L = Math.hypot(E[0] - A[0], E[1] - A[1], E[2] - A[2]);
    if (L < 0.01 || !(h[6] > 0)) return;
    const along = Math.abs(E[2] - A[2]) / L, name = (M.hnames || [])[h[8]] || '';
    const hc = hcont.get(hk);
    if (hc && along > 0.9) {
      const lo = Math.min(A[2], E[2]), hi = Math.max(A[2], E[2]);
      if (hi < d0 + 0.2 || lo > d1 - 0.2) return;
      const cont = pdContour(hc, h, P); if (!cont.segs.length) return;
      const mid = cont.pts.reduce((s, q) => [s[0] + q[0] / cont.pts.length, s[1] + q[1] / cont.pts.length], [0, 0]);
      if (pdGap(mid[0], mid[1]) > 60) return;
      const key = 'c' + Math.round(A[0]) + ',' + Math.round(A[1]); if (ck.has(key)) return; ck.add(key);
      PD.conts.push({ segs: cont.segs, cen: cont.cen, solid: hi >= d1 - 0.3, name, depth: h[7] });
      return;
    }
    if (along > 0.9) {
      const lo = Math.min(A[2], E[2]), hi = Math.max(A[2], E[2]);
      if (hi < d0 + 0.2 || lo > d1 - 0.2 || !inBox(A[0], A[1], 0.5)) return;
      const thr = lo <= d0 + 0.3 && hi >= d1 - 0.3, near = hi >= d1 - 0.3;
      addC((A[0] + E[0]) / 2, (A[1] + E[1]) / 2, h[6] / 2, thr || near, name, thr);
    } else if (along < 0.2) {
      if (Math.min(A[2], E[2]) < d0 - 0.5 || Math.max(A[2], E[2]) > d1 + 0.5) return;
      if (!inBox(A[0], A[1], 1) || !inBox(E[0], E[1], 1) || pdGap((A[0] + E[0]) / 2, (A[1] + E[1]) / 2) > 1) return;
      const kk = Math.round(A[0]) + ',' + Math.round(A[1]) + ',' + Math.round(E[0]) + ',' + Math.round(E[1]);
      if (ck.has(kk)) return; ck.add(kk);
      PD.slots.push({ a: [A[0], A[1]], b: [E[0], E[1]], w: h[6], name });
    }
  });
  // круглые вырезы контура панели (hc, в осях панели) — центр для прилипания
  if (od.hc && od.ax) {
    const ax = od.ax;
    for (const [hx, hy, hr] of od.hc) {
      const q = P(ax[0] + hx * ax[3] + hy * ax[6], ax[1] + hx * ax[4] + hy * ax[7], ax[2] + hx * ax[5] + hy * ax[8]);
      addC(q[0], q[1], hr, true, 'виріз', true);
    }
  }
  // фурнитура на детали: касается пласти (±1 мм по толщине) и заходит на деталь; накрывающая больше половины (техника) — мимо
  PD.hw = [];
  const area = PD.bb.W * PD.bb.H;
  parts.forEach((q, j) => {
    if (j === i || !q.isF || q.isL) return;
    const bx = pdHwBox(j); if (!bx) return;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9, e0 = 1e9, e1 = -1e9;
    for (const X of [bx.min.x, bx.max.x]) for (const Y of [bx.min.y, bx.max.y]) for (const Z of [bx.min.z, bx.max.z]) {
      const w = P(X, Y, Z); a0 = Math.min(a0, w[0]); a1 = Math.max(a1, w[0]); b0 = Math.min(b0, w[1]); b1 = Math.max(b1, w[1]); e0 = Math.min(e0, w[2]); e1 = Math.max(e1, w[2]);
    }
    if (e1 < d0 - 1 || e0 > d1 + 1) return;
    const ou = Math.min(a1, x1) - Math.max(a0, x0), ov = Math.min(b1, y1) - Math.max(b0, y0);
    if (ou <= 0.5 || ov <= 0.5 || ou * ov > area * 0.5) return;
    const t = M.objs[j].t, ip = t ? P(t[3], t[7], t[11]) : null;
    if (pdGap((a0 + a1) / 2, (b0 + b1) / 2) > 2 && (!ip || pdGap(ip[0], ip[1]) > 2)) return;
    // фурнитура — своим контуром (рёбра формы на виде), не рамкой (Алексей 30.10: «квадратик — непонятно»);
    // круги контура (отверстия планки, штырь полкодержателя) — центры для прилипания
    const sg = [], w = pdHwEdges(j);
    for (let k = 0; k + 5 < w.length; k += 6) {
      const A = P(w[k], w[k + 1], w[k + 2]), B = P(w[k + 3], w[k + 4], w[k + 5]);
      if (Math.hypot(B[0] - A[0], B[1] - A[1]) >= 0.2) sg.push(A[0], A[1], B[0], B[1]);
    }
    const circ = pdGroups(sg).map(pdCircle).filter(c => c && c.r <= 30 && pdGap(c.x, c.y) <= c.r + 1);
    PD.hw.push({ segs: sg, circ, back: (e0 + e1) / 2 < (d0 + d1) / 2, ip: ip && ip[0] >= a0 - 1 && ip[0] <= a1 + 1 && ip[1] >= b0 - 1 && ip[1] <= b1 + 1 ? [ip[0], ip[1]] : null, name: q.n || '' });
  });
  // значки крепежа на пласти (конфирмат, шкант, эксцентрик) — центр значка; в старых выгрузках (до 27.10) отверстий в данных
  // нет, и только по значку конфирмат / шкант можно померить (кухня 038_1, Алексей 30.10)
  const mk = []; for (const s of PD.segs) if (s.k === 'mk') mk.push(s.a[0], s.a[1], s.b[0], s.b[1]);
  PD.marks = pdGroups(mk).map(g => { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (let k = 0; k < g.length; k += 2) { a0 = Math.min(a0, g[k]); a1 = Math.max(a1, g[k]); b0 = Math.min(b0, g[k + 1]); b1 = Math.max(b1, g[k + 1]); }
    return a1 - a0 <= 30 && b1 - b0 <= 30 ? { x: (a0 + a1) / 2, y: (b0 + b1) / 2, d: Math.max(a1 - a0, b1 - b0) } : null; }).filter(Boolean);
  // Выгрузка кладёт значок на деталь, к пласти которой подходит отверстие, даже если оно уходит в соседнюю (минификсы передней
  // стенки ящика — на фасаде; тумба 030_6, Алексей 30.10). Есть список отверстий — значок только над отверстием, входящим в эту
  // деталь; нет (выгрузки до 27.10) — все значки, отличить не по чему
  if ((M.holes || []).length) {
    const near = m => PD.circs.some(c => Math.hypot(c.x - m.x, c.y - m.y) <= Math.max(2, m.d / 2 + 1));
    const drop = PD.marks.filter(m => !near(m));
    PD.marks = PD.marks.filter(near);
    if (drop.length) PD.segs = PD.segs.filter(s => s.k !== 'mk' || !drop.some(m => Math.hypot((s.a[0] + s.b[0]) / 2 - m.x, (s.a[1] + s.b[1]) / 2 - m.y) <= m.d / 2 + 1));
  }
  // цели прилипания: точки (центры, точки установки, углы) и линии (рёбра, оси каналов)
  const pk = new Set(); PD.pts = []; PD.lines = [];
  const addP = (x, y, what, pri) => { const key = Math.round(x * 5) + ',' + Math.round(y * 5); if (pk.has(key)) return; pk.add(key); PD.pts.push({ x, y, what, pri }); };
  for (const c2 of PD.circs) addP(c2.x, c2.y, 'отвір ⌀' + fmtN(c2.r * 2) + (c2.thr ? ' наскрізь' : '') + (c2.name ? ' · ' + c2.name : ''), 0);
  for (const h of PD.hw) {
    for (const c2 of h.circ) addP(c2.x, c2.y, 'отвір ⌀' + fmtN(c2.r * 2) + ' · ' + h.name, 0);
    if (!h.circ.length && h.ip) addP(h.ip[0], h.ip[1], 'точка встановлення · ' + h.name, 0);
  }
  for (const m of PD.marks) addP(m.x, m.y, 'центр кріплення (значок)', 0);
  // вырезы по контуру: центры дуг — точки, стороны — линии (от края до стороны паза — поперёк)
  for (const c2 of PD.conts) {
    for (const q of c2.cen) addP(q.x, q.y, 'центр дуги R' + fmtN(q.r) + ' · ' + (c2.name || 'виріз'), 0);
    const s = c2.segs;
    for (let k = 0; k + 3 < s.length; k += 4) PD.lines.push({ a: [s[k], s[k + 1]], b: [s[k + 2], s[k + 3]], what: 'край вирізу · ' + (c2.name || '') });
  }
  for (const sl of PD.slots) { addP(sl.a[0], sl.a[1], 'отвір у торець ⌀' + fmtN(sl.w) + (sl.name ? ' · ' + sl.name : ''), 0); PD.lines.push({ a: sl.a, b: sl.b, what: 'вісь отвору ⌀' + fmtN(sl.w) }); }
  for (const sg of PD.segs) if (sg.k !== 'mk') { addP(sg.a[0], sg.a[1], 'кут', 1); addP(sg.b[0], sg.b[1], 'кут', 1); PD.lines.push({ a: sg.a, b: sg.b, what: sg.k === 'v' ? 'край' : 'край (з того боку)' }); }
}
// рёбра формы фурнитуры в осях проекта (закрытые двери), один раз на деталь
const pdHwEdgeMemo = new Map();
function pdHwEdges(j) {
  if (pdHwEdgeMemo.has(j)) return pdHwEdgeMemo.get(j);
  const out = [], v = new THREE.Vector3();
  for (const m of parts[j].meshes) {
    let g = fEdges.get(m.geometry); if (!g) { g = new THREE.EdgesGeometry(m.geometry, 30); fEdges.set(m.geometry, g); }
    const a = g.attributes.position.array, mx = m.parent && m.parent !== parts[j].g ? m.parent.matrix : null;
    for (let k = 0; k + 2 < a.length; k += 3) { v.set(a[k], a[k + 1], a[k + 2]); if (mx) v.applyMatrix4(mx); out.push(v.x, v.y, v.z); }
  }
  pdHwEdgeMemo.set(j, out); return out;
}
// контур отверстия → отрезки на виде детали [ax,ay,bx,by,…] и центры дуг. Элемент выгрузки: [тип, x1,y1, x2,y2, cx,cy, r, ArcDir];
// тип 1 — отрезок, 2 — дуга (ArcDir false — по часовой, diag_25), 3 — круг. Точка (x, y) → мир: начало отверстия + x·X + y·Y крепежа
function pdContour(hc, h, P) {
  const W = (x, y) => P(h[0] + x * hc.x[0] + y * hc.y[0], h[1] + x * hc.x[1] + y * hc.y[1], h[2] + x * hc.x[2] + y * hc.y[2]);
  const segs = [], cen = [], pts = [];
  const add = (a, b) => { const A = W(a[0], a[1]), B = W(b[0], b[1]); segs.push(A[0], A[1], B[0], B[1]); pts.push([A[0], A[1]]); };
  for (const e of hc.e) {
    const [t, x1, y1, x2, y2, cx, cy, r0] = e, ccw = e[8] === true;
    if (t === 1 && x1 !== null) add([x1, y1], [x2, y2]);
    else if ((t === 2 || t === 3) && cx !== null) {
      const r = t === 3 ? r0 : Math.hypot(x1 - cx, y1 - cy); if (!(r > 0)) continue;
      let a1 = t === 3 ? 0 : Math.atan2(y1 - cy, x1 - cx), sw;
      if (t === 3) sw = Math.PI * 2;
      else { const a2 = Math.atan2(y2 - cy, x2 - cx); sw = ccw ? a2 - a1 : a1 - a2; while (sw <= 1e-9) sw += Math.PI * 2; if (!ccw) sw = -sw; }
      const n = Math.max(6, Math.ceil(Math.abs(sw) / (Math.PI / 16)));
      for (let k = 0; k < n; k++) {
        const u = a1 + sw * k / n, v = a1 + sw * (k + 1) / n;
        add([cx + r * Math.cos(u), cy + r * Math.sin(u)], [cx + r * Math.cos(v), cy + r * Math.sin(v)]);
      }
      const C = W(cx, cy); cen.push({ x: C[0], y: C[1], r });
    }
  }
  return { segs, cen, pts };
}
// отрезки [ax,ay,bx,by,…] → связные группы (по общим концам); каждая группа — плоский список точек концов
function pdGroups(s) {
  const id = new Map(), par = [], pts = [];
  const key = (x, y) => { const k = Math.round(x * 20) + ',' + Math.round(y * 20); let n = id.get(k); if (n === undefined) { n = par.length; id.set(k, n); par.push(n); pts.push(x, y); } return n; };
  const top = n => { while (par[n] !== n) n = par[n] = par[par[n]]; return n; };
  for (let k = 0; k + 3 < s.length; k += 4) { const a = top(key(s[k], s[k + 1])), b = top(key(s[k + 2], s[k + 3])); if (a !== b) par[a] = b; }
  const gr = new Map();
  for (let n = 0; n < par.length; n++) { const r = top(n); if (!gr.has(r)) gr.set(r, []); gr.get(r).push(pts[2 * n], pts[2 * n + 1]); }
  return [...gr.values()];
}
// группа — окружность? (точки на равном расстоянии от середины): центр и радиус
function pdCircle(g) {
  const n = g.length / 2; if (n < 6) return null;
  let cx = 0, cy = 0; for (let k = 0; k < g.length; k += 2) { cx += g[k]; cy += g[k + 1]; } cx /= n; cy /= n;
  let r0 = 1e9, r1 = 0, rs = 0;
  for (let k = 0; k < g.length; k += 2) { const r = Math.hypot(g[k] - cx, g[k + 1] - cy); r0 = Math.min(r0, r); r1 = Math.max(r1, r); rs += r; }
  const r = rs / n;
  // допуск 15 %: отверстия крепления замка TANDEM — неровный многоугольник (r 3,65…4,15; тумба 030_6, Алексей 30.10)
  return r >= 0.8 && r1 - r0 <= Math.max(0.3, r * 0.15) ? { x: cx, y: cy, r } : null;
}
// расстояние от точки до материала детали на виде (0 — на пласти), по треугольникам ближней пласти
function pdGap(x, y) {
  const f = PD.fill; let best = 1e9;
  for (let k = 0; k + 5 < f.length; k += 6) {
    const ax = f[k], ay = f[k + 1], bx = f[k + 2], by = f[k + 3], cx = f[k + 4], cy = f[k + 5];
    const s1 = (bx - ax) * (y - ay) - (by - ay) * (x - ax), s2 = (cx - bx) * (y - by) - (cy - by) * (x - bx), s3 = (ax - cx) * (y - cy) - (ay - cy) * (x - cx);
    if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)) return 0;
    for (const [px, py, qx, qy] of [[ax, ay, bx, by], [bx, by, cx, cy], [cx, cy, ax, ay]]) {
      const dx = qx - px, dy = qy - py, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - px) * dx + (y - py) * dy) / L2));
      best = Math.min(best, Math.hypot(px + t * dx - x, py + t * dy - y));
    }
  }
  return best;
}
// габарит фурнитуры в осях проекта при закрытых дверях (как отверстия выгрузки): форма × её расстановка
const pdHwMemo = new Map();
function pdHwBox(j) {
  if (pdHwMemo.has(j)) return pdHwMemo.get(j);
  const q = parts[j], b = new THREE.Box3();
  for (const m of q.meshes) {
    const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox.clone(); if (m.parent && m.parent !== q.g) bb.applyMatrix4(m.parent.matrix);   // расстановка формы (задана вручную)
    b.union(bb);
  }
  const r = b.isEmpty() ? null : b; pdHwMemo.set(j, r); return r;
}
function pdOpen(i) {
  PD.on = true; PD.i = i; PD.dims = []; PD.first = null;
  // сторона — та, что сейчас к смотрящему
  root.updateMatrixWorld(true);
  const c0 = pdFrame(i).c, eyeP = cam.position.clone().sub(root.position);
  PD.eye = eyeP.clone().sub(c0).normalize();
  const { n, c } = pdFrame(i, PD.eye);
  PD.side = n.dot(eyeP.sub(c)) >= 0 ? 1 : -1;
  pdBuild();
  const w = $('pdw'), p = parts[i], bb = PD.bb;
  w.classList.add('show');
  w.querySelector('.pdn b').textContent = (p.n || '(без назви)') + (p.d ? ' · № ' + p.d : '');
  PD.flip = false; pdSub();
  pdHint();
  try { history.pushState({ pd: 1 }, ''); } catch (e) {}   // «назад» на телефоне закрывает чертёж, а не страницу
  pdResize(); pdFit(); pdDraw();
}
function pdSub() {   // под названием: размеры детали и с какой стороны смотрим
  const bb = PD.bb;
  $('pdw').querySelector('.pdn small').textContent = fmtN(bb.W) + ' × ' + fmtN(bb.H) + ' × ' + fmtN(bb.T) + (PD.flip ? ' · інший бік' : '');
}
function pdClose(fromHistory) {
  if (!PD.on) return;
  PD.on = false; $('pdw').classList.remove('show');
  if (!fromHistory && history.state && history.state.pd) try { history.back(); } catch (e) {}
}
function pdHint(t) {
  const el = $('pdw').querySelector('.pdt');
  el.textContent = t || (PD.first ? 'друга точка' : 'розмір: торкніться двох точок — край, центр отвору, точка кріплення');
}
function pdResize() {
  const cv2 = pdC(), dpr = Math.min(devicePixelRatio || 1, 2);
  cv2.width = Math.round(innerWidth * dpr); cv2.height = Math.round(innerHeight * dpr);
  cv2.style.width = innerWidth + 'px'; cv2.style.height = innerHeight + 'px';
}
function pdArea() {   // место под чертёж: без шапки и строки подсказки
  const w = $('pdw'), top = w.querySelector('.pdh').getBoundingClientRect().bottom, bot = w.querySelector('.pdt').getBoundingClientRect().top;
  return { x0: 0, x1: innerWidth, y0: top, y1: bot };
}
function pdFit() {
  const a = pdArea(), bb = PD.bb, m = 28;
  PD.sc = Math.min((a.x1 - a.x0 - 2 * m) / Math.max(1, bb.W), (a.y1 - a.y0 - 2 * m) / Math.max(1, bb.H));
  PD.ox = (a.x0 + a.x1) / 2 - (bb.x0 + bb.x1) / 2 * PD.sc;
  PD.oy = (a.y0 + a.y1) / 2 + (bb.y0 + bb.y1) / 2 * PD.sc;
}
const pdS = (x, y) => [PD.ox + x * PD.sc, PD.oy - y * PD.sc];
const pdM = (sx, sy) => [(sx - PD.ox) / PD.sc, (PD.oy - sy) / PD.sc];
function pdDraw(snap) {
  const cv2 = pdC(), g = cv2.getContext('2d'), dpr = cv2.width / innerWidth;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, innerWidth, innerHeight);
  const line = (a, b) => { const A = pdS(a[0], a[1]), B = pdS(b[0], b[1]); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); };
  // деталь — белым по своей форме, рёбра поверх
  { const f = PD.fill; g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 0.6; g.lineJoin = 'round'; g.beginPath();
    for (let k = 0; k + 5 < f.length; k += 6) { const A = pdS(f[k], f[k + 1]), B = pdS(f[k + 2], f[k + 3]), C = pdS(f[k + 4], f[k + 5]); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.closePath(); }
    g.fill(); g.stroke(); }
  // фурнитура — своим контуром синим (за деталью — пунктиром); без кругов в контуре — крестик точки установки
  for (const h of PD.hw) {
    const s = h.segs; g.strokeStyle = 'rgba(43,108,176,.75)'; g.lineWidth = 0.9; g.setLineDash(h.back ? [4, 3] : []); g.beginPath();
    for (let k = 0; k + 3 < s.length; k += 4) { const A = pdS(s[k], s[k + 1]), B = pdS(s[k + 2], s[k + 3]); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); }
    g.stroke(); g.setLineDash([]);
    for (const c2 of h.circ) { const Q = pdS(c2.x, c2.y), r = c2.r * PD.sc; g.lineWidth = 0.6; g.beginPath();
      g.moveTo(Q[0] - r - 3, Q[1]); g.lineTo(Q[0] + r + 3, Q[1]); g.moveTo(Q[0], Q[1] - r - 3); g.lineTo(Q[0], Q[1] + r + 3); g.stroke(); }
    if (!h.circ.length && h.ip) { const Q = pdS(h.ip[0], h.ip[1]); g.strokeStyle = '#2b6cb0'; g.lineWidth = 1.3; g.beginPath();
      g.moveTo(Q[0] - 5, Q[1]); g.lineTo(Q[0] + 5, Q[1]); g.moveTo(Q[0], Q[1] - 5); g.lineTo(Q[0], Q[1] + 5); g.stroke(); }
  }
  g.lineCap = 'round';
  g.strokeStyle = '#b8c0c8'; g.lineWidth = 0.8; g.beginPath(); for (const s of PD.segs) if (s.k === 'mk') line(s.a, s.b); g.stroke();
  g.strokeStyle = '#7d8790'; g.lineWidth = 1; g.setLineDash([5, 4]); g.beginPath(); for (const s of PD.segs) if (s.k === 'h') line(s.a, s.b); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#111'; g.lineWidth = 1.6; g.beginPath(); for (const s of PD.segs) if (s.k === 'v') line(s.a, s.b); g.stroke();
  // отверстия в торец — пунктирным каналом с осью
  for (const sl of PD.slots) {
    const A = pdS(sl.a[0], sl.a[1]), B = pdS(sl.b[0], sl.b[1]), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
    const nx = -(B[1] - A[1]) / L * sl.w / 2 * PD.sc, ny = (B[0] - A[0]) / L * sl.w / 2 * PD.sc;
    g.strokeStyle = '#16427f'; g.lineWidth = 1; g.setLineDash([4, 3]); g.beginPath();
    g.moveTo(A[0] + nx, A[1] + ny); g.lineTo(B[0] + nx, B[1] + ny); g.lineTo(B[0] - nx, B[1] - ny); g.lineTo(A[0] - nx, A[1] - ny); g.stroke();
    g.setLineDash([8, 3, 2, 3]); g.lineWidth = 0.7; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); g.setLineDash([]);
  }
  // вырезы по контуру (паз, замочная скважина) — тем же синим, с той стороны — пунктиром
  for (const c2 of PD.conts) {
    const s = c2.segs; g.strokeStyle = '#16427f'; g.lineWidth = 1.2; g.setLineDash(c2.solid ? [] : [3, 2]); g.beginPath();
    for (let k = 0; k + 3 < s.length; k += 4) { const A = pdS(s[k], s[k + 1]), B = pdS(s[k + 2], s[k + 3]); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); }
    g.stroke(); g.setLineDash([]);
  }
  // отверстия поперёк: сплошной кружок — со стороны взгляда / насквозь, пунктир — с той стороны; ⌀ — когда кружок заметен
  g.font = '600 12px system-ui, sans-serif'; g.textBaseline = 'middle';
  for (const c2 of PD.circs) {
    const Q = pdS(c2.x, c2.y), r = Math.max(1.5, c2.r * PD.sc);
    g.strokeStyle = '#16427f'; g.lineWidth = 1.2; g.setLineDash(c2.solid ? [] : [3, 2]);
    g.beginPath(); g.arc(Q[0], Q[1], r, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    g.lineWidth = 0.6; g.beginPath(); g.moveTo(Q[0] - r - 3, Q[1]); g.lineTo(Q[0] + r + 3, Q[1]); g.moveTo(Q[0], Q[1] - r - 3); g.lineTo(Q[0], Q[1] + r + 3); g.stroke();
    if (r >= 5) { g.fillStyle = '#16427f'; g.fillText('⌀' + fmtN(c2.r * 2), Q[0] + r + 4, Q[1] - r - 2); }
  }
  // размеры
  for (const dm of PD.dims) pdDimDraw(g, dm);
  if (PD.first) { const Q = pdS(PD.first.x, PD.first.y); g.fillStyle = '#e0301e'; g.beginPath(); g.arc(Q[0], Q[1], 5, 0, Math.PI * 2); g.fill(); }
  if (snap) {
    const Q = pdS(snap.x, snap.y); g.strokeStyle = '#e0301e'; g.lineWidth = 2; g.beginPath();
    g.moveTo(Q[0] - 11, Q[1]); g.lineTo(Q[0] + 11, Q[1]); g.moveTo(Q[0], Q[1] - 11); g.lineTo(Q[0], Q[1] + 11); g.stroke();
  }
}
// размер можно отодвинуть пальцем поперёк (Алексей 30.10: два размера на одной линии — непонятно, что от чего): концы остаются
// на своих точках, к ним — тонкие выносные линии. dm.off — сдвиг в мм модели поперёк размера
function pdDimEnds(dm) {
  const dx = dm.b[0] - dm.a[0], dy = dm.b[1] - dm.a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, o = dm.off || 0;
  return [[dm.a[0] + nx * o, dm.a[1] + ny * o], [dm.b[0] + nx * o, dm.b[1] + ny * o], [nx, ny]];
}
function pdDimAt(sx, sy) {
  const R = TOUCH ? 18 : 9;
  for (let k = PD.dims.length - 1; k >= 0; k--) {
    const [a, b] = pdDimEnds(PD.dims[k]), A = pdS(a[0], a[1]), B = pdS(b[0], b[1]), dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((sx - A[0]) * dx + (sy - A[1]) * dy) / L2));
    if (Math.hypot(A[0] + t * dx - sx, A[1] + t * dy - sy) <= R) return PD.dims[k];
  }
  return null;
}
function pdDimDraw(g, dm) {
  const [a, b] = pdDimEnds(dm), A0 = pdS(dm.a[0], dm.a[1]), B0 = pdS(dm.b[0], dm.b[1]);
  const A = pdS(a[0], a[1]), B = pdS(b[0], b[1]), L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  if (L < 1) return;
  const ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L;
  if (dm.off) { g.strokeStyle = '#1f5fbf'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(A0[0], A0[1]); g.lineTo(A[0], A[1]); g.moveTo(B0[0], B0[1]); g.lineTo(B[0], B[1]); g.stroke(); }
  g.strokeStyle = '#1f5fbf'; g.fillStyle = '#1f5fbf'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
  for (const [P0, s] of [[A, 1], [B, -1]]) {
    g.beginPath(); g.moveTo(P0[0], P0[1]);
    g.lineTo(P0[0] + s * ux * 9 - uy * 3.5, P0[1] + s * uy * 9 + ux * 3.5); g.lineTo(P0[0] + s * ux * 9 + uy * 3.5, P0[1] + s * uy * 9 - ux * 3.5); g.closePath(); g.fill();
  }
  // число — над линией (у вертикальной — слева), чтобы не закрывать центры отверстий на самой линии
  let nx = uy, ny = -ux; if (ny > 0 || (Math.abs(ny) < 0.01 && nx > 0)) { nx = -nx; ny = -ny; }
  const t = fmtN(dm.val);
  g.font = '600 14px system-ui, sans-serif'; const tw = g.measureText(t).width, off = 13 + Math.abs(nx) * tw / 2;
  const mx = (A[0] + B[0]) / 2 + nx * off, my = (A[1] + B[1]) / 2 + ny * off;
  g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = '#1f5fbf'; g.lineWidth = 1;
  g.beginPath(); g.rect(mx - tw / 2 - 5, my - 10, tw + 10, 20); g.fill(); g.stroke();
  g.fillStyle = '#16427f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, mx, my + 0.5); g.textAlign = 'left';
}
// ближайшая цель у касания: точки важнее линий; на линии — ближайшая точка, сама линия запоминается (размер поперёк края)
// Углы — только при касании прямо в угол: у края их много, и палец цеплялся за угол вместо края — выходил размер «до точки»
// по ширине и высоте вместо размера до границы (Алексей 30.10)
function pdSnap(sx, sy) {
  const R = TOUCH ? 26 : 14, RC = TOUCH ? 10 : 6;
  let best = null, bd = R;
  for (const q of PD.pts) { if (q.pri) continue; const Q = pdS(q.x, q.y), d = Math.hypot(Q[0] - sx, Q[1] - sy); if (d < bd) { bd = d; best = { x: q.x, y: q.y, what: q.what }; } }
  if (best) return best;
  bd = RC;
  for (const q of PD.pts) { if (!q.pri) continue; const Q = pdS(q.x, q.y), d = Math.hypot(Q[0] - sx, Q[1] - sy); if (d < bd) { bd = d; best = { x: q.x, y: q.y, what: q.what }; } }
  if (best) return best;
  bd = R;
  for (const l of PD.lines) {
    const A = pdS(l.a[0], l.a[1]), B = pdS(l.b[0], l.b[1]), dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((sx - A[0]) * dx + (sy - A[1]) * dy) / L2)), px = A[0] + t * dx, py = A[1] + t * dy, d = Math.hypot(px - sx, py - sy);
    if (d < bd) { bd = d; const m = pdM(px, py); best = { x: m[0], y: m[1], what: l.what, line: l }; }
  }
  return best;
}
function pdPick(sx, sy) {
  const q = pdSnap(sx, sy);
  if (!q) { if (PD.first) { PD.first = null; pdHint('першу точку скасовано'); } else pdHint('поруч немає точки — торкніться ближче до краю, отвору чи кріплення'); pdDraw(); return; }
  if (!PD.first) { PD.first = q; pdHint('друга точка · перша: ' + q.what); pdDraw(); return; }
  const a = PD.first, b = q; PD.first = null;
  const perp = (L, P0) => {                                  // от точки до края — поперёк края
    const dx = L.b[0] - L.a[0], dy = L.b[1] - L.a[1], L2 = dx * dx + dy * dy || 1, t = ((P0.x - L.a[0]) * dx + (P0.y - L.a[1]) * dy) / L2;
    const F = [L.a[0] + t * dx, L.a[1] + t * dy]; return { a: F, b: [P0.x, P0.y], val: Math.hypot(P0.x - F[0], P0.y - F[1]) };
  };
  const par = (L1, L2) => { const d1 = [L1.b[0] - L1.a[0], L1.b[1] - L1.a[1]], d2 = [L2.b[0] - L2.a[0], L2.b[1] - L2.a[1]];
    return Math.abs(d1[0] * d2[1] - d1[1] * d2[0]) < 0.02 * Math.hypot(...d1) * Math.hypot(...d2); };
  let add = [];
  if (a.line && (!b.line || par(a.line, b.line))) add.push(perp(a.line, b));
  else if (b.line) add.push(perp(b.line, a));
  else {                                                     // две точки — по ширине и по высоте
    const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
    if (dx >= 0.05) add.push({ a: [a.x, a.y], b: [b.x, a.y], val: dx });
    if (dy >= 0.05) add.push({ a: [b.x, a.y], b: [b.x, b.y], val: dy });
  }
  add = add.filter(d => d.val >= 0.05);
  if (!add.length) { pdHint('точки збігаються — розміру немає'); pdDraw(); return; }
  PD.dims.push(...add);
  pdHint(add.map(d => fmtN(d.val)).join(' × ') + ' · ' + a.what + ' → ' + b.what);
  pdDraw();
}
function wirePd() {
  const w = $('pdw'), cv2 = pdC();
  $('pdX').innerHTML = ICON.x; $('pdX').title = 'закрити креслення';
  // словами, не значком симметрии (Алексей 30.10: «интуитивно непонятно»)
  $('pdFlip').innerHTML = ICON.flip + '<span>інший бік</span>'; $('pdFlip').title = 'подивитися деталь з іншого боку'; $('pdFlip').classList.add('txt');
  $('pdClr').innerHTML = ICON.trash; $('pdClr').title = 'стерти розміри';
  $('pdX').onclick = () => pdClose(false);
  $('pdClr').onclick = () => { PD.dims = []; PD.first = null; pdHint(); pdDraw(); };
  // перевернули — размеры в осях той стороны больше не годятся
  $('pdFlip').onclick = () => { PD.side = -PD.side; PD.flip = !PD.flip; PD.dims = []; PD.first = null; pdBuild(); pdFit(); pdSub(); pdHint(); pdDraw(); };
  addEventListener('popstate', () => { if (PD.on) pdClose(true); });
  addEventListener('resize', () => { if (!PD.on) return; pdResize(); pdFit(); pdDraw(); });
  addEventListener('keydown', e => { if (!PD.on) return; e.stopImmediatePropagation(); if (e.key === 'Escape') pdClose(false); }, true);   // модель под чертежом клавиш не слышит
  const ptr = new Map(); let st = null;
  cv2.addEventListener('pointerdown', e => {
    try { cv2.setPointerCapture(e.pointerId); } catch (er) {}
    ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.size === 1) st = { x: e.clientX, y: e.clientY, ox: PD.ox, oy: PD.oy, moved: false, dim: pdDimAt(e.clientX, e.clientY) };
    else if (ptr.size === 2) { const [p1, p2] = [...ptr.values()]; st = { pinch: true, d: Math.hypot(p2.x - p1.x, p2.y - p1.y), mx: (p1.x + p2.x) / 2, my: (p1.y + p2.y) / 2, sc: PD.sc, ox: PD.ox, oy: PD.oy, moved: true }; }
  });
  cv2.addEventListener('pointermove', e => {
    if (!ptr.has(e.pointerId)) { if (!TOUCH) pdDraw(pdSnap(e.clientX, e.clientY)); return; }
    ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!st) return;
    if (st.pinch && ptr.size >= 2) {
      const [p1, p2] = [...ptr.values()], d = Math.hypot(p2.x - p1.x, p2.y - p1.y), mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      const k = Math.max(0.05, Math.min(400, st.sc * d / (st.d || 1))) / st.sc;
      PD.sc = st.sc * k; PD.ox = mx - (st.mx - st.ox) * k; PD.oy = my - (st.my - st.oy) * k; pdDraw(); return;
    }
    if (!st.pinch) {
      if (!st.moved && Math.hypot(e.clientX - st.x, e.clientY - st.y) < 8) return;
      st.moved = true;
      if (st.dim) {                                          // потянули размер — отодвигается поперёк, концы на месте
        const dm = st.dim, n = pdDimEnds(dm)[2], p = pdM(e.clientX, e.clientY);
        dm.off = (p[0] - dm.a[0]) * n[0] + (p[1] - dm.a[1]) * n[1];
      } else { PD.ox = st.ox + e.clientX - st.x; PD.oy = st.oy + e.clientY - st.y; }
      pdDraw();
    }
  });
  const up = e => {
    if (!ptr.has(e.pointerId)) return;
    ptr.delete(e.pointerId);
    if (st && !st.moved && !st.pinch && e.type === 'pointerup') pdPick(e.clientX, e.clientY);
    if (!ptr.size) st = null;
    else if (st && st.pinch) { const [p] = [...ptr.values()]; st = { x: p.x, y: p.y, ox: PD.ox, oy: PD.oy, moved: true }; }
  };
  cv2.addEventListener('pointerup', up); cv2.addEventListener('pointercancel', up);
  cv2.addEventListener('wheel', e => {
    e.preventDefault();
    const k = Math.exp(-e.deltaY * 0.0015), sc = Math.max(0.05, Math.min(400, PD.sc * k)), kk = sc / PD.sc;
    PD.ox = e.clientX - (e.clientX - PD.ox) * kk; PD.oy = e.clientY - (e.clientY - PD.oy) * kk; PD.sc = sc; pdDraw();
  }, { passive: false });
  w.addEventListener('contextmenu', e => e.preventDefault());
}

// ---------------- креслення: кадры для отчёта Федосова (Алексей 04.10) ----------------
// Только компьютер и только файл-страница из «Заказы» (модель внутри файла): по ссылке у заказчика вкладки нет.
// Кадр = один файл: лист — SVG (вектор, рёбра и размеры), снимок — PNG (как на экране). Кладутся в папки зоны, откуда
// их берёт отчёт (пресет «Заказчику», источник «Динамический»): <заказ>\5. Креслення\Чертежи для отчета(wmf)\<зона>
// и …\Визуализация\<зона>, имена «01 — …» по порядку. Пишет локальный сервер (127.0.0.1:8765, /draw/…).
// Лист — бумага А3 (400 × 283 мм), привязан к модели: колесо и сдвиг приближают лист целиком — линии, цифры и рамку
// вместе, на экране ровно то, что будет на бумаге. Масштаб чертежа (мм модели на мм бумаги) — по виду или закреплённый.
// В «линиях» модель не вращается: только строгие виды (кнопки, грани кубика). Невидимого на листе нет: детали белые и
// закрывают то, что за ними и внутри них; видимость каждого ребра проверяется по глубине кадра, точка за точкой.
// Размеры на листе — по правилам чертежа (Алексей 04.10): засечки или стрелки, число вдоль линии, шрифт как в Базисе,
// на каждом виде — только размеры этого вида; ручки: концы прилипают к углам и линиям, середина отводит линию поперёк.
const LOCAL = window.__LOCAL || null;
const DRAW_OK = !!window.__MODEL && !TOUCH;
const SRV = 'http://127.0.0.1:8765';
const SHEET_W = 400, SHEET_H = 283;
const SCALES = [2, 2.5, 4, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 75, 100];
const DFONT = 'Sofia Sans Condensed';
const DIR_DRAW = LOCAL ? LOCAL.order + '\\5. Креслення\\Чертежи для отчета(wmf)\\' + LOCAL.zone : '';
const DIR_SHOT = LOCAL ? LOCAL.order + '\\5. Креслення\\Визуализация\\' + LOCAL.zone : '';
const DRAW_MAT = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const DRAW_SEL = DRAW_MAT.clone(); DRAW_SEL.color.setHex(0xd4e3f3);
const DRAW_GLASS = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });   // стекло не закрывает то, что за ним
// глубина кадра — 24 бита в цвете точки (свой простой материал, без упаковок three — одинаково в любой версии)
const DEPTH_MAT = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
  vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'void main(){ float v = floor(gl_FragCoord.z * 16777215.0 + 0.5); float r = floor(v / 65536.0);' +
    ' float g = floor((v - r * 65536.0) / 256.0); float b = v - r * 65536.0 - g * 256.0; gl_FragColor = vec4(r / 255.0, g / 255.0, b / 255.0, 1.0); }' });
let drawLines = true, drawFix = 0, drawN = 20, sheetC = null;   // линии/цвет; закреплённый масштаб; масштаб листа; середина листа
let dimEnd = 'tick'; try { dimEnd = localStorage.getItem('drawDimEnd') || 'tick'; } catch (e) {}
let drawHid = true; try { drawHid = localStorage.getItem('drawHid') !== '0'; } catch (e) {}   // невидимые линии в кресленні
let drawTool = null, tpts = [], tAxis = null, tLine = 0, tSide = 1, chainPrev = null, preview = null, selDim = null;
let metalCur = null;                                       // лист металла: узел полуфабриката, который сейчас на листе
let texList = null, texCur = null;                         // переход текстуры: группы шпона и та, что на листе (metalCur = её номер листа)
let joinList = null, joinCur = null;                       // столярка: рамочные фасады по изделиям и то, что на листе
const autoFlags = {};                                      // авторазмеры по видам: { mod, all }
const drawFiles = { d: [], s: [] };                        // что лежит в папках отчёта
const fEdges = new Map();
const V3 = () => new THREE.Vector3();
const toScr = v => { const s = v.clone().project(cam); return [(s.x + 1) / 2 * innerWidth, (1 - s.y) / 2 * innerHeight]; };
const fmtN = n => String(Math.round(n * 10) / 10).replace('.', ',');
// рёбра фурнитуры — только для креслення (на экране у фурнитуры рёбер нет): одна копия на форму
function drawEdgesFor(p) {
  if (p.dEdges) return p.dEdges;
  p.dEdges = []; p.dHid = [];
  if (p.isF) for (const m of p.meshes) {
    let g = fEdges.get(m.geometry);
    if (!g) { g = new THREE.EdgesGeometry(m.geometry, 30); fEdges.set(m.geometry, g); }
    const ln = new THREE.LineSegments(g, EDGE); ln.visible = false; m.parent.add(ln); p.dEdges.push(ln);
    const lh = new THREE.LineSegments(g, EDGE_HID); lh.visible = false; lh.renderOrder = -1; m.parent.add(lh); p.dHid.push(lh);   // за деталью — светлой
  }
  return p.dEdges;
}
const isGlassMesh = m => m.userData.mat ? m.userData.glass : !!(m.material.userData.base || m.material).transparent;
// направления вида: вправо и вверх на экране — какие оси модели (буква и знак)
function viewDir() { return cam.getWorldDirection(V3()); }
function viewAxes() {
  cam.updateMatrixWorld();
  const r = V3().setFromMatrixColumn(cam.matrixWorld, 0), u = V3().setFromMatrixColumn(cam.matrixWorld, 1);
  const big = v => ['x', 'y', 'z'].reduce((p, q) => Math.abs(v[q]) > Math.abs(v[p]) ? q : p, 'x');
  const R = big(r), U = big(u);
  return { R, U, D: ['x', 'y', 'z'].find(q => q !== R && q !== U), rs: Math.sign(r[R]) || 1, us: Math.sign(u[U]) || 1 };
}
function perpAxis(axis) { const { R, U } = viewAxes(); return AX[axis === R ? U : R].clone(); }
function viewKey() { const d = viewDir(); return [d.x, d.y, d.z].map(v => Math.round(v * 100)).join(','); }
function flags() { const k = viewKey(); return autoFlags[k] || (autoFlags[k] = { mod: false, all: false }); }
// размер принадлежит виду, на котором поставлен; старые (без вида) — если лежат в плоскости вида
function dimHere(dm, any) {
  if (dm.hid && any !== true) return false;                  // скрытый авторазмер листа металла (удалить = скрыть) — не рисуется, но живёт
  if ((dm.mk ?? null) !== metalCur) return false;           // размеры листа металла — только на своём листе (и наоборот)
  // лист «с фасадами» и лист «без фасадов» — у каждого свои размеры (габариты на листе без фасадов не повторяются)
  if (dm.fs !== undefined && dm.fs !== hideFac) return false;
  const d = viewDir();
  if (dm.vdir) return dm.vdir.dot(d) > 0.99;
  return !!dm.axis && Math.abs(AX[dm.axis].dot(d)) < 0.1;
}

function setDraw(on) {
  if (on === drawOn) return;
  if (on) { closePop(); findOff(); if (NOTE.on) noteSet(false); mode(1); if (ruler) stopRuler(); }
  else metalOff();                                          // из листа металла — вернуть спрятанное
  if (on && LED.on) ledSet(false);
  drawOn = on;
  clipApply();                                              // разрез вида — только в кресленні
  document.documentElement.classList.toggle('draw', on);
  setOn('bDraw', on);
  for (const id of ['bMode', 'bRuler']) $(id).style.display = on ? 'none' : '';
  // подсказка живёт в строке внизу, пока открыто креслення; вышли — обратно к значкам
  const st = $('st'); if (on) $('dstat').insertBefore(st, $('dstat').querySelector('.sr')); else $('bar').appendChild(st);
  setTool(null);
  for (const dm of dims) if (dm.g) dm.g.visible = dimsShown && !on;
  syncRoom();                                               // стены помещения — в кресленні не рисуются
  if (on) { frameName = L('n_front'); renderPanel(); applyLook(); layout(); strictView(0, 0); checkFolders(); freeLoad(); }
  else { selDim = null; closeFly(); applyLook(); $('dpanel').replaceChildren(); $('dsvg').replaceChildren(); placeCtx(); layout(); updRuler(); }
  syncTools(); need();
}
// вид в кресленні: «линии» — белые детали, чёрные рёбра, без перспективы; «цвет» — как обычно (для снимков)
function applyLook() {
  const L = drawOn && drawLines;
  for (const p of parts) {
    for (const m of p.meshes) {
      if (L) {
        if (!m.userData.mat) { m.userData.mat = m.material; m.userData.glass = !!(m.material.userData.base || m.material).transparent; }
        m.material = m.userData.glass ? DRAW_GLASS : DRAW_MAT;
      } else if (m.userData.mat) { m.material = m.userData.mat; delete m.userData.mat; }
    }
    // рёбра фурнитуры: в 3D всегда (иначе в «линиях» она пропадает), в кресленні — только в режиме «линии»
    if (p.isF) { for (const l of drawEdgesFor(p)) l.visible = L || !drawOn; for (const l of p.dHid) l.visible = (L && drawHid) || (!drawOn && curMode === 3); }
  }
  for (const o of markObjs) o.visible = !drawOn;
  // невидимые линии (Алексей 08.10: «мне нужно понимание и передавать в чертёж»): светлые, там где линию закрывает деталь
  for (const l of hidEdges) l.visible = (L && drawHid && !l.userData.mark) || (!drawOn && curMode === 3);
  EDGE_HID.color.setHex(L ? 0xa9b1ba : 0x9aa4ae); EDGE_HID.opacity = L ? 0.75 : 0.45;
  EDGE.color.setHex(L ? 0x000000 : 0x0c0e11); EDGE.opacity = L ? 1 : 0.92;
  document.documentElement.classList.toggle('dlines', L);
  $('bCam').style.display = L ? 'none' : '';
  if (L && view.persp) setPersp(false);
  paint(); syncPanel();
}
// ---------- лист: прямоугольник бумаги в плоскости вида, стоит на модели ----------
const pxPerPaper = () => drawN * innerHeight / viewHeight();          // точек экрана на мм бумаги
function sheetRect() {
  cam.updateMatrixWorld();
  const r = V3().setFromMatrixColumn(cam.matrixWorld, 0), u = V3().setFromMatrixColumn(cam.matrixWorld, 1);
  const hw = SHEET_W * drawN / 2, hh = SHEET_H * drawN / 2;
  const a = toScr(sheetC.clone().addScaledVector(r, -hw).addScaledVector(u, hh)), b = toScr(sheetC.clone().addScaledVector(r, hw).addScaledVector(u, -hh));
  return { x0: a[0], y0: a[1], w: b[0] - a[0], h: b[1] - a[1] };
}
// масштаб по виду: видимое с полями под размеры (22 мм бумаги с каждой стороны) влезает в лист; любое число, не только стандартное
function fitSheet() {
  const b = visibleBox(false); if (b.isEmpty()) return;
  if (clipPl) {                                             // разрез вида по оси — лист по оставшемуся
    const nn = clipPl.normal, ax = ['x', 'y', 'z'].find(q => Math.abs(nn[q]) > 0.999);
    if (ax) { const c = -clipPl.constant / nn[ax]; if (nn[ax] > 0) b.min[ax] = Math.max(b.min[ax], c); else b.max[ax] = Math.min(b.max[ax], c); }
    if (b.isEmpty()) return;
  }
  const c = b.getCenter(V3()); view.target.copy(c); place(); cam.updateMatrixWorld();
  const right = V3().setFromMatrixColumn(cam.matrixWorld, 0), up = V3().setFromMatrixColumn(cam.matrixWorld, 1);
  let w = 0, h = 0;
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
    const d = new THREE.Vector3(x, y, z).sub(c); w = Math.max(w, Math.abs(d.dot(right))); h = Math.max(h, Math.abs(d.dot(up)));
  }
  const m = 22;
  drawN = drawFix || Math.ceil(Math.max(2 * w / (SHEET_W - 2 * m), 2 * h / (SHEET_H - 2 * m)) * 10) / 10;
  sheetC = c.clone();
  fitView();
}
// показать лист целиком в свободном месте экрана
function fitView() {
  if (!sheetC) return;
  const fr = freeRect(), fw = fr.x1 - fr.x0 - 40, fh = fr.y1 - fr.y0 - 40;
  const mmpp = Math.max(SHEET_W * drawN / fw, SHEET_H * drawN / fh);
  view.target.copy(sheetC); view.dist = mmpp * innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(persp.fov / 2)));
  place();
}
function drawInfo() {
  if (!sheetC) return;
  const S = sheetRect(), el = $('sheet');
  el.style.left = S.x0 + 'px'; el.style.top = S.y0 + 'px'; el.style.width = S.w + 'px'; el.style.height = S.h + 'px';
  const txt = view.persp ? L('noScale') : 'М 1:' + fmtN(drawN);
  el.firstChild.textContent = txt;
  const t = $('dScaleNow'); if (t) t.textContent = txt + (view.persp ? '' : ' (' + L(drawFix ? 'fixed' : 'byView') + ')');
  const sr = document.querySelector('#dstat .sr'), cv0 = curView();
  if (sr) sr.textContent = [cv0 ? L('n_' + cv0) + (hideFac ? L('n_nofac') : '') : '', txt, LOCAL ? LOCAL.zone : ''].filter(Boolean).join('   ·   ');
  drawOverlay();
}
function placeSheet() { drawInfo(); }
// ---------- размер на листе: линии, засечки/стрелки, число ----------
// toP — точка модели → [x, y] в единицах вывода; k — единиц вывода на мм бумаги (экран: точки, файл: 1)
function angPrims(dm, toP, k) {
  const c = toP(dm.ang.c), pa = toP(dm.a), pb = toP(dm.b), pp = toP(dm.ang.p);
  const ra = Math.hypot(pa[0] - c[0], pa[1] - c[1]), rb = Math.hypot(pb[0] - c[0], pb[1] - c[1]);
  if (ra < 0.5 * k || rb < 0.5 * k) return null;             // сторона вдоль взгляда — на этом виде угла нет
  const a1 = Math.atan2(pa[1] - c[1], pa[0] - c[0]);
  let d = Math.atan2(pb[1] - c[1], pb[0] - c[0]) - a1;
  while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  if (Math.abs(d) < 1e-3) return null;
  const R = Math.max(4 * k, Math.hypot(pp[0] - c[0], pp[1] - c[1])), at = (t, r) => [c[0] + (r || R) * Math.cos(t), c[1] + (r || R) * Math.sin(t)];
  const L = [], T = [], F = [], N = Math.max(8, Math.ceil(Math.abs(d) * 24)), a2 = a1 + d;
  for (let i = 0; i < N; i++) { const p = at(a1 + d * i / N), q = at(a1 + d * (i + 1) / N); L.push([p[0], p[1], q[0], q[1]]); }
  // выносные — по сторонам угла, если дуга дальше конца стороны (зазор 1 мм от детали, 2 мм за дугу)
  for (const [r0, t] of [[ra, a1], [rb, a2]]) if (R > r0 + 0.3 * k) { const p = at(t, r0 + k), q = at(t, R + 2 * k); L.push([p[0], p[1], q[0], q[1]]); }
  const sg = Math.sign(d);
  for (const [t, s] of [[a1, sg], [a2, -sg]]) {               // концы дуги: касательная внутрь дуги
    const p = at(t), ex = -Math.sin(t) * s, ey = Math.cos(t) * s;
    if (dimEnd === 'tick') { const h = 1.5 * k / Math.SQRT2, tx = (ex + ey) * h, ty = (ey - ex) * h; T.push([p[0] - tx, p[1] - ty, p[0] + tx, p[1] + ty]); }
    else { const AL = Math.min(3 * k, R * Math.abs(d) / 3), AW = AL * 0.28, bx = p[0] + ex * AL, by = p[1] + ey * AL; F.push([p[0], p[1], bx - ey * AW, by + ex * AW, bx + ey * AW, by - ex * AW]); }
  }
  const tm = a1 + d / 2, deg = Math.abs(d) * 180 / Math.PI, tp = at(tm), tx = at(tm, R + 2.6 * k);
  const txt = dm.text != null ? String(dm.text) : String(Math.round(deg * 10) / 10).replace('.', ',') + '°';
  return { L, T, F, txt, x: tx[0], y: tx[1] + 1.2 * k, ang: 0, pa, pb, tp, col: dm.col, fsz: dm.fsz };
}
function dimPrims(dm, toP, k) {
  if (dm.ang) return angPrims(dm, toP, k);
  const L = [], T = [], F = [];
  let pa, pb, pa2, pb2, val;
  if (dm.axis) {
    const u0 = AX[dm.axis], tl = dm.b.clone().sub(dm.a).dot(u0), a2 = dm.a.clone().add(dm.off), b2 = a2.clone().addScaledVector(u0, tl);
    pa = toP(dm.a); pb = toP(dm.b); pa2 = toP(a2); pb2 = toP(b2); val = tl;
  } else { pa = pa2 = toP(dm.a); pb = pb2 = toP(dm.b); val = dm.a.distanceTo(dm.b); }
  let ex = pb2[0] - pa2[0], ey = pb2[1] - pa2[1];
  const Ln = Math.hypot(ex, ey);
  if (Ln < (dm.small ? 1e-3 : 0.5) * k) return null;      // размер вдоль взгляда — на листе точка (зазор перехода текстуры 2 мм — рисуется)
  ex /= Ln; ey /= Ln;
  if (ex < -1e-6 || (Math.abs(ex) < 1e-6 && ey > 0)) { ex = -ex; ey = -ey; }   // читается слева направо / снизу вверх
  if (dm.axis) for (const [p, p2] of [[pa, pa2], [pb, pb2]]) {   // выносные: зазор 1 мм от детали, 2 мм за размерную линию
    const wx = p2[0] - p[0], wy = p2[1] - p[1], wl = Math.hypot(wx, wy);
    if (wl < 0.3 * k) continue;
    const g0 = wl > 3 * k ? k : 0;
    L.push([p[0] + wx / wl * g0, p[1] + wy / wl * g0, p2[0] + wx / wl * 2 * k, p2[1] + wy / wl * 2 * k]);
  }
  const tick = dimEnd === 'tick', ov = tick && dm.axis ? 2 * k : 0, sg = (pb2[0] - pa2[0]) * ex + (pb2[1] - pa2[1]) * ey >= 0 ? 1 : -1;
  L.push([pa2[0] - ex * ov * sg, pa2[1] - ey * ov * sg, pb2[0] + ex * ov * sg, pb2[1] + ey * ov * sg]);
  if (tick) {                                             // засечка: 3 мм под 45° к линии
    const s = 1.5 * k / Math.SQRT2, tx = (ex + ey) * s, ty = (ey - ex) * s;
    for (const p of [pa2, pb2]) T.push([p[0] - tx, p[1] - ty, p[0] + tx, p[1] + ty]);
  } else {
    const AL = Math.min(3 * k, Ln / 3), AW = AL * 0.28;
    for (const [p, s] of [[pa2, sg], [pb2, -sg]]) {
      const bx = p[0] + ex * AL * s, by = p[1] + ey * AL * s;
      F.push([p[0], p[1], bx - ey * AW, by + ex * AW, bx + ey * AW, by - ex * AW]);
    }
  }
  const ang = Math.atan2(ey, ex) * 180 / Math.PI, r = ang * Math.PI / 180;
  const tp = [(pa2[0] + pb2[0]) / 2, (pa2[1] + pb2[1]) / 2];
  // на листе — до целого (Алексей 06.10: сотые заказчика путают; цепочка может не сойтись с общим на мм — так и оставить)
  const txt = dimText(dm, dm.text != null ? String(dm.text) : String(Math.round(Math.abs(val))));
  // лист металла: число шире интервала («30» у основания цепочки) — вынести за интервал в сторону от базы (Алексей 27.10)
  if (dm.mk != null && dm.axis) {
    const tw = txt.length * (dm.fsz || 3.5) * 0.55 * k;
    if (Ln < tw + 2 * k) { const sh = sg * (Ln / 2 + tw / 2 + 1.5 * k); tp[0] += ex * sh; tp[1] += ey * sh; }
    else if (dm.stag) { const sh = dm.stag * (tw * 0.6 + 1 * k); tp[0] += ex * sh; tp[1] += ey * sh; }   // шахматный порядок соседних рядов
  }
  const fz = (dm.fsz || 3.5) * k, fx = dm.fx || {}, nx = Math.sin(r), ny = -Math.cos(r);
  return { L, T, F, txt, x: tp[0] + nx * k, y: tp[1] + ny * k, ang, pa, pb, tp, col: dm.col, fsz: dm.fsz, hand: dm.text != null && !(dm.auto === true && dm.text === dm.text0),
           over: fx.over || '', ox: tp[0] + nx * (k + fz * 1.12), oy: tp[1] + ny * (k + fz * 1.12),      // уточнение над числом
           under: fx.under || '', ux: tp[0] - nx * (fz * 0.82 + 0.6 * k), uy: tp[1] - ny * (fz * 0.82 + 0.6 * k) };   // уточнение под размерной линией
}
// Текст размера собирается из частей (окно «Изменить размер», ТЗ v3, п. 17): перед числом (⌀, □, M, R, Сфера, любой текст),
// число, после числа, отклонение (± / верхнее и нижнее / посадка), «*» у справочного. Число — из модели; переписанное рукой
// остаётся, но подсвечивается на экране и попадает в замечания.
function dimText(dm, num) {
  const x = dm.fx; if (!x) return num;
  const t = x.tol || {}, tol = t.t === 'sym' && t.a ? '±' + t.a : t.t === 'dev' && (t.a || t.b) ? ' (' + (t.a || '0') + ' / ' + (t.b || '0') + ')' : t.t === 'fit' && t.a ? ' ' + t.a : '';
  return (x.pre || '') + num + (x.suf || '') + tol + (x.ref ? '*' : '');
}
function dimSvg(g, k, o) {
  const col = o.sel ? '#e0301e' : o.prev ? '#7aa7e0' : (g.col || '#1f5fbf'), f = v => String(Math.round(v * 100) / 100);
  const seg = a => a.map(q => 'M' + f(q[0]) + ' ' + f(q[1]) + 'L' + f(q[2]) + ' ' + f(q[3])).join('');
  const sw = o.exp ? 0.18 : Math.max(1, 0.18 * k), tw = o.exp ? 0.35 : Math.max(1.4, 0.35 * k);
  let s = `<path d="${seg(g.L)}" fill="none" stroke="${col}" stroke-width="${f(sw)}"/>`;
  if (g.T.length) s += `<path d="${seg(g.T)}" fill="none" stroke="${col}" stroke-width="${f(tw)}" stroke-linecap="round"/>`;
  if (g.F.length) s += `<path d="${g.F.map(t => 'M' + f(t[0]) + ' ' + f(t[1]) + 'L' + f(t[2]) + ' ' + f(t[3]) + 'L' + f(t[4]) + ' ' + f(t[5]) + 'Z').join('')}" fill="${col}" stroke="none"/>`;
  s += `<text x="${f(g.x)}" y="${f(g.y)}" font-family="${DFONT}" font-size="${f((g.fsz || 3.5) * k)}" fill="${col}" text-anchor="middle"` +
    (Math.abs(g.ang) > 0.01 ? ` transform="rotate(${f(g.ang)} ${f(g.x)} ${f(g.y)})"` : '') + (o.exp || o.prev ? '' : ` class="dt" data-d="${o.i}"`) + (g.hand && !o.exp ? ' text-decoration="underline"' : '') + `>${esc(g.txt)}</text>`;
  // уточнения над числом и под линией — тем же шрифтом, мельче
  for (const [tx, x, y] of [[g.over, g.ox, g.oy], [g.under, g.ux, g.uy]]) if (tx) s += `<text x="${f(x)}" y="${f(y)}" font-family="${DFONT}" font-size="${f((g.fsz || 3.5) * 0.8 * k)}" fill="${col}" text-anchor="middle"` + (Math.abs(g.ang) > 0.01 ? ` transform="rotate(${f(g.ang)} ${f(x)} ${f(y)})"` : '') + `>${esc(tx)}</text>`;
  if (!o.exp && !o.prev) s += `<path d="${seg(g.L)}" class="dh" data-d="${o.i}"/>`;
  return s;
}
// размеры на экране — тем же рисунком, что в файле, в масштабе листа
function drawOverlay() {
  const sv = $('dsvg'); if (!sv) return;
  if (detBusy) return;                                       // идёт съёмка линий для выносного элемента — лист не перерисовывается
  if (!drawOn) { if (sv.firstChild) sv.replaceChildren(); return; }
  cam.updateMatrixWorld();
  const k = pxPerPaper();
  let h = '';
  if (dimsShown) dims.forEach((dm, i) => { if (!dimHere(dm)) return; const g = dimPrims(dm, toScr, k); if (g) h += dimSvg(g, k, { i, sel: dm === selDim }); });
  if (preview && !preview.lead) { const g = dimPrims(preview, toScr, k); if (g) h += dimSvg(g, k, { prev: true }); }
  // выноски этого листа и этого вида: автоматические металла и поставленные рукой (тема 60) — и на обычном листе
  if (sheetC) { const vk = viewKey(); mnotes.forEach((n, i) => { if ((n.mk ?? null) === metalCur && n.vk === vk) h += noteSvg(n, toScr, k, false, i); }); }
  if (tpts.length && (drawTool === 'lead' || drawTool === 'pos' || SYM_TOOLS.includes(drawTool)) && preview && preview.lead) { const a = toScr(tpts[0]), b = preview.lead, sd = b[0] >= a[0] ? 1 : -1; h += `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}h${sd * 14 * k}" stroke="#1f6fe0" stroke-width="1.5" fill="none"/><circle cx="${a[0]}" cy="${a[1]}" r="3" fill="#1f6fe0"/>`; }
  if (metalCur !== null && sheetC) {                        // лист металла: колонка примечаний
    const un = metal && metal.units.find(x => x.u === metalCur);
    if (un && un.marks) for (const m of un.marks[viewKey()] || []) h += holeMarkSvg(m, toScr, k);
    const S = sheetRect();
    if (!joinCur && !texCur) { const mu = metalData().all.find(x => x.u === metalCur); if (mu && mu.lay) h = metalViewsSvg(mu, S) + h; }
    h += joinCur ? joinBlockSvg([S.x0, S.y0], S.w / SHEET_W) + joinNumsSvg(joinCur, toScr, k) + texHolesSvg(joinCur, toScr, k) : texCur ? texBlockSvg([S.x0, S.y0], S.w / SHEET_W) + texHolesSvg(texCur, toScr, k) + texNotesSvg(texCur, toScr, k) : metalBlockSvg([S.x0, S.y0], S.w / SHEET_W, true);
  }
  const o = sheetC ? toScr(sheetC) : [0, 0];
  if (sheetC) secs.forEach((sc, i) => { if (secHere(sc)) h += secSvg(secPrims(sc, o, k, toScr), k, { i, sel: sc === selSec }); });
  // разрез вида: линия со стрелками (куда смотрим) — на виде, где плоскость ребром; за линию можно тянуть
  if (sheetC && clipPl && clipEdgeOn()) {
    const g = clipPrims(k), [pa, pb] = clipLine().map(toScr);
    h += secSvg(g, k, { prev: !!clipDrag });
    h += `<path class="ch" d="M${pa[0]} ${pa[1]}L${pb[0]} ${pb[1]}" data-k="clip"/>`;
  }
  if (cd && drawTool === 'clip') {
    if (cd.b) h += secSvg(secPrims({ a: cd.a, b: cd.b, s: cd.s || 1, vdir: viewDir(), letter: '' }, o, k, toScr, true), k, { prev: true });
    else if (cd.a && cd.bh) { const p = toScr(cd.a), q = toScr(cd.bh); h += `<path d="M${p[0]} ${p[1]}L${q[0]} ${q[1]}" stroke="#7aa7e0" stroke-width="2" stroke-dasharray="10 4 2 4" fill="none"/>`; }
  }
  if (sd && drawTool === 'sect') {
    if (sd.sec) h += secSvg(secPrims(sd.sec, o, k, toScr), k, { prev: true });
    else if (sd.b) h += secSvg(secPrims({ a: sd.a, b: sd.b, s: sd.s || 1, vdir: viewDir(), letter: '' }, o, k, toScr, true), k, { prev: true });
    else if (sd.a && sd.bh) { const p = toScr(sd.a), q = toScr(sd.bh); h += `<path d="M${p[0]} ${p[1]}L${q[0]} ${q[1]}" stroke="#7aa7e0" stroke-width="2" stroke-dasharray="10 4 2 4" fill="none"/>`; }
  }
  if (selDim && dims.includes(selDim) && dimHere(selDim)) {
    const g = dimPrims(selDim, toScr, k);
    if (g) for (const [p, n] of [[g.pa, 'a'], [g.pb, 'b'], [g.tp, 'm']]) h += `<rect class="grip" data-g="${n}" x="${p[0] - 5}" y="${p[1] - 5}" width="10" height="10"/>`;
  }
  h += snapSvg();
  sv.innerHTML = h;
  freeSaveSoon();
  placeCtx();
}
// ---------- прилипание точки: угол детали → линия (ребро, отрезок помещения) → просто место на виде ----------
function snapDraw(x, y) {
  const c = snapAt(x, y, [12]); if (c) return { p: c, kind: 'pt' };
  const e = edgeAt(x, y); if (e) return { p: e.p, kind: 'edge', e };
  return { p: onTargetPlane(x, y) || V3(), kind: 'free' };
}
// что сейчас поймано (Алексей 11.11): линия подсвечивается целиком оранжевым, угол — кольцом; внизу — чья линия и её длина
let snapNow = null;
function showSnap(s) {
  const mk = $('snapmk'), [x, y] = toScr(s.p);
  mk.style.display = 'block'; mk.style.left = x + 'px'; mk.style.top = y + 'px';
  mk.classList.toggle('snapped', s.kind === 'pt'); mk.classList.toggle('edge', s.kind === 'edge');
  snapNow = s;
  const st = $('st');
  if (st && drawOn && drawTool) {
    const who = s.e && s.e.pi !== undefined && M.objs[s.e.pi] ? ' — ' + (M.objs[s.e.pi].n || '') : '';
    st.textContent = s.kind === 'pt' ? L('sn_pt') : s.kind === 'edge' ? L('sn_edge') + ' ' + fmtN(s.e.a.distanceTo(s.e.b)) + ' ' + L('sn_mm') + who : L('h_' + drawTool);
  }
}
function snapSvg() {
  if (!drawOn || !snapNow || !snapTool() || snapNow.kind === 'free') return '';
  if (snapNow.kind === 'pt') { const [x, y] = toScr(snapNow.p); return `<circle class="snapc" cx="${x}" cy="${y}" r="9"/>`; }
  const [ax, ay] = toScr(snapNow.e.a), [bx, by] = toScr(snapNow.e.b);
  return `<path class="snapl" d="M${ax} ${ay}L${bx} ${by}"/>`;
}
// ---------- ручки размера ----------
// середина (число, линия) — отводит размерную линию поперёк; конец — прилипает к углу/линии, число пересчитывается,
// а размерная линия стоит на месте: вбок меняется только длина выносной ножки (Алексей 04.10)
function dragDimTo(dm, kind, x, y) {
  if (dm.ang) {                                             // угловой: середина — радиус дуги, концы — точки сторон
    if (kind === 'm') { const P = onTargetPlane(x, y); if (P) dm.ang.p.copy(P); }
    else { const s = snapDraw(x, y); showSnap(s); (kind === 'a' ? dm.a : dm.b).copy(s.p); }
    buildDim(dm); drawOverlay(); return;
  }
  if (!dm.axis) return;
  const w = perpAxis(dm.axis);
  if (kind === 'm') {
    const P = onTargetPlane(x, y); if (!P) return;
    const old = dm.off.clone(); dm.off.copy(w).multiplyScalar(P.sub(dm.a).dot(w));
    // размер из цепочки — едет вся цепочка на то же расстояние (Алексей 06.10)
    if (dm.chain) {
      const dv = dm.off.clone().sub(old);
      for (const o of dims) if (o !== dm && o.chain === dm.chain && o.axis === dm.axis) { o.off.add(dv); buildDim(o); }
      if (mc && mc.id === dm.chain) mc.line += dv.dot(w);
    }
  }
  else {
    const s = snapDraw(x, y); showSnap(s);
    if (kind === 'a') { const a2 = dm.a.clone().add(dm.off); dm.a.copy(s.p); dm.off.copy(w).multiplyScalar(a2.sub(dm.a).dot(w)); }
    else dm.b.copy(s.p);
  }
  buildDim(dm); drawOverlay();
}
function wireOverlay() {
  const sv = $('dsvg'); let dr = null;
  sv.addEventListener('pointerdown', e => {
    const di = e.target.dataset.d, gr = e.target.dataset.g, si = e.target.dataset.s;
    if (e.target.dataset.k === 'clip' && clipPl) {            // линия разреза вида: тянуть параллельно
      e.preventDefault(); e.stopPropagation();
      if (e.button === 0) clipDrag = { x: e.clientX, y: e.clientY, c0: clipPl.constant };
      return;
    }
    const vx = e.target.closest && e.target.closest('[data-vx]');
    if (vx && metalCur !== null) {                            // крестик на рамке вида — убрать вид с листа
      e.preventDefault(); e.stopPropagation();
      const un = metalData().all.find(x => x.u === metalCur); if (un && e.button === 0) metalDelView(un, vx.dataset.vx);
      return;
    }
    if ((e.target.dataset.vg || e.target.dataset.vgs) && metalCur !== null) {   // блок связанных видов целиком: тянуть за рамку / ярлык, за угол — масштаб (ТЗ v3, п. 13)
      e.preventDefault(); e.stopPropagation();
      const un = metalData().all.find(x => x.u === metalCur); if (!un || e.button !== 0) return;
      const vw = metalViews(un), P = {}; for (const w of vw) P[w.v] = [w.px, w.py];
      const G = metalGroup(un, vw); if (G.length < 2) return;
      metalSelV = '#grp'; selDim = null; selSec = null;
      dr = { vw: '#grp', grp: G.map(w => w.v), scale: !!e.target.dataset.vgs, cr: e.target.dataset.cr || 'br', un, x: e.clientX, y: e.clientY, moved: false, P, r0: metalGroupRect(G, un), n0: drawN };
      drawOverlay(); return;
    }
    const vwv = e.target.dataset.vw || e.target.dataset.vws;
    if (vwv && metalCur !== null) {                           // лист металла: вид-блок — тянуть, за угол — масштаб листа, правая — удалить
      e.preventDefault(); e.stopPropagation();
      const un = metalData().all.find(x => x.u === metalCur); if (!un) return;
      if (e.button === 2) { metalDelView(un, vwv); return; }
      if (e.button !== 0) return;
      const vw = metalViews(un), P = {}; for (const w of vw) P[w.v] = [w.px, w.py];
      metalSelV = vwv; selDim = null; selSec = null;
      dr = { vw: vwv, scale: !!e.target.dataset.vws, cr: e.target.dataset.cr || 'br', un, x: e.clientX, y: e.clientY, moved: false, P, r0: metalViewRect(vw.find(w => w.v === vwv)), n0: drawN };
      drawOverlay(); return;
    }
    const bi = e.target.dataset.b;
    if (bi !== undefined && metalCur !== null) {              // лист металла: колонка надписей / аксонометрия — тянуть, за угол — растягивать
      e.preventDefault(); e.stopPropagation();
      const un = metalData().all.find(x => x.u === metalCur); if (!un) return;
      if (bi.startsWith('dvl:') || bi.startsWith('dvr:') || bi.startsWith('dvc:')) {   // кружок на виде: буква, край (размер), середина (место)
        const di = +bi.split(':')[1], d0 = un.dets && un.dets[di]; if (!d0) return;
        if (e.button === 2) { pushUndo(); un.dets.splice(di, 1); drawOverlay(); return; }
        if (e.button !== 0) return;
        detSel = d0; const r0 = d0.r / drawN, lp0 = d0.lp || [r0 * 0.707 + 4, -(r0 * 0.707 + 4)];
        dr = { blk: bi, un, x: e.clientX, y: e.clientY, moved: false, p0: { x: 0, y: 0, lp: lp0.slice(), c: d0.c.slice(), r: d0.r, mx: e.clientX, my: e.clientY } }; return;
      }
      if (bi.startsWith('dv:') || bi.startsWith('dvs:')) {     // выносной элемент: тянуть, уголок — масштаб, правая — удалить
        const di = +bi.split(':')[1], d0 = un.dets && un.dets[di]; if (!d0) return;
        if (e.button === 2) { pushUndo(); un.dets.splice(di, 1); drawOverlay(); return; }
        if (e.button !== 0) return;
        detSel = d0; dr = { blk: bi, cr: e.target.dataset.cr || 'br', un, x: e.clientX, y: e.clientY, moved: false, p0: { x: d0.pos[0], y: d0.pos[1], S: d0.S, R: d0.r / drawN * d0.S } }; drawOverlay(); return;
      }
      if (bi.startsWith('td:') || bi.startsWith('tn:')) {      // размер / выноска рукой на трубе
        const arr = bi.startsWith('td:') ? un.tdim : un.tnote, it = arr && arr[+bi.slice(3)]; if (!it) return;
        if (e.button === 2) { pushUndo(); arr.splice(+bi.slice(3), 1); drawOverlay(); return; }
        if (e.button !== 0) return;
        const tN = performance.now();
        if (bi.startsWith('tn:') && tN - blkT < 450) { blkT = 0; const v = prompt(dLang === 'uk' ? 'Текст виноски (рядки через /)' : 'Текст выноски (строки через /)', it.txt.join(' / ')); if (v !== null && v.trim()) { pushUndo(); it.txt = v.split('/').map(z => z.trim()).filter(Boolean); drawOverlay(); } return; }
        blkT = tN;
        dr = { blk: bi, un, x: e.clientX, y: e.clientY, moved: false, p0: bi.startsWith('td:') ? { off: it.off || 0 } : { x: it.q[0], y: it.q[1] } }; return;
      }
      if (e.button !== 0) return;
      const tNow = performance.now();
      if (bi === 'blk' && tNow - blkT < 450 && blkAsk) { blkT = 0; dr = null; blkAsk(un); return; }   // два щелчка — количество
      if (bi === 'blk') blkT = tNow;
      const G = metalBlockGeo(un, drawN), I = un.svgSheet ? tubeIsoGeo(un) : metalIsoGeo(un);
      if (bi.startsWith('ip:')) { const q0 = (un.ipRect || {})[bi.slice(3)] || [0.5, 0.5]; dr = { blk: bi, un, x: e.clientX, y: e.clientY, moved: false, p0: { x: q0[0], y: q0[1], s: metalIsoGeo(un).s } }; return; }   // полка позиции на аксонометрии
      if (bi.startsWith('tg:')) { const o0 = (un.tpos && un.tpos[bi.slice(3)]) || [0, 0]; dr = { blk: bi, un, x: e.clientX, y: e.clientY, moved: false, p0: { x: o0[0], y: o0[1] } }; return; }   // полоса трубы
      if (bi.startsWith('tgs:')) { const key = bi.slice(4), r = (un.tgRect || {})[key] || [0, 0, 100, 20]; dr = { blk: bi, cr: e.target.dataset.cr || 'br', un, x: e.clientX, y: e.clientY, moved: false, p0: { n: (un.tscG && un.tscG[key]) || un.tsc || tubeScale(un.tg), w: r[2] - r[0] } }; return; }   // уголок полосы — её масштаб
      dr = { blk: bi, cr: e.target.dataset.cr || 'br', un, x: e.clientX, y: e.clientY, moved: false, p0: bi.startsWith('blk') ? { x: G.x0, y: G.y0, s: G.s, w: G.x1 - G.x0, h: G.y1 - G.y0 } : { x: I.x, y: I.y, s: I.s } };
      return;
    }
    const ni = e.target.dataset.n;
    if (ni !== undefined) {                                   // выноска: щелчок — выделить (плашка), тянуть за полку — двигать, правая — удалить
      e.preventDefault(); e.stopPropagation();
      const n = mnotes[+ni]; if (!n) return;
      if (e.button === 2) { pushUndo(); noteDel(n); return; }
      if (e.button !== 0) return;
      selNote = n; selDim = null; selSec = null; ctxFor = null;
      dr = { note: n, x: e.clientX, y: e.clientY, q0: noteQ(n), moved: false }; drawOverlay(); return;
    }
    if (si !== undefined) {                                   // сечение: щелчок — выделить (плашка), тянуть — двигать, правая — удалить
      e.preventDefault(); e.stopPropagation();
      const sc = secs[+si]; if (!sc) return;
      if (e.button === 2) { secAct('del', sc); return; }
      selSec = sc; selDim = null; dr = { sc, x: e.clientX, y: e.clientY, p0: sc.pos.slice(), moved: false }; drawOverlay(); return;
    }
    if (di === undefined && gr === undefined) return;
    e.preventDefault(); e.stopPropagation(); selSec = null;
    if (gr) { dr = { dm: selDim, kind: gr, x: e.clientX, y: e.clientY, moved: false }; return; }
    const dm = dims[+di]; if (!dm) return;
    if (e.button === 2) { pushUndo(); dimDelete(dm); drawOverlay(); return; }
    selDim = dm; dr = { dm, kind: 'm', x: e.clientX, y: e.clientY, moved: false }; drawOverlay();
  });
  sv.addEventListener('contextmenu', e => e.preventDefault());
  // колонка надписей листа металла: двойной щелчок — количество рукой (Алексей 19.11: одинаковые каркасы стоят в разных
  // моделях зон, общее число на заказ знает только он). На общем виде число изделий пересчитывает спецификацию
  // (обычный dblclick не доходит: колонка перерисовывается между щелчками — два нажатия ловятся в pointerdown, blkAsk)
  blkAsk = un => {
    // общий вид — число комплектов на заказ (запоминается в браузере, пересчитывает все листы); лист — своя строка как есть
    if (un.general) { const v = prompt(ML('kitsN'), String(metalK())); if (v === null) return; if (+v > 0) metalSetK(+v); drawOverlay(); return; }
    const v = prompt(ML('qty'), un.qtyOv != null ? un.qtyOv : fqK(un.qty || 1));
    if (v === null) return;
    un.qtyOv = v.trim() || null; drawOverlay();
  };
  addEventListener('pointermove', e => {
    if (clipDrag) { clipDragTo(e.clientX, e.clientY, clipDrag.x, clipDrag.y, clipDrag.c0); return; }
    if (!dr) return;
    if (!dr.moved && Math.hypot(e.clientX - dr.x, e.clientY - dr.y) < 3) return;
    if (dr.vw) {
      if (!dr.moved) pushUndo();                              // сдвиг вида / блока видов / масштаб — отменяется (Ctrl+Z)
      dr.moved = true;
      const k = pxPerPaper(), dx = (e.clientX - dr.x) / k, dy = (e.clientY - dr.y) / k;
      if (dr.scale) {                                         // масштаб — ближайший из ряда, рамки показывают, как ляжет
        const ex = dx * (dr.cr[1] === 'l' ? -1 : 1), ey = dy * (dr.cr[0] === 't' ? -1 : 1);   // от любого угла наружу — крупнее
        const r = dr.r0, f0 = Math.max(0.1, Math.max((r[2] - r[0] + ex) / (r[2] - r[0]), (r[3] - r[1] + ey) / (r[3] - r[1])));
        const n = SCALES.reduce((p, q) => Math.abs(Math.log(q / (dr.n0 / f0))) < Math.abs(Math.log(p / (dr.n0 / f0))) ? q : p, SCALES[0]);
        metalScaleDr = { n, f: dr.n0 / n, fc: f0, x: e.clientX, y: e.clientY };   // fc — как тянут (плавно), f — куда встанет (ступенька ряда)
      } else if (dr.grp) metalDragGroup(dr.un, dr.grp, dr.P, dx, dy); else metalDragView(dr.un, dr.vw, dr.P, dx, dy);
      drawOverlay(); return;
    }
    if (!dr.moved) { dr.moved = true; pushUndo(); }
    if (dr.note) { const k = pxPerPaper(); noteHand(dr.note); dr.note.q = [dr.q0[0] + (e.clientX - dr.x) / k, dr.q0[1] + (e.clientY - dr.y) / k]; drawOverlay(); return; }
    if (dr.sc) { const k = pxPerPaper(); dr.sc.pos = [dr.p0[0] + (e.clientX - dr.x) / k, dr.p0[1] + (e.clientY - dr.y) / k]; drawOverlay(); return; }
    if (dr.blk) {
      const k = pxPerPaper(), dx = (e.clientX - dr.x) / k, dy = (e.clientY - dr.y) / k, p = dr.p0, un = dr.un;
      const cr = dr.cr || 'br', L = cr[1] === 'l', T = cr[0] === 't', ex = L ? -dx : dx, ey = T ? -dy : dy;   // угол, за который тянут
      if (dr.blk.startsWith('dvl:') || dr.blk.startsWith('dvr:') || dr.blk.startsWith('dvc:')) {
        const it = (un.dets || [])[+dr.blk.slice(4)]; if (!it) return;
        if (dr.blk.startsWith('dvl:')) it.lp = [p.lp[0] + dx, p.lp[1] + dy];
        else if (dr.blk.startsWith('dvc:')) { it.c = [p.c[0] + dx * drawN, p.c[1] + dy * drawN]; detCache.delete(it); }
        else { const w = metalViews(un).find(q => q.v === it.v), pp = scrToPaper(e.clientX, e.clientY); if (w) it.r = Math.max(3, Math.hypot(SHEET_W / 2 + pp[0] - (w.px + it.c[0] / drawN), SHEET_H / 2 + pp[1] - (w.py + it.c[1] / drawN))) * drawN; }
        drawOverlay(); return;
      }
      if (dr.blk.startsWith('dv:')) { const it = (un.dets || [])[+dr.blk.slice(3)]; if (it) it.pos = [p.x + dx, p.y + dy]; drawOverlay(); return; }
      if (dr.blk.startsWith('dvs:')) {                         // масштаб выносного элемента — по ряду (5:1 … 1:10)
        const it = (un.dets || [])[+dr.blk.slice(4)]; if (it) { const cr = dr.cr || 'br', ex = cr[1] === 'l' ? -dx : dx, want = drawN / (p.S * Math.max(0.2, (2 * p.R + ex) / (2 * p.R))), t = DET_T.reduce((a, q) => Math.abs(Math.log(q / want)) < Math.abs(Math.log(a / want)) ? q : a, DET_T[0]); it.S = drawN / t; }
        drawOverlay(); return;
      }
      if (dr.blk.startsWith('td:')) { const it = (un.tdim || [])[+dr.blk.slice(3)]; if (it) it.off = p.off - dy; drawOverlay(); return; }
      if (dr.blk.startsWith('tn:')) { const it = (un.tnote || [])[+dr.blk.slice(3)]; if (it) it.q = [p.x + dx, p.y + dy]; drawOverlay(); return; }
      if (dr.blk.startsWith('ip:')) { (un.ipos || (un.ipos = {}))[dr.blk.slice(3)] = [p.x + dx / p.s, p.y + dy / p.s]; drawOverlay(); return; }
      if (dr.blk.startsWith('tgs:')) {                        // масштаб полосы — ближайший из ряда (в заголовке полосы — «М 1:N»)
        const want = p.n / Math.max(0.15, (p.w + ex) / p.w), n = TUBE_SC.reduce((a, q) => Math.abs(Math.log(q / want)) < Math.abs(Math.log(a / want)) ? q : a, TUBE_SC[0]);
        (un.tscG || (un.tscG = {}))[dr.blk.slice(4)] = n;
      } else if (dr.blk.startsWith('tg:')) (un.tpos || (un.tpos = {}))[dr.blk.slice(3)] = [p.x + dx, p.y + dy];
      else if (dr.blk === 'blk') un.blk = { x: p.x + dx, y: p.y + dy, s: p.s };
      else if (dr.blk === 'blks') { const s2 = Math.max(0.5, Math.min(3, p.s * (p.w + ex) / p.w)), kk = s2 / p.s; un.blk = { x: L ? p.x + p.w * (1 - kk) : p.x, y: T ? p.y + p.h * (1 - kk) : p.y, s: s2 }; }
      else if (dr.blk === 'iso') un.isoOv = { x: p.x + dx, y: p.y + dy, s: p.s };
      else { const s2 = Math.max(30, Math.min(250, p.s + Math.max(ex, ey))); un.isoOv = { x: L ? p.x + p.s - s2 : p.x, y: T ? p.y + p.s - s2 : p.y, s: s2 }; }
      drawOverlay(); return;
    }
    dragDimTo(dr.dm, dr.kind, e.clientX, e.clientY);
  });
  addEventListener('pointerup', () => {
    if (clipDrag) { clipDrag = null; clipCaps(); drawOverlay(); return; }
    if (dr && dr.vw) {
      const d = dr; dr = null; const sc = metalScaleDr; metalScaleDr = null;
      if (d.scale) { if (sc && sc.n !== d.n0) metalApplyScale(d.un, sc.n); else drawOverlay(); return; }
      if (!d.grp && !d.moved && d.vw !== d.un.actV) { metalShow(d.un.u, d.vw, true); return; }   // щелчок по картинке вида — он живой
      drawOverlay(); return;
    }
    if (dr) { dr = null; hideHover(); drawOverlay(); }
  });
}
// ---------- инструменты: линейный, цепочка, от базы, габаритный, полезные ----------
// подсказки инструментов — в словаре креслення (h_lin, h_chain, …), на выбранном языке
// инструменты «нажал и потянул» — без прицела по углам
const PRESS = new Set(['mod', 'fac', 'easy']);
const snapTool = () => !!drawTool && drawTool !== 'gab' && !PRESS.has(drawTool);
const toolCur = dflt => !snapTool() ? dflt : (drawTool === 'detail' || drawTool === 'lead' || drawTool === 'pos' || SYM_TOOLS.includes(drawTool)) ? 'crosshair' : 'none';
function setTool(t) {
  drawTool = t; tpts = []; tAxis = null; chainPrev = null; preview = null; sd = null; cd = null; detT = null; hideHover();
  if ($('dsvg')) $('dsvg').classList.toggle('tooling', !!t);
  if (PRESS.has(t)) mcReset(); else mc = null;
  cv.style.cursor = toolCur('');
  $('st').textContent = t ? L('h_' + t) : '';
  syncPanel(); drawOverlay();
}
function endTool() {
  tpts = []; tAxis = null; chainPrev = null; preview = null; sd = null; cd = null;
  if (PRESS.has(drawTool)) mcReset();                     // другой вид / Esc — следующая цепочка своя
  if (drawTool) $('st').textContent = L('h_' + drawTool); drawOverlay();
}
// горизонтально или вертикально — по тому, куда увели мышь от двух точек (как в Базисе)
function orient(p1, p2, x, y) {
  const { R, U } = viewAxes(), a = toScr(p1), b = toScr(p2);
  const dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]);
  if (dy < 3) return R; if (dx < 3) return U;
  const inX = x > Math.min(a[0], b[0]) && x < Math.max(a[0], b[0]), inY = y > Math.min(a[1], b[1]) && y < Math.max(a[1], b[1]);
  if (inX && !inY) return R; if (inY && !inX) return U;
  return dx >= dy ? R : U;
}
function mkPrev(a, b, axis, line) { const w = perpAxis(axis); return { a, b, axis, off: w.multiplyScalar(line - a.dot(w)), text: null }; }
// ---------- выноска рукой (тема 60, Алексей 11.11): щелчок по детали — точка, второй — полка; текст — обозначение и имя ----------
function leadText(i) {
  const o = M.objs[i]; if (!o) return [L('lead')];
  const nm = o.k === 'f' ? cleanFast(o.n) : String(o.n || '').replace(/^\[[^\]]*\]\s*/, '');
  return [((o.d || '') + ' ' + nm).trim() || L('lead')];
}
function leadHover(x, y) {
  if (!tpts.length) { const s = snapDraw(x, y); showSnap(s); preview = null; drawOverlay(); return; }
  hideHover(); preview = { lead: [x, y] }; drawOverlay();
}
function leadClick(x, y) {
  if (!tpts.length) {
    const h = pick(x, y); if (!h) { toast(L('h_lead')); return; }
    const s = snapDraw(x, y);
    tpts.push(s.kind === 'free' ? h.point.clone() : s.p.clone()); tpts.pi = h.object.userData.idx;
    $('st').textContent = L('h_lead2'); return;
  }
  const a = toScr(tpts[0]), k = pxPerPaper();
  pushUndo();
  // «Позиция»: текст — только обозначение детали из модели (совпадает с таблицей); нет обозначения — выноска не ставится
  const isPos = drawTool === 'pos', od = M.objs[tpts.pi], des = od && od.d ? String(od.d) : '';
  if (isPos && !des) { toast(dLang === 'uk' ? 'у цієї деталі немає позначення в моделі' : 'у этой детали нет обозначения в модели'); tpts = []; preview = null; drawOverlay(); return; }
  const n = { mk: metalCur, vk: viewKey(), p: tpts[0].clone(), pi: tpts.pi, q: [(x - a[0]) / k, (y - a[1]) / k], txt: isPos ? [des] : leadText(tpts.pi), hand: true };
  if (isPos) n.posn = true;
  if (SYM_TOOLS.includes(drawTool)) {                       // составной знак ГОСТ: значение спрашивается сразу, правится плашкой «Текст»
    const uk = dLang === 'uk', ask = { rough: [uk ? 'Шорсткість (ГОСТ 2.309), напр. Ra 3,2' : 'Шероховатость (ГОСТ 2.309), напр. Ra 3,2', 'Ra 3,2'],
      tolf: [uk ? 'Допуск форми (ГОСТ 2.308): знак, значення, база — через пробіл' : 'Допуск формы (ГОСТ 2.308): знак, значение, база — через пробел', '∥ 0,1 А'],
      datum: [uk ? 'База: літера' : 'База: буква', 'А'], chamf: [uk ? 'Фаска: катет × кут (кілька однакових — «2 фаски 2×45°»)' : 'Фаска: катет × угол (несколько одинаковых — «2 фаски 2×45°»)', '2×45°'], weld: [uk ? 'Зварний шов (ГОСТ 2.312): тип і катет' : 'Сварной шов (ГОСТ 2.312): тип и катет', 'ГОСТ 14771-76-Т1-△3'] }[drawTool];
    const v = prompt(ask[0], ask[1]); if (v === null || !v.trim()) { tpts = []; preview = null; undoS.pop(); drawOverlay(); return; }
    if (drawTool !== 'chamf') n.sym = drawTool; n.txt = [v.trim()];
  }
  mnotes.push(n); selNote = n; selDim = selSec = null; ctxFor = null;
  tpts = []; preview = null; $('st').textContent = L('h_lead'); drawOverlay();
}
function noteDel(n) {
  // автоматическая выноска листа металла (или автоматическая, которую перетянули) — прячется: перекладка листа её не вернёт
  if (n.mk != null && metal && (!n.hand || n.src)) {
    const un = metal.units.find(x => x.u === n.mk) || metalData().all.find(x => x.u === n.mk);
    if (un && !un.free) (un.nhid || (un.nhid = [])).push(n.src ? n.src.split('|').slice(1).join('|') : n.vk + '|' + n.txt.join('\n'));
  }
  const i = mnotes.indexOf(n); if (i >= 0) mnotes.splice(i, 1); if (selNote === n) selNote = null; drawOverlay();
}
function toolHover(x, y) {
  if (drawTool === 'lead' || drawTool === 'pos' || SYM_TOOLS.includes(drawTool)) { leadHover(x, y); return; }
  if (drawTool === 'ang') { angHover(x, y); return; }
  if (drawTool === 'sect') { secHover(x, y); return; }
  if (drawTool === 'detail') { if (detT) { const pp = scrToPaper(x, y); detT.hr = Math.max(3, Math.hypot(SHEET_W / 2 + pp[0] - detT.x, SHEET_H / 2 + pp[1] - detT.y)); drawOverlay(); } return; }
  if (drawTool === 'clip') { clipHover(x, y); return; }
  const s = snapDraw(x, y); showSnap(s);
  preview = null;
  if (tAxis === null && tpts.length === 2) {
    const o = orient(tpts[0], tpts[1], x, y), P = onTargetPlane(x, y);
    if (P) preview = mkPrev(tpts[0], tpts[1], o, P.dot(perpAxis(o)));
  } else if (tAxis !== null) {
    const from = drawTool === 'chain' ? chainPrev : tpts[0];
    preview = mkPrev(from, s.p, tAxis, drawTool === 'base' ? tLine + tSide * 7 * drawN : tLine);
  } else if (tpts.length === 1) preview = { a: tpts[0], b: s.p, axis: null, off: V3() };
  drawOverlay();
}
function toolDim(a, b) {
  if (Math.abs(b.clone().sub(a).dot(AX[tAxis])) < 0.5) { toast('точки на одной линии — 0 мм'); return; }
  const dm = addDim(a.clone(), b.clone()), w = perpAxis(tAxis);
  dm.axis = tAxis; dm.off = w.multiplyScalar(tLine - a.dot(w)); if (drawTool !== 'lin') dm.chain = tChain; buildDim(dm);
}
// угловой размер (Алексей 29.10): вершина, точка на одной стороне, на другой, щелчок — радиус дуги. Угол — как видно на
// виде (между сторонами на листе), меньший из двух; хранится размером без оси: a, b — точки сторон, ang.c — вершина, ang.p — дуга
function angHover(x, y) {
  const s = snapDraw(x, y); showSnap(s);
  preview = tpts.length === 3 ? { a: tpts[1], b: tpts[2], axis: null, off: V3(), ang: { c: tpts[0], p: onTargetPlane(x, y) || s.p } }
    : tpts.length ? { a: tpts[tpts.length - 1], b: s.p, axis: null, off: V3(), text: '' } : null;
  drawOverlay();
}
function angClick(x, y) {
  const s = snapDraw(x, y);
  if (tpts.length < 3) {
    if (tpts.some(p => p.distanceTo(s.p) < 0.5)) { toast('точка совпадает с прежней'); return; }
    tpts.push(s.p.clone()); angHover(x, y); return;
  }
  const P = onTargetPlane(x, y); if (!P) return;
  pushUndo();
  const dm = addDim(tpts[1].clone(), tpts[2].clone()); dm.axis = null; dm.ang = { c: tpts[0].clone(), p: P.clone() }; buildDim(dm);
  endTool();
}
// Лист труб: размер и выноска рукой. Размер — два щелчка по точкам одной грани (торец, центр отверстия / гайки / платика),
// встаёт рядом над полосой, число — расстояние по модели. Выноска — щелчок по точке, второй щелчок — где поставить полку;
// текст — что это за точка («⌀6,5», «Гайка М6»), двойной щелчок по полке — переписать. Правая кнопка — удалить.
let tubeT = null;
function tubeToolClick(un, x, y) {
  const S = sheetRect(), k = S.w / SHEET_W, mx = (x - S.x0) / k, my = (y - S.y0) / k, uk = dLang === 'uk';
  let best = null, bd = 4;                                  // липнет в пределах 4 мм листа
  for (const p of un.tgSnap || []) { const d = Math.hypot(p.x - mx, p.y - my); if (d < bd) { bd = d; best = p; } }
  if (drawTool === 'lead') {
    if (!tubeT) { if (!best) { toast(uk ? 'клацни по торцю труби або центру отвору' : 'щёлкни по торцу трубы или центру отверстия'); return; } tubeT = best; toast(uk ? 'тепер — де поставити полицю' : 'теперь — где поставить полку'); return; }
    pushUndo(); (un.tnote || (un.tnote = [])).push({ key: tubeT.key, fi: tubeT.fi, mm: tubeT.mm, cr: tubeT.cr, q: [mx - tubeT.x, my - tubeT.y], txt: [tubeT.lab] });
    tubeT = null; drawOverlay(); return;
  }
  if (!best) { toast(uk ? 'клацни по торцю труби або центру отвору' : 'щёлкни по торцу трубы или центру отверстия'); return; }
  if (!tubeT) { tubeT = best; toast(uk ? 'друга точка тієї ж грані' : 'вторая точка той же грани'); return; }
  if (best.key !== tubeT.key || best.fi !== tubeT.fi) { tubeT = best; toast(uk ? 'інша труба або грань — почав розмір звідси' : 'другая труба или грань — начал размер отсюда'); return; }
  if (Math.abs(best.mm - tubeT.mm) < 0.5) return;
  pushUndo(); (un.tdim || (un.tdim = [])).push({ key: best.key, fi: best.fi, a: tubeT.mm, b: best.mm });
  tubeT = drawTool === 'chain' ? best : drawTool === 'base' ? tubeT : null;   // цепочка — от последней точки, от базы — от первой
  drawOverlay();
}
const SYM_TOOLS = ['rough', 'tolf', 'datum', 'weld', 'chamf'];   // chamf — фаска: обычная выноска с текстом «2×45°»
function toolClick(x, y) {
  if (SYM_TOOLS.includes(drawTool)) { leadClick(x, y); return; }
  if (drawTool === 'pos') {
    if (metalCur !== null && metal && (metalData().all.find(q => q.u === metalCur) || {}).svgSheet) { toast(dLang === 'uk' ? 'на аркуші труби позначення вже в заголовку — постав виноску' : 'на листе трубы обозначение уже в заголовке — поставь выноску'); return; }
    leadClick(x, y); return;
  }
  { const tun = metalCur !== null && metal ? metalData().all.find(q => q.u === metalCur) : null;
    if (tun && tun.svgSheet && ['lin', 'chain', 'base', 'lead'].includes(drawTool)) { tubeToolClick(tun, x, y); return; } }
  if (drawTool === 'lead') { leadClick(x, y); return; }
  if (drawTool === 'ang') { angClick(x, y); return; }
  if (drawTool === 'easy') { pushUndo(); easyPick(x, y); drawOverlay(); return; }
  if (drawTool === 'sect') { secClick(x, y); return; }
  if (drawTool === 'detail') { detailClick(x, y); return; }
  if (drawTool === 'clip') { clipClick(x, y); return; }
  const s = snapDraw(x, y);
  if (tAxis === null) {
    if (tpts.length < 2) { tpts.push(s.p.clone()); toolHover(x, y); return; }
    const o = orient(tpts[0], tpts[1], x, y), P = onTargetPlane(x, y); if (!P) return;
    const w = perpAxis(o);
    tAxis = o; tLine = P.dot(w); tSide = Math.sign(tLine - tpts[0].dot(w)) || 1; tChain = ++chainSeq;
    pushUndo(); toolDim(tpts[0], tpts[1]); chainPrev = tpts[1];
    if (drawTool === 'lin') endTool(); else { preview = null; $('st').textContent = L('h_next'); drawOverlay(); }
    return;
  }
  const from = drawTool === 'chain' ? chainPrev : tpts[0];
  pushUndo();
  if (drawTool === 'base') tLine += tSide * 7 * drawN;      // каждый следующий от базы — ступенькой дальше от чертежа
  toolDim(from, s.p); chainPrev = s.p.clone(); drawOverlay();
}
function drawHover(x, y) {
  if (snapTool()) { toolHover(x, y); return; }
  hideHover();
  cv.style.cursor = pick(x, y) ? (PRESS.has(drawTool) ? 'crosshair' : 'pointer') : 'default';
}
// ---------- сечение (Алексей 08.10): линия А-А на виде → профиль детали рядом на листе, в своём масштабе ----------
// Две точки — линия сечения (почти горизонтальная / вертикальная выпрямляется), третий щелчок — с какой стороны смотреть,
// дальше сечение едет за мышью, щелчок — положить. Режется то, что видно на виде: треугольники деталей — плоскостью через
// линию и направление взгляда, в пределах линии. Срез — контур и штриховка 45°. Сечение принадлежит виду, как размеры.
const SEC_LET = 'АБВГДЕЖИКЛМНПРСТУФШЩЭЮЯ';
const SEC_SCALES = [1, 2, 2.5, 5, 10];
const secs = [];
let selSec = null, sd = null;                              // sd — сечение в работе: { a, bh, b, s, sec }
function secHere(sc) { return (sc.mk ?? null) === metalCur && (sc.fs === undefined || sc.fs === hideFac) && sc.vdir.dot(viewDir()) > 0.99; }   // сечение — своему листу металла (или обычному)
// оси сечения: t — вдоль линии, n — поперёк (куда смотрим, со знаком s), на листе: вправо R, вверх U (к зрителю вида)
function secAxes(sc) {
  const t = sc.b.clone().sub(sc.a), len = t.length(); t.normalize();
  const n = t.clone().cross(sc.vdir).normalize();
  return { t, len, n, U: sc.vdir.clone().negate(), R: t.clone().multiplyScalar(sc.s) };
}
function secCut(sc, only) {
  const { t, len, n, U, R } = secAxes(sc), a = sc.a, c0 = a.dot(n) + 0.0007;   // чуть мимо, чтобы не попасть ровно в вершины
  root.updateMatrixWorld(true);
  const G = [], pi = [], A = V3(), B = V3(), C = V3(), e1 = V3(), e2 = V3(), dir = V3(), P = [A, B, C];
  parts.forEach((p, i) => {
    if (only ? !only.includes(i) : (!p.g.visible || p.isL)) return;
    const segs = [], seen = new Set();
    for (const m of p.meshes) {
      if (!only && !shown(m)) continue;
      const pos = m.geometry.attributes.position, idx = m.geometry.index, mw = m.matrixWorld, cnt = idx ? idx.count : pos.count;
      for (let k = 0; k + 2 < cnt; k += 3) {
        for (let j = 0; j < 3; j++) P[j].fromBufferAttribute(pos, idx ? idx.getX(k + j) : k + j).applyMatrix4(mw);
        const D = [A.dot(n) - c0, B.dot(n) - c0, C.dot(n) - c0];
        if ((D[0] > 0 && D[1] > 0 && D[2] > 0) || (D[0] < 0 && D[1] < 0 && D[2] < 0)) continue;
        const X = [];
        for (let j = 0; j < 3; j++) { const q = (j + 1) % 3; if ((D[j] < 0) !== (D[q] < 0)) X.push(P[j].clone().lerp(P[q], D[j] / (D[j] - D[q]))); }
        if (X.length !== 2) continue;
        // направление отрезка — по повороту треугольника: у контура есть «внутри» (штриховка по правилу ненулевого обхода)
        dir.crossVectors(n, e1.subVectors(B, A).cross(e2.subVectors(C, A)));
        let [p0, p1] = X; if (p1.clone().sub(p0).dot(dir) < 0) [p0, p1] = [p1, p0];
        const t0 = p0.clone().sub(a).dot(t), dt = p1.clone().sub(a).dot(t) - t0;
        let l0 = 0, l1 = 1;
        if (Math.abs(dt) > 1e-9) { const la = -t0 / dt, lb = (len - t0) / dt; l0 = Math.max(0, Math.min(la, lb)); l1 = Math.min(1, Math.max(la, lb)); }
        else if (t0 < 0 || t0 > len) continue;
        if (l1 - l0 < 1e-6) continue;
        if (cutAway(p0.clone().lerp(p1, (l0 + l1) / 2))) continue;    // отсечённое разрезом вида — не режем
        const qa = p0.clone().lerp(p1, l0).sub(a), qb = p0.clone().lerp(p1, l1).sub(a);
        const s = [qa.dot(R), qa.dot(U), qb.dot(R), qb.dot(U)];
        const r2 = v => Math.round(v * 100), k1 = r2(s[0]) + ',' + r2(s[1]), k2 = r2(s[2]) + ',' + r2(s[3]);
        const key = k1 < k2 ? k1 + ';' + k2 : k2 + ';' + k1;     // Базис местами отдаёт треугольник дважды — один отрезок
        if (seen.has(key) || k1 === k2) continue;
        seen.add(key); segs.push(s);
      }
    }
    if (segs.length) { G.push(segs); pi.push(i); }
  });
  let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
  for (const g of G) for (const s of g) { u0 = Math.min(u0, s[0], s[2]); u1 = Math.max(u1, s[0], s[2]); v0 = Math.min(v0, s[1], s[3]); v1 = Math.max(v1, s[1], s[3]); }
  return { G, pi, box: [u0, v0, u1, v1] };
}
function secGeom(sc) { if (!sc.G) Object.assign(sc, secCut(sc, sc.pi)); return sc; }
// точка сечения (мм детали) → мм бумаги от середины листа
function secMap(sc) {
  const kS = 1 / (sc.sN || drawN), [u0, v0, u1, v1] = sc.box, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
  const r = (sc.rot || 0) * Math.PI / 180, co = Math.cos(r), si = Math.sin(r);
  return (u, v) => { const x = (u - cu) * kS, y = -(v - cv) * kS; return [sc.pos[0] + x * co - y * si, sc.pos[1] + x * si + y * co]; };
}
// штриховка 45° (вправо-вверх) по правилу ненулевого обхода; S и ответ — отрезки в мм бумаги
function secHatch(S, step) {
  const r = Math.SQRT1_2, E = S.map(s => [(s[0] - s[1]) * r, (s[0] + s[1]) * r, (s[2] - s[3]) * r, (s[2] + s[3]) * r]), out = [];
  let y0 = Infinity, y1 = -Infinity; for (const e of E) { y0 = Math.min(y0, e[1], e[3]); y1 = Math.max(y1, e[1], e[3]); }
  for (let c = Math.ceil(y0 / step) * step; c < y1; c += step) {
    const X = [];
    for (const e of E) if ((e[1] <= c) !== (e[3] <= c)) X.push([e[0] + (c - e[1]) / (e[3] - e[1]) * (e[2] - e[0]), e[3] > e[1] ? 1 : -1]);
    X.sort((p, q) => p[0] - q[0]);
    let w = 0, st = 0;
    for (const [x, d] of X) {
      const w0 = w; w += d;
      if (!w0 && w) st = x; else if (w0 && !w && x - st > 0.05) out.push([(st + c) * r, (c - st) * r, (x + c) * r, (c - x) * r]);
    }
  }
  return out;
}
const secLabel = sc => sc.letter + '–' + sc.letter + (sc.sN && Math.abs(sc.sN - drawN) > 1e-6 ? (sc.sN < 1 ? ' (' + fmtN(Math.round(100 / sc.sN) / 100) + ':1)' : ' (1:' + fmtN(sc.sN) + ')') : '');
// рисунок сечения: o — середина листа в единицах вывода, k — единиц на мм бумаги, toP — точка модели → вывод (линия на виде)
function secPrims(sc, o, k, toP, noSec) {
  const g = { O: [], H: [], C: [], F: [], T: [] };
  // линия сечения на виде: толстые штрихи на концах, стрелки — куда смотрим, буквы у стрелок
  const pa = toP(sc.a), pb = toP(sc.b), ex0 = pb[0] - pa[0], ey0 = pb[1] - pa[1], Ln = Math.hypot(ex0, ey0);
  if (Ln > 1) {
    const ex = ex0 / Ln, ey = ey0 / Ln, { n } = secAxes(sc), pn = toP(sc.a.clone().addScaledVector(n, sc.s * 100));
    let sx = -ey, sy = ex; if ((pn[0] - pa[0]) * sx + (pn[1] - pa[1]) * sy < 0) { sx = -sx; sy = -sy; }
    const sl = Math.min(8 * k, Ln / 2.5);
    for (const [p, d] of [[pa, 1], [pb, -1]]) {
      g.C.push([p[0], p[1], p[0] + ex * sl * d, p[1] + ey * sl * d]);
      const bx = p[0] + ex * 2 * k * d, by = p[1] + ey * 2 * k * d, tx = bx + sx * 7 * k, ty = by + sy * 7 * k;
      g.O.push([bx, by, tx - sx * 2.5 * k, ty - sy * 2.5 * k]);
      g.F.push([tx, ty, tx - sx * 3 * k - ex * k, ty - sy * 3 * k - ey * k, tx - sx * 3 * k + ex * k, ty - sy * 3 * k + ey * k]);
      g.T.push({ x: p[0] - ex * 3.5 * k * d + sx * 4.5 * k, y: p[1] - ey * 3.5 * k * d + sy * 4.5 * k + 1.8 * k, t: sc.letter });
    }
  }
  if (noSec) return g;
  secGeom(sc);
  const mp = secMap(sc), Pp = (u, v) => mp(u, v), sh = [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const part of sc.G) {
    const S = part.map(s => { const p = Pp(s[0], s[1]), q = Pp(s[2], s[3]); return [p[0], p[1], q[0], q[1]]; });
    for (const s of S) { x0 = Math.min(x0, s[0], s[2]); x1 = Math.max(x1, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]); y1 = Math.max(y1, s[1], s[3]); }
    sh.push(S);
  }
  const step = Math.min(2, Math.max(0.8, Math.min(x1 - x0, y1 - y0) / 4));
  const W = s => [o[0] + s[0] * k, o[1] + s[1] * k, o[0] + s[2] * k, o[1] + s[3] * k];
  g.S = []; for (const S of sh) for (const s of S) g.S.push(W(s));
  for (const S of sh) for (const s of secHatch(S, step)) g.H.push(W(s));
  g.box = [o[0] + x0 * k, o[1] + y0 * k, o[0] + x1 * k, o[1] + y1 * k];
  g.lab = { x: (g.box[0] + g.box[2]) / 2, y: g.box[1] - 3 * k, t: secLabel(sc) };
  if (sc.auto) secAutoDims(sc, g, mp, W, k);
  return g;
}
// размеры местного разреза столярки (Алексей 16.11): вдоль линии — края деталей, что целиком в разрезе (бруски и зазор между
// ними; обрез панели концами линии — не край), поперёк — толщины слоёв (наполнение, брусок) и общий. До полмиллиметра.
function secAutoDims(sc, g, mp, W, k) {
  const B = sc.G.map(part => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const s of part) { a = Math.min(a, s[0], s[2]); b = Math.max(b, s[0], s[2]); c = Math.min(c, s[1], s[3]); d = Math.max(d, s[1], s[3]); } return [a, b, c, d]; });
  const [u0, v0, u1, v1] = sc.box, uniq = v => { v.sort((p, q) => p - q); return v.filter((q, i) => !i || q - v[i - 1] > 0.3); };
  const us = uniq(B.filter(q => q[0] > u0 + 0.5 && q[1] < u1 - 0.5).flatMap(q => [q[0], q[1]]));
  const vs = uniq(B.flatMap(q => [q[2], q[3]]));
  const txt = joinMm, FS = 3.2;
  g.DL = []; g.DT = [];
  const dim = (pA, pB, off, ext0) => {                       // pA, pB — мм бумаги; off — сдвиг размерной линии; ext0 — откуда выносные
    const a2 = [pA[0] + off[0], pA[1] + off[1]], b2 = [pB[0] + off[0], pB[1] + off[1]];
    g.DL.push(W([a2[0], a2[1], b2[0], b2[1]]), W([ext0(pA)[0], ext0(pA)[1], a2[0] + off[0] * 0.15, a2[1] + off[1] * 0.15]), W([ext0(pB)[0], ext0(pB)[1], b2[0] + off[0] * 0.15, b2[1] + off[1] * 0.15]));
    for (const p of [a2, b2]) g.DL.push(W([p[0] - 0.7, p[1] + 0.7, p[0] + 0.7, p[1] - 0.7]));   // засечки
    return [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2];
  };
  if (us.length > 1) {
    const yb = mp(u0, v0)[1];
    for (let i = 0; i + 1 < us.length; i++) {
      const pA = mp(us[i], v0), pB = mp(us[i + 1], v0), m = dim(pA, pB, [0, 5], p => [p[0], p[1] + 1]);
      const w = Math.abs(pB[0] - pA[0]), t = txt(us[i + 1] - us[i]), tw = t.length * FS * 0.55;
      g.DT.push({ x: W([w < tw + 1 ? Math.max(pA[0], pB[0]) + tw / 2 + 1.2 : m[0], 0, 0, 0])[0], y: o_y(W, yb + 5 - 0.9), t });
    }
  }
  if (vs.length > 1) {
    const xr = mp(u1, v0)[0], rows = vs.length > 2 ? [[vs], [[vs[0], vs[vs.length - 1]]]] : [[vs]];
    rows.forEach(([v], ri) => {
      for (let i = 0; i + 1 < v.length; i++) {
        const pA = [xr, mp(u1, v[i])[1]], pB = [xr, mp(u1, v[i + 1])[1]], dx = 5 + ri * 7;
        dim(pA, pB, [dx, 0], p => [p[0] + 1, p[1]]);
        g.DT.push({ x: W([xr + dx + 1, 0, 0, 0])[0], y: o_y(W, (pA[1] + pB[1]) / 2 + 1.1), t: txt(v[i + 1] - v[i]), a: 'start' });
      }
    });
  }
  function o_y(Wf, y) { return Wf([0, y, 0, 0])[1]; }
  g.DFS = FS * k;
}
function secSvg(g, k, o) {
  const col = o.sel ? '#e0301e' : o.prev ? '#7aa7e0' : '#000000', f = v => String(Math.round(v * 100) / 100);
  const seg = a => a.map(q => 'M' + f(q[0]) + ' ' + f(q[1]) + 'L' + f(q[2]) + ' ' + f(q[3])).join('');
  const w = (mm, px) => f(o.exp ? mm : Math.max(px, mm * k));
  let s = '';
  if (g.C.length) s += `<path d="${seg(g.C)}" fill="none" stroke="${col}" stroke-width="${w(0.8, 2.2)}"/>`;
  if (g.O.length) s += `<path d="${seg(g.O)}" fill="none" stroke="${col}" stroke-width="${w(0.25, 1)}"/>`;
  if (g.F.length) s += `<path d="${g.F.map(t => 'M' + f(t[0]) + ' ' + f(t[1]) + 'L' + f(t[2]) + ' ' + f(t[3]) + 'L' + f(t[4]) + ' ' + f(t[5]) + 'Z').join('')}" fill="${col}" stroke="none"/>`;
  for (const t of g.T) s += `<text x="${f(t.x)}" y="${f(t.y)}" font-family="${DFONT}" font-size="${f(5 * k)}" fill="${col}" text-anchor="middle">${t.t}</text>`;
  if (g.S) {
    if (g.H.length) s += `<path d="${seg(g.H)}" fill="none" stroke="${col}" stroke-width="${w(0.18, 0.7)}"/>`;
    s += `<path d="${seg(g.S)}" fill="none" stroke="${col}" stroke-width="${w(0.5, 1.4)}" stroke-linecap="round"/>`;
    s += `<text x="${f(g.lab.x)}" y="${f(g.lab.y)}" font-family="${DFONT}" font-size="${f(5 * k)}" fill="${col}" text-anchor="middle">${g.lab.t}</text>`;
    if (g.DL) {
      s += `<path d="${seg(g.DL)}" fill="none" stroke="${col}" stroke-width="${w(0.18, 0.8)}"/>`;
      for (const t of g.DT) s += `<text x="${f(t.x)}" y="${f(t.y)}" font-family="${DFONT}" font-size="${f(g.DFS)}" fill="${col}" text-anchor="${t.a || 'middle'}">${t.t}</text>`;
    }
    if (!o.exp && !o.prev) { const b = g.box, m = 6; s += `<rect class="sh" data-s="${o.i}" x="${f(b[0] - m)}" y="${f(b[1] - m - 5 * k)}" width="${f(b[2] - b[0] + 2 * m)}" height="${f(b[3] - b[1] + 2 * m + 5 * k)}"/>`; }
  }
  return s;
}
const scrToPaper = (x, y) => { const o = toScr(sheetC), k = pxPerPaper(); return [(x - o[0]) / k, (y - o[1]) / k]; };
// почти горизонтальная / вертикальная линия на строгом виде — ровно
function secStraight(a, p) {
  const q = p.clone(); if (!view.strict) return q;
  const { R, U } = viewAxes(), dx = Math.abs(p[R] - a[R]), dy = Math.abs(p[U] - a[U]);
  if (dy < dx * 0.1) q[U] = a[U]; else if (dx < dy * 0.1) q[R] = a[R];
  return q;
}
function secSide(a, b, x, y) {
  const sa = toScr(a), sb = toScr(b), n = b.clone().sub(a).cross(viewDir()).normalize(), sn = toScr(a.clone().addScaledVector(n, 100));
  const ex = sb[0] - sa[0], ey = sb[1] - sa[1], c1 = ex * (y - sa[1]) - ey * (x - sa[0]), c2 = ex * (sn[1] - sa[1]) - ey * (sn[0] - sa[0]);
  return (c1 >= 0) === (c2 >= 0) ? 1 : -1;
}
function secHover(x, y) {
  if (!sd) sd = {};
  if (sd.sec) { hideHover(); sd.sec.pos = scrToPaper(x, y); drawOverlay(); return; }
  if (sd.b) { hideHover(); sd.s = secSide(sd.a, sd.b, x, y); drawOverlay(); return; }
  const s = snapDraw(x, y); showSnap(s);
  if (sd.a) sd.bh = secStraight(sd.a, s.p);
  drawOverlay();
}
function secClick(x, y) {
  if (!sd) sd = {};
  if (sd.sec) {                                            // положить на лист
    pushUndo(); secs.push(sd.sec); sd = null; $('st').textContent = L('h_sect'); drawOverlay(); syncPanel(); return;
  }
  if (!sd.a) { sd.a = snapDraw(x, y).p.clone(); $('st').textContent = L('h_sect2'); secHover(x, y); return; }
  if (!sd.b) {
    const b = secStraight(sd.a, snapDraw(x, y).p), pa = toScr(sd.a), pb = toScr(b);
    if (Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) < 8) return;
    sd.b = b.clone(); hideHover(); $('st').textContent = L('h_sect3'); secHover(x, y); return;
  }
  const used = new Set(secs.map(q => q.letter)), letter = [...SEC_LET].find(c => !used.has(c)) || '?';
  const sc = { a: sd.a, b: sd.b, s: secSide(sd.a, sd.b, x, y), vdir: viewDir().clone(), fs: hideFac, letter, sN: 0, rot: 0, pos: scrToPaper(x, y), mk: metalCur };
  Object.assign(sc, secCut(sc));
  if (sc.G.length && sc.box) { const sz = Math.max(sc.box[2] - sc.box[0], sc.box[3] - sc.box[1]); if (sz / drawN < 18) sc.sN = [10, 5, 4, 2.5, 2, 1, 0.5, 0.2].find(q => q < drawN && sz / q >= 18) || 0.2; }
  if (!sc.G.length) { toast(L('sect_empty')); sd = null; $('st').textContent = L('h_sect'); drawOverlay(); return; }
  sd = { sec: sc }; $('st').textContent = L('h_sect4'); drawOverlay();
}
function secAct(k, sc) {
  pushUndo();
  if (k === 'del') { secs.splice(secs.indexOf(sc), 1); selSec = null; }
  else if (k === 'rot') sc.rot = ((sc.rot || 0) + 90) % 360;
  else sc.sN = +k;
  ctxFor = null; drawOverlay(); syncPanel();
}
// ---------- разрез вида (Алексей 08.10, как у Юдина): плоскость на всю сцену, всё по одну сторону отсечено ----------
// Две точки — линия (почти ровная выпрямляется), третий щелчок — какую сторону оставить. Отсекается всё: мебель, стены,
// линии слоёв, коммуникации. По месту среза деталей — контур. На виде, где плоскость видна ребром, её линию можно
// тянуть мышью параллельно себе. Держится при смене видов; в 3D-модели не действует (только в кресленні).
let cd = null, capObj = null, clipDrag = null;             // cd — разрез в работе { a, bh, b }; capObj — контур среза
const CAP_MAT = new THREE.LineBasicMaterial({ color: 0x000000 });
function clipApply() {
  rend.clippingPlanes = drawOn && clipPl ? [clipPl] : [];
  if (capObj) capObj.visible = drawOn && !!clipPl;
  need();
}
// контур среза: треугольники видимых деталей ∩ плоскость (чуть к оставленной стороне, чтобы сам не отсёкся)
function clipCaps() {
  if (capObj) { scene.remove(capObj); capObj.geometry.dispose(); capObj = null; }
  if (!clipPl) return;
  root.updateMatrixWorld(true);
  const n = clipPl.normal, out = [], A = V3(), B = V3(), C = V3(), P = [A, B, C], sh = n.clone().multiplyScalar(0.05);
  for (const p of parts) {
    if (p.isL || !p.g.visible) continue;
    for (const m of p.meshes) {
      if (!shown(m) || m.userData.mark || isGlassMesh(m)) continue;
      const pos = m.geometry.attributes.position, idx = m.geometry.index, mw = m.matrixWorld, cnt = idx ? idx.count : pos.count;
      for (let k = 0; k + 2 < cnt; k += 3) {
        for (let j = 0; j < 3; j++) P[j].fromBufferAttribute(pos, idx ? idx.getX(k + j) : k + j).applyMatrix4(mw);
        const D = P.map(q => clipPl.distanceToPoint(q) - 0.0007);
        if ((D[0] > 0 && D[1] > 0 && D[2] > 0) || (D[0] < 0 && D[1] < 0 && D[2] < 0)) continue;
        const X = [];
        for (let j = 0; j < 3; j++) { const q = (j + 1) % 3; if ((D[j] < 0) !== (D[q] < 0)) X.push(P[j].clone().lerp(P[q], D[j] / (D[j] - D[q])).add(sh)); }
        if (X.length === 2) out.push(X[0].x, X[0].y, X[0].z, X[1].x, X[1].y, X[1].z);
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  capObj = new THREE.LineSegments(g, CAP_MAT); capObj.renderOrder = 2; scene.add(capObj);
  clipApply();
}
function clipSet(a, b, s) {
  const t = b.clone().sub(a).normalize(), n = t.clone().cross(viewDir()).normalize().multiplyScalar(s);
  clipPl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, a);
  clipPl.userData = { a: a.clone(), b: b.clone() };
  clipCaps(); drawOverlay(); syncPanel();
}
function clipOff() { clipPl = null; clipCaps(); clipApply(); drawOverlay(); syncPanel(); }
function clipFlip() { if (!clipPl) return; clipPl.negate(); clipCaps(); drawOverlay(); }
// линия разреза видна на виде, где плоскость стоит ребром к взгляду
const clipEdgeOn = () => !!clipPl && Math.abs(clipPl.normal.dot(viewDir())) < 0.02;
function clipLine() {                                      // две точки линии на нынешнем виде: проекция сохранённых на плоскость
  const { a, b } = clipPl.userData, pa = clipPl.projectPoint(a, V3()), pb = clipPl.projectPoint(b, V3());
  return [pa, pb];
}
function clipPrims(k) {
  const [pa, pb] = clipLine(), sc = { a: pa, b: pb, vdir: viewDir(), letter: '' };
  // стрелки — куда смотрим (на оставленную сторону): для secPrims знак s так, чтобы n сечения совпал с нормалью плоскости
  const t = pb.clone().sub(pa).normalize(), n0 = t.clone().cross(viewDir()).normalize();
  sc.s = n0.dot(clipPl.normal) >= 0 ? 1 : -1;
  return secPrims(sc, [0, 0], k, toScr, true);
}
function clipHover(x, y) {
  if (!cd) cd = {};
  if (cd.b) { hideHover(); cd.s = secSide(cd.a, cd.b, x, y); drawOverlay(); return; }
  const s = snapDraw(x, y); showSnap(s);
  if (cd.a) cd.bh = secStraight(cd.a, s.p);
  drawOverlay();
}
function clipClick(x, y) {
  if (!cd) cd = {};
  if (!cd.a) { cd.a = snapDraw(x, y).p.clone(); $('st').textContent = L('h_clip2'); clipHover(x, y); return; }
  if (!cd.b) {
    const b = secStraight(cd.a, snapDraw(x, y).p), pa = toScr(cd.a), pb = toScr(b);
    if (Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) < 8) return;
    cd.b = b.clone(); hideHover(); $('st').textContent = L('h_clip3'); clipHover(x, y); return;
  }
  const a = cd.a, b = cd.b, s = secSide(a, b, x, y);
  cd = null; setTool(null); clipSet(a, b, s); $('st').textContent = L('h_clip4');
}
// тянуть линию разреза: сдвиг плоскости вдоль её нормали; контур пересчитывается, когда отпустили
function clipDragTo(x, y, x0, y0, c0) {
  const P = onTargetPlane(x, y), P0 = onTargetPlane(x0, y0); if (!P || !P0) return;
  clipPl.constant = c0 - P.sub(P0).dot(clipPl.normal);
  if (capObj) capObj.visible = false;
  drawOverlay(); need();
}
// ---------- щелчковые цепочки (Алексей 06.10): габариты модулей, размеры фасадов, полезные в проёме ----------
// Первый раз — нажать на модуль / фасад / в проём и, не отпуская, потянуть: повёл вверх-вниз — горизонтальный размер
// (ширина), вправо-влево — вертикальный (высота); где отпустил — там линия. Дальше — просто щелчки: размер встаёт на ту
// же линию (брать можно через один). Кнопку выключил и включил (или сменил вид) — новая цепочка.
// Модуль меряется по габаритной рамке из Базиса (рамки стоят встык — компенсационный зазор в размер не попадает);
// нет рамки или она не сходится с деталями — по деталям. Фасад — по своим деталям, без петель и ручек.
let mc = null, chainSeq = 0, tChain = 0;                    // { id, axis, line } — нынешняя цепочка
function mcReset() { mc = { id: ++chainSeq, axis: null, line: 0 }; }
function frameBoxOf(i, u) {
  if (!M.nfbox) return null;
  const h = parts[i].h;
  for (let k = h.length - 1; k >= 0; k--) {
    const id = h[k]; if (id !== u && REP[id] !== u) continue;
    const f = M.nfbox[id]; if (!f) continue;
    const b = new THREE.Box3();
    for (const x of [f[0], f[3]]) for (const y of [f[1], f[4]]) for (const z of [f[2], f[5]]) b.expandByPoint(root.localToWorld(new THREE.Vector3(x, y, z)));
    return b;
  }
  return null;
}
// модуль — самая нижняя сборочная единица детали, у которой есть неподвижные стенки (корпус): антресоль, нижний
// блок, шкаф целиком; ящик (TANDEM — стенки едут) пропускается, группа «Шкафы слева» — только если ниже ничего нет
// (050_8: группа > шкаф > антресоль / нижний блок > ящики; на ручных листах цепочки — по антресолям и нижним блокам)
function moduleOf(i) {
  for (const u of asmChain(i)) if (partsUnder(u).some(j => isWall(j))) return u;
  const v = parts[i].v; return v.length ? v[v.length - 1] : null;
}
function moduleBox(i) {
  const u = moduleOf(i);
  if (u === null) return null;
  root.updateMatrixWorld(true);
  const mb = new THREE.Box3();
  for (const j of partsUnder(u)) { const p = parts[j]; if (p.isL || !p.g.visible) continue; for (const m of p.meshes) mb.expandByObject(m); }
  if (mb.isEmpty()) return null;
  const fb = frameBoxOf(i, u);
  const name = M.names[u] || 'модуль';
  if (fb && ['x', 'y', 'z'].every(k => Math.abs(fb.min[k] - mb.min[k]) < 60 && Math.abs(fb.max[k] - mb.max[k]) < 60)) return { b: fb, src: 'по рамке', name };
  return { b: mb, src: 'по деталям', name };
}
function facadeBox(i) {
  if (!M.door) return null;
  const D = new Set(M.door), id = parts[i].h.find(q => D.has(q));
  if (id === undefined) return null;
  root.updateMatrixWorld(true);
  const b = new THREE.Box3();
  for (const j of partsUnder(id)) { const p = parts[j]; if (p.isF || p.isL || !p.g.visible) continue; for (const m of p.meshes) b.expandByObject(m); }
  return b.isEmpty() ? null : { b, src: '', name: M.names[id] || 'фасад' };
}
// что под курсором: рамка модуля / фасада или размеры проёма (как у «полезных», только собранные)
function pressTarget(x, y) {
  if (drawTool === 'easy') {
    easyCollect = [];
    let L; try { easyPick(x, y); } finally { L = easyCollect; easyCollect = null; }
    return L.length ? { list: L } : null;
  }
  const h = pick(x, y); if (!h) return null;
  const i = h.object.userData.idx; if (parts[i].isL) return null;
  if (drawTool === 'fac') {
    if (hideFac) { toast('фасады спрятаны'); return null; }
    const r = facadeBox(i); if (!r) toast('это не фасад'); return r;
  }
  return moduleBox(i);
}
// размеры цели вдоль оси ax на линии line (координата поперёк размера); выносные — от ближней к линии стороны,
// линия внутри цели — размер прямо на ней, без выносных
function pressDims(t, ax, line) {
  const wk = mainAxis(perpAxis(ax));
  if (t.b) {
    const b = t.b, { D } = viewAxes(), zF = viewDir()[D] < 0 ? b.max[D] : b.min[D];
    const near = Math.min(Math.max(line, b.min[wk]), b.max[wk]);
    const P = v => { const p = V3(); p[ax] = v; p[wk] = near; p[D] = zF; return p; };
    return [{ a: P(b.min[ax]), b: P(b.max[ax]), text: null }];
  }
  const ok = q => q.label !== 'штанга від підлоги';
  const q = t.list.find(z => z.label === 'проріз' && axisOf(z.a, z.b) === ax) || t.list.find(z => ok(z) && axisOf(z.a, z.b) === ax);
  if (!q) return [];
  const cr = t.list.find(z => ok(z) && axisOf(z.a, z.b) === wk);
  const lo = cr ? Math.min(cr.a[wk], cr.b[wk]) : -Infinity, hi = cr ? Math.max(cr.a[wk], cr.b[wk]) : Infinity;
  const near = Math.min(Math.max(line, lo), hi), a = q.a.clone(), b = q.b.clone();
  if (isFinite(near)) { a[wk] = near; b[wk] = near; }
  return [{ a, b, text: q.text != null ? q.text : null }];
}
function pressPrev(t, ax, line) {
  const out = pressDims(t, ax, line); if (!out.length) return null;
  const w = perpAxis(ax);
  return { a: out[0].a, b: out[0].b, axis: ax, off: w.multiplyScalar(line - out[0].a.dot(w)), text: out[0].text };
}
function pressCommit(t, ax, line) {
  const out = pressDims(t, ax, line);
  if (!out.length) { toast(ax === viewAxes().U ? 'тут нечего мерить по высоте' : 'тут нечего мерить по ширине'); return false; }
  // тот же модуль ещё раз — второй размер поверх первого не ставим
  const same = (d, q) => d.chain === mc.id && ((d.a.distanceTo(q.a) < 0.5 && d.b.distanceTo(q.b) < 0.5) || (d.a.distanceTo(q.b) < 0.5 && d.b.distanceTo(q.a) < 0.5));
  const add = out.filter(q => !dims.some(d => same(d, q)));
  const what = t.name ? t.name + ' — ' : '', len = Math.round(Math.abs(out[0].b.clone().sub(out[0].a).dot(AX[ax])));
  if (!add.length) { $('st').textContent = what + len + ' — уже стоит'; return true; }
  pushUndo();
  for (const q of add) {
    const dm = addDim(q.a, q.b, q.text != null ? { text: q.text } : null), w = perpAxis(ax);
    dm.axis = ax; dm.off = w.multiplyScalar(line - q.a.dot(w)); dm.chain = mc.id; buildDim(dm);
  }
  $('st').textContent = what + (q0 => q0.text != null ? q0.text : len)(out[0]) + (t.src ? ' (' + t.src + ')' : '');
  return true;
}
function pressMove(d, x, y) {
  const p = d.press;
  if (mc.axis !== null) return;                             // линия уже задана первым размером
  if (!p.ax) {
    const dx = x - d.x0, dy = y - d.y0; if (Math.hypot(dx, dy) < 6) return;
    const { R, U } = viewAxes(); p.ax = Math.abs(dy) >= Math.abs(dx) ? R : U;
  }
  const P = onTargetPlane(x, y); if (!P) return;
  p.line = P.dot(perpAxis(p.ax));
  preview = pressPrev(p.t, p.ax, p.line); drawOverlay();
}
function pressUp(d) {
  const p = d.press; preview = null;
  if (mc.axis === null) {
    if (!p.ax) { $('st').textContent = L('h_press'); drawOverlay(); return; }
    if (pressCommit(p.t, p.ax, p.line)) { mc.axis = p.ax; mc.line = p.line; $('st').textContent += L('h_more'); }
  } else pressCommit(p.t, mc.axis, mc.line);
  drawOverlay();
}
// ---------- габариты: модули (сборочные единицы) видимого, выделенное по Enter ----------
// Модули — самые верхние сборочные единицы видимых деталей (галочки Базиса; нет галочек — верхний блок).
// Ширины модулей — цепочкой снизу, под ними общая ширина; высоты модулей — слева (одна на каждую разную высоту),
// общая высота — справа. Отступы — 9 мм бумаги при любом масштабе. Всё — в осях вида (сбоку ширина = глубина).
function unitBoxes() {
  root.updateMatrixWorld(true);
  const map = new Map();
  parts.forEach((p, i) => {
    if (p.isL || !p.g.visible) return;
    const ch = asmChain(i), u = ch.length ? ch[ch.length - 1] : (p.v.length ? p.v[p.v.length - 1] : null);
    if (u === null) return;
    if (!map.has(u)) map.set(u, new THREE.Box3());
    for (const m of p.meshes) map.get(u).expandByObject(m);
  });
  return [...map.values()].filter(b => !b.isEmpty());
}
function boxTools(all) {
  const { R, U, D, rs, us } = viewAxes(), d = viewDir(), zF = d[D] < 0 ? all.max[D] : all.min[D];
  const P = (h, v) => { const p = V3(); p[R] = h; p[U] = v; p[D] = zF; return p; };
  const put = (a, b, offAx, offV, tag) => { if (a.distanceTo(b) < 1) return; const dm = addDim(a, b); dm.off = AX[offAx].clone().multiplyScalar(offV); dm.auto = tag; buildDim(dm); };
  return { R, U, rs, us, P, put, lo: b => us > 0 ? b.min[U] : b.max[U], le: b => rs > 0 ? b.min[R] : b.max[R], ri: b => rs > 0 ? b.max[R] : b.min[R], g: 9 * drawN };
}
function autoDims() {
  const F = flags();
  for (const dm of dims.filter(q => typeof q.auto === 'string' && q.auto !== 'gab' && dimHere(q))) removeDim(dm);   // только свои (mod / all): авторазмеры листа металла (auto: true) команда не стирает
  if (!F.mod && !F.all) { drawOverlay(); return; }
  const B = unitBoxes(); if (!B.length) { toast('на виде нет модулей'); return; }
  const all = new THREE.Box3(); B.forEach(b => all.union(b));
  const { R, U, rs, us, P, put, lo, le, ri, g } = boxTools(all), low = lo(all);
  if (F.mod) {
    for (const b of B) put(P(b.min[R], lo(b)), P(b.max[R], lo(b)), U, low - us * g - lo(b), 'mod');
    const seen = [];
    B.slice().sort((p, q) => (q.max[U] - q.min[U]) - (p.max[U] - p.min[U])).forEach(b => {
      if (seen.some(s => Math.abs(s[0] - b.min[U]) < 1 && Math.abs(s[1] - b.max[U]) < 1)) return;
      seen.push([b.min[U], b.max[U]]);
      const e = le(b);
      put(P(e, b.min[U]), P(e, b.max[U]), R, le(all) - rs * g * seen.length - e, 'mod');
    });
  }
  if (F.all) {
    put(P(all.min[R], low), P(all.max[R], low), U, -us * g * (F.mod ? 2 : 1), 'all');
    const e = ri(all); put(P(e, all.min[U]), P(e, all.max[U]), R, rs * g, 'all');
  }
  drawOverlay();
}
function gabCommit() {
  if (!selSet.length) { toast('выделите модули (Shift — несколько), потом Enter'); return; }
  root.updateMatrixWorld(true);
  const b = new THREE.Box3();
  for (const i of selSet) { const p = parts[i]; if (!effVisible(p) || p.isL) continue; for (const m of p.meshes) b.expandByObject(m); }
  if (b.isEmpty()) return;
  pushUndo();
  // размеры — снаружи всего вида (третьим рядом, за габаритами модулей и общим), выносные тянутся от выделенного
  const all = visibleBox(false), { R, U, rs, us, P, put, lo, le, g } = boxTools(b), low = lo(b), e = le(b);
  put(P(b.min[R], low), P(b.max[R], low), U, lo(all) - us * g * 3 - low, 'gab');
  put(P(e, b.min[U]), P(e, b.max[U]), R, le(all) - rs * g * 3 - e, 'gab');
  clearSel(); drawOverlay();
}
// ---------- Ctrl+Z / Ctrl+Y: размеры, спрятанное, фасады ----------
const undoS = [], redoS = [];
function stateNow() {
  // mk — чей лист: без него отмена отдавала размеры и сечения всех листов тому, что открыт (тема 60, 11.11)
  return { dims: dims.map(d => ({ a: d.a.toArray(), b: d.b.toArray(), axis: d.axis, off: d.off.toArray(), label: d.label, text: d.text, vdir: d.vdir ? d.vdir.toArray() : null, auto: d.auto, chain: d.chain, fs: d.fs, mk: d.mk ?? null, ang: d.ang ? { c: d.ang.c.toArray(), p: d.ang.p.toArray() } : null,
                                  x: { id: d.id, hid: d.hid, col: d.col, fsz: d.fsz, stag: d.stag, off0: d.off0 ? d.off0.toArray() : null, text0: d.text0, fx: d.fx ? JSON.parse(JSON.stringify(d.fx)) : undefined } })),
           ph: parts.map(p => p.hidden ? '1' : '0').join(''), nh: Object.keys(nodes).filter(k => nodes[k].hidden), fac: hideFac, af: JSON.stringify(autoFlags),
           secs: secs.map(q => ({ a: q.a.toArray(), b: q.b.toArray(), s: q.s, vdir: q.vdir.toArray(), fs: q.fs, letter: q.letter, sN: q.sN, rot: q.rot, pos: q.pos.slice(), pi: q.pi, mk: q.mk ?? null })),
           notes: mnotes.filter(n => n.hand).map(n => Object.assign({}, n, { p: n.p.toArray(), q: n.q.slice(), txt: n.txt.slice() })),   // выноски рукой (тема 60)
           mu: muNow() };                                    // открытый лист металла: виды, блоки, масштаб
}
const MU_KEYS = ['vpos', 'vdel', 'vhide', 'extra', 'forceN', 'blk', 'isoOv', 'tpos', 'tscG', 'ipos', 'tdim', 'tnote', 'nhid', 'dets'];
function muNow() {
  if (metalCur === null || !metal) return null;
  const un = metalData().all.find(x => x.u === metalCur); if (!un || un.free) return null;
  const o = { u: un.u, actV: un.actV }; for (const k of MU_KEYS) o[k] = un[k] == null ? null : JSON.parse(JSON.stringify(un[k]));
  return o;
}
function muRestore(m) {
  if (!m || !metal) return;
  const un = metalData().all.find(x => x.u === m.u); if (!un) return;
  const S = x => JSON.stringify(x == null || (Array.isArray(x) && !x.length) ? null : x);
  if (MU_KEYS.every(k => S(un[k]) === S(m[k]))) return;
  const relay = ['vdel', 'extra', 'forceN'].some(k => S(un[k]) !== S(m[k]));   // состав видов или масштаб — лист раскладывается заново
  for (const k of MU_KEYS) un[k] = m[k] == null ? (k === 'forceN' ? 0 : null) : JSON.parse(JSON.stringify(m[k]));
  if (relay) un.lay = null;
  if (un.u === metalCur) { const vs = metalViews(un).map(w => w.v); metalShow(un.u, vs.includes(m.actV) ? m.actV : vs[0], true); }
}
function pushUndo() { if (!drawOn) return; undoS.push(stateNow()); if (undoS.length > 80) undoS.shift(); redoS.length = 0; }
function restoreState(s) {
  selDim = null; preview = null;
  while (dims.length) removeDim(dims[0]);
  easyDims.length = 0; partDims.length = 0; gabDims.length = 0;
  for (const q of s.dims) {
    const dm = addDim(new THREE.Vector3().fromArray(q.a), new THREE.Vector3().fromArray(q.b), { label: q.label, text: q.text, fs: q.fs, mk: q.mk === undefined ? undefined : q.mk });
    if (q.x) { for (const k of ['id', 'hid', 'col', 'fsz', 'stag', 'text0', 'fx']) if (q.x[k] !== undefined) dm[k] = q.x[k]; if (q.x.off0) dm.off0 = new THREE.Vector3().fromArray(q.x.off0); }
    dm.axis = q.axis; dm.off = new THREE.Vector3().fromArray(q.off); dm.vdir = q.vdir ? new THREE.Vector3().fromArray(q.vdir) : null; dm.auto = q.auto; dm.chain = q.chain;
    if (q.ang) dm.ang = { c: new THREE.Vector3().fromArray(q.ang.c), p: new THREE.Vector3().fromArray(q.ang.p) };
    buildDim(dm);
  }
  parts.forEach((p, i) => { p.hidden = s.ph[i] === '1'; });
  for (const k in nodes) nodes[k].hidden = s.nh.includes(k);
  hideFac = s.fac; setOn('bFac', hideFac);
  for (const k in autoFlags) delete autoFlags[k];
  Object.assign(autoFlags, JSON.parse(s.af));
  // сечения: тот же разрез заново по тем же деталям (рисунок не храним — он считается из модели)
  const old = new Map(secs.map(q => [q.letter + q.a.toArray() + q.b.toArray() + q.s, q]));
  selSec = null; secs.length = 0;
  for (const q of s.secs || []) {
    const sc = { a: new THREE.Vector3().fromArray(q.a), b: new THREE.Vector3().fromArray(q.b), s: q.s, vdir: new THREE.Vector3().fromArray(q.vdir), fs: q.fs,
                 letter: q.letter, sN: q.sN, rot: q.rot, pos: q.pos.slice(), pi: q.pi, mk: q.mk ?? null };
    const was = old.get(q.letter + q.a + q.b + q.s); if (was) { sc.G = was.G; sc.box = was.box; }
    secs.push(sc);
  }
  if (s.notes) {                                            // выноски рукой — как были; автоматические перетянутые снова прячутся за ручными
    const was = mnotes.filter(n => n.hand);
    for (let i = mnotes.length - 1; i >= 0; i--) if (mnotes[i].hand) mnotes.splice(i, 1);
    for (const n of s.notes) mnotes.push(Object.assign({}, n, { p: new THREE.Vector3().fromArray(n.p), q: n.q.slice(), txt: n.txt.slice() }));
    // отменили первое перетаскивание автоматической выноски металла — она возвращается автоматической, со своим текстом
    for (const n of was) if (n.src && !s.notes.some(o => o.src === n.src)) {
      delete n.hand; delete n.q; n.txt = n.src.split('|').slice(2).join('|').split('\n'); delete n.src; mnotes.push(n);
    }
    selNote = null;
  }
  applyVis(); renderTree(); muRestore(s.mu); syncPanel(); drawOverlay();
}
function drawUndo() { if (!undoS.length) { toast('отменять нечего'); return; } redoS.push(stateNow()); restoreState(undoS.pop()); }
function drawRedo() { if (!redoS.length) { toast('возвращать нечего'); return; } undoS.push(stateNow()); restoreState(redoS.pop()); }

const DVIEWS = { front: [0, 0], back: [Math.PI, 0], left: [-Math.PI / 2, 0], right: [Math.PI / 2, 0], top: [0, Math.PI / 2], bottom: [0, -Math.PI / 2], iso: [Math.PI / 4, 0.6155] };
// ---------- креслення: оформление как у чертёжных программ (Алексей 07.10, образец — FurniDraft) ----------
// Сверху лента: вкладки, в них группы кнопок (значок + подпись, подпись группы снизу). Над листом — строка значков
// с выпадающими списками; у выделенного размера — плашка действий; справа — листы зоны и предпросмотр; снизу —
// тёмная строка-подсказка. Оформление (светлое / тёмное / синее) и язык (русский / українська) — вкладка «Настройки».
const DS = (b, s) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const cube = (t, f, r) => `<polygon points="${CT}" fill="currentColor" fill-opacity="${t}"/><polygon points="${CF}" fill="currentColor" fill-opacity="${f}"/><polygon points="${CR}" fill="currentColor" fill-opacity="${r}"/>`;
const MIR = s => `<g transform="matrix(-1 0 0 1 24 0)">${s}</g>`;
const TXT = t => `<text x="12" y="16" text-anchor="middle" font-size="10.5" font-weight="700" font-family="system-ui,sans-serif" fill="currentColor" stroke="none">${t}</text>`;
const DIC = {
  front: cube(0, .6, 0), right: cube(0, 0, .6), top: cube(.6, 0, 0), left: MIR(cube(0, 0, .6)),
  back: `<g stroke-dasharray="2 1.6">${cube(0, .22, 0)}</g>`, iso: cube(.18, .55, .32),
  lines: '<path d="M4 7.5L12 3l8 4.5v9L12 21l-8-4.5z"/><path d="M4 7.5L12 12l8-4.5M12 12v9"/>',
  color: '<path d="M12 3.5s6 6.6 6 10.5a6 6 0 0 1-12 0c0-3.9 6-10.5 6-10.5z" fill="currentColor" fill-opacity=".35"/>',
  hid: '<rect x="3" y="6" width="12" height="12" stroke-width="1.8"/><path d="M9 3h12v12" stroke-dasharray="2 2" stroke-opacity=".55"/>',
  clip: '<path d="M3 9l9-5 9 5v10l-9-4-9 4z" fill="currentColor" fill-opacity=".18"/><path d="M12 2v20" stroke-width="2" stroke-dasharray="4 2 1 2"/>',
  clipflip: '<path d="M12 3v18" stroke-dasharray="4 2 1 2"/><path d="M8 8l-4 4 4 4M16 8l4 4-4 4"/>',
  clipoff: '<path d="M12 3v18" stroke-dasharray="4 2 1 2"/><path d="M5 5l14 14" stroke-width="2"/>',
  nofac: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M15 12h1"/><path d="M3 21L21 3" stroke-width="2"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><rect x="9" y="9" width="6" height="6"/>',
  showall: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  tree: '<circle cx="4.5" cy="7" r="1.4" fill="currentColor"/><circle cx="4.5" cy="12" r="1.4" fill="currentColor"/><circle cx="4.5" cy="17" r="1.4" fill="currentColor"/><path d="M9 7h11M9 12h11M9 17h11"/>',
  sel: '<path d="M6 3l12 7.5-5.2 1.3 3 5.6-2.4 1.3-3-5.6L6 17z"/>',
  lin: '<path d="M3 6v12M21 6v12M3 12h18"/><path d="M6 10l-3 2 3 2M18 10l3 2-3 2"/>',
  chain: '<path d="M3 7v10M11 7v10M21 7v10M3 12h18"/><path d="M5.5 10.5L3 12l2.5 1.5M8.5 10.5L11 12l-2.5 1.5M13.5 10.5L11 12l2.5 1.5M18.5 10.5L21 12l-2.5 1.5"/>',
  base: '<path d="M4 3v18"/><path d="M4 8h7M4 13h11M4 18h15"/><path d="M9 6.5L11 8l-2 1.5M13 11.5l2 1.5-2 1.5M17 16.5l2 1.5-2 1.5"/>',
  gab: '<rect x="5" y="9" width="14" height="11"/><path d="M5 5h14M5 3.5v3M19 3.5v3"/><path d="M8 13h8M8 16h5" stroke-dasharray="1.5 1.5"/>',
  ang: '<path d="M4 20L18 6M4 20h16"/><path d="M15 20A11 11 0 0 0 11.8 12.2"/>',
  mod: '<rect x="3" y="8" width="8" height="13"/><rect x="13" y="8" width="8" height="13"/><path d="M3 4.5h18M3 3v3M11 3v3M13 3v3M21 3v3"/>',
  fac: '<rect x="3.5" y="8" width="7.5" height="13" rx=".6"/><rect x="13" y="8" width="7.5" height="13" rx=".6"/><path d="M9 13.5v2M15 13.5v2M3.5 4.5h17M3.5 3v3M20.5 3v3"/>',
  easy: '<path d="M4 3v18M20 3v18M4 4h16M4 20h16M4 12h16"/><path d="M12 5.5v5M10.5 7L12 5.5 13.5 7M10.5 9L12 10.5 13.5 9"/>',
  all: '<rect x="7" y="4" width="13" height="13"/><path d="M7 21h13M7 19.5v3M20 19.5v3M3 4v13M1.5 4h3M1.5 17h3"/>',
  tick: '<path d="M3 12h18M4 7v10M20 7v10M2 14.5l4-5M18 14.5l4-5"/>',
  arrow: '<path d="M3 12h18M3 7v10M21 7v10"/><path d="M3 12l4.5-2.2v4.4zM21 12l-4.5-2.2v4.4z" fill="currentColor"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  clr: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  dia: '<circle cx="12" cy="12" r="7.5"/><path d="M6.7 17.3L17.3 6.7"/><path d="M14 6.7h3.3V10"/>',
  rad: '<circle cx="12" cy="12" r="7.5"/><path d="M12 12l5.3-5.3"/><circle cx="12" cy="12" r=".9" fill="currentColor"/>',
  lead: '<path d="M4 20l7-7h9"/><circle cx="4" cy="20" r="1.4" fill="currentColor"/><path d="M12 9.5h8"/>', rough: '<path d="M4 12l4 8 7-15h6"/>', chamf: '<path d="M3 20V9l6-6h12"/><path d="M8 8l6 6h7"/>', tolf: '<rect x="3" y="8" width="18" height="8"/><path d="M9 8v8M15 8v8"/>', datum: '<path d="M6 20h8l-4-6z" fill="currentColor"/><path d="M10 14V9"/><rect x="6" y="3" width="8" height="6"/>', weld: '<path d="M4 20l8-10h9"/><path d="M4 20l1.5-4.5M4 20l4.5-1.2"/><path d="M14 10l2-4 2 4"/>',
  pos: '<circle cx="16" cy="8" r="5"/><path d="M3.5 20.5l8.8-8.8"/><circle cx="3.5" cy="20.5" r="1.3" fill="currentColor"/>',
  cut: '<path d="M4 3.5h5M4 3.5v4.5M20 20.5h-5M20 20.5V16"/><path d="M4 20L20 4" stroke-dasharray="3.2 2"/>',
  sect: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 12l8-4 8 4-8 4z" fill="currentColor" fill-opacity=".3"/>',
  detail: '<circle cx="9" cy="9" r="5.5"/><path d="M13 13l2.5 2.5"/><rect x="15" y="15" width="6" height="6"/>',
  svg: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M12 10v7M9 14l3 3 3-3"/>',
  png: '<rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="8.5" cy="10" r="1.6"/><path d="M3 17l5-4 4 3 4-5 5 5"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  th_light: '<rect x="3" y="5" width="18" height="14" rx="1.5" fill="#ffffff"/><path d="M3 9.5h18"/><rect x="5" y="11.5" width="6" height="5" fill="#d8dde3" stroke="none"/>',
  th_dark: '<rect x="3" y="5" width="18" height="14" rx="1.5" fill="#2b2d31"/><path d="M3 9.5h18" stroke="#8a8f98"/><rect x="5" y="11.5" width="6" height="5" fill="#4c9be8" stroke="none"/>',
  th_blue: '<rect x="3" y="5" width="18" height="14" rx="1.5" fill="#ffffff"/><path d="M3 6.5a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 21 6.5v3H3z" fill="#2b579a" stroke="#2b579a"/><rect x="5" y="11.5" width="6" height="5" fill="#2b579a" stroke="none"/>',
  ru: TXT('Ру'), uk: TXT('Ук'),
  exit: '<path d="M4 7.5L12 3l8 4.5v9L12 21l-8-4.5z"/><path d="M4 7.5L12 12l8-4.5M12 12v9"/>',
  chev: '<path d="M6 9l6 6 6-6"/>', chevR: '<path d="M9 6l6 6-6 6"/>', chevL: '<path d="M15 6l-6 6 6 6"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v5h5"/>',
  del: '<path d="M6 6l12 12M18 6L6 18"/>',
  delchain: '<path d="M3 9h7M14 9h7M3 6v6M10 6v6M14 6v6M21 6v6"/><path d="M8 15l8 6M16 15l-8 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  dimfly: '<path d="M3 6v12M21 6v12M3 12h18"/>',
  metal: '<rect x="3" y="7" width="18" height="10"/><rect x="5.5" y="9.5" width="13" height="5"/><circle cx="8" cy="12" r=".9" fill="currentColor"/><circle cx="16" cy="12" r=".9" fill="currentColor"/>',
  free: '<rect x="3" y="4" width="18" height="16"/><rect x="5.5" y="6.5" width="6.5" height="5.5"/><rect x="14" y="6.5" width="4.5" height="5.5"/><rect x="5.5" y="14" width="6.5" height="3.5"/>',
  tex: '<rect x="3" y="4" width="8" height="16"/><rect x="13" y="4" width="8" height="16"/><path d="M5 7c2 3 2 7 0 10M8.5 6c1.5 4 1.5 8 0 12M15 7c2 3 2 7 0 10M18.5 6c1.5 4 1.5 8 0 12"/>',
  join: '<rect x="3" y="3" width="18" height="18"/><rect x="7" y="7" width="10" height="10"/><path d="M3 3l4 4M21 3l-4 4M3 21l4-4M21 21l-4-4"/>',
};
const DTXT = {
  ru: {
    exit: 'Модель', tab_view: 'Вид', tab_dims: 'Размеры', tab_marks: 'Обозначения', tab_sheet: 'Лист', tab_set: 'Настройки',
    g_views: 'Виды', g_look: 'Отображение', g_fac: 'Фасады', g_scale: 'Масштаб', g_show: 'Показ',
    g_put: 'Проставить', g_auto: 'По модели', g_ends: 'Концы', g_edit: 'Правка',
    g_mdia: 'Отверстия', g_mlead: 'Выноски', g_mcut: 'Разрезы', g_msym: 'Знаки ГОСТ', chamf: 'Фаска', h_chamf: 'Фаска: щёлкни по фаске, потом — где поставить полку', rough: 'Шерохо-ватость', tolf: 'Допуск формы', datum: 'База', weld: 'Сварной шов', g_frame: 'Кадр', g_save: 'Сохранить', g_folder: 'Папки отчёта',
    g_theme: 'Оформление', g_lang: 'Язык',
    front: 'Спереди', back: 'Сзади', left: 'Слева', right: 'Справа', top: 'Сверху', iso: 'Изометрия',
    lines: 'Линии', color: 'Цвет', hid: 'Невидимые', t_hid: 'Линии за деталями — тонкие светлые, на экране и в листе SVG', nofac: 'Без фасадов',
    g_clipg: 'Разрез вида', clip: 'Провести', clipflip: 'Развернуть', clipoff: 'Снять',
    t_clip: 'Плоскость на всю сцену: всё по одну сторону отсекается (мебель, стены, слои). Удобно ставить на виде сверху',
    t_clipflip: 'Оставить другую сторону', t_clipoff: 'Вернуть всё отсечённое',
    h_clip: 'Разрез вида: первая точка линии (удобно на виде сверху)', h_clip2: 'Разрез вида: вторая точка линии (почти ровная — выпрямится)',
    h_clip3: 'Разрез вида: щелчок с той стороны, которую оставить',
    h_clip4: 'Разрез стоит. На виде, где он виден линией, линию можно тянуть мышью. «Развернуть» — другая сторона, «Снять» — всё вернуть', fit: 'Вписать', showall: 'Показать всё', tree: 'Структура',
    sel: 'Выбор', lin: 'Линейный', chain: 'Цепочка', base: 'От базы', gab: 'Габаритный', ang: 'Угловой',
    h_ang: 'Угловой: вершина угла, точка на одной стороне, точка на другой, потом щелчок — где встанет дуга',
    mod: 'Модули', fac: 'Фасады', easy: 'Проёмы', all: 'Общий габарит',
    tick: 'Засечки', arrow: 'Стрелки', undo: 'Отменить', redo: 'Вернуть', clr: 'Стереть вид',
    dia: 'Диаметр', rad: 'Радиус', lead: 'Выноска', pos: 'Позиции', cut: 'Разрез', sect: 'Сечение', detail: 'Местный вид',
    svg: 'Лист SVG', png: 'Снимок PNG', refresh: 'Обновить',
    th_light: 'Светлое', th_dark: 'Тёмное', th_blue: 'Синее', ru: 'Русский', uk: 'Українська',
    dimfly: 'Размеры', autofly: 'Размеры по модели', endfly: 'Концы размеров', pcol: 'Свернуть / развернуть',
    scaleAuto: 'по виду', scaleFix: 'закрепить 1:', frameName: 'название кадра', frameHint: 'так назовётся файл',
    noScale: 'перспектива — без масштаба', fixed: 'закреплён', byView: 'по виду',
    e_text: 'Изменить', e_reset: 'Исходный', e_del: 'Удалить', e_delchain: 'Цепочку',
    p_sheets: 'Листы зоны', p_draw: 'Листы', p_shot: 'Снимки', p_empty: 'пусто', p_prev: 'Предпросмотр',
    p_noSrv: 'локальный сервер не отвечает', p_noZone: 'нет папки заказа — перевыгрузите проект из Базиса',
    soon: 'будет следующим шагом',
    idle: 'Щелчок по размеру — его действия. Левая кнопка двигает лист, колесо приближает. Ctrl+Z — отменить.',
    n_front: 'вид спереди', n_back: 'вид сзади', n_left: 'вид слева', n_right: 'вид справа', n_top: 'вид сверху', n_iso: 'изометрия', n_nofac: ' без фасадов',
    h_lin: 'Линейный: две точки (угол или линия), потом щелчок — куда встанет размер',
    h_chain: 'Цепочка: две точки и место, дальше — следующие точки. Esc или правая кнопка — закончить',
    h_base: 'От базы: база (точка или линия), вторая точка и место, дальше — следующие точки. Esc — закончить',
    h_gab: 'Габаритный: выделите модули (Shift — несколько) и нажмите Enter',
    h_mod: 'Модули: нажмите на модуль и потяните (вверх-вниз — ширина, вправо-влево — высота), отпустите на месте линии; дальше — щелчки по модулям',
    h_fac: 'Фасады: нажмите на фасад и потяните (вверх-вниз — ширина, вправо-влево — высота), отпустите на месте линии; дальше — щелчки по фасадам',
    h_easy: 'Проёмы: нажмите в проём и потяните (вправо-влево — высота, вверх-вниз — ширина), отпустите на месте линии; дальше — щелчки по проёмам',
    h_next: 'Следующая точка. Esc или правая кнопка — закончить',
    h_press: 'Нажмите и, не отпуская, потяните: вверх-вниз — ширина, вправо-влево — высота',
    h_more: '. Дальше — щелчки: встанут на эту линию; новая цепочка — выключить и включить кнопку',
    t_exit: 'Вернуться к 3D-модели', t_lines: 'Белые детали и чёрные рёбра — как на чертеже', t_color: 'Как в 3D — для снимков',
    t_nofac: 'Спрятать двери и фасады ящиков — лист «без фасадов»', t_fit: 'Пересчитать масштаб и вписать лист в экран',
    t_showall: 'Вернуть всё спрятанное', t_tree: 'Структура модели слева', t_sel: 'Без инструмента: щелчок выделяет деталь или размер',
    t_all: 'Общая ширина снизу и общая высота справа — на этом виде', t_tick: 'Концы размеров — засечки 45°', t_arrow: 'Концы размеров — стрелки',
    t_undo: 'Ctrl+Z', t_redo: 'Ctrl+Y', t_clr: 'Убрать все размеры этого вида',
    t_svg: 'Рёбра и размеры — векторный файл в папку отчёта', t_png: 'Картинка листа, как на экране, — в папку визуализаций',
    t_refresh: 'Перечитать, что лежит в папках отчёта', t_dimfly: 'Линейный, цепочка, от базы, габаритный',
    t_autofly: 'Модули, фасады, проёмы', t_endfly: 'Засечки или стрелки',
    t_sect: 'Профиль детали по линии А–А: срез со штриховкой рядом на листе, в своём масштабе',
    sn_pt: 'Угол — размер пойдёт от этой точки', sn_edge: 'Линия', sn_mm: 'мм', v_x: 'Убрать вид с листа',
    t_lead: 'Щелчок по детали — точка выноски, второй щелчок — где полка с текстом. Текст — обозначение и имя детали, правится',
    h_lead: 'Выноска: щёлкни по детали', h_pos: 'Позиция: щёлкни по детали, потом — где поставить полку', h_rough: 'Шероховатость: щёлкни по поверхности, потом — куда вынести', h_tolf: 'Допуск формы: щёлкни по элементу, потом — где поставить рамку', h_datum: 'База: щёлкни по элементу, потом — где поставить букву', h_weld: 'Сварной шов: щёлкни по шву, потом — где поставить полку', h_lead2: 'Выноска: щёлкни, где поставить полку с текстом', e_ntext: 'Текст (строки через /)',
    h_detail: 'Выносной элемент: щёлкни в середину места, потом — край кружка', h_sect: 'Сечение: первая точка линии А–А', h_sect2: 'Сечение: вторая точка линии (почти ровная — выпрямится)',
    h_sect3: 'Сечение: щелчок с той стороны, куда смотреть', h_sect4: 'Сечение: щелчок — положить на лист. Потом щелчок по сечению — масштаб, поворот',
    sect_empty: 'линия не пересекает ни одной детали', s_view: 'как вид', s_rot: 'Повернуть',
    metal: 'Металл', g_metal: 'Металлоизделия', t_metal: 'Лист на каждый металлический полуфабрикат: размеры и подписи по модели',
    free: 'Свой лист', g_free: 'Конструктор', t_free: 'Лист из выделенных деталей (или всего видимого): несколько видов, размеры, сечения — и картинкой в отчёт',
    tex: 'Переход текстуры', g_tex: 'Шпон', t_tex: 'Лист на каждую группу шпона (окно «Раскладка по текстуре», галочка «Шпон»): панели как стоят, зазоры, выноски под номера Вияра',
    join: 'Столярка', g_join: 'Рамочные фасады', t_join: 'Лист на изделие с рамочными фасадами: фасады как стоят, размеры, таблица, сечение рамки, отделка (двойной щелчок — вписать)',
  },
  uk: {
    exit: 'Модель', tab_view: 'Вигляд', tab_dims: 'Розміри', tab_marks: 'Позначення', tab_sheet: 'Аркуш', tab_set: 'Налаштування',
    g_views: 'Види', g_look: 'Відображення', g_fac: 'Фасади', g_scale: 'Масштаб', g_show: 'Показ',
    g_put: 'Проставити', g_auto: 'За моделлю', g_ends: 'Кінці', g_edit: 'Правка',
    g_mdia: 'Отвори', g_mlead: 'Виноски', g_mcut: 'Розрізи', g_msym: 'Знаки ГОСТ', chamf: 'Фаска', h_chamf: 'Фаска: клікни по фасці, потім — де поставити полицю', rough: 'Шорсткість', tolf: 'Допуск форми', datum: 'База', weld: 'Зварний шов', g_frame: 'Кадр', g_save: 'Зберегти', g_folder: 'Теки звіту',
    g_theme: 'Оформлення', g_lang: 'Мова',
    front: 'Спереду', back: 'Ззаду', left: 'Зліва', right: 'Справа', top: 'Згори', iso: 'Ізометрія',
    lines: 'Лінії', color: 'Колір', hid: 'Невидимі', t_hid: 'Лінії за деталями — тонкі світлі, на екрані й в аркуші SVG', nofac: 'Без фасадів',
    g_clipg: 'Розріз виду', clip: 'Провести', clipflip: 'Розвернути', clipoff: 'Зняти',
    t_clip: 'Площина на всю сцену: все з одного боку відсікається (меблі, стіни, шари). Зручно ставити на виді згори',
    t_clipflip: 'Залишити інший бік', t_clipoff: 'Повернути все відсічене',
    h_clip: 'Розріз виду: перша точка лінії (зручно на виді згори)', h_clip2: 'Розріз виду: друга точка лінії (майже рівна — випрямиться)',
    h_clip3: 'Розріз виду: клік з того боку, який залишити',
    h_clip4: 'Розріз стоїть. На виді, де він видно лінією, лінію можна тягнути мишею. «Розвернути» — інший бік, «Зняти» — все повернути', fit: 'Вписати', showall: 'Показати все', tree: 'Структура',
    sel: 'Вибір', lin: 'Лінійний', chain: 'Ланцюжок', base: 'Від бази', gab: 'Габаритний', ang: 'Кутовий',
    h_ang: 'Кутовий: вершина кута, точка на одній стороні, точка на іншій, потім клік — де стане дуга',
    mod: 'Модулі', fac: 'Фасади', easy: 'Прорізи', all: 'Загальний габарит',
    tick: 'Засічки', arrow: 'Стрілки', undo: 'Скасувати', redo: 'Повернути', clr: 'Стерти вид',
    dia: 'Діаметр', rad: 'Радіус', lead: 'Виноска', pos: 'Позиції', cut: 'Розріз', sect: 'Переріз', detail: 'Місцевий вид',
    svg: 'Аркуш SVG', png: 'Знімок PNG', refresh: 'Оновити',
    th_light: 'Світле', th_dark: 'Темне', th_blue: 'Синє', ru: 'Русский', uk: 'Українська',
    dimfly: 'Розміри', autofly: 'Розміри за моделлю', endfly: 'Кінці розмірів', pcol: 'Згорнути / розгорнути',
    scaleAuto: 'за видом', scaleFix: 'закріпити 1:', frameName: 'назва кадру', frameHint: 'так називатиметься файл',
    noScale: 'перспектива — без масштабу', fixed: 'закріплено', byView: 'за видом',
    e_text: 'Змінити', e_reset: 'Початковий', e_del: 'Видалити', e_delchain: 'Ланцюжок',
    p_sheets: 'Аркуші зони', p_draw: 'Аркуші', p_shot: 'Знімки', p_empty: 'порожньо', p_prev: 'Попередній перегляд',
    p_noSrv: 'локальний сервер не відповідає', p_noZone: 'немає теки замовлення — перевивантажте проєкт з Базиса',
    soon: 'буде наступним кроком',
    idle: 'Клік по розміру — його дії. Ліва кнопка рухає аркуш, коліщатко наближає. Ctrl+Z — скасувати.',
    n_front: 'вигляд спереду', n_back: 'вигляд ззаду', n_left: 'вигляд зліва', n_right: 'вигляд справа', n_top: 'вигляд згори', n_iso: 'ізометрія', n_nofac: ' без фасадів',
    h_lin: 'Лінійний: дві точки (кут або лінія), потім клік — де стане розмір',
    h_chain: 'Ланцюжок: дві точки і місце, далі — наступні точки. Esc або права кнопка — завершити',
    h_base: 'Від бази: база (точка або лінія), друга точка і місце, далі — наступні точки. Esc — завершити',
    h_gab: 'Габаритний: виділіть модулі (Shift — кілька) і натисніть Enter',
    h_mod: 'Модулі: натисніть на модуль і потягніть (вгору-вниз — ширина, вправо-вліво — висота), відпустіть на місці лінії; далі — кліки по модулях',
    h_fac: 'Фасади: натисніть на фасад і потягніть (вгору-вниз — ширина, вправо-вліво — висота), відпустіть на місці лінії; далі — кліки по фасадах',
    h_easy: 'Прорізи: натисніть у проріз і потягніть (вправо-вліво — висота, вгору-вниз — ширина), відпустіть на місці лінії; далі — кліки по прорізах',
    h_next: 'Наступна точка. Esc або права кнопка — завершити',
    h_press: 'Натисніть і, не відпускаючи, потягніть: вгору-вниз — ширина, вправо-вліво — висота',
    h_more: '. Далі — кліки: стануть на цю лінію; новий ланцюжок — вимкнути й увімкнути кнопку',
    t_exit: 'Повернутися до 3D-моделі', t_lines: 'Білі деталі й чорні ребра — як на кресленні', t_color: 'Як у 3D — для знімків',
    t_nofac: 'Сховати двері й фасади шухляд — аркуш «без фасадів»', t_fit: 'Перерахувати масштаб і вписати аркуш в екран',
    t_showall: 'Повернути все сховане', t_tree: 'Структура моделі зліва', t_sel: 'Без інструмента: клік виділяє деталь або розмір',
    t_all: 'Загальна ширина знизу й загальна висота справа — на цьому виді', t_tick: 'Кінці розмірів — засічки 45°', t_arrow: 'Кінці розмірів — стрілки',
    t_undo: 'Ctrl+Z', t_redo: 'Ctrl+Y', t_clr: 'Прибрати всі розміри цього виду',
    t_svg: 'Ребра й розміри — векторний файл у теку звіту', t_png: 'Картинка аркуша, як на екрані, — у теку візуалізацій',
    t_refresh: 'Перечитати, що лежить у теках звіту', t_dimfly: 'Лінійний, ланцюжок, від бази, габаритний',
    t_autofly: 'Модулі, фасади, прорізи', t_endfly: 'Засічки або стрілки',
    t_sect: 'Профіль деталі по лінії А–А: зріз зі штрихуванням поруч на аркуші, у своєму масштабі',
    sn_pt: 'Кут — розмір піде від цієї точки', sn_edge: 'Лінія', sn_mm: 'мм', v_x: 'Прибрати вид з аркуша',
    t_lead: 'Клік по деталі — точка виноски, другий клік — де полиця з текстом. Текст — позначення й ім’я деталі, правиться',
    h_lead: 'Виноска: клікни по деталі', h_pos: 'Позиція: клікни по деталі, потім — де поставити полицю', h_rough: 'Шорсткість: клікни по поверхні, потім — куди винести', h_tolf: 'Допуск форми: клікни по елементу, потім — де поставити рамку', h_datum: 'База: клікни по елементу, потім — де поставити літеру', h_weld: 'Зварний шов: клікни по шву, потім — де поставити полицю', h_lead2: 'Виноска: клікни, де поставити полицю з текстом', e_ntext: 'Текст (рядки через /)',
    h_detail: 'Виносний елемент: клікни в середину місця, потім — край кружка', h_sect: 'Переріз: перша точка лінії А–А', h_sect2: 'Переріз: друга точка лінії (майже рівна — випрямиться)',
    h_sect3: 'Переріз: клік з того боку, куди дивитися', h_sect4: 'Переріз: клік — покласти на аркуш. Потім клік по перерізу — масштаб, поворот',
    sect_empty: 'лінія не перетинає жодної деталі', s_view: 'як вид', s_rot: 'Повернути',
    metal: 'Метал', g_metal: 'Металовироби', t_metal: 'Аркуш на кожен металевий напівфабрикат: розміри й підписи за моделлю',
    free: 'Свій аркуш', g_free: 'Конструктор', t_free: 'Аркуш з виділених деталей (або всього видимого): кілька видів, розміри, перерізи — і картинкою у звіт',
    tex: 'Перехід текстури', g_tex: 'Шпон', t_tex: 'Аркуш на кожну групу шпону (вікно «Раскладка по текстуре», галочка «Шпон»): панелі як стоять, зазори, виноски під номери Віяра',
    join: 'Столярка', g_join: 'Рамкові фасади', t_join: 'Аркуш на виріб з рамковими фасадами: фасади як стоять, розміри, таблиця, переріз рамки, оздоблення (подвійний клік — вписати)',
  },
};
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const kept = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
let dLang = kept('drawLang', 'ru'), dTheme = kept('drawTheme', 'light'), ribTab = kept('drawTab', 'dims');
let detBusy = false;
let frameName = 'вид спереди', lastDim = 'lin', lastAuto = 'mod', flyFor = null, ctxFor = null, ctxEdit = false;
const L = k => (DTXT[dLang] && DTXT[dLang][k]) || DTXT.ru[k] || k;
// какой строгий вид сейчас (для подсветки кнопки и строки внизу)
function curView() {
  if (!view.strict) return '';
  const d = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (const k in DVIEWS) if (d(DVIEWS[k][0], view.yaw) < 1e-3 && Math.abs(DVIEWS[k][1] - view.pitch) < 1e-3) return k;
  return '';
}
function setView(k) {
  // лист металла: кнопка вида делает живым этот вид листа (лист не перекладывается)
  if (metalCur !== null && !texCur && !joinCur) { const un = metalData().all.find(x => x.u === metalCur); if (un && un.lay && metalViews(un).some(w => w.v === k)) { metalShow(un.u, k, true); return; }
    if (un && un.free) { freeAddView(un, k); return; } }    // свой лист: кнопка вида, которого на листе нет, — добавляет его
  const [y, p] = DVIEWS[k]; selDim = null; endTool(); strictView(y, p);
  frameName = L('n_' + k) + (hideFac ? L('n_nofac') : ''); const nm = $('dName'); if (nm) nm.value = frameName;
}
function setLook(on) { drawLines = on; applyLook(); if (drawLines && !view.strict) strictView(0, 0); need(); }
const isT = t => () => drawTool === t;
const pickT = t => () => { if (PRESS.has(t)) lastAuto = t; else if (FLY.dimfly.includes(t)) lastDim = t; setTool(drawTool === t ? null : t); };
const soon = { act: () => toast(L('soon')), dis: () => true };
const DCMD = {
  exit: { act: () => setDraw(false) },
  front: { act: () => setView('front'), on: () => curView() === 'front' }, back: { act: () => setView('back'), on: () => curView() === 'back' },
  left: { act: () => setView('left'), on: () => curView() === 'left' }, right: { act: () => setView('right'), on: () => curView() === 'right' },
  top: { act: () => setView('top'), on: () => curView() === 'top' }, iso: { act: () => setView('iso'), on: () => curView() === 'iso', show: () => !drawLines || !!freeNow() },
  free: { act: () => freeMenu(document.querySelector('#drib [data-c="free"]')), on: () => !!freeNow() },
  lines: { act: () => setLook(true), on: () => drawLines }, color: { act: () => setLook(false), on: () => !drawLines },
  clip: { act: () => setTool(drawTool === 'clip' ? null : 'clip'), on: isT('clip') },
  clipflip: { act: () => clipFlip(), dis: () => !clipPl }, clipoff: { act: () => clipOff(), dis: () => !clipPl },
  hid: { act: () => { drawHid = !drawHid; keep('drawHid', drawHid ? '1' : '0'); applyLook(); need(); }, on: () => drawHid, show: () => drawLines },
  nofac: { act: () => $('bFac').onclick(), on: () => hideFac, show: () => !!(M.door && M.door.length) },
  fit: { act: () => fitSheet() }, showall: { act: () => showAll() }, tree: { act: () => setTree(!treeOpen()), on: () => treeOpen() },
  sel: { act: () => setTool(null), on: () => !drawTool },
  lin: { act: pickT('lin'), on: isT('lin') }, chain: { act: pickT('chain'), on: isT('chain') },
  base: { act: pickT('base'), on: isT('base') }, gab: { act: pickT('gab'), on: isT('gab') }, ang: { act: pickT('ang'), on: isT('ang') },
  mod: { act: pickT('mod'), on: isT('mod') }, fac: { act: pickT('fac'), on: isT('fac') }, easy: { act: pickT('easy'), on: isT('easy') },
  all: { act: () => { pushUndo(); const F = flags(); F.all = !F.all; autoDims(); }, on: () => flags().all },
  tick: { act: () => setEnd('tick'), on: () => dimEnd === 'tick' }, arrow: { act: () => setEnd('arrow'), on: () => dimEnd === 'arrow' },
  undo: { act: () => drawUndo(), dis: () => !undoS.length }, redo: { act: () => drawRedo(), dis: () => !redoS.length },
  clr: { act: () => { pushUndo(); for (const dm of dims.filter(dimHere)) removeDim(dm); for (const q of secs.filter(secHere)) secs.splice(secs.indexOf(q), 1);
    { const vk = viewKey(); for (let i = mnotes.length - 1; i >= 0; i--) if (mnotes[i].hand && (mnotes[i].mk ?? null) === metalCur && mnotes[i].vk === vk) mnotes.splice(i, 1); selNote = null; } const F = flags(); F.mod = F.all = false; selDim = selSec = null; drawOverlay(); } },
  sect: { act: () => setTool(drawTool === 'sect' ? null : 'sect'), on: isT('sect') },
  lead: { act: () => setTool(drawTool === 'lead' ? null : 'lead'), on: isT('lead') }, chamf: { act: pickT('chamf'), on: isT('chamf') }, rough: { act: pickT('rough'), on: isT('rough') }, tolf: { act: pickT('tolf'), on: isT('tolf') }, datum: { act: pickT('datum'), on: isT('datum') }, weld: { act: pickT('weld'), on: isT('weld') },
  dia: soon, rad: soon, pos: { act: () => setTool(drawTool === 'pos' ? null : 'pos'), on: isT('pos') }, cut: soon, detail: { act: pickT('detail'), on: isT('detail') },
  svg: { act: () => saveSheet() }, png: { act: () => saveShot() }, refresh: { act: () => refreshList() },
  th_light: { act: () => setTheme('light'), on: () => dTheme === 'light' }, th_dark: { act: () => setTheme('dark'), on: () => dTheme === 'dark' },
  th_blue: { act: () => setTheme('blue'), on: () => dTheme === 'blue' },
  ru: { act: () => setLang('ru'), on: () => dLang === 'ru' }, uk: { act: () => setLang('uk'), on: () => dLang === 'uk' },
  metal: { act: () => metalMenu(document.querySelector('#drib [data-c="metal"]')), on: () => metalCur !== null && !texCur && !joinCur && !freeNow() },
  tex: { act: () => texMenu(document.querySelector('#drib [data-c="tex"]')), on: () => !!texCur },
  join: { act: () => joinMenu(document.querySelector('#drib [data-c="join"]')), on: () => !!joinCur },
};
function setEnd(e) { dimEnd = e; keep('drawDimEnd', e); drawOverlay(); }
function setTheme(t) { dTheme = t; keep('drawTheme', t); document.documentElement.dataset.dtheme = t; }
function setLang(l) {
  dLang = l; keep('drawLang', l);
  const cv0 = curView(); if (cv0) frameName = L('n_' + cv0) + (hideFac ? L('n_nofac') : '');
  ctxFor = null; renderPanel(); placeCtx(); if (drawTool) $('st').textContent = L('h_' + drawTool);   // плашка размера — тоже на новом языке
}
// вкладка → группы: [подпись группы, вид кнопок ('big' — значок над подписью, 'sm' — строчкой, столбиком по три), кнопки]
const RIB = {
  view: [['free', 'big', ['free']], ['metal', 'big', ['metal']], ['tex', 'big', ['tex']], ['join', 'big', ['join']], ['views', 'sm', ['front', 'back', 'left', 'right', 'top', 'iso']], ['look', 'big', ['lines', 'color', 'hid']], ['fac', 'big', ['nofac']],
         ['clipg', 'big', ['clip', 'clipflip', 'clipoff']],
         ['scale', 'scale'], ['show', 'big', ['showall', 'tree']]],
  dims: [['put', 'big', ['sel', 'lin', 'chain', 'base', 'gab', 'ang']], ['auto', 'big', ['mod', 'fac', 'easy', 'all']], ['ends', 'sm', ['tick', 'arrow']],
         ['edit', 'sm', ['undo', 'redo', 'clr']]],
  marks: [['mdia', 'big', ['dia', 'rad']], ['mlead', 'big', ['lead', 'pos', 'chamf']], ['msym', 'big', ['rough', 'tolf', 'datum', 'weld']], ['mcut', 'big', ['cut', 'sect', 'detail']]],
  sheet: [['frame', 'frame'], ['save', 'big', ['svg', 'png']], ['folder', 'big', ['refresh']]],
  set: [['theme', 'big', ['th_light', 'th_dark', 'th_blue']], ['lang', 'big', ['ru', 'uk']]],
};
const FLY = { dimfly: ['lin', 'chain', 'base', 'gab', 'ang'], autofly: ['mod', 'fac', 'easy'], endfly: ['tick', 'arrow'] };
const ribBtn = (id, sz) => `<button class="rb ${sz}" data-c="${id}" data-tip="${id}">${DS(DIC[id] || '', sz === 'big' ? 26 : 16)}<span>${L(id)}</span></button>`;
function renderRibbon() {
  const r = $('drib'), groups = RIB[ribTab] || RIB.dims;
  let h = `<div class="rtabs"><button class="rfile" data-c="exit" data-tip="exit">${DS(DIC.exit, 16)}<span>${L('exit')}</span></button>`;
  for (const t in RIB) h += `<button class="rtab${t === ribTab ? ' on' : ''}" data-tab="${t}">${L('tab_' + t)}</button>`;
  h += '<span class="rzone"></span></div><div class="rbody">';
  for (const [g, kind, items] of groups) {
    let inner;
    if (kind === 'scale') inner = '<div class="rinput"><select id="dScale"></select><small id="dScaleNow"></small></div>' + ribBtn('fit', 'big');
    else if (kind === 'frame') inner = `<div class="rinput"><input id="dName" placeholder="${L('frameName')}"><small>${L('frameHint')}</small></div>`;
    else inner = items.map(id => ribBtn(id, kind)).join('');
    h += `<div class="rgrp"><div class="ritems${kind === 'sm' ? ' sm' : ''}">${inner}</div><div class="rgl">${L('g_' + g)}</div></div>`;
  }
  r.innerHTML = h + '</div>';
  r.querySelector('.rzone').textContent = LOCAL ? LOCAL.zone : '';
  r.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { ribTab = b.dataset.tab; keep('drawTab', ribTab); renderRibbon(); syncPanel(); }; });
  const sel = $('dScale');
  if (sel) {
    sel.innerHTML = `<option value="0">${L('scaleAuto')}</option>` + SCALES.map(s => `<option value="${s}">${L('scaleFix')}${s}</option>`).join('');
    sel.value = String(drawFix); sel.onchange = () => {
      drawFix = +sel.value;
      // лист металла: масштаб связанный — все виды листа перекладываются в выбранном (или снова автоматически при «0»)
      if (metalCur !== null && !texCur && !joinCur) {
        const un = metalData().all.find(x => x.u === metalCur);
        if (un) { if (drawFix) metalApplyScale(un, drawFix); else { un.forceN = 0; un.vpos = null; un.lay = null; metalShow(un.u, un.actV); } return; }
      }
      fitSheet();
    };
  }
  const nm = $('dName');
  if (nm) { nm.value = frameName; nm.oninput = () => { frameName = nm.value; const fu = freeNow(); if (fu && nm.value.trim()) fu.name = nm.value.trim(); }; nm.onkeydown = e => { if (e.key === 'Enter') saveSheet(); }; }
}
function renderStrip() {
  const sb = id => `<button class="sb" data-c="${id}" data-tip="${id}">${DS(DIC[id], 20)}</button>`;
  const fb = f => `<button class="sb fl" data-fly="${f}" data-tip="${f}"><span class="fi"></span>${DS(DIC.chev, 10)}</button>`;
  const s = $('dstrip');
  s.innerHTML = sb('sel') + fb('dimfly') + fb('autofly') + sb('all') + '<i class="sep"></i>' + sb('undo') + sb('redo') +
    '<i class="sep"></i>' + fb('endfly') + sb('nofac') + '<i class="sep"></i>' + sb('lines') + sb('color') + sb('hid') + sb('fit');
  s.querySelectorAll('[data-fly]').forEach(b => { b.onclick = e => { e.stopPropagation(); openFly(b); }; });
}
function openFly(b) {
  const el = $('dfly');
  if (flyFor === b) { closeFly(); return; }
  flyFor = b;
  el.innerHTML = FLY[b.dataset.fly].map(id => `<button data-c="${id}" class="${DCMD[id].on() ? 'on' : ''}">${DS(DIC[id], 18)}<span>${L(id)}</span></button>`).join('');
  el.classList.add('show');
  const r = b.getBoundingClientRect();
  el.style.left = Math.max(6, Math.min(innerWidth - el.offsetWidth - 6, r.left)) + 'px'; el.style.top = (r.bottom + 4) + 'px';
}
function closeFly() { flyFor = null; const el = $('dfly'); if (el) el.classList.remove('show'); }
function renderSide() {
  const d = $('dpanel');
  d.innerHTML = `<div class="ph"><span>${L('p_sheets')}</span><button class="pcol" data-tip="pcol">${DS(DIC[d.classList.contains('col') ? 'chevL' : 'chevR'], 14)}</button></div>
    <div class="pz"></div><div id="dTree"></div>
    <div class="ph2">${L('p_prev')}</div><div class="pthumb"><canvas id="dthumb" width="400" height="283"></canvas></div>`;
  d.querySelector('.pz').textContent = LOCAL ? LOCAL.zone : L('p_noZone');
  d.querySelector('.pcol').onclick = () => { d.classList.toggle('col'); renderSide(); refreshList(); layout(); fitView(); };
}
function renderPanel() {
  document.documentElement.dataset.dtheme = dTheme;
  renderRibbon(); renderStrip(); renderSide();
  $('st').dataset.idle = L('idle');
  syncPanel(); refreshList();
}
// состояние кнопок: нажата, недоступна, спрятана; значок выпадающей кнопки — выбранный в ней инструмент
function syncPanel() {
  if (!drawOn || !$('drib').firstChild) return;
  for (const b of document.querySelectorAll('#drib [data-c], #dstrip [data-c]')) {
    const c = DCMD[b.dataset.c]; if (!c) continue;
    b.classList.toggle('on', !!(c.on && c.on()));
    b.classList.toggle('dis', !!(c.dis && c.dis()));
    b.style.display = c.show && !c.show() ? 'none' : '';
  }
  for (const b of document.querySelectorAll('#dstrip [data-fly]')) {
    const f = b.dataset.fly, cur = FLY[f].find(id => DCMD[id].on());
    b.querySelector('.fi').innerHTML = DS(DIC[cur || (f === 'dimfly' ? lastDim : f === 'autofly' ? lastAuto : 'tick')], 20);
    b.classList.toggle('on', !!cur && f !== 'endfly');
  }
  const sel = $('dScale'); if (sel) sel.value = String(drawFix);
  metalTree();
  drawInfo();
}
// плашка у выделенного размера: текст, исходное число, удалить размер / всю его цепочку
function placeCtx() {
  const el = $('dctx'); if (!el) return;
  const sc = drawOn && selSec && secs.includes(selSec) && secHere(selSec) ? selSec : null;
  if (sc) {                                                 // плашка сечения: масштаб, повернуть, удалить
    if (ctxFor !== sc) {
      ctxFor = sc;
      const it = SEC_SCALES.map(n => [String(n), '1:' + fmtN(n), sc.sN === n]).concat([['0', L('s_view'), !sc.sN], ['rot', L('s_rot')], ['del', L('e_del')]]);
      el.innerHTML = it.map(([k, t, on]) => `<button data-x="${k}" class="${on ? 'on' : ''}">${k === 'rot' ? DS(DIC.refresh, 18) : k === 'del' ? DS(DIC.del, 18) : ''}<span>${t}</span></button>`).join('');
      el.querySelectorAll('[data-x]').forEach(b => { b.onclick = e => { e.stopPropagation(); secAct(b.dataset.x, sc); }; });
    }
    el.classList.add('show');
    const g = secPrims(sc, toScr(sheetC), pxPerPaper(), toScr), w = el.offsetWidth, h = el.offsetHeight;
    let y = g.box[3] + 14; if (y + h > barTop() - 6) y = g.box[1] - h - 40;
    el.style.left = Math.max(6, Math.min(innerWidth - w - 6, (g.box[0] + g.box[2]) / 2 - w / 2)) + 'px';
    el.style.top = Math.max(ribBottom() + 4, y) + 'px';
    return;
  }
  const nt = drawOn && sheetC && selNote && mnotes.includes(selNote) && (selNote.mk ?? null) === metalCur && selNote.vk === viewKey() ? selNote : null;
  if (nt) {                                                 // плашка выноски: текст, удалить
    if (ctxFor !== nt) { ctxFor = nt; noteEdit = false; noteCtxFill(nt); }
    el.classList.add('show');
    const k = pxPerPaper(), p = toScr(nt.p), Q = noteQ(nt), qx = p[0] + Q[0] * k, qy = p[1] + Q[1] * k, w = el.offsetWidth, h = el.offsetHeight;
    let y = qy + 8 * k + 10; if (y + h > barTop() - 6) y = qy - 8 * k - h - 10;
    el.style.left = Math.max(6, Math.min(innerWidth - w - 6, qx - w / 2)) + 'px';
    el.style.top = Math.max(ribBottom() + 4, y) + 'px';
    return;
  }
  const dm = drawOn && selDim && dims.includes(selDim) && dimHere(selDim) ? selDim : null;
  const g = dm && dimPrims(dm, toScr, pxPerPaper());
  if (!g) { el.classList.remove('show'); ctxFor = null; ctxEdit = false; return; }
  if (ctxFor !== dm) { ctxFor = dm; ctxEdit = false; ctxFill(dm, g); }
  el.classList.add('show');
  const w = el.offsetWidth, h = el.offsetHeight;
  let y = g.tp[1] + 20; if (y + h > barTop() - 6) y = g.tp[1] - h - 28;
  el.style.left = Math.max(6, Math.min(innerWidth - w - 6, g.tp[0] - w / 2)) + 'px';
  el.style.top = Math.max(ribBottom() + 4, y) + 'px';
}
let noteEdit = false;
function noteCtxFill(n) {
  const el = $('dctx');
  if (noteEdit) {
    el.innerHTML = '<input id="dctxIn">';
    const i = $('dctxIn'); i.value = n.txt.join(' / ');
    i.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Enter') { pushUndo(); noteHand(n); const t = i.value.split('/').map(s => s.trim()).filter(Boolean); if (t.length) n.txt = t; noteEdit = false; noteCtxFill(n); drawOverlay(); }
      if (e.key === 'Escape') { noteEdit = false; noteCtxFill(n); drawOverlay(); }
    };
    setTimeout(() => { i.focus(); i.select(); });
    return;
  }
  el.innerHTML = (n.posn ? [['e_del', 'del']] : [['e_ntext', 'edit'], ['e_del', 'del']]).map(([k, ic]) => `<button data-x="${k}">${DS(DIC[ic], 18)}<span>${L(k)}</span></button>`).join('');
  el.querySelectorAll('[data-x]').forEach(b => { b.onclick = e => {
    e.stopPropagation();
    if (b.dataset.x === 'e_ntext') { noteEdit = true; noteCtxFill(n); placeCtx(); } else { pushUndo(); noteDel(n); }
  }; });
}
function ctxFill(dm, g) {
  const el = $('dctx');
  if (ctxEdit) {
    el.innerHTML = '<input id="dctxIn">';
    const i = $('dctxIn'); i.value = g ? g.txt : (dm.text != null ? dm.text : '');
    i.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Enter') { pushUndo(); const v = i.value.trim(); dm.text = v === '' ? null : v; ctxEdit = false; ctxFill(dm); drawOverlay(); }
      if (e.key === 'Escape') { ctxEdit = false; ctxFill(dm); drawOverlay(); }
    };
    setTimeout(() => { i.focus(); i.select(); });
    return;
  }
  const it = [['e_text', 'edit'], dm.text != null ? ['e_reset', 'reset'] : null, ['e_del', 'del'], dm.chain ? ['e_delchain', 'delchain'] : null].filter(Boolean);
  el.innerHTML = it.map(([k, ic]) => `<button data-x="${k}">${DS(DIC[ic], 18)}<span>${L(k)}</span></button>`).join('');
  el.querySelectorAll('[data-x]').forEach(b => { b.onclick = e => { e.stopPropagation(); ctxAct(b.dataset.x, dm); }; });
}
// ---------- палитра символов (ТЗ чертежей металла v3, п. 19): вставляются в любой текст чертежа ----------
// Появляется рядом с полем, когда правят текст размера или выноски. Сверху — последние использованные. С клавиатуры:
// %d → ⌀, %p → ±, %c → °, %x → ×, %k → □ (как в привычных САПР).
const SYMS = ['⌀', '±', '°', '×', '□', '∥', '⟂', '∠', '⌒', '≤', '≥', '≈', '→', '↔', '№', '²'], SYM_KEYS = { '%d': '⌀', '%p': '±', '%c': '°', '%x': '×', '%k': '□' };
{ const isTxt = e => e && e.matches && e.matches('#dctxIn, #ddlg input:not([type=checkbox])');
  let bar = null, cur = null, hideT = 0;
  const recent = () => { try { return JSON.parse(localStorage.getItem('dSyms') || '[]').filter(s => SYMS.includes(s)); } catch (e) { return []; } };
  const put = s => {
    if (!cur) return;
    const a = cur.selectionStart ?? cur.value.length, b = cur.selectionEnd ?? a; cur.value = cur.value.slice(0, a) + s + cur.value.slice(b); cur.selectionStart = cur.selectionEnd = a + s.length;
    try { localStorage.setItem('dSyms', JSON.stringify([s, ...recent().filter(x => x !== s)].slice(0, 6))); } catch (e) {}
    cur.dispatchEvent(new Event('input', { bubbles: true })); fill();
  };
  const fill = () => {
    const r = recent(), list = r.concat(SYMS.filter(s => !r.includes(s)));
    bar.innerHTML = list.map((s, i) => `<button type="button" data-s="${s}"${i === r.length - 1 ? ' class="sep"' : ''}>${s}</button>`).join('');
    bar.querySelectorAll('button').forEach(b => { b.onmousedown = e => { e.preventDefault(); put(b.dataset.s); }; });
  };
  document.addEventListener('focusin', e => {
    if (!isTxt(e.target)) return;
    clearTimeout(hideT); cur = e.target;
    if (!bar) { bar = document.createElement('div'); bar.id = 'dsyms'; document.body.appendChild(bar); bar.onpointerdown = ev => ev.stopPropagation(); }
    fill(); bar.style.display = 'flex';
    const r = cur.getBoundingClientRect(); bar.style.left = Math.max(6, Math.min(innerWidth - 420, r.left)) + 'px'; bar.style.top = (r.bottom + 4) + 'px';
  });
  document.addEventListener('focusout', e => { if (isTxt(e.target)) hideT = setTimeout(() => { if (bar) bar.style.display = 'none'; cur = null; }, 150); });
  document.addEventListener('input', e => {
    if (!isTxt(e.target)) return; const i = e.target, m = /%[dpcxk]/i.exec(i.value); if (!m) return;
    const p = m.index, s = SYM_KEYS[m[0].toLowerCase()]; i.value = i.value.slice(0, p) + s + i.value.slice(p + 2); i.selectionStart = i.selectionEnd = p + 1;
    i.dispatchEvent(new Event('input', { bubbles: true }));
  }, true);
}
// ---------- окно «Изменить размер» (ТЗ чертежей металла v3, п. 17) ----------
const dimModelNum = dm => dm.ang ? '' : String(Math.round(Math.abs(dm.axis ? dm.b.clone().sub(dm.a).dot(AX[dm.axis]) : dm.a.distanceTo(dm.b))));
function dimDialog(dm) {
  let el = $('ddlg'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'ddlg'; document.body.appendChild(el);
  const uk = dLang === 'uk', keep = { text: dm.text, fx: dm.fx ? JSON.parse(JSON.stringify(dm.fx)) : undefined }, x = dm.fx ? JSON.parse(JSON.stringify(dm.fx)) : {};
  x.tol = x.tol || { t: '' };
  const T = (ru, ua) => uk ? ua : ru, v = s => esc(s == null ? '' : String(s));
  el.innerHTML = `<h4>${T('Размер', 'Розмір')}</h4>
    <label>${T('Перед числом', 'Перед числом')}</label><div class="r"><span class="pb">${['⌀', '□', 'M', 'R', T('Сфера ', 'Сфера ')].map(p => `<button type="button" data-p="${p}">${p.trim()}</button>`).join('')}</span><input data-k="pre" value="${v(x.pre)}"></div>
    <label>${T('Число', 'Число')}</label><div class="r"><input data-k="num" placeholder="${v(dimModelNum(dm))} — ${T('из модели', 'з моделі')}" value="${v(dm.text)}"><button type="button" data-a="model">${T('из модели', 'з моделі')}</button></div>
    <label>${T('После числа', 'Після числа')}</label><div class="r"><input data-k="suf" placeholder="×45°, (2 шт.)" value="${v(x.suf)}"></div>
    <label>${T('Над числом', 'Над числом')}</label><div class="r"><input data-k="over" value="${v(x.over)}"></div>
    <label>${T('Под линией', 'Під лінією')}</label><div class="r"><input data-k="under" value="${v(x.under)}"></div>
    <label>${T('Отклонение', 'Відхилення')}</label><div class="r"><select data-k="tt"><option value="">${T('нет', 'немає')}</option><option value="sym">± ${T('симметричное', 'симетричне')}</option><option value="dev">${T('верхнее и нижнее', 'верхнє і нижнє')}</option><option value="fit">${T('посадка', 'посадка')}</option></select><input data-k="ta" class="s" placeholder="0,5 / +0,2 / H7" value="${v(x.tol.a)}"><input data-k="tb" class="s" placeholder="−0,1" value="${v(x.tol.b)}"></div>
    <label></label><div class="r"><label class="c"><input type="checkbox" data-k="ref"${x.ref ? ' checked' : ''}> ${T('справочный (со звёздочкой)', 'довідковий (із зірочкою)')}</label></div>
    <div class="b"><button type="button" data-a="ok" class="ok">OK</button><button type="button" data-a="cancel">${T('Отмена', 'Скасувати')}</button></div>`;
  const q = k => el.querySelector(`[data-k="${k}"]`);
  q('tt').value = x.tol.t || '';
  const apply = () => {
    const fx = { pre: q('pre').value, suf: q('suf').value, over: q('over').value.trim(), under: q('under').value.trim(), ref: q('ref').checked, tol: { t: q('tt').value, a: q('ta').value.trim(), b: q('tb').value.trim() } };
    if (!fx.tol.t) delete fx.tol; for (const k of ['pre', 'suf', 'over', 'under', 'ref']) if (!fx[k]) delete fx[k];
    dm.fx = Object.keys(fx).length ? fx : undefined;
    const n = q('num').value.trim(); dm.text = n === '' ? null : n;
    q('tb').style.display = q('tt').value === 'dev' ? '' : 'none'; q('ta').style.display = q('tt').value ? '' : 'none';
    drawOverlay();
  };
  el.querySelectorAll('input,select').forEach(i => { i.oninput = apply; i.onchange = apply; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') close(true); if (e.key === 'Escape') close(false); }; });
  el.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { const i = q('pre'); i.value = i.value === b.dataset.p ? '' : b.dataset.p; apply(); }; });
  const close = ok => { if (!ok) { dm.text = keep.text; dm.fx = keep.fx; } el.remove(); ctxFill(dm); drawOverlay(); syncPanel(); };
  el.querySelector('[data-a="model"]').onclick = () => { q('num').value = ''; apply(); };
  el.querySelector('[data-a="ok"]').onclick = () => close(true);
  el.querySelector('[data-a="cancel"]').onclick = () => close(false);
  el.onpointerdown = e => e.stopPropagation();
  apply(); setTimeout(() => q('suf').focus());
}
function ctxAct(k, dm) {
  if (k === 'e_text') { pushUndo(); dimDialog(dm); return; }
  pushUndo();
  if (k === 'e_reset') { dm.text = null; ctxFill(dm); }
  if (k === 'e_del') dimDelete(dm);
  if (k === 'e_delchain') for (const o of dims.filter(o => o.chain === dm.chain && dimHere(o))) removeDim(o);
  drawOverlay(); syncPanel();
}
function placeStrip() {
  const s = $('dstrip'), t = $('tree');
  const x0 = treeOpen() ? t.offsetWidth : 0, x1 = innerWidth - $('dpanel').offsetWidth;
  s.style.top = (ribBottom() + 8) + 'px';
  s.style.left = Math.max(x0 + 8, (x0 + x1) / 2 - s.offsetWidth / 2) + 'px';
}
// предпросмотр листа справа: копия нарисованного кадра, не чаще трёх раз в секунду
let thumbT = 0, thumbTm = null;
function drawThumb() {
  const c = $('dthumb'); if (!c || !sheetC) return;
  const S = sheetRect(), pr = rend.getPixelRatio(), g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  try { g.drawImage(rend.domElement, S.x0 * pr, S.y0 * pr, S.w * pr, S.h * pr, 0, 0, c.width, c.height); } catch (e) {}
}
function thumbTick() {
  const t = performance.now();
  if (t - thumbT > 350) { thumbT = t; drawThumb(); }
  else if (!thumbTm) thumbTm = setTimeout(() => { thumbTm = null; need(); }, 400);
}
// щелчки по кнопкам ленты / строки / списков, всплывающие подсказки, закрытие списка щелчком мимо
function wireDraw() {
  $('dstat').innerHTML = `<span class="si">${DS(DIC.info, 15)}</span><span class="sr"></span>`;
  document.addEventListener('click', e => {
    const b = e.target.closest('#drib [data-c], #dstrip [data-c], #dfly [data-c]'); if (!b) return;
    const c = DCMD[b.dataset.c]; if (!c) return;
    closeFly(); c.act(); syncPanel();
  });
  document.addEventListener('pointerdown', e => {
    $('dtip').classList.remove('show');
    if (flyFor && !e.target.closest('#dfly') && !e.target.closest('[data-fly]')) closeFly();
  }, true);
  let tt = null;
  document.addEventListener('pointerover', e => {
    const b = drawOn && e.target.closest('[data-tip]'); clearTimeout(tt);
    if (!b) { $('dtip').classList.remove('show'); return; }
    tt = setTimeout(() => showTip(b), 280);
  });
}
function showTip(b) {
  const el = $('dtip'), id = b.dataset.tip, c = DCMD[id];
  const sub = c && c.dis && c.dis() && c === soon ? L('soon') : (DTXT[dLang]['t_' + id] || DTXT.ru['t_' + id] || DTXT[dLang]['h_' + id] || '');
  el.innerHTML = '<b></b>' + (sub ? '<span></span>' : '');
  el.firstChild.textContent = L(id); if (sub) el.lastChild.textContent = sub;
  el.classList.add('show');
  const r = b.getBoundingClientRect(), w = el.offsetWidth;
  el.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
  el.style.top = (r.bottom + 6) + 'px';
}
// ---------- чертежи металла (тема 50, 27.10): лист на каждый полуфабрикат-металл, размеры и подписи — только из модели ----------
// Полуфабрикат-металл: верхний с меткой «Метал» (выгрузка, правило экспорт-формы) и все полуфабрикаты внутри него. Лист —
// у каждого, внутри которого нет других полуфабрикатов (рамка, крестовина). Вид — из осей РАМКИ ФРАГМЕНТА полуфабриката
// (выгрузка: M.nfax), не из осей изделия: опора стола Sg1 стоит в изделии под 45°, в осях изделия лист давал 552 вместо 500 и
// косые виды (Алексей 28.10). Пока лист на экране, вся модель повёрнута так, что оси рамки легли на оси мира — дальше всё
// считается по миру, как раньше. Тонкая по высоте деталь — сверху (задняя сторона вверху листа), тонкая по ширине — слева,
// по глубине — спереди. Масштаб — из ряда, А3 альбомный.
// Отверстия: крепёж, чья ось проходит через тело полуфабриката (любого владельца — саморезы столешницы лежат в её блоке), и
// отверстия самих панелей (круглые `hc`, зенковки `cu`) — по каждому размер от базы (левый / нижний край) вдоль листа и
// поперёк, кроме направления оси отверстия; ряды наружу — от короткого к длинному, габарит — последним.
const WP = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(root.matrixWorld);   // точка модели → сцена (с поворотом листа)
// габарит детали в сцене — только по её телу. Линии контуров прорезанных отверстий идут во всю длину крепежа (болт стяжки
// 130 мм через две трубы) — по всей группе труба 40 мм выходила шириной 122, каркас трибуны 1936 вместо 1854, в раздутую
// коробку попадал крепёж облицовки, лист не влезал ни в один масштаб (19.11, 002_11 трибуна)
// платик-заглушка: в модели заглушка по имени, или платик, вваренный в торец трубы (Алексей 19.11: «торцы труб — не
// образмеривать, надпись „заварить“»). Ни размеров, ни увеличенного вида — одна строка в колонке надписей
const isCap = s => /заглуш/i.test(s.name) || !!s.endcap;
// расшифровка букв отверстий каркаса — строки с переносом по словам в ширину блока (шрифт 5, знак ≈ 2,5 мм)
const LEG_W = 150;
function legendLines(un, w) {
  const max = Math.floor(w / 2.5), out = [];
  for (const e of un.legend || []) { let cur = ''; for (const wd of e.split(' ')) { if (cur && (cur + ' ' + wd).length > max) { out.push(cur); cur = '    ' + wd; } else cur = cur ? cur + ' ' + wd : wd; } if (cur) out.push(cur); }
  return out;
}
function partBox(i, precise = true) {
  const p = parts[i], b = new THREE.Box3();
  for (const m of p.meshes || []) if (!m.userData.mark) b.expandByObject(m, precise);
  return b.isEmpty() ? new THREE.Box3().expandByObject(p.g, precise) : b;
}
let metalRotQ = null;                                       // поворот модели под лист металла (null — модель как есть)
function metalRot(q) { root.quaternion.copy(q || new THREE.Quaternion()); root.updateMatrixWorld(true); metalRotQ = q || null; }
// оси полуфабриката — рамка ближайшего фрагмента (свой узел, потом вверх по цепочке); нет рамки — оси изделия.
// Зеркальный фрагмент (левая тройка) — без отражения: ось X переворачивается, лист не зеркалится
function unitFrameQ(u, anc) {
  for (const id of [u, ...anc(u)]) {
    const a = M.nfax && M.nfax[id]; if (!a) continue;
    const X = new THREE.Vector3(...a[0]).normalize(), Y = new THREE.Vector3(...a[1]).normalize(), Z = new THREE.Vector3(...a[2]).normalize();
    if (X.clone().cross(Y).dot(Z) < 0) X.negate();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)).invert();
  }
  return new THREE.Quaternion();
}
const MTXT = {
  ru: { metal: 'Металл', t_metal: 'Лист на каждый металлический полуфабрикат: размеры и подписи по модели', m_off: 'Обычный лист', m_pdf: 'Комплект PDF (все листы)', m_rep: 'Листы в отчёт Федосова (картинки по одному)',
        f_loaded: 'Свои листы подняты из папки заказа', f_lost: 'не нашлись детали (модель перевыгружена)',
        f_name: 'Лист', f_newsel: 'Новый лист из выделенного', f_newvis: 'Новый лист из всего видимого', f_rep: 'Лист в отчёт Федосова (картинка)', f_del: 'Удалить лист', f_none: 'нет видимых деталей',
        m_none: 'в модели нет полуфабрикатов с металлом', m_view: 'вид', v_bottom: 'снизу', v_back: 'сзади', v_right: 'справа', v_front: 'спереди', v_left: 'слева', v_top: 'сверху', m_last: 'последний вид листа не удаляется', holes: 'отв.', thru: 'насквозь', nothru: 'несквозное', fromIn: 'изнутри', fromOut: 'снаружи', withleg: 'с ножкой', capsYes: 'Торцы труб заглушить', capsNo: 'Торцы труб не глушить', capsWeld: 'Торцы труб заварить', ctrFrom: 'центр —', fromEdge: 'от грани', fastT: 'Крепёж', kitsN: 'Таких комплектов', schemeT: 'схема труб', schemeHint: 'Номера труб — как на листах «трубы»; одинаковые трубы — один номер', tubesT: 'трубы', tubesHint: 'Трубы каркаса — номера как на листе каркаса; размеры от левого торца трубы; М', tubeN: 'труба', paintask: 'не задана в модели — уточнить', asm: 'Сборка каркасов', and: 'и', tie: 'стягивает поз.', kit: 'комплект:', refnote: '* Размеры для справок', det: 'Платик', detHole: 'отв.', deep: 'глуб.', under: 'под', nuts: 'шт.', c_offax: 'отверстие не по оси трубы (смещение', c_mm: 'мм)',
        side: { '-x': 'слева', x: 'справа', '-y': 'снизу', y: 'сверху', '-z': 'сзади', z: 'спереди' }, onside: 'с боку:', inside: 'внутрь', weld: 'патрубок', gablegs: 'Габариты — по трубам, без опор', metalprop: 'Металл', nopaintneed: 'не требуется (нержавейка)', m_chk: 'Проверить модель', ctr: 'Подрядчик', noctr: 'без подрядчика', orderqty: 'Количество изделий', qty: 'Количество', c_title: 'Замечания по модели — поправить и выгрузить заново', c_none: 'Замечаний по модели нет', c_nonut: 'на оси нет гайки', c_twonuts: 'две гайки в одном месте',
        mat: 'Материал', paint: 'Покраска', nopaint: 'покраска не задана в модели (свойство полуфабриката)', sheet: 'Лист', scale: 'Масштаб',
        note1: 'Размеры — по наружному контуру, от базы (левый / нижний край).',
        tex: 'Переход текстуры', t_grp: 'группа', t_pos: 'поз.', t_keep: 'Детали подобраны по рисунку шпона: не менять местами и не переворачивать.', t_num: 'В выносках — номера деталей на сайте Вияр.',
        t_edit: 'Подписи выносок (номера Вияра)', t_cancel: 'Отмена', t_none: 'в модели нет групп шпона — поставь их окном «Раскладка по текстуре» с галочкой «Шпон» и выгрузи заново', t_pick: 'сначала открой лист группы',
        join: 'Столярка — рамочные фасады', j_fac: 'фасадов', j_none: 'в модели нет рамочных фасадов (полуфабрикат «рамка» из дерева внутри блока фасада)', j_no: '№', j_wh: 'ширина × высота', j_qty: 'шт.',
        j_frame: 'Рамка', j_sec: 'Сечение рамки', j_fill: 'Наполнение', j_nofill: 'без наполнения', j_fin: 'Отделка: впиши двойным щелчком (тонировка, лак…)', j_note: 'Размеры фасадов — по наружному контуру рамки.' },
  uk: { metal: 'Метал', t_metal: 'Аркуш на кожен металевий напівфабрикат: розміри й підписи за моделлю', m_off: 'Звичайний аркуш', m_pdf: 'Комплект PDF (усі аркуші)', m_rep: 'Аркуші у звіт Федосова (картинки по одному)',
        f_loaded: 'Свої аркуші підняті з теки замовлення', f_lost: 'не знайшлися деталі (модель перевивантажена)',
        f_name: 'Аркуш', f_newsel: 'Новий аркуш з виділеного', f_newvis: 'Новий аркуш з усього видимого', f_rep: 'Аркуш у звіт Федосова (картинка)', f_del: 'Видалити аркуш', f_none: 'немає видимих деталей',
        m_none: 'у моделі немає напівфабрикатів з металом', m_view: 'вид', v_bottom: 'знизу', v_back: 'ззаду', v_right: 'справа', v_front: 'спереду', v_left: 'зліва', v_top: 'згори', m_last: 'останній вид аркуша не видаляється', holes: 'отв.', thru: 'наскрізь', nothru: 'ненаскрізне', fromIn: 'зсередини', fromOut: 'ззовні', withleg: 'з ніжкою', capsYes: 'Торці труб заглушити', capsNo: 'Торці труб не глушити', capsWeld: 'Торці труб заварити', ctrFrom: 'центр —', fromEdge: 'від грані', fastT: 'Кріплення', kitsN: 'Таких комплектів', schemeT: 'схема труб', schemeHint: 'Номери труб — як на аркушах «труби»; однакові труби — один номер', tubesT: 'труби', tubesHint: 'Труби каркаса — номери як на аркуші каркаса; розміри від лівого торця труби; М', tubeN: 'труба', paintask: 'не задана в моделі — уточнити', asm: 'Збірка каркасів', and: 'і', tie: 'стягує поз.', kit: 'комплект:', refnote: '* Розміри для довідок', det: 'Платик', detHole: 'отв.', deep: 'глиб.', under: 'під', nuts: 'шт.', c_offax: 'отвір не по осі труби (зміщення', c_mm: 'мм)',
        side: { '-x': 'зліва', x: 'справа', '-y': 'знизу', y: 'згори', '-z': 'ззаду', z: 'спереду' }, onside: 'з боку:', inside: 'всередину', weld: 'патрубок', gablegs: 'Габарити — по трубах, без опор', metalprop: 'Метал', nopaintneed: 'не потрібне (нержавійка)', m_chk: 'Перевірити модель', ctr: 'Підрядник', noctr: 'без підрядника', orderqty: 'Кількість виробів', qty: 'Кількість', c_title: 'Зауваження до моделі — виправити й вивантажити заново', c_none: 'Зауважень до моделі немає', c_nonut: 'на осі немає гайки', c_twonuts: 'дві гайки в одному місці',
        mat: 'Матеріал', paint: 'Фарбування', nopaint: 'фарбування не задане в моделі (властивість напівфабрикату)', sheet: 'Аркуш', scale: 'Масштаб',
        note1: 'Розміри — по зовнішньому контуру, від бази (лівий / нижній край).',
        tex: 'Перехід текстури', t_grp: 'група', t_pos: 'поз.', t_keep: 'Деталі підібрані за малюнком шпону: не міняти місцями й не перевертати.', t_num: 'У виносках — номери деталей на сайті Віяр.',
        t_edit: 'Підписи виносок (номери Віяра)', t_cancel: 'Скасувати', t_none: 'у моделі немає груп шпону — постав їх вікном «Раскладка по текстуре» з галочкою «Шпон» і вивантаж заново', t_pick: 'спершу відкрий аркуш групи',
        join: 'Столярка — рамкові фасади', j_fac: 'фасадів', j_none: 'у моделі немає рамкових фасадів (напівфабрикат «рамка» з дерева всередині блоку фасаду)', j_no: '№', j_wh: 'ширина × висота', j_qty: 'шт.',
        j_frame: 'Рамка', j_sec: 'Переріз рамки', j_fill: 'Наповнення', j_nofill: 'без наповнення', j_fin: 'Оздоблення: впиши подвійним кліком (тонування, лак…)', j_note: 'Розміри фасадів — по зовнішньому контуру рамки.' },
};
const ML = k => (MTXT[dLang] && MTXT[dLang][k]) || MTXT.ru[k];
let metal = null, metalPrevFix = 0;
let blkT = 0, blkAsk = null;
// комплектов на заказ (Алексей 19.11: три трибуны, в модели 1): вписывается на общем виде, хранится в браузере по имени проекта;
// количество на листах — «на одно изделие (на все)»: «10 (30) шт.»
function metalK() { try { const v = +localStorage.getItem('metalK|' + (M.title || '')); if (v > 0) return v; } catch (e) {} return M.qty > 0 ? M.qty : 1; }
function metalSetK(v) { try { localStorage.setItem('metalK|' + (M.title || ''), String(v)); } catch (e) {} }
function fqK(c) { const K = metalK(); return K > 1 ? c + ' (' + c * K + ') ' + ML('nuts') : c + ' ' + ML('nuts'); }                                 // два щелчка по колонке надписей — окно количества
// «свой лист» (тема 60, Алексей 11.11): лист с видами-блоками для любых деталей модели — выделенных или всех видимых.
// Та же единица листа, что у металла (u, name, pi, box), но free: виды — те, что поставил человек (un.vs, первый — главный),
// автоматических размеров, выносок и колонки надписей нет; размеры и сечения ставятся рукой на живом виде.
const freeUnits = [], FREE_U0 = -20000; let freeSeq = 0;
const freeNow = () => metalCur === null ? null : freeUnits.find(x => x.u === metalCur) || null;
const mnotes = [];
let selNote = null;                                         // выделенная выноска (тянуть, плашка: текст / удалить)                                          // выноски листов металла: {mk, p (сцена), dx, dy, txt[]}
function cleanFast(n) {   // имя крепежа без поставщика в скобках и без артикула в конце (длинный код из букв и цифр)
  const w = String(n || '').replace(/^\[[^\]]*\]\s*/, '').trim().split(/\s+/);
  if (w.length > 1 && w[w.length - 1].length >= 12 && /\d/.test(w[w.length - 1]) && /[a-z]/i.test(w[w.length - 1])) w.pop();
  const s = w.join(' '), m = /(винт|болт|анкер|саморез|шуруп|шпильк\S*|гайк\S*|заклёпк\S*|заклепк\S*)\S*\s+[МMм]\d+(?:[,.]\d+)?(?:\s*[хx×]\s*\d+)?/i.exec(s);
  return m ? m[0] : s;                                      // «Винт М6х25» — тип и размер из имени в модели
}
// подрядчик (свойство «Подрядчик», Алексей 27.10): полуфабрикаты делятся на комплекты по его значению — что написано, не важно
// (1 / 2 / Viyar / латунь…); нет свойства — комплект «без подрядчика»; у вложенного без своего — подрядчик внешнего.
// Выбранный в меню комплект — то, с чем работают листы, PDF и «в отчёт» (папка «Метал» очищается и заполняется им).
let metalGroupSel = null;
function metalData() {
  const B = metal || (metal = metalBuild());
  tubeMergeApply();
  const g = B.groups.includes(metalGroupSel) ? metalGroupSel : B.groups[0];
  // all — всё, что можно открыть листом: листы металла (own) и «свои листы» (freeUnits, тема 60); комплект PDF / отчёт — только own
  if (B.views[g]) { B.views[g].all = B.views[g].own.concat(freeUnits); return B.views[g]; }
  // листы труб каркаса (tubeDet) — листы, но не позиции: в общем виде, спецификации и проверках их нет
  const sheetsU = B.units.filter(x => x.ctr === g), units = sheetsU.filter(x => !x.tubeDet);
  // порядок листов — по обозначениям из модели ((6-1), (6-2) …): так идут и листы в комплекте, и файлы в отчёте, и дерево
  const hasDes = units.some(x => unitDes(x));
  if (hasDes) units.sort((p, q) => (unitDes(p) || '~').localeCompare(unitDes(q) || '~', undefined, { numeric: true }));
  { const idx = new Map(units.map((x, i) => [x, i])), ordOf = x => { const sk = sheetKey(x), e = sk && OV.sheets[sk]; return e && typeof e.ord === 'number' ? e.ord : idx.get(x) * 10; }; if (units.some(x => { const sk = sheetKey(x), e = sk && OV.sheets[sk]; return e && typeof e.ord === 'number'; })) units.sort((p, q) => ordOf(p) - ordOf(q)); }   // порядок листов переставлен рукой
  const ordU = !hasDes && !units.some(x => { const sk = sheetKey(x), e = sk && OV.sheets[sk]; return e && typeof e.ord === 'number'; }) ? sheetsU : units.flatMap(x => [x].concat(sheetsU.filter(tq => tq.tubeDet && (tq.tubeOf === x.u || tq.tubeOf === x)))).concat(sheetsU.filter(tq => tq.tubeDet && !units.some(x => x.u === tq.tubeOf || x === tq.tubeOf)));
  units.forEach((x, k) => { x.no = k + 1; });                 // номера листов — свои в каждом комплекте
  const gi = B.groups.indexOf(g);
  const gen = B.composite.map((t, ti) => {                   // общий вид: изделие целиком, выделены полуфабрикаты комплекта
    const us = units.filter(x => x.top === t); if (!us.length) return null;
    const box = new THREE.Box3(); for (const x of us) box.union(x.allbox || x.mbox || x.box);   // габарит — по трубам, без патрубков; одинаковые полуфабрикаты слиты в один лист, но в габарите все
    return { u: -1000 - gi * 100 - ti, top: t, general: true, gunits: us, many: B.groups.length > 1, name: M.names[t] || 'изделие', no: 0,
             pi: B.groups.length > 1 ? [...new Set(us.flatMap(x => x.pi))] : partsUnder(t),   // виды — только детали комплекта
             boxes: [], box, holes: [], mats: [...new Set(us.flatMap(x => x.mats))], paint: us.map(x => x.paint).find(Boolean) || '' };
  }).filter(Boolean);
  // сборка без общего полуфабриката-металла (трибуна 002_11, 19.11: каркасы стоят в блоках изделия и стянуты болтами между
  // собой) — общий вид «Сборка каркасов»: все каркасы комплекта и болты стяжки (ось проходит через два разных каркаса)
  if (!gen.length && units.filter(x => !x.loose).length > 1) {
    metalRot(null);
    const inst = []; for (const x of units) for (const b of x.instBox || [x.wmbox]) inst.push({ x, b, tb: [] });
    // трубы и листы каждого экземпляра (в мире): болт стяжки проходит МЕТАЛЛ двух каркасов, а не их общие коробки
    // (муфта поручня лежала в коробке заднего каркаса — «стягивала» его с поручнем)
    for (let i = 0; i < parts.length; i++) {
      const o = M.objs[i]; if (!o || !(o.pf || o.k === 'p')) continue;
      const bx = partBox(i), c = bx.getCenter(V3()), q = inst.find(z => z.b.clone().expandByScalar(1).containsPoint(c)); if (q) q.tb.push(bx);
    }
    // стяжка — болт / винт / шпилька, у которого в его блоке есть гайка (муфта и саморез поручня в трубе — не стяжка каркасов)
    const nutKit = new Set(); for (let i = 0; i < parts.length; i++) if (M.objs[i] && M.objs[i].k === 'f' && /гайк/i.test(M.objs[i].n)) nutKit.add(parts[i].h[0]);
    const ties = [];
    for (const h of M.holes || []) {
      if (!nutKit.has(h[9]) || !/болт|винт|шпильк/i.test((M.hnames || [])[h[8]] || '')) continue;
      const a = WP(h[0], h[1], h[2]), e = WP(h[3], h[4], h[5]), hit = inst.filter(q => q.tb.some(bb => segIn(a, e, bb, 0.5) > 1));
      if (hit.length < 2) continue;
      ties.push({ a, e, d: h[6], name: (M.hnames || [])[h[8]] || '', kit: h[9], pair: hit.slice(0, 2).map(q => q.x.no).sort((p, q) => p - q).join(' ' + ML('and') + ' ') });
    }
    if (ties.length) {
      const box = new THREE.Box3(); for (const q of inst) box.union(q.b);
      // на видах — только металл (трубы и листы из материалов каркасов, крепёж в них) и комплекты стяжки; облицовка ДСП и
      // сиденья в коробках каркасов — нет
      const kits = new Set(ties.map(t => t.kit)), pi = [], mset = new Set(units.flatMap(x => x.mats));
      for (let i = 0; i < parts.length; i++) {
        const o = M.objs[i]; if (!o || o.k === 'l') continue;
        if (kits.has(parts[i].h[0])) { pi.push(i); continue; }
        if (!(o.pf || o.k === 'p' || o.k === 'f') || ((o.pf || o.k === 'p') && !mset.has(M.mnames[o.mn]))) continue;
        const c = partBox(i).getCenter(V3()), q = inst.find(z => z.b.clone().expandByScalar(1).containsPoint(c)); if (!q) continue;
        if (o.k === 'f' && !q.tb.some(bb => bb.clone().expandByScalar(1).containsPoint(c))) continue;   // крепёж — только в металле
        pi.push(i);
      }
      gen.push({ u: -1000 - gi * 100 - 99, top: -1, general: true, assembly: true, gunits: units, ties, kits, many: B.groups.length > 1, name: ML('asm'), no: 0,
                 pi, boxes: [], box, holes: [], mats: [...new Set(units.flatMap(x => x.mats))], paint: units.map(x => x.paint).find(Boolean) || '' });
    }
  }
  return (B.views[g] = { tops: B.tops, groups: B.groups, group: g, units, gen, own: gen.concat(ordU), all: gen.concat(ordU, freeUnits) });
}
function metalBuild() {
  const par = {};
  for (const p of parts) for (let k = 0; k + 1 < p.h.length; k++) par[p.h[k]] = p.h[k + 1];
  const anc = id => { const o = []; for (let c = par[id], g = 0; c !== undefined && g < 60; c = par[c], g++) o.push(c); return o; };
  const isSemi = id => !!M.ntype && M.ntype[id] === 'TDraftBlock';
  const ns = M.nsemi || {}, tops = Object.keys(ns).map(Number).filter(id => (ns[id] || []).includes('Метал'));
  const all = [];
  for (let id = 0; id < M.names.length; id++) if (isSemi(id) && (tops.includes(id) || anc(id).some(a => tops.includes(a)))) all.push(id);
  const leaf = all.filter(id => !all.some(o => o !== id && anc(o).includes(id)));
  root.updateMatrixWorld(true);
  // свойства шаблона Алексея (27.10): берутся строго по названию — «Краска», «Металл»; прочие свойства («Столярка»,
  // «Сборка», «Принадлежность БП»…) сюда не попадают. Ищется у полуфабриката, нет — выше по цепочке
  const propOf = (u, name) => {
    for (const id of [u, ...anc(u)]) {
      const up = (M.nup || {})[id]; if (!up) continue;
      for (const k in up) if (k.trim().toLowerCase() === name && String(up[k] || '').trim()) return String(up[k]).trim();
    }
    return '';
  };
  const paintOf = u => propOf(u, 'краска'), metalOf = u => propOf(u, 'металл'), ctrOf = u => propOf(u, 'подрядчик');
  // приварной элемент (патрубок, платик): профиль короче трёх своих сечений (Алексей 27.10, Br3 — патрубки 30×30 L=50)
  const secSize = s => { let a = 1e9, b = -1e9; for (const e of M.secs[s] || []) for (const v of [e[1], e[3], e[5]]) if (v != null) { a = Math.min(a, v); b = Math.max(b, v); } return b > a ? b - a : 0; };
  const isWeld = i => { const pf = M.objs[i].pf; return !!pf && pf.l < 3 * secSize(pf.s); };
  // опоры (ножки) — крепёж с телом: место в мире, чтобы подписать гайку на их оси «под опору»
  const legsIn = pi => pi.filter(i => M.objs[i].k === 'f' && /опор|ножк|ніжк/i.test(M.objs[i].n)).map(i => {
    const t = M.objs[i].t; return { name: M.objs[i].n, p: WP(t[3], t[7], t[11]) };
  });
  const mkUnit = (u, pi, holesOf, name, rot) => {
    metalRot(rot);                                          // всё ниже — в осях рамки полуфабриката (модель повёрнута)
    // детали полуфабриката: трубы (профили) и детали из листа (панели — опоры, рамки столов из нержавейки); крепёж не в счёт
    const tubes = pi.filter(i => M.objs[i] && (M.objs[i].pf || M.objs[i].k === 'p')), tb = new THREE.Box3(), mb = new THREE.Box3();
    // рамки — по вершинам (precise): модель повёрнута под оси рамки, рамка по готовой коробке геометрии даёт 490×490 вместо 560×60
    const boxes = tubes.map(i => partBox(i));
    for (const b of boxes) tb.union(b);
    // основные детали (без патрубков): по ним габарит и края, от которых меряются отверстия (Алексей 27.10, Br3).
    // Есть профили — основные только они; платики и заглушки (детали из листа внутри сварного полуфабриката) — приварные
    // элементы, подписываются и ставятся по месту (Алексей 27.10, стол St2). Нет профилей (опоры из листа) — лист и есть деталь
    const hasProf = tubes.some(i => M.objs[i].pf);
    const sheets = hasProf ? tubes.map((i, k) => M.objs[i].pf ? null : (() => {
      const o = M.objs[i], s = boxes[k].getSize(V3()), ax = ['x', 'y', 'z'].reduce((p, q) => s[q] < s[p] ? q : p, 'x');
      const wh = ['x', 'y', 'z'].filter(q => q !== ax).map(q => Math.round(s[q])).sort((a, b) => b - a);
      return { i, box: boxes[k], c: boxes[k].getCenter(V3()), thin: ax, name: o.n, size: wh.join('×') + '×' + fmtN(o.th || Math.round(s[ax] * 10) / 10), mat: M.mnames[o.mn] || '' };
    })()).filter(Boolean) : [];
    const sheetI = new Set(sheets.map(x => x.i));
    const mainsI = tubes.filter(i => !(isWeld(i) || sheetI.has(i)));
    const mains = tubes.map((i, k) => isWeld(i) || sheetI.has(i) ? null : boxes[k]).filter(Boolean); for (const b of mains) mb.union(b);
    // платик в торце трубы (тонкий вдоль трубы, лежит в её сечении у самого конца) — торец заварен
    const longOf = x => { const s = x.getSize(V3()); return ['x', 'y', 'z'].reduce((p, q) => s[q] > s[p] ? q : p, 'x'); };
    for (const s of sheets) s.endcap = mains.some(x => longOf(x) === s.thin && ['x', 'y', 'z'].every(a => a === s.thin
      ? Math.min(Math.abs(s.c[a] - x.min[a]), Math.abs(s.c[a] - x.max[a])) <= 3 : s.c[a] >= x.min[a] - 0.5 && s.c[a] <= x.max[a] + 0.5));
    // крепёж: свой (лежит в полуфабрикате) и чужой, чья ось проходит через тело полуфабриката (саморезы столешницы — в её
    // блоке, а отверстие под них — в опоре; Алексей 28.10, Sg1)
    const inner = boxes.map(b => b.clone().expandByScalar(-0.5));   // касание грани (муфта столешницы над платиком) — не насквозь
    const through = h => { const a = WP(h[0], h[1], h[2]), e = WP(h[3], h[4], h[5]), n = Math.max(2, Math.ceil(a.distanceTo(e) / 1)), P = V3();
      for (let s = 0; s <= n; s++) { P.copy(a).lerp(e, s / n); if (inner.some(b => b.containsPoint(P))) return true; } return false; };
    const holes = (M.holes || []).filter(h => holesOf(h) || through(h)).map(h => ({
      a: WP(h[0], h[1], h[2]), e: WP(h[3], h[4], h[5]), d: h[6], dep: h[7], name: (M.hnames || [])[h[8]] || '' }));
    // отверстия самих панелей (опоры из листа): круглые отверстия `hc` (⌀ из модели) и зенковки `cu` с круглой траекторией —
    // зенковка над отверстием дополняет его подпись, одна — отверстие без диаметра, подпись именем паза из модели
    for (const i of tubes) {
      const o = M.objs[i], ax = o.ax; if (!ax || o.pf) continue;
      const at = (x, y, z) => WP(ax[0] + x * ax[3] + y * ax[6] + z * ax[9], ax[1] + x * ax[4] + y * ax[7] + z * ax[10], ax[2] + x * ax[5] + y * ax[8] + z * ax[11]);
      const th = o.th || 0, mine = [];
      for (const hc of o.hc || []) mine.push({ a: at(hc[0], hc[1], 0), e: at(hc[0], hc[1], th), d: hc[2] * 2, dep: th, name: '', own: true });
      for (const cut of o.cu || []) {
        const tr = (cut.tr || []).find(e => e[0] === 3); if (!tr) continue;
        const c = at(tr[5], tr[6], 0), nm = cut.n + (cut.s ? ' (' + cut.s + ')' : '');
        const near = mine.find(q => q.a.distanceTo(c) <= 1);
        if (near) near.cut = nm; else mine.push({ a: c, e: at(tr[5], tr[6], th), d: tr[7] > 0 ? Math.round(tr[7] * 20) / 10 : 0, dep: th, name: '', own: true, cut: nm });
      }
      holes.push(...mine);
    }
    const welds = tubes.filter(isWeld).map(i => { const o = M.objs[i], b = partBox(i), ax = o.pf.ax;
      return { c: b.getCenter(V3()), ax: new THREE.Vector3(ax[9], ax[10], ax[11]), l: o.pf.l, mat: M.mnames[o.mn] || o.n }; });
    const mats = [...new Set(tubes.map(i => M.objs[i].mn).filter(m => m !== undefined).map(m => M.mnames[m]))];
    const pmats = [...new Set(tubes.filter(i => M.objs[i].pf).map(i => M.objs[i].mn).filter(m => m !== undefined).map(m => M.mnames[m]))];   // только трубы
    const pu = typeof u === 'number' && u >= 0 ? u : tops[0], metal = metalOf(pu);
    // нержавейка (все детали из нержавейки или «Металл» = нержавейка) — не красится, замечания «нет покраски» нет
    const stainless = (mats.length > 0 && mats.every(m => /нерж/i.test(m))) || /нерж|aisi/i.test(metal);
    // габарит с регулируемыми опорами — второй габарит рядом с габаритом по металлу (Алексей 27.10)
    const legs = legsIn(pi), lb = (mb.isEmpty() ? tb : mb).clone();
    for (const i of pi) if (M.objs[i].k === 'f' && /опор|ножк|ніжк/i.test(M.objs[i].n)) lb.union(partBox(i));
    // габарит и точка выноски в осях изделия (модель как есть) — для общего вида и аксонометрии
    metalRot(null);
    const wbx = i => partBox(i), wmb = new THREE.Box3();
    for (const i of mainsI.length ? mainsI : tubes) wmb.union(wbx(i));
    return { u, name, pi, tubes, boxes, mains, sheets, box: tb, mbox: mb.isEmpty() ? tb : mb, lbox: lb, holes, welds, legs, mats, pmats: pmats.length ? pmats : mats, paint: paintOf(pu), metal, stainless,
             rot, wmbox: wmb, hasProf,                       // hasProf — есть трубы; нет — деталь из листа (гнутые опоры)                                 // rot — поворот модели под лист; wmbox — габарит в осях изделия
             inst: [(mainsI.length ? wbx(mainsI[0]) : wmb).getCenter(V3())],   // точки выноски на аксонометрии — на теле (первая труба), по одной на экземпляр
             ctr: ctrOf(pu), top: tops.find(t => t === pu || anc(pu).includes(t)) ?? tops[0] };
  };
  const units = leaf.map(u => mkUnit(u, partsUnder(u), h => h[9] === u || anc(h[9]).includes(u), M.names[u] || 'полуфабрикат', unitFrameQ(u, anc)));
  const inLeaf = new Set(units.flatMap(x => x.pi));          // детали всех полуфабрикатов — ДО слияния одинаковых (Br3: два каркаса)
  // одинаковые полуфабрикаты по форме (габарит, число деталей и отверстий, материалы) — один лист «N шт.», имя не в счёт
  // (Алексей 27.10, Br3 «каркас 1» / «каркас 2»: «два одинаковых — один чертёж и две штуки»)
  // Форма = место каждой трубы и каждого платика от угла габарита (19.11, трибуна 002_11: по одному числу отверстий передний
  // левый и правый каркасы — разные — слились в «4 шт.»). Отверстия у одинаковых по форме — все вместе на одном листе:
  // каркас универсальный, ставится на любое место (Алексей 19.11: «чтобы их не делать разными», задний 12 шт.)
  // Зеркальная копия (Br3 «каркас 1 / каркас 2», принято 27.10 как одинаковые) — тот же каркас: сравнение и с отражением по X / Z.
  // Места — с шагом 0,5 мм от центра (178,5 из-за последних знаков округлялось то в 178, то в 179 — рамки Kw1 расходились)
  { const FL = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
    const sig = (x, f) => { const c = x.mbox.getCenter(V3()); return [x.ctr, x.mats.join(','), ...x.boxes.map(bb => {
      const xs = [(bb.min.x - c.x) * f[0], (bb.max.x - c.x) * f[0]].sort((p, q) => p - q), zs = [(bb.min.z - c.z) * f[1], (bb.max.z - c.z) * f[1]].sort((p, q) => p - q);
      return [xs[0], bb.min.y - c.y, zs[0], xs[1], bb.max.y - c.y, zs[1]].map(v => Math.round(v * 2)).join(','); }).sort()].join('|'); };
    // Одинаковые — по ВСЕМ параметрам, отверстия и гайки тоже (Алексей 23.11, Kw1: две рамки 800 с разной присадкой слились в лист
    // «5 отв. + гайка» — «как могут быть одинаковые, если отверстия разные? нельзя сливать»). Универсальный лист со всеми
    // отверстиями экземпляров — только у каркаса от 20 труб (трибуна, принято 19.11).
    const seenU = new Map();                                 // форма → листы с этой формой (с разной присадкой их несколько)
    const mapTo = (x, k, f) => { const ci = x.mbox.getCenter(V3()), ck = k.mbox.getCenter(V3()); return p => new THREE.Vector3(ck.x + (p.x - ci.x) * f[0], ck.y + (p.y - ci.y), ck.z + (p.z - ci.z) * f[1]); };
    const sameHoles = (x, k, f) => { if (x.tubes.length >= 20) return true; if (x.holes.length !== k.holes.length) return false; const m = mapTo(x, k, f);
      return x.holes.every(h => { const a = m(h.a), e = m(h.e); return k.holes.some(q => q.d === h.d && q.name === h.name && q.a.distanceTo(a) < 1.5 && q.e.distanceTo(e) < 1.5); }); };
    for (let i = units.length - 1; i >= 0; i--) {
      const s = sig(units[i], FL[0]); let fi = -1, kk = null;
      for (let q = 0; q < FL.length && !kk; q++) { const c = (seenU.get(sig(units[i], FL[q])) || []).find(k => sameHoles(units[i], k, FL[q])); if (c) { kk = c; fi = q; } }
      if (fi >= 0) {
        const k = kk, f = FL[fi], ci = units[i].mbox.getCenter(V3()), ck = k.mbox.getCenter(V3());
        const map = p => new THREE.Vector3(ck.x + (p.x - ci.x) * f[0], ck.y + (p.y - ci.y), ck.z + (p.z - ci.z) * f[1]);
        (k.same || (k.same = [k.u])).push(units[i].u);         // узлы всех экземпляров листа — их обозначения из модели
        for (const h of units[i].holes) {
          const a = map(h.a), e = map(h.e);
          if (!k.holes.some(x => x.d === h.d && x.a.distanceTo(a) < 1.5 && x.e.distanceTo(e) < 1.5)) k.holes.push(Object.assign({}, h, { a, e }));
        }
        k.qty = (k.qty || 1) + 1; k.allbox.union(units[i].wmbox); k.inst.push(...units[i].inst); k.instBox.push(units[i].wmbox); units.splice(i, 1);
      } else { units[i].allbox = units[i].wmbox.clone(); units[i].instBox = [units[i].wmbox]; if (!seenU.has(s)) seenU.set(s, []); seenU.get(s).push(units[i]); }
    } }
  // детали прямо в полуфабрикате-металле, мимо вложенных (Br3: две трубы 2560 в металокаркасе) — лист на группу одинаковых
  const loose = new Map();
  for (const t of tops) for (const i of partsUnder(t)) {
    const o = M.objs[i]; if (inLeaf.has(i) || !o.pf) continue;
    const key = o.mn + '|' + Math.round(o.pf.l); if (!loose.has(key)) loose.set(key, []); loose.get(key).push(i);
  }
  let li = 0;
  for (const list of loose.values()) {
    const i0 = list[0], o = M.objs[i0], own = parts[i0].h[0], n = list.length;
    const un = mkUnit(-(++li), [i0], h => h[9] === own || anc(h[9]).includes(own),
      (M.mnames[o.mn] || o.n) + ' L=' + Math.round(o.pf.l), unitFrameQ(own, anc));
    un.loose = true; un.qty = n; un.paint = un.paint || (units.find(x => x.paint) || {}).paint || ''; un.metal = un.metal || (units.find(x => x.metal) || {}).metal || '';   // покраска — как у соседних полуфабрикатов изделия
    un.allbox = un.wmbox.clone(); un.inst = []; un.instBox = [];
    for (const i of list) { const bx = partBox(i); un.allbox.union(bx); un.inst.push(bx.getCenter(V3())); un.instBox.push(bx); }   // все экземпляры — габарит общего вида и выноска на каждый
    units.push(un);
  }
  // номера листов — по высоте снизу вверх, затем слева направо (номера живут только в этом комплекте)
  units.sort((a, b) => (a.box.min.y - b.box.min.y) || (a.box.min.x - b.box.min.x));
  units.forEach((x, k) => { x.no = k + 1; });
  // Каркас из многих труб (Алексей 19.11, трибуна: «основное — профиля; отверстия и гайки — отдельным листом, расстояние
  // отсюда и отсюда; не помещается — два-три листа, но чтобы читалось»): на листе каркаса только трубы, а каждая труба с
  // отверстиями / гайками / платиками — свой лист «<каркас> — труба N» с размерами от её торца. Одинаковые трубы — один лист.
  // Отверстия — все экземпляры каркаса вместе (как на листе каркаса).
  for (let ui = 0; ui < units.length; ui++) {
    const fu = units[ui];
    if (!fu.hasProf || fu.loose) continue;
    // Обычная рамка (меньше 20 труб; Алексей 23.11): её лист остаётся как есть, а каждая труба с присадкой получает ещё и свой
    // лист — под рамкой в дереве («(6-2) рамка → 6.2-2 труба»): трубы сверлят до сварки, размер нужен от торца своей трубы.
    // Труба без обработки — только строка таблицы (длина и рез). Ненужный лист убирается правой кнопкой в дереве.
    const big = (fu.mains || []).length >= 20;
    if (big) fu.frame = true; fu.tubeNo = {};
    const longOf = x => { const s = x.getSize(V3()); return ['x', 'y', 'z'].reduce((p, q) => s[q] > s[p] ? q : p, 'x'); };
    const grp = new Map();
    fu.tubes.forEach((ti, k) => {
      if (!M.objs[ti].pf || !fu.mains.includes(fu.boxes[k])) return;
      const b = fu.boxes[k], la = longOf(b), c = b.getCenter(V3());
      const hs = fu.holes.filter(h => segIn(h.a, h.e, b, 0.3) > 0.3);
      const sh = (fu.sheets || []).filter(s => !isCap(s) && s.box.clone().expandByScalar(0.6).intersectsBox(b));
      if (!hs.length && !sh.length) return;
      // на боковых гранях ничего (только в торец) — трубе нечего показать на листе труб (трубы 5 заднего каркаса, 19.11)
      const la0 = longOf(b);
      if (!hs.some(h => axName(h.e.clone().sub(h.a)).replace('-', '') !== la0) && !sh.some(s => s.thin !== la0)) return;
      // форма трубы: длина, места отверстий и платиков от её середины (труба, развёрнутая концами, — та же)
      const sig = f => [Math.round(b.max[la] - b.min[la]), ...hs.map(h => [h.a, h.e].map(p => ['x', 'y', 'z'].map(a => Math.round(((p[a] - c[a]) * (a === la ? f : 1)) * 2)).join(',')).join(';') + '|' + h.d).sort(),
        ...sh.map(s => ['x', 'y', 'z'].map(a => Math.round(((s.c[a] - c[a]) * (a === la ? f : 1)) * 2)).join(',')).sort()].join('/');
      const key = [sig(1), sig(-1)].sort()[0];
      if (!grp.has(key)) grp.set(key, { k, hs, sh, list: [] });
      grp.get(key).list.push(k);
    });
    // трубы рисуются по данным (не камерой): горизонтально, крупно, по нескольку на лист; листов — сколько понадобится
    let N = 0;
    const tg = [];
    for (const g of grp.values()) { N++; const des = !big && M.objs[fu.tubes[g.k]].d; for (const k of g.list) fu.tubeNo[k] = N; tg.push(Object.assign(g, { N: des || N, des: des || '', fu, qty: g.list.length * (fu.qty || 1) })); }
    if (!big) tg.sort((p, q) => String(p.N).localeCompare(String(q.N), undefined, { numeric: true }));
    // листы поровну (Алексей 19.11: «4 и 1 — зачем? три и два, и места побольше»): листов — сколько нужно по высоте,
    // трубы делятся между ними примерно поровну по высоте
    const tsc = tubeScale(tg), AV = SHEET_H - 26, hs = tg.map(g => tubeBlockH(g, tsc)), tot = hs.reduce((a, b) => a + b, 0);
    let pages = [];
    if (!big) pages = tg.map(g => [g]);                      // обычная рамка: одна труба — один лист
    else for (let np = Math.max(1, Math.ceil(tot / AV)); np <= tg.length; np++) {
      pages = []; let cur = [], hu = 0; const tgt = tot / np;
      tg.forEach((g, i) => { if (cur.length && pages.length < np - 1 && (hu + hs[i] > AV || hu + hs[i] / 2 > tgt)) { pages.push(cur); cur = []; hu = 0; } cur.push(g); hu += hs[i]; });
      if (cur.length) pages.push(cur);
      if (pages.every(pg => pg.reduce((a, g) => a + hs[tg.indexOf(g)], 0) <= AV)) break;
    }    const tus = pages.map((pg, i) => ({ u: -5000 - ui * 100 - i, tubeOf: fu, svgSheet: true, tsc: big ? tsc : tubeScale(pg), tubeDet: true, loose: true, tg: pg, one: !big,
      hiParts: pg.flatMap(g => g.list.map(k => fu.tubes[k])),   // трубы листа — выделены на картинке каркаса справа
      name: !big ? (pg[0].des ? pg[0].des + ' ' : '') + ML('tubeN') + ' L=' + Math.round(M.objs[fu.tubes[pg[0].k]].pf.l) : fu.name + ' — ' + ML('tubesT') + (pages.length > 1 ? ' (' + ML('sheet').toLowerCase() + ' ' + (i + 1) + ' / ' + pages.length + ')' : ''),
      pi: [], tubes: [], boxes: [], mains: [], sheets: i === 0 ? (fu.sheets || []).filter(x => !isCap(x)) : [], box: fu.box, mbox: fu.mbox, lbox: fu.mbox, holes: [], welds: [], legs: [], mats: fu.mats, pmats: fu.pmats,
      paint: fu.paint, metal: fu.metal, stainless: fu.stainless, rot: fu.rot, wmbox: fu.wmbox, hasProf: false, inst: [], ctr: fu.ctr, top: fu.top, qty: fu.qty }));
    // схема труб: объёмная картинка одного каркаса, у каждой трубы — кружок с её номером (Алексей 19.11: «какие это трубы на
    // каркасе — непонятно; нужен общий вид с выносками 1, 2, 3, как на листах труб»)

    // две трубы с одним обозначением, но разной присадкой (зеркальные: гайка с другой стороны) — у каждой свой лист и своё имя
    if (!big) { const seenN = new Map(); for (const q of tus) { const c = (seenN.get(q.name) || 0) + 1; seenN.set(q.name, c); if (c > 1) q.name += ' (' + c + ')'; } }
    units.splice(ui + 1, 0, ...tus); ui += tus.length;
  }
  // общий вид — только у изделия с полуфабрикатами внутри (собирается по комплекту в metalData)
  const groups = [...new Set(units.map(x => x.ctr))].sort((a, b) => (a === '') - (b === '') || a.localeCompare(b, 'ru', { numeric: true }));
  return { tops, units, composite: tops.filter(t => !leaf.includes(t)), groups: groups.length ? groups : [''], views: {} };
}
// центр отверстия на детали: середина той части оси, что проходит внутри труб полуфабриката; сквозное — прошло трубу целиком
function holeAt(un, h) {
  const n = Math.max(2, Math.ceil(h.a.distanceTo(h.e) / 0.25)), P = V3();
  let t0 = -1, t1 = -1;
  for (let s = 0; s <= n; s++) {
    P.copy(h.a).lerp(h.e, s / n);
    if (un.boxes.some(b => b.containsPoint(P))) { if (t0 < 0) t0 = s / n; t1 = s / n; }
  }
  const c = t0 < 0 ? h.a.clone().lerp(h.e, 0.5) : h.a.clone().lerp(h.e, (t0 + t1) / 2);
  const inside = t0 < 0 ? 0 : (t1 - t0) * h.a.distanceTo(h.e);
  const ax = h.e.clone().sub(h.a).normalize();
  const sec = un.boxes.find(b => b.containsPoint(c)), span = sec ? Math.abs(sec.getSize(V3()).dot(ax)) : 0;
  const p0 = t0 < 0 ? h.a.clone() : h.a.clone().lerp(h.e, t0), p1 = t0 < 0 ? h.e.clone() : h.a.clone().lerp(h.e, t1);
  return { c, ax, p0, p1, thru: span > 0 && inside >= span - 0.6 };
}
function axName(v) { const k = ['x', 'y', 'z'].reduce((p, q) => Math.abs(v[q]) > Math.abs(v[p]) ? q : p, 'x'); return (v[k] < 0 ? '-' : '') + k; }
// заголовок листа: полуфабрикат — имя и номер, отдельная деталь — её материал, длина, количество
// Фаска вместо радиуса у трубы (ТЗ чертежей металла v3, п. 11): прямоугольная труба моделируется с фаской до 2 мм по четырём
// наружным углам вдоль всей длины — это имитация радиуса, на видах её линий быть не должно, а габарит трубы — ровно по граням
// (виртуальный острый угол). Рёбра такой трубы: обе фасочные линии каждого угла стягиваются в одну — по углу габарита сечения.
// Только «прямоугольник с четырьмя фасками»; сложные сечения (Gola, штапики) не трогаются. Сечение (разрез) — как в модели.
const CHAMFER_MAX = 2;
function chamferCorners(si) {
  if (chamferCorners.memo.has(si)) return chamferCorners.memo.get(si);
  const els = (M.secs || [])[si] || []; let res = null;
  if (els.length && els.every(e => e[0] === 1)) {
    const xs = els.flatMap(e => [e[1], e[3]]), ys = els.flatMap(e => [e[2], e[4]]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), T = 0.02, map = [];
    for (const e of els) {
      for (const [cx, cy] of [[x0, y0], [x0, y1], [x1, y0], [x1, y1]]) {
        const P = [[e[1], e[2]], [e[3], e[4]]], near = P.every(p => Math.abs(p[0] - cx) <= CHAMFER_MAX && Math.abs(p[1] - cy) <= CHAMFER_MAX);
        const onX = P.filter(p => Math.abs(p[0] - cx) < T).length, onY = P.filter(p => Math.abs(p[1] - cy) < T).length;
        if (near && onX === 1 && onY === 1 && Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]) > T) for (const p of P) map.push([p[0], p[1], cx, cy]);
      }
    }
    if (map.length === 8) res = map;                        // ровно четыре фаски — по одной на угол
  }
  chamferCorners.memo.set(si, res); return res;
}
chamferCorners.memo = new Map();
function chamferSnap(g, od) {
  const pf = od && od.pf, map = pf && pf.ax ? chamferCorners(pf.s) : null; if (!map) return g;
  const a = pf.ax, O = [a[0], a[1], a[2]], X = [a[3], a[4], a[5]], Y = [a[6], a[7], a[8]], src = g.attributes.position.array, out = [], seen = new Set();
  const snap = k => {
    const d = [src[k] - O[0], src[k + 1] - O[1], src[k + 2] - O[2]], x = d[0] * X[0] + d[1] * X[1] + d[2] * X[2], y = d[0] * Y[0] + d[1] * Y[1] + d[2] * Y[2];
    const m = map.find(q => Math.abs(q[0] - x) < 0.2 && Math.abs(q[1] - y) < 0.2); if (!m) return [src[k], src[k + 1], src[k + 2]];
    const dx = m[2] - x, dy = m[3] - y; return [src[k] + dx * X[0] + dy * Y[0], src[k + 1] + dx * X[1] + dy * Y[1], src[k + 2] + dx * X[2] + dy * Y[2]];
  };
  for (let k = 0; k + 5 < src.length; k += 6) {
    const p = snap(k), q = snap(k + 3); if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.3) continue;   // фаска на торце стянулась в точку
    const r = v => v.map(z => Math.round(z * 10)).join(','), key = [r(p), r(q)].sort().join('|'); if (seen.has(key)) continue; seen.add(key);
    out.push(...p, ...q);
  }
  const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return ng;
}
// имя листа: обозначение из модели + имя («(6-2) рамка»); в модели обозначения нет — имя и номер по порядку («рамка 1»)
const unitTitle0 = un => un.general || un.loose || un.free ? un.name : unitDes(un) ? unitDes(un) + ' ' + un.name : un.name + ' ' + un.no;
// лист переименован рукой (правая кнопка в дереве) — своё имя в дереве, в заголовке колонки и в имени файла
const unitTitle = un => { if (!un.free) { const sk = sheetKey(un), e = sk && OV.sheets[sk]; if (e && e.title) return e.title; } return unitTitle0(un); };
// номер позиции на общем виде = обозначение из модели без скобок; нет обозначения — номер по порядку
const unitPos = un => unitDes(un) ? unitDes(un).replace(/[()]/g, '') : String(un.no);
// угол реза концов трубы — из её формы в модели: торцевая грань и ось профиля (90° — прямой рез, 45° — на ус). [начало, конец]
function tubeCuts(i) {
  const o = M.objs[i], pf = o && o.pf; if (!pf || !pf.ax || !Array.isArray(o.p)) return null;
  const a = pf.ax, Z = [a[9], a[10], a[11]], acc = [new Map(), new Map()];
  for (const q of o.p) {
    const v = q.v; if (!v) continue;
    for (let k = 0; k + 8 < v.length; k += 9) {
      const e1 = [v[k + 3] - v[k], v[k + 4] - v[k + 1], v[k + 5] - v[k + 2]], e2 = [v[k + 6] - v[k], v[k + 7] - v[k + 1], v[k + 8] - v[k + 2]];
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], A = Math.hypot(n[0], n[1], n[2]); if (A < 1e-6) continue;
      const c = Math.abs(n[0] * Z[0] + n[1] * Z[1] + n[2] * Z[2]) / A; if (c < 0.15) continue;   // боковая грань
      const t = ((v[k] + v[k + 3] + v[k + 6]) / 3 - a[0]) * Z[0] + ((v[k + 1] + v[k + 4] + v[k + 7]) / 3 - a[1]) * Z[1] + ((v[k + 2] + v[k + 5] + v[k + 8]) / 3 - a[2]) * Z[2];
      const end = Math.abs(t) < Math.abs(Math.abs(t) - pf.l) ? 0 : 1, deg = Math.round(Math.asin(Math.min(1, c)) * 180 / Math.PI);
      acc[end].set(deg, (acc[end].get(deg) || 0) + A);
    }
  }
  const best = m => m.size ? [...m.entries()].sort((p, q) => q[1] - p[1])[0][0] : null;
  return [best(acc[0]), best(acc[1])];
}
// таблица деталей листа сборочной единицы: обозначение из модели, материал (сечение и стенка в имени), длина, штук, рез концов
function unitParts(un) {
  const rows = new Map();
  for (const i of un.tubes || []) {
    const o = M.objs[i]; if (!o || !o.pf) continue;
    const cuts = tubeCuts(i), key = (o.d || '') + '|' + o.mn + '|' + o.pf.l + '|' + (cuts ? cuts.slice().sort().join('/') : '');
    const r = rows.get(key); if (r) r.n++; else rows.set(key, { d: o.d || '', mat: M.mnames[o.mn] || o.n, l: o.pf.l, n: 1, cuts });
  }
  return [...rows.values()].sort((p, q) => p.d.localeCompare(q.d, undefined, { numeric: true }));
}
function metalView(un) {
  const s = un.box.getSize(V3()), mn = Math.min(s.x, s.y, s.z), sd = [s.x, s.y, s.z].sort((a, b) => a - b);
  if (sd[2] > 3 * sd[1] && (un.mains || []).length <= 1) return s.z === sd[2] ? 'left' : 'front';   // одиночная труба / пруток: вид, где видна вся длина (крестовина из труб — три вида)
  if (s.y === mn && s.y * 3 < Math.min(s.x, s.z)) return 'top';
  if (s.x === mn && s.x * 3 < Math.min(s.y, s.z)) return 'left';
  if (s.z === mn && s.z * 3 < Math.min(s.x, s.y)) return 'front';
  return '3d';                                              // объёмная (крестовина): три вида на одном листе
}
// ракурс листа: камера на вид, размер полуфабриката на этом виде (мм модели) — ширина и высота
function metalCam(un, v) {
  const [yw, pt] = DVIEWS[v]; un.curV = v;
  view.strict = true; view.yaw = yw; view.pitch = pt; setPersp(false); place(); cam.updateMatrixWorld();
  const r = V3().setFromMatrixColumn(cam.matrixWorld, 0), up = V3().setFromMatrixColumn(cam.matrixWorld, 1), c = un.box.getCenter(V3());
  let w = 0, h = 0;
  for (const x of [un.box.min.x, un.box.max.x]) for (const y of [un.box.min.y, un.box.max.y]) for (const z of [un.box.min.z, un.box.max.z]) {
    const d = new THREE.Vector3(x, y, z).sub(c); w = Math.max(w, Math.abs(d.dot(r))); h = Math.max(h, Math.abs(d.dot(up)));
  }
  return { r, up, c, w: 2 * w, h: 2 * h };
}
// середина листа так, чтобы середина полуфабриката легла в точку листа (px, py) мм от левого верхнего угла
function metalPlace(g, px, py) {
  sheetC = g.c.clone().addScaledVector(g.r, (SHEET_W / 2 - px) * drawN).addScaledVector(g.up, (py - SHEET_H / 2) * drawN);
}
const RIGHT_COL = 92, GAP = 34;                             // мм листа: колонка справа (картинка, примечания), поле под ряды размеров
// раскладка листа (Алексей 27.10, образец — пример Kw1 из чата): виды прижаты к левому верхнему краю вместе с рядами своих
// размеров; объёмная деталь и общий вид — спереди, справа вид слева (проекционная связь), под видом спереди — вид сверху.
// Аксонометрия — в самое большое оставшееся место, соразмерно видам: не меньше 70 мм (иначе масштаб мельче), не больше 150.
// Масштаб — самый крупный из ряда, при котором всё это помещается. Размеры строятся здесь же (ряды зависят от масштаба).
const ISO_MIN = 70, ISO_MAX = 150, EDGE_M = 8, VGAP = 6, DET_S = 58;   // DET_S — сторона увеличенного вида платика (мм листа)
// ---------- правки поверх автоматики (ТЗ чертежей металла v3, п. 12; 23.11) ----------
// Автоматический лист не хранится — строится из модели. Хранится только то, что человек поменял: место и состав видов,
// колонка и аксонометрия, скрытые / сдвинутые / переписанные авторазмеры, свои размеры, сечения, выноски. Ключ листа —
// постоянный номер Базиса (UID узла из выгрузки, M.nuid): правки переживают перевыгрузку. Страница без M.nuid (выгрузка
// до 23.11) правок листов металла не помнит. Файл — тот же, что у «своих листов» (поле metal).
const OV = { sheets: {}, loaded: false, vars: [{ name: 'Вариант 1' }], cur: 0 };   // vars — варианты набора правок (ТЗ v3, п. 12), sheets — правки открытого варианта
function sheetKey(un) {
  if (!un || un.free || !M.nuid || !M.nuid.length) return null;
  const U = i => (typeof i === 'number' && i >= 0 && M.nuid[i]) || 0;
  if (un.general) return un.assembly ? 'asm' : (U(un.top) ? 'g:' + U(un.top) : null);
  if (!un.tubeDet && U(un.u)) return 'u:' + U(un.u);
  const tf = un.tubeOf && typeof un.tubeOf === 'object' ? un.tubeOf.u : un.tubeOf;
  return 'n:' + (tf !== undefined && U(tf) ? U(tf) + ':' : '') + (un.name0 || un.name || '');   // листы труб каркаса, группы одинаковых труб — по имени (и UID своего каркаса)
}
// лист, убранный из комплекта правой кнопкой в дереве (удалить = скрыть): в дереве, проверке и выдаче его нет, вернуть — строка
// «скрытые листы» внизу дерева
function sheetOff(un) { const sk = sheetKey(un); return !!(sk && OV.sheets[sk] && OV.sheets[sk].off); }
// листа нет в комплекте: убран рукой или его трубу перенесли на соседний лист
const sheetGone = un => !!un.mergedInto || sheetOff(un);
function sheetRename(un) {
  const sk = sheetKey(un); if (!sk) return;
  const v = prompt(dLang === 'uk' ? 'Назва аркуша (порожньо — як у моделі)' : 'Название листа (пусто — как в модели)', unitTitle(un)); if (v === null) return;
  const e = OV.sheets[sk] || (OV.sheets[sk] = {}); if (v.trim() && v.trim() !== unitTitle0(un)) e.title = v.trim(); else delete e.title;
  frameName = unitTitle(un); metalTreeHtml = ''; syncPanel(); drawOverlay(); freeSaveSoon();
}
// лист выше / ниже среди листов своего уровня (сборочные единицы); листы труб идут за своей рамкой
function sheetMove(un, dir) {
  const md = metalData(), list = md.units.filter(x => !x.tubeDet), i = list.indexOf(un), j = i + dir; if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  list.forEach((x, k) => { const sk = sheetKey(x); if (sk) (OV.sheets[sk] || (OV.sheets[sk] = {})).ord = k * 10; });
  for (const g in metal.views) delete metal.views[g];
  metalTreeHtml = ''; syncPanel(); freeSaveSoon();
}
// один лист — картинкой в папку «Метал» отчёта Федосова (то же, что «Листы в отчёт», но только этот)
async function sheetToReport(un) {
  if (!LOCAL) { toast('в этой странице нет папки заказа — перевыгрузите проект из Базиса'); return; }
  const dir = LOCAL.order + '\\5. Креслення\\Чертежи для отчета(wmf)\\Метал', got = await catFiles(dir); if (!got) return;
  const cur = metalCur, av = cur !== null ? (metalData().all.find(x => x.u === cur) || {}).actV : 0, sv = metalSheetSvg(un);
  const a = await metalAudit(un, sv); metalBackTo(cur, av);
  if (a.over.length && !metalAskBad([unitTitle(un) + ': ' + (dLang === 'uk' ? 'накладень тексту на лінії' : 'наложений текста на линии') + ' — ' + a.over.length])) return;
  const name = catName(got, unitTitle(un).replace(/\.+$/, ''), '.png');
  try { await srv('/draw/save', { dir, name, b64: await svgPng(svgBW(sv), 15) }); toast((dLang === 'uk' ? 'у звіт Федосова: ' : 'в отчёт Федосова: ') + name); }
  catch (e) { toast('не сохранилось: ' + e.message); }
}
// Листы труб одной рамки сводятся на один лист (Алексей 23.11: «две полоски бы объединил»): правая кнопка в дереве →
// «Объединить с …»; обратно — «Разделить». Хранится у рамки: имя листа → имя листа, на который он переехал.
function tubeMergeApply() {
  if (!metal || tubeMergeApply.busy) return;
  tubeMergeApply.busy = true; try { tubeMergeApply0(); } finally { tubeMergeApply.busy = false; }
}
function tubeMergeApply0() {
  if (!metal) return;
  const ones = metal.units.filter(x => x.one); if (!ones.length) return;
  const mapOf = fu => { const fk = sheetKey(fu), e = fk && OV.sheets[fk]; return (e && e.tmerge) || null; };
  const sig = JSON.stringify(ones.map(q => mapOf(q.tubeOf)));
  if (sig === metal.tmSig) return;
  metal.tmSig = sig;
  for (const q of ones) { if (!q.tg0) { q.tg0 = q.tg.slice(); q.name0 = q.name; } q.tg = q.tg0.slice(); q.mergedInto = null; }
  for (const q of ones) {
    const mp = mapOf(q.tubeOf); if (!mp || !mp[q.name0]) continue;
    let dst = null, nm = mp[q.name0];
    for (let i = 0; i < 12 && nm; i++) { dst = ones.find(x => x.tubeOf === q.tubeOf && x.name0 === nm) || null; nm = dst && mp[dst.name0]; }   // по цепочке до конечного листа
    if (dst && dst !== q) q.mergedInto = dst;
  }
  for (const q of ones) if (q.mergedInto) q.mergedInto.tg.push(...q.tg0);
  for (const q of ones) {
    const fu = q.tubeOf;
    q.tg.sort((a, b) => String(a.N).localeCompare(String(b.N), undefined, { numeric: true }));
    q.name = q.tg.length > 1 ? q.tg.map(g => g.des || g.N).join(' + ') + ' ' + ML('tubesT') : q.name0;
    q.hiParts = q.tg.flatMap(g => g.list.map(k => fu.tubes[k])); q.tsc = tubeScale(q.tg);
    q.lay = null; delete q.thumb; delete q.schemePts; delete q.thumbMap;
  }
  for (const g in metal.views) delete metal.views[g];        // списки листов собираются заново
  metalTreeHtml = '';
}
function tubeMergeSet(src, dst) {                            // dst === null — разделить: всё, что съехалось на src, вернуть на свои листы
  const fk = sheetKey(src.tubeOf); if (!fk) { toast(dLang === 'uk' ? 'цю сторінку вивантажено до 23.11 — перевивантаж проєкт' : 'эта страница выгружена до 23.11 — перевыгрузи проект'); return; }
  const e = OV.sheets[fk] || (OV.sheets[fk] = {}), mp = e.tmerge || (e.tmerge = {});
  if (dst) mp[src.name0 || src.name] = dst.name0 || dst.name;
  else for (const q of metal.units.filter(x => x.one && x.mergedInto === src)) delete mp[q.name0];
  if (!Object.keys(mp).length) delete e.tmerge;
  const showU = dst ? dst.u : src.u;
  tubeMergeApply(); metalShow(showU); syncPanel(); freeSaveSoon();
}
function sheetSetOff(un, off) {
  const sk = sheetKey(un); if (!sk) { toast(dLang === 'uk' ? 'цю сторінку вивантажено до 23.11 — перевивантаж проєкт' : 'эта страница выгружена до 23.11 — перевыгрузи проект'); return; }
  const e = OV.sheets[sk] || (OV.sheets[sk] = {}); if (off) { e.off = true; e.name = unitTitle(un); } else delete e.off;
  if (off && metalCur === un.u) { const nx = metalData().own.find(x => !sheetGone(x)); if (nx) metalShow(nx.u); }
  metalTreeHtml = ''; syncPanel(); freeSaveSoon();
}
// имя авторазмера: вид + ось + что меряет (концы от угла габарита листа, шаг 0,5 мм) — одно и то же при каждой перестройке
function ovName(un, dm, vk, gab) {
  const o = (un.mbox || un.box).min, r = v => Math.round(v * 2) / 2, p = q => [r(q.x - o.x), r(q.y - o.y), r(q.z - o.z)].join(',');
  let id = vk + '|' + dm.axis + (gab ? 'g' : '') + '|' + p(dm.a) + '|' + p(dm.b);
  const n = dims.filter(d => d !== dm && d.mk === un.u && d.id && (d.id === id || d.id.startsWith(id + '#'))).length; if (n) id += '#' + n;
  dm.id = id;
}
// первый заход на лист: поднять его правки из файла (виды, блоки, свои размеры / сечения / выноски)
function ovInit(un) {
  if (un.ovInit || !OV.loaded) return;
  const sk = sheetKey(un); if (!sk) return;
  un.ovInit = true;
  const e = OV.sheets[sk]; if (!e) return;
  const J = x => JSON.parse(JSON.stringify(x)), V = a => new THREE.Vector3().fromArray(a);
  if (e.vpos) un.vpos = J(e.vpos); if (e.vdel) un.vdel = e.vdel.slice(); if (e.vhide) un.vhide = e.vhide.slice(); if (e.extra) un.extra = e.extra.slice(); if (e.forceN) un.forceN = e.forceN;
  if (e.blk) un.blk = J(e.blk); if (e.isoOv) un.isoOv = J(e.isoOv); if (e.tpos) un.tpos = J(e.tpos); if (e.tscG) un.tscG = J(e.tscG); if (e.ipos) un.ipos = J(e.ipos); if (e.tdim) un.tdim = J(e.tdim); if (e.tnote) un.tnote = J(e.tnote); if (e.nhid) un.nhid = e.nhid.slice(); if (e.dets) un.dets = J(e.dets);
  const H = e.hand || {};
  for (const q of H.dims || []) {
    if (q.chain) chainSeq = Math.max(chainSeq, q.chain);
    const dm = addDim(V(q.a), V(q.b), { label: q.label, text: q.text, fs: q.fs, mk: un.u, vdir: q.vdir ? V(q.vdir) : null });
    dm.axis = q.axis; dm.off = V(q.off); dm.chain = q.chain; if (q.fx) dm.fx = q.fx; if (q.ang) dm.ang = { c: V(q.ang.c), p: V(q.ang.p) };
    buildDim(dm); if (dm.g) dm.g.visible = false;
  }
  for (const q of H.secs || []) secs.push(Object.assign({}, q, { a: V(q.a), b: V(q.b), vdir: V(q.vdir), pos: q.pos.slice(), mk: un.u }));
  for (const n of H.notes || []) mnotes.push(Object.assign({}, n, { mk: un.u, p: V(n.p), q: n.q.slice(), txt: n.txt.slice(), hand: true }));
}
// запомнить правки листа в OV (перед перестройкой размеров и перед записью файла). Смещение размера — в мм бумаги.
function ovCapture(un) {
  const sk = sheetKey(un); if (!sk || !un.ovInit) return;
  const e = OV.sheets[sk] || (OV.sheets[sk] = {}), n = (un.lay && un.lay.n) || drawN || 1, A = v => v.toArray().map(x => Math.round(x * 1000) / 1000);
  const dd = e.dims || (e.dims = {});
  for (const dm of dims) {
    if (dm.mk !== un.u || dm.auto !== true || !dm.id || !dm.off0) continue;   // off0 — авторазмер уже прошёл наложение правок
    const d = {};
    if (dm.hid) d.h = 1;
    if (dm.off.distanceTo(dm.off0) > 0.05 * n) d.o = A(dm.off.clone().multiplyScalar(1 / n));
    if ((dm.text ?? null) !== (dm.text0 ?? null)) d.t = dm.text ?? null;
    if (dm.fx) d.f = JSON.parse(JSON.stringify(dm.fx));
    if (Object.keys(d).length) dd[dm.id] = d; else delete dd[dm.id];
  }
  for (const k of ['vpos', 'vdel', 'vhide', 'extra', 'forceN', 'blk', 'isoOv', 'tpos', 'tscG', 'ipos', 'tdim', 'tnote', 'nhid', 'dets']) { const v = un[k]; if (v && (!Array.isArray(v) || v.length)) e[k] = JSON.parse(JSON.stringify(v)); else delete e[k]; }
  e.hand = {
    dims: dims.filter(d => d.mk === un.u && !d.auto).map(d => ({ a: A(d.a), b: A(d.b), axis: d.axis, off: A(d.off), label: d.label, text: d.text, fx: d.fx, vdir: d.vdir ? A(d.vdir) : null, chain: d.chain, fs: d.fs, ang: d.ang ? { c: A(d.ang.c), p: A(d.ang.p) } : null })),
    secs: secs.filter(q => q.mk === un.u).map(q => ({ a: A(q.a), b: A(q.b), s: q.s, vdir: A(q.vdir), fs: q.fs, letter: q.letter, sN: q.sN, rot: q.rot, pos: q.pos.slice(), pi: q.pi })),
    notes: mnotes.filter(q => q.hand && q.mk === un.u).map(q => Object.assign({}, q, { p: A(q.p), q: q.q.slice(), txt: q.txt.slice() })) };
  if (!e.hand.dims.length && !e.hand.secs.length && !e.hand.notes.length) delete e.hand;
  if (!Object.keys(dd).length) delete e.dims;
  e.name = unitTitle(un);
  if (Object.keys(e).length <= 1) delete OV.sheets[sk];
}
// наложить правки на только что построенные авторазмеры текущего вида
function ovApply(un) {
  const sk = sheetKey(un), e = sk && OV.sheets[sk], dd = (e && e.dims) || {}, n = (un.lay && un.lay.n) || drawN || 1;
  for (const dm of dims) {
    if (dm.mk !== un.u || dm.auto !== true || !dm.id || dm.off0) continue;
    dm.off0 = dm.off.clone(); dm.text0 = dm.text ?? null;
    const d = un.ovInit ? dd[dm.id] : null; if (!d) continue;
    if (d.h) dm.hid = true;
    if (d.o) dm.off = new THREE.Vector3().fromArray(d.o).multiplyScalar(n);
    if (d.t !== undefined) dm.text = d.t;
    if (d.f) dm.fx = JSON.parse(JSON.stringify(d.f));
    buildDim(dm);
  }
}
// правки, чей размер после перевыгрузки не нашёлся (отверстие передвинули / убрали) — не пропадают молча: строка в замечаниях
function ovLost(un) {
  const sk = sheetKey(un), e = sk && OV.sheets[sk]; if (!e || !e.dims || !un.ovInit || !un.lay) return [];
  const vks = new Set(dims.filter(d => d.mk === un.u && d.auto === true && d.id).map(d => d.id.split('|')[0])), have = new Set(dims.filter(d => d.mk === un.u && d.id).map(d => d.id));
  return Object.keys(e.dims).filter(id => vks.has(id.split('|')[0]) && !have.has(id));   // только виды, которые уже построены
}
function ovHidden(un) { return dims.filter(d => d.mk === un.u && d.hid).concat(un.nhid || []); }
function ovUnhide(un) { pushUndo(); for (const dm of dims.filter(d => d.mk === un.u && d.hid)) dm.hid = false; if (un.nhid && un.nhid.length) { un.nhid = []; metalClear(un); un.lay = null; metalShow(un.u, un.actV, true); } drawOverlay(); }
function ovCaptureAll() { if (!metal) return; for (const un of metal.units) ovCapture(un); for (const g in metal.views) for (const un of metal.views[g].gen || []) ovCapture(un); }
function metalClear(un) {                                   // автоматические размеры листа; поставленные рукой — остаются
  ovCapture(un);
  for (const dm of dims.filter(d => d.mk === un.u && d.auto)) removeDim(dm);
  for (let i = mnotes.length - 1; i >= 0; i--) if (mnotes[i].mk === un.u && !mnotes[i].hand) mnotes.splice(i, 1);
  un.given = new Set(); un.marks = {}; un.tgiven = {};
}
function metalLayout(un) { ovInit(un); return metalLayout0(un); }
function metalLayout0(un) {
  if (un.free) return freeLayout(un);
  if (un.svgSheet) { un.vs = ['front']; un.multi = false; return { n: un.tsc || tubeScale(un.tg), views: [{ v: 'front', px: SHEET_W / 2, py: SHEET_H / 2, gw: 0, gh: 0, pad: { l: 0, t: 0, r: 0, b: 0 } }], iso: null, occ: [], det: (un.sheets || []).length ? { x: SHEET_W - 112, y: 124, s: 58 } : null }; }   // лист труб — рисунок по данным
  // каркас из 20+ труб (трибуна 002_11: 21 и 31; принятый стол St2 — 18) — сразу режим «каркас» (Алексей 19.11)
  if (!un.general && un.hasProf && (un.mains || []).length >= 20) un.frame = true;
  const v0 = un.general ? '3d' : metalView(un); let vs = v0 === '3d' ? ['front', 'left', 'top'] : [v0];
  // один вид, а ни одно отверстие на нём не кружком (поручень 19.11: отверстия вниз, по два в ряд — на виде сбоку одни линии) —
  // добавить вид, где они кружком
  if (vs.length === 1 && un.holes.length && (!un.hasProf || un.tubeDet)) {   // только деталь из листа: рамки Kw1 из трубы приняты одним видом
    const VD = { front: 'z', back: 'z', left: 'x', right: 'x', top: 'y', bottom: 'y' }, VB = { x: 'left', y: 'top', z: 'front' };
    const axs = [...new Set(un.holes.map(h => axName(h.e.clone().sub(h.a)).replace('-', '')))];
    if (!axs.includes(VD[v0])) for (const a of axs) if (!vs.includes(VB[a])) vs.push(VB[a]);
  }
  // дополнительные виды по просьбе (меню листа: снизу / сзади / справа — «вид по линии вниз, вверх», Алексей 28.10)
  for (const v of un.extra || []) if (!vs.includes(v)) vs.push(v);
  // виды, удалённые рукой с листа (вернуть — меню «Металл» → «+ вид …»)
  if (un.vdel && un.vdel.length && vs.some(v => !un.vdel.includes(v))) vs = vs.filter(v => !un.vdel.includes(v));
  un.multi = vs.length > 1; un.vs = vs;
  // лист в три вида: габарит по оси — один раз (ГОСТ 2.307 п. 4.6): главный вид, если по оси там не длиннее, чем на
  // дополнительном (длинная цепочка > 2 рядов — на другой). Общий вид (Алексей 27.10): габариты — на дополнительных видах
  // (1800 и 400 — сверху, 2680 — сбоку), на главном — высоты полок и выступы
  const VA = { front: ['x', 'y'], back: ['x', 'y'], left: ['z', 'y'], right: ['z', 'y'], top: ['x', 'z'], bottom: ['x', 'z'] };
  const gabViewOf = views => {
    if (views.length < 2) return null;
    const cnt = {}, gv = {};
    for (const v of views) for (const a of VA[v]) cnt[v + a] = un.holes.filter(h => axName(h.e.clone().sub(h.a)).replace('-', '') !== a).length;
    for (const a of ['x', 'y', 'z']) {
      const cand = views.filter(v => VA[v].includes(a));
      gv[a] = un.general ? (cand.find(v => v !== 'front') || cand[0]) : cand.sort((p, q) => (Math.min(cnt[p + a], 3) - Math.min(cnt[q + a], 3)) || (views.indexOf(p) - views.indexOf(q)))[0];
    }
    return gv;
  };
  un.gabView = gabViewOf(vs);
  // общий вид: вид, на котором не нашлось ни одного размера, не рисуется (Алексей 27.10, Br3). Главный — всегда
  // (29.10 Br4: габариты ушли на дополнительные виды, у ноги без полок вид спереди пустел и пропадал)
  if (un.general && un.multi) {
    drawFix = drawN = SCALES[3]; metalClear(un);
    const keep = vs.filter((v, i) => { metalCam(un, v); metalDims(un); return i === 0 || un.lastRows > 0; });
    if (keep.length && keep.length < vs.length) { vs = keep; un.multi = vs.length > 1; un.vs = vs; un.gabView = gabViewOf(vs); }
    metalClear(un);
  }
  const AW = SHEET_W, AH = SHEET_H;
  let best = null;
  // первый проход — только с аксонометрией справа вверху (как на образце); не вышло ни в одном масштабе — второй, где найдётся
  // масштаб, выбранный рукой в ленте (связанный: все виды листа в нём), — единственный в переборе
  const scales = un.forceN ? [un.forceN] : SCALES;
  // каркас: крупный масштаб важнее места аксонометрии — сразу второй проход (аксонометрия в любое свободное место)
  for (const pass of un.frame ? [2] : [1, 2]) { if (best && best.iso && best.iso.s >= ISO_MIN) break; best = null;
  for (const n of scales) {
    drawFix = drawN = n; metalClear(un);
    const G = vs.map(v => { const g = metalCam(un, v); metalDims(un); return Object.assign(g, { v, pad: un.padNow }); });
    const sz = g => ({ w: g.w / n, h: g.h / n });
    const F = G[0], fw = sz(F);
    const views = [{ v: F.v, px: EDGE_M + F.pad.l + fw.w / 2, py: EDGE_M + F.pad.t + fw.h / 2 }];
    const occ = [];                                         // занятые прямоугольники листа (вид + его размеры и выноски)
    const box = (g, w) => { const s = sz(g); return [w.px - s.w / 2 - g.pad.l, w.py - s.h / 2 - g.pad.t, w.px + s.w / 2 + g.pad.r, w.py + s.h / 2 + g.pad.b]; };
    occ.push(box(F, views[0]));
    if (G.length > 1) {                                     // второй вид — справа, третий (если остался) — под главным
      const L = G[1], T = G[2], lw = sz(L);
      views.push({ v: L.v, px: occ[0][2] + VGAP + L.pad.l + lw.w / 2, py: views[0].py }); occ.push(box(L, views[1]));
      if (T) { const tw = sz(T); views.push({ v: T.v, px: views[0].px, py: occ[0][3] + VGAP + T.pad.t + tw.h / 2 }); occ.push(box(T, views[2])); }
    }
    // надписи — правый нижний угол; над ними, правее видов, — аксонометрия (Алексей 27.10, скрин: «пусто вверху справа»)
    un.blkAuto = null; let tb = metalBlockRect(un, n);
    // дополнительные виды (4-й и дальше) — в свободное место листа, не задевая виды и надписи; не влезли — масштаб мельче
    let fits = true;
    for (let q = 3; q < G.length; q++) {
      const g = G[q], s = sz(g), w = s.w + g.pad.l + g.pad.r, h = s.h + g.pad.t + g.pad.b, spot = metalFreeRect(occ.concat([tb]), AW, AH, w, h);
      if (!spot) { fits = false; break; }
      views.push({ v: g.v, px: spot[0] + g.pad.l + s.w / 2, py: spot[1] + g.pad.t + s.h / 2 }); occ.push(box(g, views[q]));
    }
    if (!fits) continue;
    const U0 = [Math.min(...occ.map(r => r[0])), Math.min(...occ.map(r => r[1])), Math.max(...occ.map(r => r[2])), Math.max(...occ.map(r => r[3]))];
    // наименьший сдвиг, при котором ряды размеров не выходят за левый / верхний край листа
    const minS = [Math.max(0, EDGE_M - U0[0]), Math.max(0, EDGE_M - U0[1])];
    if (U0[2] + minS[0] > AW - EDGE_M || U0[3] + minS[1] > AH - EDGE_M) continue;   // не влезло — масштаб мельче
    const cw = AW - EDGE_M - (U0[2] + minS[0] + VGAP + 8), ch = tb[1] - VGAP - EDGE_M;   // +8: аксонометрия не касается видов (27.10, стол)
    let iso = Math.min(cw, ch) >= ISO_MIN ? { s: Math.min(ISO_MAX, cw, ch) } : null, shift = minS.slice();
    const mv = sh => occ.map(r => [r[0] + sh[0], r[1] + sh[1], r[2] + sh[0], r[3] + sh[1]]);
    const onBlock = sh => mv(sh).some(r => r[2] > tb[0] - 4 && r[3] > tb[1] - 4 && (!un.blkAuto || (r[0] < tb[2] + 4 && r[1] < tb[3] + 4)));
    if (iso) {
      iso.x = AW - EDGE_M - iso.s; iso.y = EDGE_M;
      // виды — посередине оставшегося места: по высоте листа, по ширине — между левым краем и аксонометрией
      const uw = U0[2] - U0[0], uh = U0[3] - U0[1];
      shift = [Math.max(minS[0], EDGE_M + (iso.x - VGAP - EDGE_M - uw) / 2 - U0[0]), Math.max(minS[1], EDGE_M + (AH - 2 * EDGE_M - uh) / 2 - U0[1])];
      if (onBlock(shift)) shift = [shift[0], minS[1]];     // по середине налезло бы на надписи — вверху
      // сдвиг к середине задел бы аксонометрию (дополнительный вид стоит правее основных) — виды у левого верха
      const onIso = sh => mv(sh).some(r => r[2] > iso.x - 4 && r[0] < iso.x + iso.s + 4 && r[3] > iso.y - 4 && r[1] < iso.y + iso.s + 4);
      if (onIso(shift)) shift = minS.slice();
      if (onIso(shift)) iso = null;                         // и так задевает — аксонометрия в другое свободное место (второй проход)
    }
    if (un.frame) iso = null;                                 // каркас: аксонометрия — после колонки и расшифровки букв
    let leg = null;
    if (!iso) {
      if (pass === 1) continue;
      // каркас: колонка надписей мешает видам — переезжает в свободное место листа (снизу справа к верху), виды крупнее
      if (onBlock(shift) && un.frame && !un.blk) {
        const bw = tb[2] - tb[0], bh = tb[3] - tb[1], occB = mv(shift), hitB = (x, y) => occB.some(r => x < r[2] + 4 && x + bw > r[0] - 4 && y < r[3] + 4 && y + bh > r[1] - 4);
        let sp = null;
        for (let y = AH - EDGE_M - bh; y >= EDGE_M && !sp; y -= 4) for (let x = AW - EDGE_M - bw; x >= EDGE_M; x -= 4) if (!hitB(x, y)) { sp = [x, y]; break; }
        if (sp) { un.blkAuto = { x: sp[0], y: sp[1] }; tb = metalBlockRect(un, n); }
      }
      if (onBlock(shift)) continue;
      // каркас: расшифровка букв отверстий — отдельным широким блоком в свободном месте (в колонке она вытягивала её на 120 мм)
      if (un.frame && (un.legend || []).length) {
        const LW = LEG_W, LH = legendLines(un, LW).length * 7.4 + 4, occL = mv(shift).concat([tb]);
        const hitL = (x, y) => occL.some(r => x < r[2] + 4 && x + LW > r[0] - 4 && y < r[3] + 4 && y + LH > r[1] - 4);
        for (let y = AH - EDGE_M - LH; y >= EDGE_M && !leg; y -= 4) for (let x = AW - EDGE_M - LW; x >= EDGE_M; x -= 4) if (!hitL(x, y)) { leg = { x, y, w: LW, h: LH }; break; }
        if (!leg) continue;
      }
      iso = metalIsoSpot(mv(shift).concat([tb], leg ? [[leg.x, leg.y, leg.x + leg.w, leg.y + leg.h]] : []), AW, AH);
    }
    for (const w of views) { w.px += shift[0]; w.py += shift[1]; }
    const occS = occ.map(r => [r[0] + shift[0], r[1] + shift[1], r[2] + shift[0], r[3] + shift[1]]);
    // увеличенный вид платика — в свободном квадрате, не задевая виды, аксонометрию и надписи
    // место — по настоящей высоте увеличенного вида с подписями (квадрат 58 мм был ниже: «отв. ⌀5» налезала на колонку, 19.11)
    const det = !un.frame && (un.sheets || []).some(s => !isCap(s)) ? detSpot(occS.concat([tb], iso ? [[iso.x, iso.y, iso.x + iso.s, iso.y + iso.s]] : [], leg ? [[leg.x, leg.y, leg.x + leg.w, leg.y + leg.h]] : []), AW, AH, DET_S, detNeed(un)) : null;
    views.forEach((w, i) => { w.gw = G[i].w / n; w.gh = G[i].h / n; w.pad = G[i].pad; });   // рамка вида-блока на листе
    best = { n, views, iso, occ: occS, det, leg };
    if (un.frame || (iso && iso.s >= ISO_MIN)) break;      // каркас: первый влезший (самый крупный) масштаб
  }
  }
  // не влезло ни в одном масштабе — каркас из многих труб (трибуна 002_11, 19.11): режим «каркас» — размеры до осей труб,
  // отверстие на оси трубы размером не дублируется (место даёт ось), торцевые платики — надписью (Алексей 19.11)
  if (!best && !un.frame && !un.general && un.hasProf && !un.forceN) { un.frame = true; return metalLayout(un); }
  if (!best) { const n = scales[scales.length - 1]; best = { n, views: vs.map(v => ({ v, px: AW / 2, py: AH / 2 })), iso: null }; }
  if (best.n !== drawN) { drawFix = drawN = best.n; metalClear(un); for (const v of vs) { metalCam(un, v); metalDims(un); } }
  return best;
}
// ---------- «свой лист» (тема 60) ----------
// раскладка: главный вид (первый в un.vs) — слева вверху; слева / справа / сзади — в ряд с ним, сверху / снизу — под ним
// (проекционная связь, как у металла), остальные (аксонометрия) — в свободное место. Вокруг вида — поле под размеры рукой.
// Масштаб — самый крупный из ряда, при котором всё помещается; выбранный рукой не помещается — следующий мельче.
const FREE_PAD = { l: 18, t: 18, r: 18, b: 18 };
function freeLayout(un) {
  const vs = un.vs.slice(); un.multi = vs.length > 1; un.gabView = null;
  const AW = SHEET_W, AH = SHEET_H, scales = un.forceN ? [un.forceN].concat(SCALES.filter(s => s > un.forceN)) : SCALES;
  let best = null;
  for (const n of scales) {
    drawFix = drawN = n;
    const G = {}; for (const v of vs) G[v] = Object.assign(metalCam(un, v), { v, pad: FREE_PAD });
    const sz = g => ({ w: g.w / n, h: g.h / n });
    const rect = (g, px, py) => { const s = sz(g); return [px - s.w / 2 - g.pad.l, py - s.h / 2 - g.pad.t, px + s.w / 2 + g.pad.r, py + s.h / 2 + g.pad.b]; };
    const F = G[vs[0]], fs = sz(F), pos = { [F.v]: [EDGE_M + F.pad.l + fs.w / 2, EDGE_M + F.pad.t + fs.h / 2] }, occ = [rect(F, ...pos[F.v])];
    let rowX = occ[0][2], colY = occ[0][3], fits = true;
    for (const v of vs.slice(1).filter(q => viewLink(vs[0], q))) {
      const g = G[v], s = sz(g);
      if (viewLink(vs[0], v) === 'row') { pos[v] = [rowX + VGAP + g.pad.l + s.w / 2, pos[F.v][1]]; rowX = pos[v][0] + s.w / 2 + g.pad.r; }
      else { pos[v] = [pos[F.v][0], colY + VGAP + g.pad.t + s.h / 2]; colY = pos[v][1] + s.h / 2 + g.pad.b; }
      occ.push(rect(g, ...pos[v]));
    }
    for (const v of vs.slice(1).filter(q => !pos[q])) {
      const g = G[v], s = sz(g), spot = metalFreeRect(occ, AW, AH, s.w + g.pad.l + g.pad.r, s.h + g.pad.t + g.pad.b);
      if (!spot) { fits = false; break; }
      pos[v] = [spot[0] + g.pad.l + s.w / 2, spot[1] + g.pad.t + s.h / 2]; occ.push(rect(g, ...pos[v]));
    }
    if (!fits) continue;
    const U0 = [Math.min(...occ.map(r => r[0])), Math.min(...occ.map(r => r[1])), Math.max(...occ.map(r => r[2])), Math.max(...occ.map(r => r[3]))];
    if (U0[2] > AW - EDGE_M + 0.5 || U0[3] > AH - EDGE_M + 0.5) continue;      // не влезло — масштаб мельче
    const sh = [(AW - (U0[2] - U0[0])) / 2 - U0[0], (AH - (U0[3] - U0[1])) / 2 - U0[1]];   // всё вместе — посередине листа
    best = { n, iso: null, det: null, views: vs.map(v => ({ v, px: pos[v][0] + sh[0], py: pos[v][1] + sh[1], gw: G[v].w / n, gh: G[v].h / n, pad: G[v].pad })) };
    break;
  }
  if (!best) { const n = SCALES[SCALES.length - 1]; best = { n, iso: null, det: null, views: vs.map(v => ({ v, px: AW / 2, py: AH / 2 })) }; }
  drawFix = drawN = best.n;
  return best;
}
// новый лист: из выделенных деталей, нет выделения — из всего, что сейчас видно; главный вид — тот, что был на экране
function freeNew() {
  const pi = selSet.length ? selSet.slice() : parts.map((p, i) => i).filter(i => parts[i].g.visible);
  if (!pi.length) { toast(ML('f_none')); return null; }
  const cv0 = curView(), v0 = cv0 && cv0 !== 'iso' ? cv0 : 'front';
  if (metalCur !== null) metalOff();
  if (selSet.length) clearSel();
  root.updateMatrixWorld(true);
  const box = new THREE.Box3(); for (const i of pi) box.union(partBox(i, false));
  const un = { u: FREE_U0 - (++freeSeq), free: true, name: ML('f_name') + ' ' + freeSeq, pi, box, boxes: [], holes: [], vs: [v0], no: 0 };
  freeUnits.push(un); metalData(); metalShow(un.u);
  return un;
}
// добавить вид на лист: масштаб листа прежний, если новый вид помещается; виды, расставленные рукой, остаются на местах,
// новый встаёт в свободное место рядом
function freeAddView(un, v) {
  if (un.vs.includes(v)) { metalShow(un.u, v, true); return; }
  // виды двигали рукой — места ВСЕХ видов замораживаются (иначе новая раскладка сдвинула бы нетронутые), новый — в свободное место
  const n0 = drawN, was = un.vpos ? metalViews(un) : null, old = was && was.map(w => metalViewRect(w)), fix = {};
  if (was) for (const w of was) fix[w.v] = [w.px, w.py];
  un.vs.push(v); un.forceN = n0; un.lay = null;
  const lay = metalLayout(un);
  if (lay.n !== n0) { un.vpos = null; un.forceN = 0; un.lay = null; }       // в прежнем масштабе не поместилось — лист переложен заново
  else if (old) {
    const w = lay.views.find(x => x.v === v), p = w.pad || FREE_PAD;
    const spot = metalFreeRect(old, SHEET_W, SHEET_H, (w.gw || 40) + p.l + p.r, (w.gh || 40) + p.t + p.b);
    if (spot) { fix[v] = [spot[0] + p.l + (w.gw || 40) / 2, spot[1] + p.t + (w.gh || 40) / 2]; un.vpos = fix; }
    else { un.vpos = null; un.forceN = 0; un.lay = null; }                  // свободного места нет — лист переложен заново, масштаб по месту
  }
  metalShow(un.u, v);
}
function freeDel(un) {
  for (const dm of dims.filter(d => d.mk === un.u)) removeDim(dm);
  for (let i = secs.length - 1; i >= 0; i--) if (secs[i].mk === un.u) secs.splice(i, 1);
  for (let i = mnotes.length - 1; i >= 0; i--) if (mnotes[i].mk === un.u) mnotes.splice(i, 1);
  if (metalCur === un.u) metalOff();
  freeUnits.splice(freeUnits.indexOf(un), 1); metalData(); drawOverlay(); syncPanel();
}
// весь лист картинкой — в папку чертежей зоны, откуда их по порядку имён берёт отчёт Федосова (следующим номером)
async function freeReport(un) {
  if (!LOCAL) { toast('в этой странице нет папки заказа — перевыгрузите проект из Базиса'); return null; }
  const av = un.actV; let b64;
  try { b64 = await svgPng(metalSheetSvg(un), 15); } catch (e) { console.error(e); toast('лист не собрался: ' + e.message); metalShow(un.u, av); return null; }
  metalShow(un.u, av);
  await refreshList();
  const name = nextName(drawFiles.d, un.name, '.png');
  try { await srv('/draw/save', { dir: DIR_DRAW, name, b64 }); toast('лист сохранён: ' + name); }
  catch (e) { toast('не сохранилось: ' + e.message); return null; }
  refreshList();
  return name;
}
// ---------- свои листы помнятся (тема 60, шаг 3): <заказ>\5. Креслення\Свои листы\<изделие>.json через домашний сервер ----------
// Деталь листа хранится ключом «имя | место» — номер детали в выгрузке после перевыгрузки может смениться; не нашлась — подсказка.
// Размеры, сечения, выноски — точками модели, как есть (сдвинули деталь в Базисе — размер останется на старом месте).
const FREE_DIR = LOCAL ? LOCAL.order + '\\5. Креслення\\Свои листы' : '';
const freeFile = () => String(M.title || 'изделие').replace(/[\\/:*?"<>|]/g, '_') + '.json';
function partKey(i) {
  const o = M.objs[i]; if (!o) return 'i' + i;
  const t = o.t, p = t ? [t[3], t[7], t[11]] : (() => { const c = partBox(i, false).getCenter(V3()).sub(root.position); return [c.x, c.y, c.z]; })();
  return (o.n || '') + '|' + p.map(v => Math.round(v)).join(',');
}
let freeLoaded = false, freeSaved = '', freeSaveTm = null;
function freeState() {
  const ids = new Set(freeUnits.map(x => x.u)), A = v => v.toArray().map(x => Math.round(x * 1000) / 1000);
  ovCaptureAll();
  return JSON.stringify({ v: 1, title: M.title || '', seq: freeSeq, metal: OV.sheets, cur: OV.cur, variants: OV.vars.map((v, i) => ({ name: v.name, metal: i === OV.cur ? OV.sheets : (v.metal || {}) })),
    sheets: freeUnits.map(x => ({ u: x.u, name: x.name, vs: x.vs, vpos: x.vpos || null, forceN: x.forceN || 0, keys: x.pi.map(partKey), pi: x.pi })),
    dims: dims.filter(d => ids.has(d.mk)).map(d => ({ mk: d.mk, a: A(d.a), b: A(d.b), axis: d.axis, off: A(d.off), label: d.label, text: d.text, fx: d.fx, vdir: d.vdir ? A(d.vdir) : null, chain: d.chain, fs: d.fs, ang: d.ang ? { c: A(d.ang.c), p: A(d.ang.p) } : null })),
    secs: secs.filter(q => ids.has(q.mk)).map(q => ({ mk: q.mk, a: A(q.a), b: A(q.b), s: q.s, vdir: A(q.vdir), fs: q.fs, letter: q.letter, sN: q.sN, rot: q.rot, pos: q.pos.slice(), pi: q.pi })),
    notes: mnotes.filter(n => n.hand && ids.has(n.mk)).map(n => ({ mk: n.mk, vk: n.vk, p: A(n.p), pi: n.pi, q: n.q.slice(), txt: n.txt.slice(), sym: n.sym, posn: n.posn })) });
}
// после любой перемены на листе (перерисовка листа) — запись через секунду тишины, только если что-то поменялось
function freeSaveSoon() {
  if (!LOCAL || !freeLoaded) return;
  clearTimeout(freeSaveTm);
  freeSaveTm = setTimeout(async () => {
    const s = freeState(); if (s === freeSaved) return;
    try { await srv('/draw/state', { dir: FREE_DIR, name: freeFile(), data: s }); freeSaved = s; }
    catch (e) { console.warn('свои листы не записались:', e.message); }
  }, 1000);
}
// правки поднялись позже, чем открыли лист металла (чтение файла идёт через сервер) — лист строится заново уже с правками
function ovReopen() {
  if (!metal) return;
  tubeMergeApply();
  for (const g in metal.views) delete metal.views[g];        // имена и порядок листов из файла правок
  const all = metal.units.slice(); for (const g in metal.views) all.push(...(metal.views[g].gen || []));
  let again = false;
  for (const un of all) {
    const sk = sheetKey(un); if (!sk || un.ovInit) continue;
    if (!OV.sheets[sk] || !un.lay) { if (un.lay) un.ovInit = true; continue; }   // правок у листа нет — с этого места он их запоминает
    metalClear(un); un.lay = null; if (un.u === metalCur) again = true;
  }
  if (again) metalShow(metalCur);
}
async function freeLoad() {
  if (!LOCAL || freeLoaded) return;
  let txt = '';
  try { txt = (await srv('/draw/state', { dir: FREE_DIR, name: freeFile() })).data || ''; }
  catch (e) { console.warn('свои листы не прочитались:', e.message); return; }   // старый сервер / нет сервера — листы просто не помнятся
  freeLoaded = true; OV.loaded = true;
  if (!txt.trim()) { freeSaved = freeState(); ovReopen(); return; }
  let st; try { st = JSON.parse(txt); } catch (e) { console.warn('файл своих листов испорчен'); return; }
  OV.vars = Array.isArray(st.variants) && st.variants.length ? st.variants.map(v => ({ name: v.name || 'Вариант', metal: v.metal || {} })) : [{ name: 'Вариант 1', metal: st.metal || {} }];
  OV.cur = Math.min(OV.vars.length - 1, Math.max(0, st.cur || 0)); OV.sheets = OV.vars[OV.cur].metal || {};
  root.updateMatrixWorld(true);
  const byKey = new Map(); parts.forEach((p, i) => { const k = partKey(i); if (!byKey.has(k)) byKey.set(k, i); });
  const lost = [], um = new Map();                          // um — прежний номер листа → нынешний (лист успели сделать до чтения файла)
  freeSeq = Math.max(freeSeq, st.seq || 0);
  for (const s of st.sheets || []) {
    if (freeUnits.some(x => x.u === s.u)) { const nu = FREE_U0 - (++freeSeq); um.set(s.u, nu); s.u = nu; } else um.set(s.u, s.u);
    const pi = []; s.keys.forEach((k, j) => { const i = byKey.get(k); if (i !== undefined) pi.push(i); else if (M.objs[s.pi[j]] && (M.objs[s.pi[j]].n || '') === k.split('|')[0]) pi.push(s.pi[j]); });
    if (pi.length < s.keys.length) lost.push(s.name + ' — ' + (s.keys.length - pi.length));
    if (!pi.length) continue;
    const box = new THREE.Box3(); for (const i of pi) box.union(partBox(i, false));
    freeUnits.push({ u: s.u, free: true, name: s.name, pi, box, boxes: [], holes: [], vs: s.vs.slice(), vpos: s.vpos, forceN: s.forceN || 0, no: 0 });
  }
  const V = a => new THREE.Vector3().fromArray(a), ok = new Set(freeUnits.map(x => x.u));
  for (const q of [].concat(st.dims || [], st.secs || [], st.notes || [])) q.mk = um.has(q.mk) ? um.get(q.mk) : null;
  for (const q of st.dims || []) {
    if (!ok.has(q.mk)) continue;
    if (q.chain) chainSeq = Math.max(chainSeq, q.chain);   // цепочки после подъёма не сливаются с новыми
    const dm = addDim(V(q.a), V(q.b), { label: q.label, text: q.text, fs: q.fs, mk: q.mk });
    dm.axis = q.axis; dm.off = V(q.off); dm.vdir = q.vdir ? V(q.vdir) : null; dm.chain = q.chain; if (q.fx) dm.fx = q.fx; if (q.ang) dm.ang = { c: V(q.ang.c), p: V(q.ang.p) };
    buildDim(dm); if (dm.g) dm.g.visible = false;
  }
  for (const q of st.secs || []) if (ok.has(q.mk)) secs.push({ a: V(q.a), b: V(q.b), s: q.s, vdir: V(q.vdir), fs: q.fs, letter: q.letter, sN: q.sN, rot: q.rot, pos: q.pos.slice(), pi: q.pi, mk: q.mk });
  for (const n of st.notes || []) if (ok.has(n.mk)) mnotes.push({ mk: n.mk, vk: n.vk, p: V(n.p), pi: n.pi, q: n.q.slice(), txt: n.txt.slice(), hand: true, sym: n.sym, posn: n.posn });
  ovReopen();
  freeSaved = freeState();
  if (freeUnits.length) toast(ML('f_loaded') + ': ' + freeUnits.length + (lost.length ? '. ' + ML('f_lost') + ': ' + lost.join(', ') : ''));
  syncPanel(); drawOverlay();
}
function freeMenu(b) {
  const el = $('dfly'), cur = freeNow(), nm = v => v === 'iso' ? L('n_iso') : ML('m_view') + ' ' + ML('v_' + v);
  flyFor = b;
  el.innerHTML = `<button data-fu="new"><span>${esc(selSet.length ? ML('f_newsel') + ' (' + selSet.length + ')' : ML('f_newvis'))}</span></button>` +
    freeUnits.map(x => `<button data-fu="${x.u}" class="${metalCur === x.u ? 'on' : ''}"><span>${esc(x.name)}</span></button>`).join('') +
    (cur ? ['front', 'back', 'left', 'right', 'top', 'bottom', 'iso'].map(v => `<button data-fv="${v}" class="${cur.vs.includes(v) ? 'on' : ''}"><span>${esc((cur.vs.includes(v) ? '− ' : '+ ') + nm(v))}</span></button>`).join('') +
      `<button data-fu="rep"><span>${esc(ML('f_rep'))}</span></button><button data-fu="del"><span>${esc(ML('f_del'))}</span></button>` : '') +
    (metalCur !== null ? `<button data-fu="off"><span>${esc(ML('m_off'))}</span></button>` : '');
  el.querySelectorAll('[data-fv]').forEach(q => { q.onclick = e => {
    e.stopPropagation(); closeFly();
    const v = q.dataset.fv; if (cur.vs.includes(v)) metalDelView(cur, v); else freeAddView(cur, v);
  }; });
  el.querySelectorAll('[data-fu]').forEach(q => { q.onclick = e => {
    e.stopPropagation(); closeFly();
    const v = q.dataset.fu;
    if (v === 'new') freeNew(); else if (v === 'off') metalOff(); else if (v === 'rep') freeReport(cur); else if (v === 'del') freeDel(cur); else metalShow(+v);
    syncPanel();
  }; });
  el.classList.add('show');
  const r = b.getBoundingClientRect();
  el.style.left = Math.max(6, Math.min(innerWidth - el.offsetWidth - 6, r.left)) + 'px'; el.style.top = (r.bottom + 4) + 'px';
}
// для самопроверки в невидимом браузере
window.__free = { make: () => { const un = freeNew(); return un ? un.u : null; }, add: v => freeAddView(freeNow(), v), del: v => metalDelView(freeNow(), v),
  list: () => freeUnits.map(x => [x.u, x.name, x.vs.join(' '), x.pi.length]), rep: () => freeReport(freeNow()), kill: () => freeDel(freeNow()),
  png: async pxmm => { const un = freeNow(), av = un.actV, b = await svgPng(metalSheetSvg(un), pxmm || 15); metalShow(un.u, av); return b; } };   // та же картинка, что уходит в отчёт
// свободный прямоугольник w×h на листе (сетка 4 мм, от левого верха — рядом с видами), не задевая занятое; нет — null
function metalFreeRect(occ, AW, AH, w, h) {
  const hit = (x, y) => occ.some(r => x < r[2] + 4 && x + w > r[0] - 4 && y < r[3] + 4 && y + h > r[1] - 4);
  for (let y = EDGE_M; y + h <= AH - EDGE_M; y += 4) for (let x = EDGE_M; x + w <= AW - EDGE_M; x += 4) if (!hit(x, y)) return [x, y];
  return null;
}
// высота увеличенных видов платиков с подписями (как их рисует metalDetailSvg: заголовок 16, вид, 14, строки отверстий по 6, 6)
function detNeed(un) {
  const g = new Map(); for (const sh of (un.sheets || []).filter(x => !isCap(x))) if (!g.has(sh.name + '|' + sh.size)) g.set(sh.name + '|' + sh.size, sh);
  let h = 0;
  for (const sh of g.values()) {
    const sz = sh.box.getSize(V3()), [A1, A2] = ['x', 'y', 'z'].filter(a => a !== sh.thin), sc = Math.max(sz[A1], sz[A2]) <= 50 ? 1 : 2, po = M.objs[sh.i] || {};
    h += 16 + sz[A2] / sc + 14 + 6 * Math.max(1, (po.hc || []).length ? 1 : 0) + 6;
  }
  return Math.max(DET_S, h);
}
// свободный прямоугольник w×h (от правого нижнего угла); нет — квадрат как раньше
function detSpot(occ, AW, AH, w, h) {
  const hit = (x, y) => occ.some(r => x < r[2] + 4 && x + w > r[0] - 4 && y < r[3] + 4 && y + h > r[1] - 4);
  for (let y = AH - EDGE_M - h; y >= EDGE_M; y -= 4) for (let x = AW - EDGE_M - w; x >= EDGE_M; x -= 4) if (!hit(x, y)) return { x, y, s: w };
  return metalIsoSpot(occ, AW, AH, w);
}
// самый большой квадрат в свободном месте рабочего поля (поиск сеткой 4 мм, от правого нижнего угла)
function metalIsoSpot(occ, AW, AH, sMax) {
  const hit = (x, y, s) => occ.some(r => x < r[2] + 4 && x + s > r[0] - 4 && y < r[3] + 4 && y + s > r[1] - 4);
  for (let s = sMax || ISO_MAX; s >= 40; s -= 5)
    for (let y = AH - EDGE_M - s; y >= EDGE_M; y -= 4)
      for (let x = AW - EDGE_M - s; x >= EDGE_M; x -= 4) if (!hit(x, y, s)) return { x, y, s };
  return null;
}
// лист на полуфабрикат: только он, виды, размеры. На экране все виды сразу (Алексей 29.10): один «живой» — на нём ставятся
// размеры, остальные — картинкой того же рисунка, что в PDF; щелчок по картинке делает живым её. vi — имя вида или номер;
// keep — лист остаётся на месте экрана в том же приближении; noStat — без картинок (сборка PDF / отчёта)
function metalShow(u, vi, keep, noStat) {
  const md = metalData(), un = md.all.find(x => x.u === u); if (!un) return;
  if (metalCur === null) metalPrevFix = drawFix;
  if (metalCur !== u) metalSelV = null;
  let o = null;
  if (keep && metalCur === u && sheetC) {                    // где лист на экране — запомнить в мм листа (картинки двигают камеру)
    cam.updateMatrixWorld();
    const r = V3().setFromMatrixColumn(cam.matrixWorld, 0), up = V3().setFromMatrixColumn(cam.matrixWorld, 1), d = view.target.clone().sub(sheetC);
    o = [d.dot(r) / drawN, d.dot(up) / drawN, view.dist / drawN];
  }
  metalCur = u; selDim = null; endTool();
  metalRot(un.general ? null : un.rot);                     // лист полуфабриката — модель в осях его рамки
  for (const k in nodes) nodes[k].hidden = false;
  const keepI = new Set(un.pi); parts.forEach((p, i) => { p.hidden = !keepI.has(i); }); applyVis(); renderTree();
  const lay = un.lay || (un.lay = metalLayout(un));          // раскладка строит и размеры — один раз на лист
  drawFix = drawN = lay.n;
  const vw = metalViews(un), w = (typeof vi === 'string' && vw.find(x => x.v === vi)) || vw[typeof vi === 'number' ? vi : 0] || vw[0];
  un.curVi = vw.indexOf(w); un.actV = w.v;
  if (noStat) un.stat = null; else metalStatics(un, w.v);
  metalPlace(metalCam(un, w.v), w.px, w.py);
  const sel = $('dScale'); if (sel) sel.value = String(un.forceN || 0);   // лента: выбранный масштаб или «автоматически»
  if (o) {
    cam.updateMatrixWorld();
    const r = V3().setFromMatrixColumn(cam.matrixWorld, 0), up = V3().setFromMatrixColumn(cam.matrixWorld, 1);
    view.target.copy(sheetC).addScaledVector(r, o[0] * drawN).addScaledVector(up, o[1] * drawN); view.dist = o[2] * drawN; place();
  } else fitView();
  frameName = unitTitle(un); const nm = $('dName'); if (nm) nm.value = frameName;
  syncPanel(); drawInfo(); need();
}
// виды листа с поправками рукой: перетянутые (un.vpos — середина вида, мм листа); удалённые в раскладку не попадают
function metalViews(un) {
  const lay = un.lay || (un.lay = metalLayout(un));
  const hid = un.vhide || [];                                // удалённые рукой виды: раскладка их помнит (место и размеры остальных не меняются), на листе и в выдаче их нет
  return lay.views.filter(w => !hid.includes(w.v)).map(w => { const p = un.vpos && un.vpos[w.v]; return p ? Object.assign({}, w, { px: p[0], py: p[1] }) : w; });
}
// рамка вида-блока на листе: сам вид и ряды его размеров (мм листа)
function metalViewRect(w) {
  const gw = w.gw || 40, gh = w.gh || 40, p = w.pad || { l: 3, t: 3, r: 3, b: 3 };
  return [w.px - gw / 2 - p.l, w.py - gh / 2 - p.t, w.px + gw / 2 + p.r, w.py + gh / 2 + p.b];
}
// картинки неживых видов: рёбра и размеры своей камерой, в мм листа; при перетаскивании картинка просто сдвигается
function metalStatics(un, act) {
  un.stat = []; metalNoBlock = true;
  for (const w of metalViews(un)) {
    if (w.v === act) continue;
    metalPlace(metalCam(un, w.v), w.px, w.py);
    const s = buildSVG();
    un.stat.push({ v: w.v, px: w.px, py: w.py, svg: s.slice(s.indexOf('>', s.indexOf('<svg')) + 1, s.lastIndexOf('</svg>')).replace(/<g id="masshtab">[\s\S]*?<\/g>/, '') });
  }
  metalNoBlock = false;
}
// сдвинуть вид на листе; живой — вместе с ним сдвигается лист в сцене, а камера за листом (лист на экране стоит)
function metalMoveView(un, v, px, py) {
  const cur = metalViews(un).find(w => w.v === v); if (!cur) return;
  // сам вид не уходит за край листа (Алексей 11.11: «нижний вид уходит за пределы поля»)
  const hw = (cur.gw || 0) / 2, hh = (cur.gh || 0) / 2, M2 = 2;
  if (hw * 2 < SHEET_W - 2 * M2) px = Math.max(M2 + hw, Math.min(SHEET_W - M2 - hw, px));
  if (hh * 2 < SHEET_H - 2 * M2) py = Math.max(M2 + hh, Math.min(SHEET_H - M2 - hh, py));
  const dx = px - cur.px, dy = py - cur.py; if (!dx && !dy) return;
  (un.vpos || (un.vpos = {}))[v] = [px, py];
  if (v !== un.actV || !sheetC) return;
  cam.updateMatrixWorld();
  const d = V3().setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(-dx * drawN).addScaledVector(V3().setFromMatrixColumn(cam.matrixWorld, 1), dy * drawN);
  sheetC.add(d); view.target.add(d); place(); need();
}
// проекционная связь (Алексей 29.10): вид слева / справа / сзади, стоящий в ряд с главным, ходит только вбок, вид сверху /
// снизу под ним — только вверх-вниз; главный тянет связанные за собой. Несвязанный ходит свободно, у линии главного — прилипает
// Главный вид: у металла — спереди, у своего листа — первый поставленный (тема 60). Связь с главным: виды сбоку от него
// (спереди / сзади / слева / справа) — в ряд, сверху / снизу — в столбец под видом спереди или сзади; аксонометрия — свободная.
const V_SIDE = ['front', 'back', 'left', 'right'], V_TB = ['top', 'bottom'];
const mainView = un => un.free ? un.vs[0] : 'front';
function viewLink(m, v) {
  if (m === v || v === 'iso' || m === 'iso') return null;
  if (V_SIDE.includes(m)) return V_SIDE.includes(v) ? 'row' : V_TB.includes(v) && (m === 'front' || m === 'back') ? 'col' : null;
  return v === 'front' || v === 'back' ? 'col' : null;
}
// блок связанных видов (проекционная группа): главный вид и те, что стоят с ним в ряд / в столбец. Двигается и масштабируется
// целиком; отдельный вид блока — только вдоль своей оси (metalDragView). Вид, утащенный со своей линии, из блока выпадает.
function metalGroup(un, vw) {
  const m = mainView(un), F = vw.find(w => w.v === m); if (!F) return [];
  return vw.filter(w => { const l = viewLink(m, w.v); return w === F || (l === 'row' && Math.abs(w.py - F.py) < 0.5) || (l === 'col' && Math.abs(w.px - F.px) < 0.5); });
}
// рамка вида-блока с учётом его выносок: выноску оттащили за край — рамка блока растёт вместе с ней (Алексей 23.11:
// «выноска сместилась за поле блока — поле пусть перестраивается»). Подложка прозрачная, рамка — только чтобы видеть блок.
function metalViewRectN(un, w) {
  const r = metalViewRect(w), ax = un && un.vax && un.vax[w.v]; if (!ax) return r;
  const N = drawN || 1;
  for (const n of mnotes) {
    if (n.mk !== un.u || n.vk !== ax.vk || !n.p) continue;
    const Q = noteQ(n), x = w.px + (n.p[ax.R] - ax.mid[ax.R]) * ax.rtS / N + Q[0], y = w.py - (n.p[ax.U] - ax.mid[ax.U]) * ax.upS / N + Q[1];
    const wT = Math.max(...n.txt.map(s => String(s).length)) * 2.5 + 2, right = n.q ? Q[0] >= 0 : n.dx > 0;
    r[0] = Math.min(r[0], (right ? x : x - wT) - 2); r[2] = Math.max(r[2], (right ? x + wT : x) + 2);
    r[1] = Math.min(r[1], y - 7); r[3] = Math.max(r[3], y + (n.txt.length - 1) * 6.6 + 2.5);
  }
  return r;
}
function metalGroupRect(G, un) {
  const r = [1e9, 1e9, -1e9, -1e9];
  for (const w of G) { const b = un ? metalViewRectN(un, w) : metalViewRect(w); r[0] = Math.min(r[0], b[0]); r[1] = Math.min(r[1], b[1]); r[2] = Math.max(r[2], b[2]); r[3] = Math.max(r[3], b[3]); }
  return [r[0] - 3, r[1] - 3, r[2] + 3, r[3] + 3];
}
function metalDragGroup(un, vs, P, dx, dy) {
  const vw = metalViews(un), lo = [-1e9, -1e9], hi = [1e9, 1e9], M2 = 2;   // блок не уходит за лист: сдвиг — по самому стеснённому виду
  for (const v of vs) {
    const w = vw.find(q => q.v === v); if (!w) continue; const hw = (w.gw || 0) / 2, hh = (w.gh || 0) / 2;
    lo[0] = Math.max(lo[0], M2 + hw - P[v][0]); hi[0] = Math.min(hi[0], SHEET_W - M2 - hw - P[v][0]);
    lo[1] = Math.max(lo[1], M2 + hh - P[v][1]); hi[1] = Math.min(hi[1], SHEET_H - M2 - hh - P[v][1]);
  }
  if (lo[0] <= hi[0]) dx = Math.max(lo[0], Math.min(hi[0], dx)); if (lo[1] <= hi[1]) dy = Math.max(lo[1], Math.min(hi[1], dy));
  for (const v of vs) metalMoveView(un, v, P[v][0] + dx, P[v][1] + dy);
}
function metalDragView(un, v, P, dx, dy) {
  const m = mainView(un), F = P[m], lk = F ? viewLink(m, v) : null;
  let x = P[v][0] + dx, y = P[v][1] + dy;
  if (lk === 'row') { if (Math.abs(P[v][1] - F[1]) < 0.5 || Math.abs(y - F[1]) < 4) y = F[1]; }
  else if (lk === 'col') { if (Math.abs(P[v][0] - F[0]) < 0.5 || Math.abs(x - F[0]) < 4) x = F[0]; }
  metalMoveView(un, v, x, y);
  if (v === m) {                                            // главный тянет связанных — на столько, на сколько сдвинулся сам (у края листа меньше)
    const np = (un.vpos && un.vpos[v]) || [x, y], ddx = np[0] - P[v][0], ddy = np[1] - P[v][1];
    for (const q in P) {
      const l = viewLink(m, q);
      if (l === 'row' && Math.abs(P[q][1] - F[1]) < 0.5) metalMoveView(un, q, P[q][0], P[q][1] + ddy);
      else if (l === 'col' && Math.abs(P[q][0] - F[0]) < 0.5) metalMoveView(un, q, P[q][0] + ddx, P[q][1]);
    }
  }
}
// масштаб листа: все виды разом; главный стоит, остальные — с тем же зазором до главного (связь видов не рвётся)
function metalApplyScale(un, n) {
  const old = metalViews(un), F0 = old.find(w => w.v === mainView(un)) || old[0], a0 = metalViewRect(F0), kk = drawN / n, gap = {};
  for (const w of old) { const b = metalViewRect(w); gap[w.v] = { r: b[0] - a0[2], l: a0[0] - b[2], d: b[1] - a0[3], u: a0[1] - b[3], dx: w.px - F0.px, dy: w.py - F0.py }; }
  const moved = !!un.vpos;
  if (!un.free && !un.isoOv) { const g = metalIsoGeo(un); un.isoOv = { x: g.x, y: g.y, s: g.s }; }   // масштаб блока видов аксонометрию не двигает (Алексей 23.11: чужое место не трогать)
  un.forceN = n; un.lay = null; un.vpos = null;
  if (moved) {                                              // виды двигали рукой — их места сохраняются в новом масштабе
    const nw = metalViews(un), F = nw.find(w => w.v === F0.v) || nw[0], pos = { [F.v]: [F0.px, F0.py] };
    const a = metalViewRect(Object.assign({}, F, { px: F0.px, py: F0.py }));
    for (const w of nw) {
      const g = gap[w.v]; if (w === F || !g) continue;
      const p = w.pad || { l: 3, t: 3, r: 3, b: 3 }, gw = w.gw || 40, gh = w.gh || 40;
      const x = g.r >= 0 ? a[2] + g.r + p.l + gw / 2 : g.l >= 0 ? a[0] - g.l - p.r - gw / 2 : F0.px + g.dx * kk;
      const y = g.d >= 0 ? a[3] + g.d + p.t + gh / 2 : g.u >= 0 ? a[1] - g.u - p.b - gh / 2 : F0.py + g.dy * kk;
      pos[w.v] = [x, y];
    }
    un.vpos = pos;
  }
  metalShow(un.u, un.actV);
}
// удалить вид с листа (правая кнопка по рамке или Delete): остальные стоят где стояли, масштаб тот же
function metalDelView(un, v) {
  const vw = metalViews(un); if (vw.length < 2) { toast(ML('m_last')); return; }
  pushUndo();
  if (!un.free) {
    // удалить = скрыть (Алексей 23.11: «остальные не должны прыгать, место под блоком просто остаётся пустым»): лист не
    // перекладывается, размеры и места остальных видов, колонки и аксонометрии — как были; вернуть — меню «Металл» → «+ вид»
    (un.vhide || (un.vhide = [])).push(v); metalSelV = null;
    if (v === un.actV) metalShow(un.u, metalViews(un)[0].v, true); else drawOverlay();
    return;
  }
  const pos = {}; for (const w of vw) if (w.v !== v) pos[w.v] = [w.px, w.py];
  const ex = un.extra || [];
  if (un.free) un.vs = un.vs.filter(x => x !== v);
  else if (ex.includes(v)) ex.splice(ex.indexOf(v), 1); else un.vdel = (un.vdel || []).concat(v);
  un.forceN = drawN; un.vpos = pos; un.lay = null; metalSelV = null;
  metalShow(un.u, v === un.actV ? Object.keys(pos)[0] : un.actV, true);
}
// на экране: картинки неживых видов и рамки всех видов (тянуть, за правый нижний угол — масштаб всего листа)
let metalSelV = null, metalScaleDr = null;
// маркеры масштаба — на всех четырёх углах блока (Алексей 23.11); cr — какой угол: tl / tr / bl / br
function grips4(attr, x0, y0, x1, y1, sz) {
  const h = (sz || 10) / 2, q = v => String(Math.round(v * 100) / 100);
  return [['tl', x0, y0], ['tr', x1, y0], ['bl', x0, y1], ['br', x1, y1]].map(([c, x, y]) => `<rect class="grip bg${c === 'tr' || c === 'bl' ? ' ne' : ''}" ${attr} data-cr="${c}" x="${q(x - h)}" y="${q(y - h)}" width="${sz || 10}" height="${sz || 10}"/>`).join('');
}
function metalViewsSvg(un, S) {
  if (un.svgSheet) return '';
  const k = S.w / SHEET_W, f = v => String(Math.round(v * 100) / 100), vw = metalViews(un);
  let s = '';
  for (const st of un.stat || []) {
    const w = vw.find(x => x.v === st.v); if (!w) continue;
    s += `<g transform="translate(${f(S.x0 + (w.px - st.px) * k)} ${f(S.y0 + (w.py - st.py) * k)}) scale(${f(k)})">${st.svg}</g>`;
  }
  const box = (r, cls, extra) => `<rect class="${cls}" ${extra || ''} x="${f(S.x0 + r[0] * k)}" y="${f(S.y0 + r[1] * k)}" width="${f((r[2] - r[0]) * k)}" height="${f((r[3] - r[1]) * k)}"/>`;
  if (metalScaleDr) {                                       // тянут угол: будущие рамки видов и масштаб
    const D = metalScaleDr, F = vw.find(w => w.v === mainView(un)) || vw[0];
    // рамки видов идут за мышью плавно (Алексей 23.11: «почему рывками?»); бледные — где блок встанет при отпускании
    // (масштаб только из ряда, чтобы на листе стояло честное «М 1:N»); пересчёт размеров — один раз, при отпускании
    for (const [ff, cls] of [[D.f, 'vpre2'], [D.fc || D.f, 'vpre']]) for (const w of vw) {
      const r = metalViewRect(w), c = [F.px + (w.px - F.px) * ff, F.py + (w.py - F.py) * ff], hw = (r[2] - r[0]) * ff / 2, hh = (r[3] - r[1]) * ff / 2;
      s += box([c[0] - hw, c[1] - hh, c[0] + hw, c[1] + hh], cls);
    }
    s += `<text class="vtip" x="${f(D.x + 12)}" y="${f(D.y + 24)}">М 1:${fmtN(D.n)}</text>`;
    return s;
  }
  // линии связи с главным видом (тема 60): связанный вид стоит в ряд / в столбец — между серединами тонкий пунктир
  const m = mainView(un), F = vw.find(w => w.v === m);
  if (F) for (const w of vw) {
    const l = viewLink(m, w.v);
    if ((l === 'row' && Math.abs(w.py - F.py) < 0.5) || (l === 'col' && Math.abs(w.px - F.px) < 0.5))
      s += `<path class="vlink" d="M${f(S.x0 + F.px * k)} ${f(S.y0 + F.py * k)}L${f(S.x0 + w.px * k)} ${f(S.y0 + w.py * k)}"/>`;
  }
  const GV = metalGroup(un, vw).length > 1 ? metalGroup(un, vw) : [];
  if (GV.length) {                                          // рамка блока видов: тянуть за неё или за ярлык, уголок — масштаб блока
    const gr = metalGroupRect(GV, un), on = metalSelV === '#grp', x0 = S.x0 + gr[0] * k, y0 = S.y0 + gr[1] * k;
    s += box(gr, 'vgf' + (on ? ' on' : '')) + box(gr, 'vgb', 'data-vg="1"') +
      `<g class="vgt${on ? ' on' : ''}" transform="translate(${f(x0)} ${f(y0)})"><rect data-vg="1" x="0" y="-17" width="128" height="17" rx="3"/><text data-vg="1" x="7" y="-5">${esc((dLang === 'uk' ? 'блок видів' : 'блок видов') + ' · М 1:' + fmtN(drawN))}</text></g>` +
      grips4('data-vgs="1"', S.x0 + gr[0] * k, S.y0 + gr[1] * k, S.x0 + gr[2] * k, S.y0 + gr[3] * k, 12);
  }
  for (const w of vw) {
    // живой вид при выбранном инструменте ловится только краем (внутри ставятся размеры); без инструмента — всей площадью,
    // как остальные: потянул — вид поехал (Алексей 11.11)
    const r = metalViewRectN(un, w), act = w.v === un.actV, on = metalSelV === w.v;
    s += box(r, 'vfr' + (on ? ' on' : '')) + box(r, act && drawTool ? 'vb' : 'vh', `data-vw="${w.v}"`) +
      (GV.includes(w) ? '' : grips4(`data-vws="${w.v}"`, S.x0 + r[0] * k, S.y0 + r[1] * k, S.x0 + r[2] * k, S.y0 + r[3] * k));
    if (vw.length > 1) s += `<g class="vx" data-vx="${w.v}" transform="translate(${f(S.x0 + r[2] * k - 2)} ${f(S.y0 + r[1] * k + 2)})"><title>${esc(L('v_x'))}</title>` +
      '<rect x="-16" y="0" width="16" height="16" rx="3"/><path d="M-12 4L-4 12M-4 4L-12 12"/></g>';   // крестик — убрать вид
  }
  return s;
}
// лист для PDF: все виды полуфабриката на одном листе — рёбра каждого вида считаются своей камерой, колонка — один раз
function metalSheetSvg(un) {
  metalShow(un.u, 0, false, true);
  const vw = metalViews(un), inner = [];
  vw.forEach((w, i) => {
    metalPlace(metalCam(un, w.v), w.px, w.py);
    metalNoBlock = i < vw.length - 1;
    const s = buildSVG(); inner.push(s.slice(s.indexOf('>', s.indexOf('<svg')) + 1, s.lastIndexOf('</svg>')).replace(/<g id="masshtab">[\s\S]*?<\/g>/, ''));
  });
  metalNoBlock = false;
  metalShow(un.u, 0, false, true);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET_W}mm" height="${SHEET_H}mm" viewBox="0 0 ${SHEET_W} ${SHEET_H}">` + inner.join('') + '</svg>';
}
// после сборки PDF / отчёта — вернуть на экран лист, который был открыт (с картинками видов)
function metalBackTo(cur, av) { const md = metalData(); if (cur !== null && md.all.some(x => x.u === cur)) metalShow(cur, av); else if (md.all.length) metalShow(md.all[md.all.length - 1].u); }
let metalNoBlock = false;
function metalOff() {
  if (metalCur === null) return;
  metalSelV = null;
  metalCur = null; texCur = null; joinCur = null; drawFix = metalPrevFix; selDim = null;
  metalRot(null);
  for (const p of parts) p.hidden = false; for (const k in nodes) nodes[k].hidden = false;
  applyVis(); renderTree(); setView('front');
}
function metalDims(un) {
  ovCapture(un); metalDims0(un);
  if (un.nhid && un.nhid.length) for (let i = mnotes.length - 1; i >= 0; i--) { const n = mnotes[i]; if (n.mk === un.u && !n.hand && un.nhid.includes(n.vk + '|' + n.txt.join('\n'))) mnotes.splice(i, 1); }   // скрытые рукой авто-выноски
  ovApply(un);
}
function metalDims0(un) {
  const vk = viewKey();                                     // размеры, выноски и отверстия — свои у каждого вида
  for (const dm of dims.filter(d => d.mk === un.u && d.auto && dimHere(d, true))) removeDim(dm);
  for (let i = mnotes.length - 1; i >= 0; i--) if (mnotes[i].mk === un.u && mnotes[i].vk === vk && !mnotes[i].hand) mnotes.splice(i, 1);
  if (un.svgSheet) { un.padNow = { l: 0, t: 0, r: 0, b: 0 }; un.lastRows = 0; un.marks = {}; drawOverlay(); return; }   // лист труб — без размеров камерой
  const { R, U } = viewAxes(), b = un.mbox || un.box, k = drawN, ROW = 9 * k, FIRST = 11 * k;
  const mid = b.getCenter(V3());
  // только отверстия, проходящие через металл (дюбель в стене за полкой — не отверстие полки; контрольная кухня 030_2)
  const HSraw = un.general ? [] : un.holes.map(h => Object.assign({ h }, holeAt(un, h))).filter(q => q.p0.distanceTo(q.p1) > 0.5 && un.boxes.some(bb => bb.clone().expandByScalar(0.5).containsPoint(q.c)));
  // винт / болт в заклёпочную гайку: в металле сверлят одно отверстие — под гайку (её ⌀ в подписи гайки); отверстие винта
  // в той же стенке отдельной строкой не идёт (трибуна 19.11: «8 шт. Гайка М6» + «8 отв. ⌀7 под винт» — какое сверлить?)
  const nutsQ = HSraw.filter(q => /гайк/i.test(q.h.name));
  const underNut = q => !/гайк/i.test(q.h.name) && nutsQ.some(n => Math.abs(Math.abs(n.ax.dot(q.ax)) - 1) < 0.01 &&
    n.c.clone().sub(q.c).cross(n.ax).length() < 1 && [q.p0, q.p1].every(p => Math.abs(p.clone().sub(n.c).dot(n.ax)) <= 5));
  const HSall = HSraw.filter(q => !underNut(q));
  // отверстие меряется и подписывается на виде, где оно кружком (ось на нас); есть такой вид на листе — на остальных только
  // его линии (принцип 2: элемент — на виде, где его видно)
  const VD = { front: 'z', back: 'z', left: 'x', right: 'x', top: 'y', bottom: 'y' }, Dax = ['x', 'y', 'z'].find(q => q !== R && q !== U);
  const HS = HSall.filter(q => { const a = axName(q.ax).replace('-', ''); return a === Dax || !(un.vs || []).some(v => VD[v] === a); });
  // приварные (патрубки) — в те же ряды, оранжевым: положение их оси, без размера вдоль самой оси (Алексей 27.10)
  const WS = un.general ? [] : (un.welds || []).map(w => ({ c: w.c, ax: w.ax, weld: w }));
  // по сторонам листа: вдоль листа (R) — сверху / снизу, поперёк (U) — слева / справа; база — левый и нижний край
  // экран: вверх по листу = +U или −U (вид сверху: вверх — к задней стороне, −Z)
  const upS = Math.sign(V3().setFromMatrixColumn(cam.matrixWorld, 1)[U]) || 1, rtS = Math.sign(V3().setFromMatrixColumn(cam.matrixWorld, 0)[R]) || 1;
  const onTop = q => (q.c[U] - mid[U]) * upS > 0, onRight = q => (q.c[R] - mid[R]) * rtS > 0;
  // --- принципы Алексея 27.10 (правила_металл.md): каждый размер — между двумя реальными гранями и с ответом «зачем»;
  // элемент меряется на виде, где он виден; жёсткое (отверстия под винты, трубы, высоты) — точные цифры от базы, нежёсткое
  // (платики, гайки под опоры) — от краёв к центру с обеих сторон и «=» между равными; высоты — до верха; общий вид —
  // только габариты, высоты полок и выступы; справочный размер от второго края — со звёздочкой.
  const D = ['x', 'y', 'z'].find(q => q !== R && q !== U);  // ось взгляда
  const side = { top: [], bot: [], lef: [], rig: [] };      // записи размеров: {v, f, col, text, soft, star} по сторонам вида
  const seen = new Set();
  const multi = !!un.multi, given = un.given || (un.given = new Set());
  if (un.curV) (un.vax || (un.vax = {}))[un.curV] = { R, U, rtS, upS, mid: mid.clone(), vk };   // оси этого вида на листе — для рамки блока (metalViewRectN)
  const rowsN = { t: 0, b: 0, l: 0, r: 0 };                // сколько рядов размеров по сторонам — для раскладки листа
  const baseR = rtS > 0 ? b.min[R] : b.max[R], baseU = upS > 0 ? b.min[U] : b.max[U];
  const farR = rtS > 0 ? b.max[R] : b.min[R], farU = upS > 0 ? b.max[U] : b.min[U];
  const mains = un.mains && un.mains.length ? un.mains : [b];
  // деталь отверстия: самая маленькая из содержащих его (платик на трубе лежит внутри рамки трубы — его, не трубу); нет — ближняя
  const vol = x => { const s = x.getSize(V3()); return s.x * s.y * s.z; };
  const hostOf = q => { const inn = mains.filter(x => x.clone().expandByScalar(0.5).containsPoint(q.c)); return inn.length ? inn.reduce((p, x) => vol(x) < vol(p) ? x : p) : mains.reduce((best, x) => x.distanceToPoint(q.c) < best.distanceToPoint(q.c) ? x : best, mains[0]); };
  const longAx = x => { const s = x.getSize(V3()); return ['x', 'y', 'z'].reduce((p, q) => s[q] > s[p] ? q : p, 'x'); };
  // отверстие по оси трубы (смещение ≤ 1 мм) размером поперёк не подписывается — металлист сверлит по центру
  const centered = (q, a) => { const h = hostOf(q); return longAx(h) !== a && Math.abs(q.c[a] - (h.min[a] + h.max[a]) / 2) <= 1; };
  const CB = '#1f5fbf', CW = '#d9822b', CT = '#000000';     // крепёж синий, приварное оранжевое, трубы чёрные
  // запись размера вдоль листа (ось R) на стороне top/bot и поперёк (ось U) на стороне lef/rig; один раз на лист
  // ключ размера — по паре координат без порядка: тот же отрезок на зеркальном виде (сверху / снизу) — тот же размер
  const kk = (a, v, f) => { const p = Math.round(v), q = Math.round(f); return a + Math.min(p, q) + '|' + Math.max(p, q); };
  const rowR = (top, v, f, col, o) => { const key = kk('R', v, f) + (multi ? '' : top ? 't' : 'b'); if (seen.has(key) || (multi && given.has(key))) return; seen.add(key); (top ? side.top : side.bot).push(Object.assign({ v, f, col }, o)); };
  const rowU = (right, v, f, col, o) => { const key = kk('U', v, f) + (multi ? '' : right ? 'r' : 'l'); if (seen.has(key) || (multi && given.has(key))) return; seen.add(key); (right ? side.rig : side.lef).push(Object.assign({ v, f, col }, o)); };
  // нежёсткая цепочка (платики, гайки под опоры) — по ГОСТ 2.307 п. 5.48 (Алексей 27.10: «по ГОСТу»): от базы до первого,
  // один шаг между соседними, при равных шагах общий «n×шаг=итог»; замыкающий до дальнего края — справочный «*», если на этом
  // виде стоит габарит по оси (п. 4.13: цепь не замыкать)
  const softChain = (vals, base, far, push, col, closed) => {
    const vs = [...new Set(vals.map(v => Math.round(v)))].sort((a, b) => (a - base) * Math.sign(far - base) - (b - base) * Math.sign(far - base));
    if (!vs.length) return;
    push(vs[0], base, col, { soft: true });
    const gaps = []; for (let i = 1; i < vs.length; i++) gaps.push(Math.abs(vs[i] - vs[i - 1]));
    const eq = gaps.length > 1 && gaps.every(g => Math.abs(g - gaps[0]) <= 1);
    if (eq) { push(vs[1], vs[0], col, { soft: true }); push(vs[vs.length - 1], vs[0], col, { soft: true, text: gaps.length + '×' + gaps[0] + '=' + Math.abs(vs[vs.length - 1] - vs[0]) }); }
    else for (let i = 1; i < vs.length; i++) push(vs[i], vs[i - 1], col, { soft: true });
    if (vs.length > 1 || Math.abs(far - vs[0]) > 1) push(vs[vs.length - 1], far, col, { soft: true, star: !!closed });
  };
  // габарит по оси на этом виде? (один раз на лист: главный вид, если там нет длинной цепочки, иначе — дополнительный)
  const gabOn = a => !un.gabView || un.gabView[a] === un.curV;
  // крепёж: винты — точно от базы своей трубы; гайка под опору — нежёсткая (как платик)
  const legShort = n => String(n).replace(/^\[[^\]]*\]\s*/, '').split(',')[0].trim();
  const legOn = q => { for (const L of un.legs || []) { const v = L.p.clone().sub(q.c), t = v.dot(q.ax); if (Math.abs(t) < 60 && v.addScaledVector(q.ax, -t).length() < 6) return legShort(L.name); } return ''; };
  for (const q of HS) { q.nut = /гайк/i.test(q.h.name); q.leg = q.nut ? legOn(q) : ''; q.soft = !!q.leg; }
  const hostBase = (q, a) => { const h = hostOf(q); return (a === R ? rtS : upS) > 0 ? h.min[a] : h.max[a]; };
  const hostFar = (q, a) => { const h = hostOf(q); return (a === R ? rtS : upS) > 0 ? h.max[a] : h.min[a]; };
  const exactR = { t: [], b: [] }, exactU = { l: [], r: [] };
  // режим «каркас» (лист из многих труб не влез ни в один масштаб): положение труб — по осям, и отверстие, чей центр лежит
  // на оси поперечной трубы, своим размером не дублируется — место даёт размер до оси (Алексей 19.11, трибуна)
  const tubeAxes = a => un.frame ? mains.filter(x => longAx(x) !== a).map(x => (x.min[a] + x.max[a]) / 2) : [];
  const AXR = tubeAxes(R), AXU = tubeAxes(U), onAx = (v, L) => L.some(c => Math.abs(c - v) <= 1);
  const baseOf = (q, a) => un.frame ? (a === R ? baseR : baseU) : hostBase(q, a);   // каркас: всё от одной базы листа
  for (const q of HS) {
    const axk = axName(q.ax).replace('-', '');
    if (q.soft || un.frame) continue;                       // каркас: размеры отверстий — на листах труб, здесь только выноски
    if (axk !== R && !centered(q, R) && !onAx(q.c[R], AXR)) { const t = onTop(q); rowR(t, q.c[R], baseOf(q, R), CB); exactR[t ? 't' : 'b'].push(q); }
    if (axk !== U && !centered(q, U) && !onAx(q.c[U], AXU)) { const r = onRight(q); rowU(r, q.c[U], baseOf(q, U), CB); exactU[r ? 'r' : 'l'].push(q); }
  }
  // справочный размер от второго края со звёздочкой — к последнему элементу цепочки, если ему ближе до дальнего края
  if (!un.frame) for (const sk of ['t', 'b']) { const L = exactR[sk]; if (!L.length) continue; const q = L.reduce((p, x) => Math.abs(x.c[R] - hostBase(x, R)) > Math.abs(p.c[R] - hostBase(p, R)) ? x : p); const g = Math.abs(hostFar(q, R) - q.c[R]); if (g > 1 && g < Math.abs(q.c[R] - hostBase(q, R))) rowR(sk === 't', q.c[R], hostFar(q, R), CB, { star: true }); }
  if (!un.frame) for (const sk of ['l', 'r']) { const L = exactU[sk]; if (!L.length) continue; const q = L.reduce((p, x) => Math.abs(x.c[U] - hostBase(x, U)) > Math.abs(p.c[U] - hostBase(p, U)) ? x : p); const g = Math.abs(hostFar(q, U) - q.c[U]); if (g > 1 && g < Math.abs(q.c[U] - hostBase(q, U))) rowU(sk === 'r', q.c[U], hostFar(q, U), CB, { star: true }); }
  // гайки под опоры — нежёсткой цепочкой по сторонам (каркас — на листах труб)
  if (!un.frame) for (const sk of ['t', 'b']) { const L = HS.filter(q => q.soft && axName(q.ax).replace('-', '') !== R && !centered(q, R) && (onTop(q) === (sk === 't'))); if (L.length) softChain(L.map(q => q.c[R]), baseR, farR, (v, f, col, o) => rowR(sk === 't', v, f, col, o), CB, gabOn(R)); }
  if (!un.frame) for (const sk of ['l', 'r']) { const L = HS.filter(q => q.soft && axName(q.ax).replace('-', '') !== U && !centered(q, U) && (onRight(q) === (sk === 'r'))); if (L.length) softChain(L.map(q => q.c[U]), baseU, farU, (v, f, col, o) => rowU(sk === 'r', v, f, col, o), CB, gabOn(U)); }
  const ext = b.max[R] - b.min[R], extU = b.max[U] - b.min[U];
  if (!un.general && !un.hasProf) {
    // деталь из листа (гнутые опоры стола Sg1, Алексей 28.10 — по листу металлистов): каждая панель — свой размер по обеим
    // осям вида, если он не совпадает с габаритом (ширина полки 500, длина ноги 500, полоса 60, толщина ноги 10), и положение
    // ближнего края от базы, если панель не у базы и не упёрта в соседнюю (нога 220 от края полки). Одинаковые — один раз (ключ)
    // упёрта: соседняя панель лежит между базой и этим краем и кончается на нём (нога встык к полке); полоса на той же
    // ноге с тем же краем — не упор
    const abuts = (e, a, sg, self) => mains.some(h => h !== self && Math.abs((sg > 0 ? h.max[a] : h.min[a]) - e) <= 1 && (sg > 0 ? h.min[a] < e - 1 : h.max[a] > e + 1));
    const thOf = x => { const k = un.boxes.indexOf(x); return k >= 0 ? (M.objs[un.tubes[k]].th || 0) : 0; };
    for (const x of mains) {
      const c = x.getCenter(V3()), top = onTop({ c }), right = onRight({ c }), th = thOf(x);
      for (const [a, rowF, isTop] of [[R, rowR, top], [U, rowU, right]]) {
        const len = x.max[a] - x.min[a], full = a === R ? ext : extU;
        if (len < 1 || len >= 0.9 * full) continue;
        const sg = a === R ? rtS : upS, e0 = sg > 0 ? x.min[a] : x.max[a], e1 = sg > 0 ? x.max[a] : x.min[a], base = a === R ? baseR : baseU;
        const far = a === R ? farR : farU, isTh = Math.abs(len - th) <= 0.6;
        if (!isTh) rowF(isTop, e1, e0, CT);                 // размер самой панели (толщина листа — в колонке материала, не размером)
        if (isTh && Math.abs(e1 - far) <= 1) continue;      // полоса лежит на верху / у края — положение по толщине даёт «355 от пола», мусор
        if (Math.abs(e0 - base) > 1 && !abuts(e0, a, sg, x)) rowF(isTop, e0, base, CT);   // положение от базы
      }
    }
  } else if (!un.general) {
    // трубы сварного полуфабриката: по горизонтали — ближний к базе край (симметричные — один раз, ГОСТ 2.307 п. 5.47);
    // по вертикали — до ВЕРХА трубы; труба чуть ниже верха (≤ 60) — маленький размер от её верха до габарита («10»)
    // труба по оси другой трубы (штырь по центру полки 20×10 — «10») не подписывается, как отверстие по оси
    const onHostAxis = (x, a) => mains.some(h => h !== x && h.max[a] - h.min[a] > x.max[a] - x.min[a] + 1 && Math.abs((h.min[a] + h.max[a]) / 2 - (x.min[a] + x.max[a]) / 2) <= 1);
    // край трубы, упёртый в другую трубу (штырь от стенки полки — «10»), не подписывается: место даёт та труба и её сечение
    const abuts = (e, a) => mains.some(h => Math.abs(h.max[a] - e) <= 1 || Math.abs(h.min[a] - e) <= 1);
    // каркас: размер от базы до ОСИ каждой внутренней трубы (одна ось — один размер), крайние трубы — габаритом
    if (un.frame) for (const x of mains) {
      const c = x.getCenter(V3()), top = onTop({ c }), right = onRight({ c });
      if (x.max[R] - x.min[R] < 0.9 * ext && longAx(x) !== R && Math.abs(x.min[R] - b.min[R]) > 1 && Math.abs(x.max[R] - b.max[R]) > 1) rowR(top, c[R], baseR, CT);
      if (x.max[U] - x.min[U] < 0.9 * extU && longAx(x) !== U && Math.abs(x.min[U] - b.min[U]) > 1 && Math.abs(x.max[U] - b.max[U]) > 1) rowU(right, c[U], baseU, CT);
    }
    if (!un.frame) for (const x of mains) {
      const c = x.getCenter(V3()), top = onTop({ c }), right = onRight({ c });
      if (x.max[R] - x.min[R] < 0.9 * ext && longAx(x) !== R && !onHostAxis(x, R)) {
        const e = rtS > 0 ? x.min[R] : x.max[R], e2 = rtS > 0 ? x.max[R] : x.min[R], gL = Math.abs(e - baseR), gR = Math.abs(farR - e2);
        if (gL > 1 && gR > 1 && !abuts(e, R)) rowR(top, e, baseR, CT);
      }
      if (x.max[U] - x.min[U] < 0.9 * extU && longAx(x) !== U && !onHostAxis(x, U)) {
        const nr = upS > 0 ? x.min[U] : x.max[U], tp = upS > 0 ? x.max[U] : x.min[U], gT = Math.abs(farU - tp), gN = Math.abs(nr - baseU);
        if (U === 'y') { if (gT > 1 && gN > 1) rowU(right, tp, gT <= 60 ? farU : baseU, CT); }   // высота — до верха; у самого верха — зазор
        else if (gN > 1 && gT > 1 && !abuts(nr, U)) rowU(right, nr, baseU, CT);   // в плане — как по ширине
      }
    }
    // платики — только на виде, где видны пластью (ось толщины = ось взгляда); цепочкой по ГОСТ по обеим осям
    const sh = un.frame ? [] : (un.sheets || []).filter(s => !isCap(s) && s.thin === D);   // каркас: платики — на листах труб
    for (const sk of ['t', 'b']) { const L = sh.filter(s => onTop(s) === (sk === 't')); if (L.length) softChain(L.map(s => s.c[R]), baseR, farR, (v, f, col, o) => rowR(sk === 't', v, f, col, o), CW, gabOn(R)); }
    for (const sk of ['l', 'r']) { const L = sh.filter(s => onRight(s) === (sk === 'r')); if (L.length) softChain(L.map(s => s.c[U]), baseU, farU, (v, f, col, o) => rowU(sk === 'r', v, f, col, o), CW, gabOn(U)); }
    // место выносного элемента — окружность вокруг первого платика с буквой на полке (ГОСТ 2.305 п. 8.2)
    un.detMark = sh.length ? { vk, p: sh[0].c.clone(), r: Math.max(...['x', 'y', 'z'].filter(a => a !== sh[0].thin).map(a => sh[0].box.max[a] - sh[0].box.min[a])) / 2 + 3 * k } : un.detMark;
  } else if (U === 'y') {
    // общий вид (только вертикальные виды): высоты ПОЛОК до верха — у каждого экземпляра, включая слитые в один лист;
    // полка = плоский горизонтальный полуфабрикат (высота ≤ четверти его длины); верх вертикальной опоры — не высота полки
    const gb = (un.gunits || []).flatMap(x => x.instBox || [x.mbox || x.box]);
    for (const x of gb) {
      const s = x.getSize(V3()), flat = s[U] <= 0.25 * Math.max(s.x, s.y, s.z);
      if (!flat || s[U] >= 0.9 * extU) continue;
      const tp = upS > 0 ? x.max[U] : x.min[U]; if (Math.abs(farU - tp) > 1) rowU(onRight({ c: x.getCenter(V3()) }), tp, baseU, CT);
    }
    const post = gb.reduce((p, x) => !p || x.max[U] - x.min[U] > p.max[U] - p.min[U] ? x : p, null);
    if (post && post.max[U] - post.min[U] >= 0.9 * extU) {
      const e = rtS > 0 ? post.min[R] : post.max[R], e2 = rtS > 0 ? post.max[R] : post.min[R];
      if (Math.abs(e - baseR) > 1 && Math.abs(farR - e2) > 1) { rowR(false, e, baseR, CT); rowR(false, e2, farR, CT); }   // стойка внутри, полки с обеих сторон
    }
  }
  if (multi) for (const kk of seen) given.add(kk);
  // разные типы размеров — по разные стороны вида (Алексей 27.10): где лежит цепочка платиков / гаек, положение труб уходит
  // на противоположную сторону, чтобы ряды не пересекались
  for (const [A, B] of [['top', 'bot'], ['lef', 'rig']]) for (const [from, to] of [[A, B], [B, A]]) {
    if (side[from].some(o => o.soft) && side[from].some(o => o.col === CT)) { const mv = side[from].filter(o => o.col === CT); side[from] = side[from].filter(o => o.col !== CT); side[to].push(...mv); }
  }
  const edgeU = s => (s > 0) === (upS > 0) ? b.max[U] : b.min[U];   // край детали со стороны «вверх листа» (s=1) / «вниз» (s=-1)
  const edgeR = s => (s > 0) === (rtS > 0) ? b.max[R] : b.min[R];
  const pt = (rv, uv) => { const p = mid.clone(); p[R] = rv; p[U] = uv; return p; };
  // габарит — с той стороны, где деталь проходит на всю длину (у каркаса — верхняя труба); на всю длину с обеих — снизу / справа
  const span = (ax, x) => x.max[ax] - x.min[ax] >= 0.9 * (b.max[ax] - b.min[ax]);
  const nearTop = x => (x.getCenter(V3())[U] - mid[U]) * upS > 0, nearRight = x => (x.getCenter(V3())[R] - mid[R]) * rtS > 0;
  const fullR = mains.filter(x => span(R, x)), fullU = mains.filter(x => span(U, x));
  const gabRside = fullR.length && fullR.every(nearTop) ? 1 : -1, gabUside = fullU.length && fullU.every(x => !nearRight(x)) ? -1 : 1;
  // габаритные — тёмно-красные; «=» и «*» — текстом вместо числа / после числа
  // шрифт 5 (ряд ГОСТ 2.304); числа соседних рядов с одной серединой — в шахматном порядке (ГОСТ 2.307 п. 5.26)
  const mids = [];
  const put = (a, bb, axis, offV, gab, col, text) => {
    const dm = addDim(a, bb, { mk: un.u, auto: true, col: gab ? '#a12a2a' : (un.frame || un.tubeDet) ? CT : col, fsz: 5 }); dm.axis = axis; dm.off = offV; if (text) dm.text = text; ovName(un, dm, vk, gab);   // каркас и его трубы — без синих / оранжевых (Алексей 19.11)
    const m = (a[axis] + bb[axis]) / 2, near = mids.filter(z => z.axis === axis && Math.abs(z.m - m) < 14 * k);
    if (near.length) dm.stag = near.length % 2 ? 1 : -1; mids.push({ axis, m });
    buildDim(dm);
  };
  // габарит по оси — на каждом виде, где эта длина видна и по ней нет цепочек; при цепочках — на виде, который выбрала раскладка
  const axRows = a => a === R ? side.top.length + side.bot.length : side.lef.length + side.rig.length;
  const gabHere = a => gabOn(a);                            // один раз на лист (ГОСТ 2.307 п. 4.6: размеры не повторять)
  // два габарита при опорах: по металлу и с регулируемой опорой — подписан «с ножкой» (Алексей 27.10)
  const lb = un.lbox || b;
  const gabRows = (axis, mk, dir, n0) => {
    put(mk(axis === R ? baseR : baseU, 0), mk(axis === R ? (baseR === b.min[R] ? b.max[R] : b.min[R]) : (baseU === b.min[U] ? b.max[U] : b.min[U]), 0), axis, dir.clone().multiplyScalar(FIRST + n0 * ROW), true);
    const dl = lb.max[axis] - lb.min[axis];
    if (dl - (b.max[axis] - b.min[axis]) > 1) {
      put(mk(lb.min[axis], 1), mk(lb.max[axis], 1), axis, dir.clone().multiplyScalar(FIRST + (n0 + 1) * ROW), true, null, Math.round(dl) + ' ' + ML('withleg')); return 2;
    }
    return 1;
  };
  const txtOf = o => { if (o.star) un.hasStar = true; return o.text ? o.text : o.star ? Math.round(Math.abs(o.v - o.f)) + '*' : null; };
  // ряды вдоль листа: сверху (s=1) и снизу (s=-1); от короткого к длинному; габарит — последним рядом
  for (const [list, s] of [[side.top, 1], [side.bot, -1]]) {
    const arr = list.slice().sort((x, y) => Math.abs(x.v - x.f) - Math.abs(y.v - y.f));
    const eu = edgeU(s), dir = AX[U].clone().multiplyScalar(s * upS);
    // нежёсткая цепочка (между соседями) — в одном ряду, остальное — рядами наружу
    let row = 0; const chain = arr.filter(o => o.soft && o.text), rest = arr.filter(o => !(o.soft && o.text));
    if (chain.length) { for (const o of chain) put(pt(o.f, eu), pt(o.v, eu), R, dir.clone().multiplyScalar(FIRST), false, o.col, txtOf(o)); row = 1; }
    rest.forEach((o, i) => put(pt(o.f, eu), pt(o.v, eu), R, dir.clone().multiplyScalar(FIRST + (row + i) * ROW), false, o.col, txtOf(o)));
    let nr = row + rest.length;
    const gk = 'G' + R + un.curV;
    if (s === gabRside && !given.has(gk) && gabHere(R)) {
      nr += gabRows(R, (v, l) => { const p = pt(v, eu); if (l) p[U] = upS * s > 0 ? lb.max[U] : lb.min[U]; return p; }, dir, nr);
      given.add(gk);
    }
    rowsN[s > 0 ? 't' : 'b'] = nr;
  }
  for (const [list, s] of [[side.lef, -1], [side.rig, 1]]) {
    const arr = list.slice().sort((x, y) => Math.abs(x.v - x.f) - Math.abs(y.v - y.f));
    const er = edgeR(s), dir = AX[R].clone().multiplyScalar(s * rtS);
    let row = 0; const chain = arr.filter(o => o.soft && o.text), rest = arr.filter(o => !(o.soft && o.text));
    if (chain.length) { for (const o of chain) put(pt(er, o.f), pt(er, o.v), U, dir.clone().multiplyScalar(FIRST), false, o.col, txtOf(o)); row = 1; }
    rest.forEach((o, i) => put(pt(er, o.f), pt(er, o.v), U, dir.clone().multiplyScalar(FIRST + (row + i) * ROW), false, o.col, txtOf(o)));
    let nr = row + rest.length;
    const gk = 'G' + U + un.curV;
    if (s === gabUside && !given.has(gk) && gabHere(U)) {
      nr += gabRows(U, (v, l) => { const p = pt(er, v); if (l) p[R] = rtS * s > 0 ? lb.max[R] : lb.min[R]; return p; }, dir, nr);
      given.add(gk);
    }
    rowsN[s > 0 ? 'r' : 'l'] = nr;
  }
  un.lastRows = rowsN.t + rowsN.b + rowsN.l + rowsN.r;     // общий вид: вид без единого размера не рисуется
  // выноски: группа «одинаковое отверстие» (диаметр + сквозное + крепёж) — одна выноска на первое
  const groups = new Map(), nSide = {};
  // выноска — за ряды размеров от КРАЯ вида, не от точки: отверстие на полке поручня выше края — текст ложился на размеры (19.11)
  const gapTo = (q, top) => Math.abs(edgeU(top ? 1 : -1) - q.c[U]) / k;
  // сторона гайки: грань, на которой она стоит (против оси её отверстия); смотрит внутрь рамки — «внутрь»
  const nutSide = q => { const s = q.ax.clone().negate(); return s.dot(mid.clone().sub(q.c)) > 1 ? ML('inside') : ML('side')[axName(s)]; };
  // выноска — только на виде, где элемент виден (ось отверстия не вдоль взгляда — видно; вдоль — кружок, тоже видно)
  for (const q of HS) {
    const key = q.nut ? 'n|' + cleanFast(q.h.name) + '|' + nutSide(q) + '|' + q.leg : 'h|' + q.h.d + '|' + q.thru + '|' + cleanFast(q.h.name) + '|' + (q.h.cut || '');
    if (!groups.has(key)) groups.set(key, { nut: q.nut, leg: q.leg, list: [] });
    groups.get(key).list.push(q);
  }
  for (const q of WS) {                                     // патрубки: одна выноска на одинаковые (материал + длина)
    const key = 'w|' + q.weld.mat + '|' + Math.round(q.weld.l);
    if (!groups.has(key)) groups.set(key, { weld: true, list: [] });
    groups.get(key).list.push(q);
  }
  // платики — без выноски: положение дают размеры, сам платик — увеличенным видом «А»; заглушки — строкой «торцы заглушить»
  // каркас: число в расшифровке — все такие отверстия детали, не только видимые на этом виде (трибуна: стяжка 16, писалось 6)
  const gkOf = q => { const nut = /гайк/i.test(q.h.name); return nut ? 'n|' + cleanFast(q.h.name) + '|' + nutSide(q) + '|' + (q.leg || '') : 'h|' + q.h.d + '|' + q.thru + '|' + cleanFast(q.h.name) + '|' + (q.h.cut || ''); };
  for (const [gkey, g] of groups) {
    if (multi && !un.frame) { if (given.has('N' + gkey)) continue; given.add('N' + gkey); }   // выноска группы — на одном виде (каркас — буква на каждом)
    const q = g.list[0], n = g.list.length, cnt = n > 1 ? n + ' ' + ML('nuts') + ' ' : '';   // одно — без «1 шт.»
    if (g.weld) {
      const txt = [cnt + ML('weld'), q.weld.mat + ', L=' + Math.round(q.weld.l)];
      const top = onTop(q), rows = top ? rowsN.t : rowsN.b, sk = top ? 't' : 'b';
      mnotes.push({ mk: un.u, vk, p: q.c.clone(), dx: onRight(q) ? -1 : 1, dy: top ? -1 : 1, ly: gapTo(q, top) + 11 + rows * 9 + 5 + (nSide[sk] || 0), gap: gapTo(q, top), txt });
      nSide[sk] = (nSide[sk] || 0) + txt.length * 6.6 + 4;   // следующая выноска той же стороны — ниже на высоту этой
      continue;
    }
    const nm = cleanFast(q.h.name), own = q.h.own || /^отв/i.test(nm);   // «Отв.скв 7» / отверстие панели — само отверстие, не крепёж
    // труба: обе стенки — «наскрізь»; одна стенка — «несквозное, изнутри / снаружи» (сторона входа относительно самой детали,
    // не «сзади» — непонятно, как смотреть); глубину в мм не писать (Алексей 27.10)
    const en = q.ax.clone().negate(), entry = en.dot(mid.clone().sub(q.c)) > 1 ? ML('fromIn') : ML('fromOut');
    const txt = g.nut
      ? [cnt + nm].concat(q.h.d > 0 ? [ML('holes') + ' ⌀' + fmtN(q.h.d)] : [], g.leg ? [ML('under') + ': ' + g.leg] : [], [ML('onside') + ' ' + nutSide(q)])   // ⌀ — отверстие под гайку   // «с боку: внутрь» — принято Алексеем 27.10
      // отверстие панели: зенковка над ним — в той же строке; одна зенковка без отверстия — именем паза из модели, без диаметра
      : [(n > 1 ? n + ' ' + ML('holes') + ' ' : '') + (q.h.d > 0 ? '⌀' + fmtN(q.h.d) + ' ' + (q.thru ? ML('thru') : ML('nothru') + ', ' + entry) + (q.h.cut ? ', ' + q.h.cut : '') : q.h.cut || nm)]
        .concat(own ? [] : [ML('under') + ' ' + nm.charAt(0).toLowerCase() + nm.slice(1)]);
    // каркас: выноски столбиком за рядами не помещаются (трибуна 19.11: 78 мм над видом) — на виде короткая выноска с буквой,
    // расшифровка — строкой в колонке надписей («Б — 6 отв. ⌀12 насквозь под болт М10х140»). Буквы — после букв платиков.
    // 19.11 вечер: главный лист каркаса — только общий вид, отверстия — на листах труб: буквы сняты (un.frameLetters — вернуть)
    if (un.frame && !un.frameLetters) continue;
    if (un.frame) {
      const L0 = new Set((un.sheets || []).filter(x => !isCap(x)).map(x => x.name + '|' + x.size)).size;
      const pre = g.nut ? ML('nuts') : ML('holes'), nAll = HSall.filter(x => gkOf(x) === gkey).length;
      txt[0] = nAll + ' ' + pre + ' ' + txt[0].replace(new RegExp('^' + n + ' ' + pre.replace('.', '\\.') + ' '), '');
      const ABC = 'АБВГДЕЖИКЛМНПРСТУФЦШЭЮЯ', body = txt.join(' '), lg = un.legend || (un.legend = []);
      const old = lg.find(s => s.slice(4) === body), letter = old ? old[0] : ABC[(L0 + lg.length) % ABC.length];
      if (!old) lg.push(letter + ' — ' + body);
      mnotes.push({ mk: un.u, vk, p: q.c.clone(), dx: onRight(q) ? -1 : 1, dy: onTop(q) ? 1 : -1, ly: 7, txt: [letter] });
      continue;
    }
    // выноска уходит за ряды размеров своей стороны; следующая на той же стороне — ниже на высоту предыдущей
    const top = onTop(q), rows = top ? rowsN.t : rowsN.b, sk = top ? 't' : 'b';
    // полка выноски — к середине листа (наружу она уходила за край листа)
    mnotes.push({ mk: un.u, vk, p: q.c.clone(), dx: onRight(q) ? -1 : 1, dy: top ? -1 : 1, ly: gapTo(q, top) + 11 + rows * 9 + 5 + (nSide[sk] || 0), gap: gapTo(q, top), txt });
    nSide[sk] = (nSide[sk] || 0) + txt.length * 6.6 + 4;
  }
  // каркас: номер трубы — короткой выноской «труба N» на первом виде, где она видна вдоль (номер = её лист)
  let tnI = 0;
  if (un.frame && un.tubeNo && un.tubeLabels) for (const k in un.tubeNo) {   // подписи «труба N» сняты: номера — на картинке листов труб
    const x = un.boxes[+k]; if (!x || longAx(x) === D || given.has('TN' + k)) continue;
    // на самом просторном виде, где труба видна вдоль (ступени: вид спереди узкий — подписи толпились)
    const VDm = { front: 'z', back: 'z', left: 'x', right: 'x', top: 'y', bottom: 'y' }, bs = b.getSize(V3());
    const areaOf = v => ['x', 'y', 'z'].filter(a => a !== VDm[v]).reduce((p, a) => p * bs[a], 1);
    const bestV = (un.vs || [un.curV]).filter(v => VDm[v] !== longAx(x)).sort((p, q) => areaOf(q) - areaOf(p))[0];
    if (bestV && bestV !== un.curV) continue;
    given.add('TN' + k);
    const c = x.getCenter(V3());
    // соседние подписи — разной длины выноски (лесенкой), чтобы не ложились одна на другую (ступени 19.11)
    const st = tnI++ % 4;
    mnotes.push({ mk: un.u, vk, p: c, dx: (onRight({ c }) ? -1 : 1) * (st % 2 ? -1 : 1), dy: onTop({ c }) ? 1 : -1, ly: 8 + Math.floor(st / 2) * 9 + (st % 2) * 4, txt: [ML('tubeN') + ' ' + un.tubeNo[k]] });
  }
  // сборка каркасов: болты стяжки — выноска на пару каркасов («10 шт. Болт М10х140 / стягивает поз. 2 и 2»), один раз на лист
  if (un.general && un.ties) {
    const byPair = new Map();
    for (const t of un.ties) { const key = t.pair + '|' + cleanFast(t.name); if (!byPair.has(key)) byPair.set(key, []); byPair.get(key).push(t); }
    // выноски — каждая в свою сторону от середины вида (наружу), по четвертям свои стопки; в стопке крайняя точка — с короткой
    // выноской, ближняя к середине — с длинной: полка внутренней уходит под внешней, линии не пересекаются (Алексей 19.11)
    const ents = [];
    for (const [key, list] of byPair) {
      if (given.has('T' + key)) continue; given.add('T' + key);
      const t0 = list[0], q = { c: t0.a.clone().lerp(t0.e, 0.5) };
      ents.push({ q, txt: [list.length + ' ' + ML('nuts') + ' ' + cleanFast(t0.name), ML('tie') + ' ' + t0.pair], top: onTop(q), right: onRight(q) });
    }
    // отвесом: от болта прямо вниз (вверх), полка с текстом влево; левее на листе — короче, правее — длиннее: полки ложатся
    // одна под другой, отвесы правых проходят правее полок левых — ничего не пересекается
    ents.sort((a, b) => (a.q.c[R] - b.q.c[R]) * rtS);
    for (const e of ents) {
      const rows = e.top ? rowsN.t : rowsN.b, sk = e.top ? 't' : 'b', ly = gapTo(e.q, e.top) + 11 + rows * 9 + 5 + (nSide[sk] || 0);
      mnotes.push({ mk: un.u, vk, p: e.q.c.clone(), dx: -1, dy: e.top ? -1 : 1, ly, q: [0, (e.top ? -1 : 1) * ly], gap: gapTo(e.q, e.top), txt: e.txt });
      nSide[sk] = (nSide[sk] || 0) + e.txt.length * 6.6 + 4;
    }
  }  // сами отверстия на виде (в модели их нет — Базис держит их в крепеже): ось и стенки, или кружок с крестом
  (un.marks || (un.marks = {}))[vk] = HSall.map(q => ({ p0: q.p0, p1: q.p1, c: q.c, r: q.h.d / 2, nut: /гайк/i.test(q.h.name) }));
  if (un.general && un.ties) for (const t of un.ties) un.marks[vk].push({ p0: t.a, p1: t.e, c: t.a.clone().lerp(t.e, 0.5), r: t.d / 2 });
  // каркас: осевые линии труб, лежащих в плоскости вида (штрихпунктир на 3 мм листа за торцы)
  if (un.frame && !un.general) for (const x of mains) {
    const la = longAx(x); if (la === D) continue;
    const c = x.getCenter(V3()), p0 = c.clone(), p1 = c.clone(); p0[la] = x.min[la]; p1[la] = x.max[la];
    un.marks[vk].push({ axis: true, p0, p1, c });
  }
  if (un.detMark && un.detMark.vk === vk) {               // окружность вокруг платика + буква «А» на полке (ГОСТ 2.305 п. 8.2)
    const q = { c: un.detMark.p }, top = onTop(q);
    mnotes.push({ mk: un.u, vk, p: un.detMark.p.clone(), dx: onRight(q) ? -1 : 1, dy: top ? -1 : 1, ly: gapTo(q, top) + 11 + (top ? rowsN.t : rowsN.b) * 9 + 5 + (nSide[top ? 't' : 'b'] || 0), gap: gapTo(q, top), txt: ['А'], circ: un.detMark.r / k });
  }
  // выноски, которые потянули или поправили рукой (тема 60), — вместо автоматических с тем же текстом
  for (let i = mnotes.length - 1; i >= 0; i--) { const n = mnotes[i]; if (!n.hand && n.mk === un.u && n.vk === vk && mnotes.some(o => o.hand && o.src === n.mk + '|' + n.vk + '|' + n.txt.join('\n'))) mnotes.splice(i, 1); }
  // поля вокруг вида (мм листа): ряды размеров (первый 10 мм, дальше по 8, плюс цифра) и выноски с их полками
  const padOf = n => n ? 11 + (n - 1) * 9 + 6 : 3, pad = { t: padOf(rowsN.t), b: padOf(rowsN.b), l: padOf(rowsN.l), r: padOf(rowsN.r) };
  const halfW = Math.abs(b.max[R] - b.min[R]) / k / 2;
  for (const n of mnotes) {
    if (n.mk !== un.u || n.vk !== vk || n.hand || n.pos) continue;
    const ly = n.ly - (n.gap || 0);                         // поле — от края вида (выноска идёт от точки внутри вида)
    if (n.dy < 0) pad.t = Math.max(pad.t, ly + 6); else pad.b = Math.max(pad.b, ly + n.txt.length * 6.6 + 2);
    const x0 = (n.p[R] - mid[R]) * rtS / k, x1 = x0 + n.dx * (n.ly * 0.5 + Math.max(...n.txt.map(t => t.length)) * 2.5);
    if (x1 > halfW) pad.r = Math.max(pad.r, x1 - halfW + 2); if (x1 < -halfW) pad.l = Math.max(pad.l, -halfW - x1 + 2);
  }
  // позиции труб (ТЗ v3, п. 3): выноска с обозначением из модели на виде, где труба видна вдоль; одна на обозначение на весь
  // лист. Номер выноски = обозначение = строка таблицы в колонке. Надпись ставится только в пустое место: сначала внутрь рамки
  // (ряды размеров снаружи), съезжая вдоль трубы; тесно (крестовина: три трубы в 22 мм листа) — за конец трубы над видом,
  // лесенкой. Занятое — сами трубы и уже поставленные подписи (проверка листа по картинке ловила текст на линиях труб).
  if (!un.general && !un.frame && !un.svgSheet && un.hasProf) {
    const D = ['x', 'y', 'z'].find(a => a !== R && a !== U), tg = un.tgiven || (un.tgiven = {}), busy = [];
    for (const d in tg) if (tg[d] === vk) delete tg[d];
    const PP = pt => [(pt[R] - mid[R]) * rtS / k, -(pt[U] - mid[U]) * upS / k];   // точка модели → мм листа от середины вида (y вниз)
    const tubesV = (un.tubes || []).filter(i => M.objs[i] && M.objs[i].pf).map(i => ({ i, o: M.objs[i], bx: partBox(i) }));
    for (const tq of tubesV) { const a = PP(tq.bx.min), b2 = PP(tq.bx.max); busy.push([Math.min(a[0], b2[0]) - 0.4, Math.min(a[1], b2[1]) - 0.4, Math.max(a[0], b2[0]) + 0.4, Math.max(a[1], b2[1]) + 0.4]); }
    const topY = Math.min(...busy.map(r => r[1])), leftX = Math.min(...busy.map(r => r[0])), rightX = Math.max(...busy.map(r => r[2]));
    const freeR = pad.r <= 4, freeL = pad.l <= 4;           // с этой стороны вида нет рядов размеров — туда можно вынести подпись
    for (const n of mnotes) {                               // уже стоящие выноски отверстий и гаек — тоже занятое место
      if (n.mk !== un.u || n.vk !== vk || n.pos) continue;
      const Q = noteQ(n), a = PP(n.p), x = a[0] + Q[0], y = a[1] + Q[1], w = Math.max(...n.txt.map(s => s.length)) * 2.5 + 2, right = n.q ? Q[0] >= 0 : n.dx > 0;
      busy.push(right ? [x, y - 6, x + w, y + n.txt.length * 6.6 - 5] : [x - w, y - 6, x, y + n.txt.length * 6.6 - 5]);
    }
    const rectOf = (pt, q, w) => { const a = PP(pt), x = a[0] + q[0], y = a[1] + q[1]; return q[0] >= 0 ? [x, y - 5.6, x + w, y + 0.8] : [x - w, y - 5.6, x, y + 0.8]; };
    const hits = r => busy.some(z => r[0] < z[2] && z[0] < r[2] && r[1] < z[3] && z[1] < r[3]);
    for (const { i, o, bx } of tubesV) {
      if (!o.d || tg[o.d]) continue;
      const s = bx.getSize(V3()), la = ['x', 'y', 'z'].reduce((p, q) => s[q] > s[p] ? q : p, 'x');
      if (la === D) continue;                               // труба торцом к нам — на этом виде её не подписать
      tg[o.d] = vk;
      const c = bx.getCenter(V3()), toR = Math.sign((mid[R] - c[R]) * rtS) || 1, toU = Math.sign((mid[U] - c[U]) * upS) || 1, wT = o.d.length * 2.5 + 2;
      const cand = [];
      for (let tr = 0; tr <= 8; tr++) {                     // внутрь рамки, точка съезжает вдоль трубы шагом 10 мм листа
        const pp = c.clone(); pp[la] += s[la] * 0.2 - 10 * k * tr; if (Math.abs(pp[la] - c[la]) > s[la] * 0.45) break;
        cand.push({ p: pp, q: la === R ? [6, -toU * 9] : [toR * 9, -6] });
      }
      const rc = (() => { const a = PP(bx.min), b2 = PP(bx.max); return [Math.min(a[0], b2[0]), Math.min(a[1], b2[1]), Math.max(a[0], b2[0]), Math.max(a[1], b2[1])]; })();
      if (la === U || rc[1] - topY < 1.5) for (let j = 0; j < 6; j++) {   // вертикальная труба или верхняя поперечина: вверх, над видом, лесенкой
        const pp = c.clone(); if (la === U) pp[U] += (s[U] / 2 - 3 * k) * upS; else pp[R] += s[R] * 0.25 * rtS; const y0 = PP(pp)[1];
        cand.push({ p: pp, q: [4, topY - y0 - 5 - 7 * j], out: 5 + 7 * j + 7 });
      }
      // труба доходит до края вида, а рядов размеров с этой стороны нет — подпись за край, лесенкой
      if (freeR && rightX - rc[2] < 1.5) for (let j = 0; j < 5; j++) { const pp = c.clone(); if (la === R) pp[R] += (s[R] / 2 - 3 * k) * rtS; const a = PP(pp); cand.push({ p: pp, q: [rightX - a[0] + 4, -3 - 7 * j], outR: 4 + wT + 2 }); }
      if (freeL && rc[0] - leftX < 1.5) for (let j = 0; j < 5; j++) { const pp = c.clone(); if (la === R) pp[R] -= (s[R] / 2 - 3 * k) * rtS; const a = PP(pp); cand.push({ p: pp, q: [leftX - a[0] - 4, -3 - 7 * j], outL: 4 + wT + 2 }); }
      const best = cand.find(z => !hits(rectOf(z.p, z.q, wT))) || cand[0];
      busy.push(rectOf(best.p, best.q, wT));
      if (best.out) pad.t = Math.max(pad.t, best.out + 2);   // подпись над видом — раскладка оставляет под неё место
      if (best.outR) pad.r = Math.max(pad.r, best.outR); if (best.outL) pad.l = Math.max(pad.l, best.outL);
      mnotes.push({ mk: un.u, vk, p: best.p, pos: true, dx: best.q[0] >= 0 ? 1 : -1, dy: 1, q: best.q, txt: [o.d] });
    }
  }  un.padNow = pad;
  drawOverlay();
}
// выноска: точка → косая 8 мм наружу → полка с текстом (строки друг под другом)
// угол полки выноски — смещение от точки в мм листа: у поставленной / перетянутой рукой — своё (n.q), у автоматической — по раскладке
function noteQ(n) { if (n.q) return n.q.slice(); const ly = n.ly || 8; return [n.dx * ly * 0.5, n.dy * ly]; }
// автоматическая выноска металла, которую потянули или поправили, — становится ручной; перекладка листа её не трогает,
// а автоматическую с тем же текстом на том же виде больше не ставит (src)
function noteHand(n) { if (n.hand) return; n.src = n.mk + '|' + n.vk + '|' + n.txt.join('\n'); n.q = noteQ(n); n.hand = true; }
function noteSvg(n, toP, k, exp, idx) {
  const p = toP(n.p), f = v => String(Math.round(v * 100) / 100), col = '#000000';
  const Q = noteQ(n), dx = n.q ? (Q[0] >= 0 ? 1 : -1) : n.dx;
  const q = [p[0] + Q[0] * k, p[1] + Q[1] * k], wTxt = Math.max(...n.txt.map(t => t.length)) * 2.5 * k;
  const end = [q[0] + dx * wTxt, q[1]], sw = exp ? 0.18 : Math.max(1, 0.18 * k);
  if (n.sym) {                                              // знаки ГОСТ: шероховатость, допуск формы, база, сварной шов
    const P = (a, b) => `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`, st = `fill="none" stroke="${col}" stroke-width="${f(sw)}"`, tx = String(n.txt[0] || ''), F = 4.6 * k;
    const T = (x, y, t, anc) => `<text x="${f(x)}" y="${f(y)}" font-family="${DFONT}" font-size="${f(F)}" fill="${col}"${anc ? ` text-anchor="${anc}"` : ''}>${esc(t)}</text>`;
    let g = '', bx = [q[0] - 2, q[1] - 9 * k, 30 * k, 11 * k];
    if (n.sym === 'rough') {                                // ГОСТ 2.309: знак-«галочка» остриём в поверхность, значение над полкой знака
      const w = Math.max(10, tx.length * 2.4 + 3) * k;
      g = `<path d="M${f(p[0] - 2.2 * k)} ${f(p[1] - 3.8 * k)}L${f(p[0])} ${f(p[1])}L${f(p[0] + 4.4 * k)} ${f(p[1] - 7.6 * k)}h${f(w)}" ${st}/>` + T(p[0] + 5.4 * k, p[1] - 8.6 * k, tx);
      bx = [p[0] - 3 * k, p[1] - 14 * k, w + 9 * k, 15 * k];
    } else if (n.sym === 'tolf') {                          // ГОСТ 2.308: рамка «знак | значение | база», стрелка в элемент
      const cells = tx.split(/\s+/).filter(Boolean), ws = cells.map(c => Math.max(7, c.length * 2.6 + 3) * k), W = ws.reduce((a, b) => a + b, 0), H = 7.5 * k, x0 = dx > 0 ? q[0] : q[0] - W, y0 = q[1] - H / 2;
      g = `<path d="${P(p, [dx > 0 ? x0 : x0 + W, q[1]])}" ${st}/><rect x="${f(x0)}" y="${f(y0)}" width="${f(W)}" height="${f(H)}" ${st}/>`;
      let xx = x0; cells.forEach((c, i) => { if (i) g += `<path d="M${f(xx)} ${f(y0)}v${f(H)}" ${st}/>`; g += T(xx + ws[i] / 2, y0 + H * 0.72, c, 'middle'); xx += ws[i]; });
      const a = Math.atan2(p[1] - q[1], p[0] - (dx > 0 ? x0 : x0 + W)), ah = 2.6 * k;
      g += `<path d="M${f(p[0])} ${f(p[1])}L${f(p[0] - ah * Math.cos(a - 0.3))} ${f(p[1] - ah * Math.sin(a - 0.3))}L${f(p[0] - ah * Math.cos(a + 0.3))} ${f(p[1] - ah * Math.sin(a + 0.3))}Z" fill="${col}"/>`;
      bx = [x0 - 1, y0 - 1, W + 2, H + 2];
    } else if (n.sym === 'datum') {                         // знак базы: зачернённый треугольник на элементе, линия, буква в рамке
      const a = Math.atan2(q[1] - p[1], q[0] - p[0]), t = 3 * k, nx = -Math.sin(a), ny = Math.cos(a), b0 = [p[0] + Math.cos(a) * t * 0.9, p[1] + Math.sin(a) * t * 0.9], S = 7 * k;
      g = `<path d="M${f(p[0] + nx * t * 0.6)} ${f(p[1] + ny * t * 0.6)}L${f(p[0] - nx * t * 0.6)} ${f(p[1] - ny * t * 0.6)}L${f(b0[0])} ${f(b0[1])}Z" fill="${col}"/><path d="${P(b0, q)}" ${st}/>` +
        `<rect x="${f(q[0] - S / 2)}" y="${f(q[1] - S / 2)}" width="${f(S)}" height="${f(S)}" fill="#ffffff" stroke="${col}" stroke-width="${f(sw)}"/>` + T(q[0], q[1] + F * 0.36, tx, 'middle');
      bx = [q[0] - S / 2 - 1, q[1] - S / 2 - 1, S + 2, S + 2];
    } else {                                                // сварной шов, ГОСТ 2.312: односторонняя стрелка в шов, обозначение над полкой
      const w = (tx.length * 2.4 + 3) * k, a = Math.atan2(p[1] - q[1], p[0] - q[0]), ah = 3.2 * k;
      g = `<path d="${P(p, q)}M${f(q[0])} ${f(q[1])}h${f(dx * w)}" ${st}/><path d="M${f(p[0])} ${f(p[1])}L${f(p[0] - ah * Math.cos(a - 0.38))} ${f(p[1] - ah * Math.sin(a - 0.38))}" ${st}/>` + T(dx > 0 ? q[0] + 1 * k : q[0] - w + 1 * k, q[1] - 1.3 * k, tx);
      bx = [Math.min(q[0], q[0] + dx * w) - 1, q[1] - 7 * k, w + 2, 9 * k];
    }
    if (!exp && idx !== undefined) g += `<rect class="nh${n === selNote ? ' on' : ''}" data-n="${idx}" x="${f(bx[0])}" y="${f(bx[1])}" width="${f(bx[2])}" height="${f(bx[3])}"/>`;
    return g;
  }
  let s;
  if (n.circ) {                                             // место выносного элемента: тонкая окружность, выноска от её края
    const rr = n.circ * k, L0 = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, sx = p[0] + (q[0] - p[0]) / L0 * rr, sy = p[1] + (q[1] - p[1]) / L0 * rr;
    s = `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(rr)}" fill="none" stroke="${col}" stroke-width="${f(sw)}"/>` +
        `<path d="M${f(sx)} ${f(sy)}L${f(q[0])} ${f(q[1])}L${f(end[0])} ${f(end[1])}" fill="none" stroke="${col}" stroke-width="${f(sw)}"/>`;
  } else {
    s = `<path d="M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}L${f(end[0])} ${f(end[1])}" fill="none" stroke="${col}" stroke-width="${f(sw)}"/>`;
    s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(0.6 * k)}" fill="${col}"/>`;
  }
  const x = dx > 0 ? q[0] : end[0];
  n.txt.forEach((t, i) => { s += `<text x="${f(x)}" y="${f(q[1] - 1.4 * k + i * 6.6 * k)}" font-family="${DFONT}" font-size="${f(5 * k)}" fill="${col}">${esc(t)}</text>`; });
  // на экране: за полку с текстом выноску тянут, щелчок — плашка (текст, удалить), правая — удалить
  if (!exp && idx !== undefined) s += `<rect class="nh${n === selNote ? ' on' : ''}" data-n="${idx}" x="${f(Math.min(x, end[0]) - 2)}" y="${f(q[1] - 6.4 * k)}" width="${f(Math.abs(end[0] - q[0]) + 4)}" height="${f(n.txt.length * 6.6 * k + 2)}"/>`;
  return s;
}
// отверстие на виде: ось в плоскости листа — штрихпунктир оси и две линии стенок; ось на нас — кружок и крест
function holeMarkSvg(m, toP, k, exp) {
  const f = v => String(Math.round(v * 100) / 100), a = toP(m.p0), b = toP(m.p1), c = toP(m.c);
  const rp = m.r / drawN * k, sw = exp ? 0.18 : Math.max(1, 0.18 * k), col = m.nut ? '#555555' : '#000000';
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (m.axis) {                                             // осевая линия трубы каркаса
    if (L < 1e-6) return '';
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, ex = 3 * k;
    return `<path d="M${f(a[0] - ux * ex)} ${f(a[1] - uy * ex)}L${f(b[0] + ux * ex)} ${f(b[1] + uy * ex)}" stroke="#000000" stroke-width="${f(sw * 0.7)}" stroke-dasharray="${f(6 * k)} ${f(1 * k)} ${f(0.8 * k)} ${f(1 * k)}" fill="none"/>`;
  }
  if (L > rp * 0.5) {
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = -uy * rp, ny = ux * rp, ex = 1.5 * k;
    return `<path d="M${f(a[0] + nx)} ${f(a[1] + ny)}L${f(b[0] + nx)} ${f(b[1] + ny)}M${f(a[0] - nx)} ${f(a[1] - ny)}L${f(b[0] - nx)} ${f(b[1] - ny)}" stroke="${col}" stroke-width="${f(sw)}" fill="none"/>` +
      `<path d="M${f(a[0] - ux * ex)} ${f(a[1] - uy * ex)}L${f(b[0] + ux * ex)} ${f(b[1] + uy * ex)}" stroke="${col}" stroke-width="${f(sw * 0.7)}" stroke-dasharray="${f(3 * k)} ${f(0.8 * k)} ${f(0.5 * k)} ${f(0.8 * k)}" fill="none"/>`;
  }
  const x = 1.4 * rp + 1 * k;
  return `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(rp)}" stroke="${col}" stroke-width="${f(sw)}" fill="none"/>` +
    `<path d="M${f(c[0] - x)} ${f(c[1])}L${f(c[0] + x)} ${f(c[1])}M${f(c[0])} ${f(c[1] - x)}L${f(c[0])} ${f(c[1] + x)}" stroke="${col}" stroke-width="${f(sw * 0.7)}" fill="none"/>`;
}
// знак «меньше» — в скобках [<]: выгрузка вставляет проигрыватель в страницу и правит в нём «<» + «/», регулярка ломалась (27.10)
const esc = t => String(t).replace(/&/g, '&amp;').replace(/[<]/g, '&lt;').replace(/>/g, '&gt;');
// колонка примечаний справа внизу листа (мм бумаги; o — левый верхний угол листа, k — единиц на мм)
// строки колонки надписей (с переносом) и её прямоугольник на листе — раскладка обходит его стороной
// колонка надписей: по умолчанию правый нижний угол; перетянута рукой — un.blk {x, y (левый верх, мм листа), s (масштаб шрифта)}
// (Алексей 28.10: «блок текстовой надписи беру, перетягиваю, он вытягивается, меняется пропорционально»)
function metalBlockGeo(un, n) {
  const s = (un.blk && un.blk.s) || 1, ls = metalBlockLines(un, n), h = ls.reduce((a, l) => a + (l[1] + 2.4) * s, 0);
  const ba = !un.blk && un.blkAuto;                         // каркас: колонка, переставленная раскладкой
  const x0 = un.blk ? un.blk.x : ba ? ba.x : SHEET_W - 90, y0 = un.blk ? un.blk.y : ba ? ba.y : SHEET_H - 12 - h - 2;
  return { x0, y0, x1: x0 + 86 * s, y1: y0 + h + 6, s, ls };
}
function metalBlockRect(un, n) { const g = metalBlockGeo(un, n); return [g.x0, g.y0, g.x1, g.y1]; }
// аксонометрия: место от раскладки или перетянутое рукой (un.isoOv {x, y, s})
function metalIsoGeo(un) { return un.isoOv || (un.lay && un.lay.iso && un.lay.iso.s >= 40 ? un.lay.iso : { x: SHEET_W - 88, y: 8, s: 82 }); }
function metalBlockSvg(o, k, ui) {
  const md = metalData(), un = metal && md.all.find(x => x.u === metalCur); if (!un || un.free) return '';   // свой лист — без колонки надписей
  const f = v => String(Math.round(v * 100) / 100), G = metalBlockGeo(un, drawN), x = o[0] + (G.x0 + 2) * k;
  let y = o[1] + G.y0 * k, s = '';
  for (const [t, h, warn] of G.ls) {
    y += (h + 2.4) * G.s * k;
    if (t[0] === '\u0001') {                                // легенда: цветная чёрточка и слово — в цвете своих размеров
      let lx = x; for (const [c, w] of JSON.parse(t.slice(1))) { s += `<path d="M${f(lx)} ${f(y - h * 0.3 * G.s * k)}h${f(5 * G.s * k)}" stroke="${c}" stroke-width="${f(0.5 * G.s * k)}"/><text x="${f(lx + 6 * G.s * k)}" y="${f(y)}" font-family="${DFONT}" font-size="${f(h * G.s * k)}" fill="${c}">${esc(w)}</text>`; lx += (8 + w.length * 2.5) * G.s * k; }
      continue;
    }
    s += `<text x="${f(x)}" y="${f(y)}" font-family="${DFONT}" font-size="${f(h * G.s * k)}" fill="${warn ? '#c0392b' : '#000000'}">${esc(t)}</text>`;
  }
  // каркас: расшифровка букв отверстий — своим блоком в месте, которое нашла раскладка
  if (un.frame && !un.general && un.lay && un.lay.leg) {
    let yy = o[1] + un.lay.leg.y * k;
    for (const t of legendLines(un, un.lay.leg.w)) { yy += 7.4 * k; s += `<text x="${f(o[0] + un.lay.leg.x * k)}" y="${f(yy)}" font-family="${DFONT}" font-size="${f(5 * k)}" fill="#000000">${esc(t)}</text>`; }
  }
  // увеличенный вид платика «А» в свободном месте листа (Алексей 27.10: на основном виде платик — точка, нечитаемо)
  if (!un.general && un.lay && un.lay.det) s += metalDetailSvg(un, o, k, un.lay.det);
  // аксонометрия: всё изделие серой дымкой, этот полуфабрикат выделен — в место, которое нашла раскладка
  if (un.svgSheet) s += tubeSheetSvg(un, o, k, ui);
  s += detailSvg(un, o, k, ui);                                // выносные элементы «А (2:1)»              // лист труб каркаса (полосы + картинка каркаса справа)
  const th = un.svgSheet ? null : metalThumb(un);
  const iso = metalIsoGeo(un);
  if (th) s += `<image href="${th}" x="${f(o[0] + iso.x * k)}" y="${f(o[1] + iso.y * k)}" width="${f(iso.s * k)}" height="${f(iso.s * k)}" preserveAspectRatio="xMidYMid meet"/>`;
  if (ui) {                                                 // на экране: колонку и аксонометрию можно тянуть, за правый нижний угол — растягивать
    const R = (b, x0, y0, x1, y1) => `<rect class="bh" data-b="${b}" x="${f(o[0] + x0 * k)}" y="${f(o[1] + y0 * k)}" width="${f((x1 - x0) * k)}" height="${f((y1 - y0) * k)}"/>` +
      grips4(`data-b="${b}s"`, o[0] + x0 * k, o[1] + y0 * k, o[0] + x1 * k, o[1] + y1 * k);
    s += R('blk', G.x0, G.y0, G.x1, G.y1);
    if (th) s += R('iso', iso.x, iso.y, iso.x + iso.s, iso.y + iso.s);
    if (un.svgSheet) { const tI = tubeIsoGeo(un); s += R('iso', tI.x, tI.y, tI.x + tI.s, tI.y + tI.s); }   // картинка рамки на листе труб — тоже блок
    // лист труб: каждая полоса — блок, тянется мышью за любое своё место
    // выбран инструмент — блок трубы не перехватывает щелчки: они идут размеру / выноске

    if (un.svgSheet && un.tgRect && !drawTool) for (const key in un.tgRect) { const r = un.tgRect[key]; s += `<rect class="bh" data-b="tg:${esc(key)}" x="${f(o[0] + r[0] * k)}" y="${f(o[1] + r[1] * k)}" width="${f((r[2] - r[0]) * k)}" height="${f((r[3] - r[1]) * k)}"/>` + grips4(`data-b="tgs:${esc(key)}"`, o[0] + r[0] * k, o[1] + r[1] * k, o[0] + r[2] * k, o[1] + r[3] * k); }
  }
  // общий вид: выноски с номерами позиций на аксонометрии — те же номера, что в списке (Алексей 27.10)
  // общий вид: номер позиции — одной цифрой без кружка, от неё тонкие линии ко всем таким деталям (Алексей 19.11: «ёжик из
  // десяти кружков с пятёркой сбивает — одна пятёрка и стрелки к поручням»)
  // Общий вид: позиции на аксонометрии — «полка с номером и выноска» (Алексей 23.11, «по-чертёжному»): полки стоят в одну
  // линию — левые друг под другом у левого края картинки, правые — у правого; порядок сверху вниз как у деталей, поэтому
  // выноски не пересекаются. Каждую полку можно взять и перетащить отдельно (un.ipos — место в долях картинки).
  if (th && un.general && un.thumbMap) {
    const img = p => [o[0] + (iso.x + p[0] * iso.s) * k, o[1] + (iso.y + p[1] * iso.s) * k], GAP = 8 / iso.s, items = [];
    for (const x of md.units) {
      const ps = (x.inst || [(x.mbox || x.box).getCenter(V3())]).map(pt => un.thumbMap(pt));
      const mx = ps.reduce((a, p) => a + p[0], 0) / ps.length, my = ps.reduce((a, p) => a + p[1], 0) / ps.length;
      items.push({ x, ps, mx, my, key: String(unitPos(x)), txt: String(unitPos(x)) });
    }
    for (const side of [0, 1]) {                             // 0 — левая линия, 1 — правая
      const col = items.filter(it => (it.mx >= 0.5 ? 1 : 0) === side).sort((a, b) => a.my - b.my); if (!col.length) continue;
      let y = Math.max(0.04, Math.min(col[0].my, 0.96 - GAP * (col.length - 1)));
      for (const it of col) { y = Math.max(y, it.my - GAP * 2); it.q = [side ? 0.985 : 0.015, y]; y += GAP; }   // одна линия, шаг 8 мм
      const over = col[col.length - 1].q[1] - 0.96; if (over > 0) for (const it of col) it.q[1] -= over;
    }
    un.ipRect = {}; un.ipOut = null;
    for (const it of items) {
      const hand = un.ipos && un.ipos[it.key]; if (hand) it.q = hand.slice();
      const right = it.q[0] >= 0.5, Q = img(it.q), w = (it.txt.length * 2.9 + 2) * k, xa = right ? Q[0] - w : Q[0] + w;   // полка — от линии внутрь картинки
      for (const p of it.ps) { const P = img(p); s += `<path d="M${f(xa)} ${f(Q[1])}L${f(P[0])} ${f(P[1])}" stroke="#000000" stroke-width="${f(0.16 * k)}" fill="none"/><circle cx="${f(P[0])}" cy="${f(P[1])}" r="${f(0.55 * k)}" fill="#000000"/>`; }
      s += `<path d="M${f(Q[0])} ${f(Q[1])}L${f(xa)} ${f(Q[1])}" stroke="#000000" stroke-width="${f(0.25 * k)}" fill="none"/>` +
        `<text x="${f((Q[0] + xa) / 2)}" y="${f(Q[1] - 1.2 * k)}" font-family="${DFONT}" font-size="${f(5 * k)}" font-weight="bold" fill="#000000" text-anchor="middle" stroke="#ffffff" stroke-width="${f(0.8 * k)}" paint-order="stroke">${esc(it.txt)}</text>`;
      un.ipRect[it.key] = it.q.slice();
      if (ui && (it.q[0] < 0 || it.q[0] > 1 || it.q[1] < 0.03 || it.q[1] > 1)) { const xs = [Q[0], xa], u0 = un.ipOut || (un.ipOut = [1e9, 1e9, -1e9, -1e9]); u0[0] = Math.min(u0[0], ...xs); u0[2] = Math.max(u0[2], ...xs); u0[1] = Math.min(u0[1], Q[1] - 7 * k); u0[3] = Math.max(u0[3], Q[1] + 2 * k); }
      if (ui) s += `<rect class="nh" data-b="ip:${esc(it.key)}" x="${f(Math.min(Q[0], xa) - 2)}" y="${f(Q[1] - 6.5 * k)}" width="${f(w + 4)}" height="${f(8.5 * k)}"/>`;
    }    if (ui && un.ipOut) {                                  // рамка блока аксонометрии вместе с вынесенными полками
      const a = img([0, 0]), b = img([1, 1]), u0 = un.ipOut, x0 = Math.min(a[0], u0[0]) - 3, y0 = Math.min(a[1], u0[1]) - 3, x1 = Math.max(b[0], u0[2]) + 3, y1 = Math.max(b[1], u0[3]) + 3;
      s += `<rect class="vfr" x="${f(x0)}" y="${f(y0)}" width="${f(x1 - x0)}" height="${f(y1 - y0)}"/>`;
    }
  }  return s;
}
// увеличенный вид платика: рисуется по данным модели (габарит платика, отверстия внутри него), не по рёбрам сцены.
// Масштаб 1:1 (платик до 50 мм) или 1:2; подпись «А (1:1) — платик 30×30×2, N шт.», отверстия «⌀5 под саморез»
function metalDetailSvg(un, o, k, det) {
  const f = v => String(Math.round(v * 100) / 100);
  const groups = new Map();
  for (const sh of (un.sheets || []).filter(x => !isCap(x))) { const key = sh.name + '|' + sh.size; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(sh); }
  let s = '', y0 = det.y, L = 'А';
  for (const [, list] of groups) {
    const sh = list[0], sz = sh.box.getSize(V3()), [A1, A2] = ['x', 'y', 'z'].filter(a => a !== sh.thin);
    const w = sz[A1], h = sz[A2], sc = Math.max(w, h) <= 50 ? 1 : 2, W = w / sc, H = h / sc;
    const x0 = det.x + 14, yy = y0 + 16;                     // поле слева под размер высоты, сверху — заголовок и размер ширины
    const X = v => o[0] + (x0 + (v - sh.box.min[A1]) / sc) * k, Y = v => o[1] + (yy + (sh.box.max[A2] - v) / sc) * k;
    s += `<text x="${f(o[0] + det.x * k)}" y="${f(o[1] + (y0 + 5) * k)}" font-family="${DFONT}" font-size="${f(5 * k)}" fill="#000000">${esc(L + ' (1:' + sc + ') — ' + sh.name + ' ' + sh.size + ', ' + list.length + ' ' + ML('nuts'))}</text>`;
    s += `<rect x="${f(X(sh.box.min[A1]))}" y="${f(Y(sh.box.max[A2]))}" width="${f(W * k)}" height="${f(H * k)}" fill="none" stroke="#000000" stroke-width="${f(0.3 * k)}"/>`;
    // отверстия платика: (а) свои — круги в контуре панели (hc, оси панели → мир через ax); (б) крепёж, проходящий через
    // платик, любого владельца (саморезы столешницы лежат в её блоке, не в каркасе). Зенковка — паз с круглой траекторией (cu)
    const bx = sh.box.clone().expandByScalar(1), po = M.objs[sh.i], ax = po.ax;
    const P2W = (x, y) => ax ? WP(ax[0] + x * ax[3] + y * ax[6], ax[1] + x * ax[4] + y * ax[7], ax[2] + x * ax[5] + y * ax[8]) : null;
    const hs = [];
    for (const hc of po.hc || []) { const c = P2W(hc[0], hc[1]); if (c) hs.push({ hh: { d: hc[2] * 2, dep: 0, name: '' }, c, own: true }); }
    const sinks = (po.cu || []).map(cut => { const tr = (cut.tr || []).find(e => e[0] === 3); return tr ? { c: P2W(tr[5], tr[6]), r: tr[7], n: cut.n, s: cut.s } : null; }).filter(Boolean);
    for (const q of (M.holes || []).map(h => ({ hh: { d: h[6], dep: h[7], name: (M.hnames || [])[h[8]] || '' }, a: WP(h[0], h[1], h[2]), e: WP(h[3], h[4], h[5]) }))) {
      q.c = q.a.clone().lerp(q.e, 0.5);
      if (bx.containsPoint(q.a) || bx.containsPoint(q.e) || bx.containsPoint(q.c)) hs.push(q);
    }
    const notes = [];
    for (const q of hs) {
      const cx = X(q.c[A1]), cy = Y(q.c[A2]), r = q.hh.d / 2 / sc * k;
      s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="none" stroke="#1f5fbf" stroke-width="${f(0.3 * k)}"/><path d="M${f(cx - r - 1.5 * k)} ${f(cy)}L${f(cx + r + 1.5 * k)} ${f(cy)}M${f(cx)} ${f(cy - r - 1.5 * k)}L${f(cx)} ${f(cy + r + 1.5 * k)}" stroke="#1f5fbf" stroke-width="${f(0.18 * k)}"/>`;
      const nm = cleanFast(q.hh.name), own = q.own || /^отв/i.test(nm);
      // зенковка — паз с круглой траекторией в том же месте: имя и обозначение паза из модели
      const sk = sinks.find(z => z.c && z.c.distanceTo(q.c) <= 1);   // зенковка — только соосная (саморез в 2 мм рядом — не её)
      if (sk && sk.r > 0) s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(sk.r / sc * k)}" fill="none" stroke="#1f5fbf" stroke-width="${f(0.18 * k)}" stroke-dasharray="${f(1.2 * k)} ${f(0.6 * k)}"/>`;
      const t = '⌀' + fmtN(q.hh.d) + (sk ? ', ' + sk.n + (sk.s ? ' (' + sk.s + ')' : '') + (sk.r > 0 ? ' ⌀' + fmtN(Math.round(sk.r * 20) / 10) : '') : '') + (own ? '' : ' ' + ML('under') + ' ' + nm.charAt(0).toLowerCase() + nm.slice(1)); if (!notes.includes(t)) notes.push(t);
      // положение отверстия от краёв платика (если не по центру)
      const dx = q.c[A1] - sh.box.min[A1], dy = q.c[A2] - sh.box.min[A2];
      if (Math.abs(dx - w / 2) > 0.5) s += dimLine([X(sh.box.min[A1]), Y(sh.box.min[A2]) + 7 * k], [cx, Y(sh.box.min[A2]) + 7 * k], Math.round(dx), k, f);
      if (Math.abs(dy - h / 2) > 0.5) s += dimLine([X(sh.box.max[A1]) + 7 * k, Y(sh.box.min[A2])], [X(sh.box.max[A1]) + 7 * k, cy], Math.round(dy), k, f, true);
    }
    s += dimLine([X(sh.box.min[A1]), Y(sh.box.max[A2]) - 5 * k], [X(sh.box.max[A1]), Y(sh.box.max[A2]) - 5 * k], Math.round(w), k, f);
    s += dimLine([X(sh.box.min[A1]) - 5 * k, Y(sh.box.max[A2])], [X(sh.box.min[A1]) - 5 * k, Y(sh.box.min[A2])], Math.round(h), k, f, true);
    notes.forEach((t, i) => { s += `<text x="${f(o[0] + det.x * k)}" y="${f(o[1] + (yy + H + 14 + i * 6) * k)}" font-family="${DFONT}" font-size="${f(5 * k)}" fill="#000000">${esc(ML('detHole') + ' ' + t)}</text>`; });
    y0 += 16 + H + 14 + notes.length * 6 + 6;
    L = String.fromCharCode(L.charCodeAt(0) + 1);
  }
  return s;
}
// ---------- листы труб каркаса (Алексей 19.11): каждая труба с отверстиями / гайками / платиками — горизонтальной полосой ----------
// в настоящих пропорциях, по граням: на грани то, что на ней видно кружком / пластью; над гранью — цепочка от левого торца и
// длина трубы, под гранью — что это и сколько. Одинаковые трубы каркаса — одна полоса «N шт.». Рисуется по данным, не камерой.
function tubeFaces(g) {
  const b = g.fu.boxes[g.k], s = b.getSize(V3()), la = ['x', 'y', 'z'].reduce((p, q) => s[q] > s[p] ? q : p, 'x'), cr = ['x', 'y', 'z'].filter(a => a !== la);
  const faces = [];
  for (const A of cr) {
    const B = cr.find(a => a !== A);
    // винт в заклёпочную гайку — одно отверстие (под гайку): соосный с гайкой винт отдельной строкой не идёт
    const hA = g.hs.filter(h => axName(h.e.clone().sub(h.a)).replace('-', '') === A), nutsA = hA.filter(h => /гайк/i.test(h.name));
    const hs = hA.filter(h => /гайк/i.test(h.name) || !nutsA.some(n => Math.abs(n.a[la] - h.a[la]) < 1 && Math.abs(n.a[B] - h.a[B]) < 1)), sh = g.sh.filter(x => x.thin === A);
    if (hs.length || sh.length) faces.push({ A, B, hs, sh });
  }
  return { b, s, la, faces, L: s[la] };
}
const TUBE_SC = [2.5, 4, 5, 7.5, 10, 15, 20], TUBE_W = 238;   // длинная труба — не шире 238 мм листа (справа картинка каркаса)
function tubeScale(list) { const L = Math.max(...list.map(g => tubeFaces(g).L)); return TUBE_SC.find(n => L / n <= TUBE_W) || 20; }
// что на грани: группы одинакового (отверстие / гайка / платик) — текст и точки на полосе (вдоль трубы от левого торца, поперёк)
function tubeNotes(g, F) {
  const R = tubeFaces(g), b = R.b, c = b.getCenter(V3()), sz = R.s, out = new Map();
  for (const h of F.hs) {
    const nut = /гайк/i.test(h.name), nm = cleanFast(h.name), thru = segIn(h.a, h.e, b, 0.3) >= sz[F.A] - 1;
    const mid = h.a.clone().lerp(h.e, 0.5), side = ML('side')[(mid[F.A] < c[F.A] ? '-' : '') + F.A];
    let t = nut ? nm + ' (' + ML('holes') + ' ⌀' + fmtN(h.d) + '), ' + ML('onside') + ' ' + side
      : '⌀' + fmtN(h.d) + ' ' + (thru ? ML('thru') : ML('nothru') + ', ' + side) + (nm && !/^отв/i.test(nm) ? ', ' + ML('under') + ' ' + nm.charAt(0).toLowerCase() + nm.slice(1) : '');
    // не по оси грани — словами: «центр — 29 от грани сзади» (на узкой полосе размер нечитаем; Алексей 19.11: «поймут ли, что 29 до центра»)
    const offB = h.a[F.B] - b.min[F.B];
    if (Math.abs(offB - sz[F.B] / 2) > 1) t += '; ' + ML('ctrFrom') + ' ' + fmtN(Math.round(offB * 10) / 10) + ' ' + ML('fromEdge') + ' ' + ML('side')['-' + F.B];
    if (!out.has(t)) out.set(t, { t, nut, hole: !nut, pts: [] });
    out.get(t).pts.push([h.a[R.la] - b.min[R.la], h.a[F.B] - b.min[F.B]]);
  }
  for (const s of F.sh) {
    const t = s.name + ' ' + s.size;
    if (!out.has(t)) out.set(t, { t, pl: true, pts: [] });
    out.get(t).pts.push([s.c[R.la] - b.min[R.la], s.c[F.B] - b.min[F.B]]);
  }
  return [...out.values()].map(o => Object.assign(o, { txt: o.pts.length + ' ' + (o.hole ? ML('holes') + ' ' : ML('nuts') + ' ') + o.t }));
}
// высота полосы с размерами и подписями (мм листа): платики — ряд сверху; отверстия — ряд снизу; длина — ниже; подписи — строками
// выступ платиков за полосу трубы (мм листа), сверху и снизу: платик 40 на трубе 40 торчит на всю ширину (19.11: заголовок
// следующей трубы и габарит ложились на платики)
function tubeOv(g, F, sc) {
  const R = tubeFaces(g), W = R.s[F.B]; let t = 0, b = 0;
  for (const p of F.sh) { t = Math.max(t, (p.box.max[F.B] - R.b.min[F.B] - W) / sc); b = Math.max(b, (R.b.min[F.B] - p.box.min[F.B]) / sc); }
  return [Math.max(0, t), Math.max(0, b)];
}
function tubeFaceH(g, F, sc, first) {
  const R = tubeFaces(g), ov = tubeOv(g, F, sc);
  return (F.sh.length ? 9 : 3) + ov[0] + R.s[F.B] / sc + ov[1] + (F.hs.length ? 9 : 3) + (first ? 6 : 0) + 5.6 * tubeNotes(g, F).length + 5;
}
function tubeBlockH(g, sc) { const R = tubeFaces(g); return 9 + R.faces.reduce((a, F, i) => a + tubeFaceH(g, F, sc, i === 0), 0) + 3; }
function tubeSheetSvg(un, o, k, ui) {
  const f = v => String(Math.round(v * 100) / 100), scSheet = un.tsc || tubeScale(un.tg), X0 = 14;
  let sc = scSheet;                                          // масштаб текущей полосы: общий листа или свой (блок растянули за уголок)
  const T = (x, y, t, sz, bold, anchor) => `<text x="${f(o[0] + x * k)}" y="${f(o[1] + y * k)}" font-family="${DFONT}" font-size="${f((sz || 5) * k)}" fill="#000000"${bold ? ' font-weight="bold"' : ''}${anchor ? ` text-anchor="${anchor}"` : ''}>${esc(t)}</text>`;
  const line = (x1, y1, x2, y2, w, dash) => `<path d="M${f(o[0] + x1 * k)} ${f(o[1] + y1 * k)}L${f(o[0] + x2 * k)} ${f(o[1] + y2 * k)}" stroke="#000000" stroke-width="${f((w || 0.25) * k)}"${dash ? ` stroke-dasharray="${f(3 * k)} ${f(0.8 * k)} ${f(0.5 * k)} ${f(0.8 * k)}"` : ''} fill="none"/>`;
  const P = (x, y) => [o[0] + x * k, o[1] + y * k];
  const r1 = v => Math.round(v * 10) / 10;
  // цепочка от левого торца по местам xs (мм модели), ряд на высоте yy; выносные — до полосы (yEdge)
  const chain = (xs, L, yy, yEdge) => {
    const pts = [0, ...[...new Set(xs.map(r1))].sort((a, b) => a - b), r1(L)].filter((v, i, a) => i === 0 || v - a[i - 1] > 0.05);
    let s = line(X0, yy, X0, yEdge, 0.12);
    for (let i = 1; i < pts.length; i++) {
      const a = X0 + pts[i - 1] / sc, b2 = X0 + pts[i] / sc;
      s += dimLine(P(a, yy), P(b2, yy), fmtN(r1(pts[i] - pts[i - 1])), k, f) + line(b2, yy, b2, yEdge, 0.12);
    }
    return s;
  };
  // лист одной трубы рамки — без строки-подсказки про номера каркаса; масштаб — мелко в углу
  let s = un.one ? '' : T(X0, 12, ML('tubesHint') + ' 1:' + fmtN(sc), 4.2), y = 18;   // лист труб рамки — без подсказки про каркас; масштаб — в заголовке каждой полосы
  const VB2 = { x: 'left', y: 'top', z: 'front' };
  un.tgRect = {}; un.tgSnap = [];                            // tgSnap — точки, к которым липнут размер и выноска рукой (торцы, центры отверстий)
  // один лист — одна-две трубы: полосы не у самого верха, а от трети листа (Алексей 23.11: «поставлены на верх чертежа»)
  if (un.one) y = Math.max(18, (SHEET_H - un.tg.reduce((a, g) => a + tubeBlockH(g, sc), 0)) / 3);
  for (const g of un.tg) {
    const gS0 = s.length, gY0 = y, gOf = (un.tpos && un.tpos['k' + g.k]) || [0, 0];
    sc = (un.tscG && un.tscG['k' + g.k]) || scSheet;
    const gKey = 'k' + g.k, fY = [];
    const R = tubeFaces(g), mat = M.mnames[M.objs[g.fu.tubes[g.k]].mn] || '', len = R.L / sc;
    s += T(X0, y + 5, ML('tubeN').replace(/^./, c => c.toUpperCase()) + ' ' + g.N + ' — ' + mat + ', L=' + fmtN(r1(R.L)) + ' — ' + fqK(g.qty) + (un.one || sc !== scSheet ? '   М 1:' + fmtN(sc) : ''), 5, true);
    y += 9;
    R.faces.forEach((F, fi) => {
      const nHand = (un.tdim || []).filter(d => d.key === gKey && d.fi === fi).length;   // размеры рукой — рядами над полосой: под них место
      const h = R.s[F.B] / sc, ov = tubeOv(g, F, sc), yS = y + (F.sh.length ? 9 : 3) + ov[0] + (nHand ? 6 * nHand + 2 : 0);   // верх полосы — ниже выступа платиков и их ряда размеров
      fY[fi] = { yS, h };
      for (const [pos, lab] of [[0, 'торец'], [R.L, 'торец']]) un.tgSnap.push({ key: gKey, fi, mm: r1(pos), cr: r1(R.s[F.B] / 2), x: X0 + pos / sc + gOf[0], y: yS + h / 2 + gOf[1], lab });
      for (const hh of F.hs) { const pos = hh.a[R.la] - R.b.min[R.la], cr = hh.a[F.B] - R.b.min[F.B]; un.tgSnap.push({ key: gKey, fi, mm: r1(pos), cr: r1(cr), x: X0 + pos / sc + gOf[0], y: yS + h - cr / sc + gOf[1], lab: /гайк/i.test(hh.name) ? cleanFast(hh.name) : '⌀' + fmtN(hh.d) }); }
      for (const p of F.sh) { const pos = p.c[R.la] - R.b.min[R.la], cr = p.c[F.B] - R.b.min[F.B]; un.tgSnap.push({ key: gKey, fi, mm: r1(pos), cr: r1(cr), x: X0 + pos / sc + gOf[0], y: yS + h - cr / sc + gOf[1], lab: p.name || 'платик' }); }
      // полоса, осевая, подпись грани
      s += `<rect x="${f(o[0] + X0 * k)}" y="${f(o[1] + yS * k)}" width="${f(len * k)}" height="${f(h * k)}" fill="none" stroke="#000000" stroke-width="${f(0.35 * k)}"/>`;
      const nOff = new Set(F.hs.filter(hh => Math.abs(hh.a[F.B] - (R.b.min[F.B] + R.b.max[F.B]) / 2) > 1).map(hh => r1(hh.a[F.B] - R.b.min[F.B]))).size;
      s += line(X0 - 3, yS + h / 2, X0 + len + 3, yS + h / 2, 0.15, true) + T(X0 + len + 6 + (nOff && h >= 10 ? 12 + nOff * 8 : 0), yS + h / 2 + 1.6, ML('m_view') + ' ' + ML('v_' + VB2[F.A]), 4);   // подпись грани — правее размеров «до центра»
      for (const p of F.sh) {
        const x1 = (p.box.min[R.la] - R.b.min[R.la]) / sc, x2 = (p.box.max[R.la] - R.b.min[R.la]) / sc, y1 = (p.box.min[F.B] - R.b.min[F.B]) / sc, y2 = (p.box.max[F.B] - R.b.min[F.B]) / sc;
        s += `<rect x="${f(o[0] + (X0 + x1) * k)}" y="${f(o[1] + (yS + h - y2) * k)}" width="${f((x2 - x1) * k)}" height="${f((y2 - y1) * k)}" fill="none" stroke="#000000" stroke-width="${f(0.2 * k)}" stroke-dasharray="${f(1 * k)} ${f(0.6 * k)}"/>`;
      }
      for (const hh of F.hs) {
        const cx = X0 + (hh.a[R.la] - R.b.min[R.la]) / sc, cy = yS + h - (hh.a[F.B] - R.b.min[F.B]) / sc, r = Math.max(0.5, hh.d / 2 / sc), c = P(cx, cy);
        s += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r * k)}" fill="none" stroke="#000000" stroke-width="${f(0.25 * k)}"/>`;
        if (/гайк/i.test(hh.name)) s += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f((r + 0.6) * k)}" fill="none" stroke="#000000" stroke-width="${f(0.15 * k)}"/>`;
        s += line(cx - r - 1, cy, cx + r + 1, cy, 0.12) + line(cx, cy - r - 1, cx, cy + r + 1, 0.12);
      }
      // сверху — платики, снизу — отверстия и гайки, ещё ниже — длина трубы (размеры друг друга не перебивают; Алексей 19.11)
      if (F.sh.length) s += chain(F.sh.map(p => p.c[R.la] - R.b.min[R.la]), R.L, yS - ov[0] - 5, yS - ov[0]);
      let yB = yS + h + ov[1];                               // ниже полосы и выступа платиков
      if (F.hs.length) { s += chain(F.hs.map(hh => hh.a[R.la] - R.b.min[R.la]), R.L, yB + 5, yS + h); yB += 9; } else yB += 3;
      if (fi === 0) { s += line(X0, yS + h, X0, yB + 3, 0.12) + line(X0 + len, yS + h, X0 + len, yB + 3, 0.12) + dimLine(P(X0, yB + 2), P(X0 + len, yB + 2), fmtN(r1(R.L)), k, f); yB += 6; }
      // отверстие не по оси грани — размер поперёк, справа от полосы
      const off = [...new Set(F.hs.filter(hh => Math.abs(hh.a[F.B] - (R.b.min[F.B] + R.b.max[F.B]) / 2) > 1).map(hh => r1(hh.a[F.B] - R.b.min[F.B])))];
      // выносные: от центра отверстия и от края трубы до размера — видно, что меряется до центра сверления (Алексей 19.11, «29»)
      if (h >= 10) off.forEach((v, i) => {                     // узкая полоса — размер словами в подписи
        const xx = X0 + len + 12 + i * 8, hh = F.hs.find(q => Math.abs(r1(q.a[F.B] - R.b.min[F.B]) - v) < 0.06), hx = hh ? X0 + (hh.a[R.la] - R.b.min[R.la]) / sc : X0 + len;
        s += line(hx, yS + h - v / sc, xx + 1.5, yS + h - v / sc, 0.12) + line(X0 + len, yS + h, xx + 1.5, yS + h, 0.12) + dimLine(P(xx, yS + h), P(xx, yS + h - v / sc), fmtN(v), k, f, true);
      });
      // подписи с выносками: строка под размерами, от неё тонкие линии к каждому такому элементу (одна подпись — все такие)
      // от каждого элемента — отвес вниз до строки подписи, по строке черта от крайнего левого до крайнего правого, текст справа.
      // Строки: ближняя к полосе — с самым правым элементом; отвесы нижних строк левее текста верхних — линии не режут текст
      let yy = yB + 4.6;
      for (const n of tubeNotes(g, F).sort((a, b) => Math.max(...b.pts.map(p => p[0])) - Math.max(...a.pts.map(p => p[0])))) {
        const xs = n.pts.map(p => X0 + p[0] / sc), x1 = Math.min(...xs), x2 = Math.max(...xs);
        for (const p of n.pts) { const px = X0 + p[0] / sc, py = yS + h - p[1] / sc; s += line(px, py, px, yy - 1.2, 0.13) + `<circle cx="${f(o[0] + px * k)}" cy="${f(o[1] + py * k)}" r="${f(0.45 * k)}" fill="#000000"/>`; }
        s += line(x1, yy - 1.2, x2 + 2, yy - 1.2, 0.13) + T(x2 + 2.6, yy, n.txt, 4.2);
        yy += 5.6;
      }
      y = yy + 1;
    });
    y += 3;
    // размеры и выноски, поставленные рукой на этой трубе (Алексей 23.11: «в каждом блоке я могу менять размеры, добавлять
    // выноски»): размер — между двумя точками грани (торец / центр отверстия), число — из модели; ряды — над полосой
    const rowN = {};
    (un.tdim || []).forEach((d, di) => {
      if (d.key !== gKey || !fY[d.fi]) return;
      const Fy = fY[d.fi], n = (rowN[d.fi] = (rowN[d.fi] || 0) + 1), yy = Fy.yS - 4 - 6 * n - (d.off || 0), xa = X0 + Math.min(d.a, d.b) / sc, xb = X0 + Math.max(d.a, d.b) / sc;
      s += line(xa, Fy.yS, xa, yy - 1.5, 0.12) + line(xb, Fy.yS, xb, yy - 1.5, 0.12) + dimLine(P(xa, yy), P(xb, yy), esc(d.text || fmtN(r1(Math.abs(d.b - d.a)))), k, f);
      if (ui) s += `<rect class="nh" data-b="td:${di}" x="${f(o[0] + xa * k)}" y="${f(o[1] + (yy - 5.5) * k)}" width="${f((xb - xa) * k)}" height="${f(7 * k)}"/>`;
    });
    (un.tnote || []).forEach((nn, ni) => {
      if (nn.key !== gKey || !fY[nn.fi]) return;
      const Fy = fY[nn.fi], px = X0 + nn.mm / sc, py = Fy.yS + Fy.h - nn.cr / sc, qx = px + nn.q[0], qy = py + nn.q[1], w = Math.max(...nn.txt.map(z => String(z).length)) * 2.3 + 2, right = nn.q[0] >= 0;
      s += line(px, py, qx, qy, 0.15) + line(qx, qy, qx + (right ? w : -w), qy, 0.15) + `<circle cx="${f(o[0] + px * k)}" cy="${f(o[1] + py * k)}" r="${f(0.5 * k)}" fill="#000000"/>`;
      nn.txt.forEach((tx, ti) => { s += T(right ? qx + 1 : qx - w + 1, qy - 1.3 + ti * 5.4, tx, 4.4); });
      if (ui) s += `<rect class="nh" data-b="tn:${ni}" x="${f(o[0] + (right ? qx : qx - w) * k)}" y="${f(o[1] + (qy - 5.5) * k)}" width="${f(w * k)}" height="${f((nn.txt.length * 5.4 + 2) * k)}"/>`;
    });
    // полоса трубы со всеми её размерами и подписями — блок: стоит со своим смещением (тянется мышью), рамка — для захвата
    const part = s.slice(gS0); s = s.slice(0, gS0) + `<g transform="translate(${f(gOf[0] * k)} ${f(gOf[1] * k)})">` + part + '</g>';
    un.tgRect['k' + g.k] = [X0 - 4 + gOf[0], gY0 - 1 + gOf[1], Math.min(SHEET_W - 100, X0 + len + 46) + gOf[0], y - 2 + gOf[1]];
  }
  return s + tubeIsoSvg(un, o, k);
}
// справа на листе труб: каркас в аксонометрии, трубы этого листа выделены; номер трубы — одна цифра, от неё линии ко всем таким
// картинка рамки на листе труб: по умолчанию справа вверху, 104 мм; перетянута / растянута рукой — un.isoOv
function tubeIsoGeo(un) { return un.isoOv || { x: SHEET_W - 8 - 104, y: 14, s: 104 }; }
function tubeIsoSvg(un, o, k) {
  const th = metalThumb(un); if (!th) return '';
  const f = v => String(Math.round(v * 100) / 100), tg0 = tubeIsoGeo(un), S = tg0.s, X = tg0.x, Y = tg0.y;   // место и размер — блок (тянуть, растягивать)
  let s = `<image href="${th}" x="${f(o[0] + X * k)}" y="${f(o[1] + Y * k)}" width="${f(S * k)}" height="${f(S * k)}" preserveAspectRatio="xMidYMid meet"/>`;
  const img = p => [o[0] + (X + p[0] * S) * k, o[1] + (Y + p[1] * S) * k], taken = [];
  for (const t of un.schemePts || []) {
    const mx = t.ps.reduce((a, p) => a + p[0], 0) / t.ps.length, my = t.ps.reduce((a, p) => a + p[1], 0) / t.ps.length;
    let a = Math.atan2(my - 0.5, mx - 0.5); if (!isFinite(a)) a = 0;
    let q;
    for (let i = 0; i < 40; i++) { const aa = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.15; q = [0.5 + 0.5 * Math.cos(aa), 0.5 + 0.5 * Math.sin(aa)]; if (!taken.some(z => Math.hypot(z[0] - q[0], z[1] - q[1]) * S < 8)) break; }
    taken.push(q);
    const Q = img(q);
    for (const p of t.ps) { const Pp = img(p); s += `<path d="M${f(Q[0])} ${f(Q[1])}L${f(Pp[0])} ${f(Pp[1])}" stroke="#1f5fbf" stroke-width="${f(0.18 * k)}" fill="none"/><circle cx="${f(Pp[0])}" cy="${f(Pp[1])}" r="${f(0.55 * k)}" fill="#1f5fbf"/>`; }
    s += `<text x="${f(Q[0])}" y="${f(Q[1] + 1.8 * k)}" font-family="${DFONT}" font-size="${f(5.2 * k)}" font-weight="bold" fill="#000000" text-anchor="middle" stroke="#ffffff" stroke-width="${f(0.8 * k)}" paint-order="stroke">${t.N}</text>`;
  }
  return s;
}// простой размер для увеличенного вида: линия со стрелками-засечками и числом посередине (единицы вывода)
function dimLine(a, b, txt, k, f, vert) {
  const t = 1.2 * k, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  let s = `<path d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}" stroke="#000000" stroke-width="${f(0.18 * k)}"/>`;
  for (const p of [a, b]) s += `<path d="M${f(p[0] - t)} ${f(p[1] + t)}L${f(p[0] + t)} ${f(p[1] - t)}" stroke="#000000" stroke-width="${f(0.35 * k)}"/>`;
  s += vert ? `<text x="${f(mx - 1.2 * k)}" y="${f(my)}" font-family="${DFONT}" font-size="${f(4 * k)}" fill="#000000" text-anchor="middle" transform="rotate(-90 ${f(mx - 1.2 * k)} ${f(my)})">${txt}</text>`
            : `<text x="${f(mx)}" y="${f(my - 1.2 * k)}" font-family="${DFONT}" font-size="${f(4 * k)}" fill="#000000" text-anchor="middle">${txt}</text>`;
  return s;
}
function metalBlockLines(un, n) {
  const md = metalData(), page = md.all.indexOf(un) + 1;
  const sz = b => { const s = b.getSize(V3()); return [s.x, s.y, s.z].map(v => Math.round(v)).join('×'); };
  // количество на весь заказ: «Количество изделий» × сколько таких в одном изделии — одним числом, без умножения (Алексей 27.10)
  const Q = metalK(), fq = fqK;
  // один размер шрифта на всю колонку (5 мм, не меньше), крупнее — только заголовок (Алексей 27.10)
  const F = 5;
  let lines = [[unitTitle(un), 7]];
  if (!un.general && !un.svgSheet) lines.push([ML('qty') + ': ' + (un.qtyOv != null ? un.qtyOv : fq(un.qty || 1)), F]);   // вписанное рукой — как есть
  if (un.general) {                                         // спецификация: листы-полуфабрикаты и покупной крепёж (по именам из модели)
    for (const x of md.units) lines.push([(unitDes(x) ? '' : x.no + '.  ') + unitTitle(x) + (x.loose ? '' : ' — ' + sz(x.mbox || x.box)) + ' — ' + fq(x.qty || 1), F]);   // обозначение из модели — оно же номер позиции на аксонометрии
    const cnt = new Map();
    // сборка каркасов: болт стяжки проходит через два каркаса — считается по самим болтам (не по отверстиям каждого каркаса),
    // шайбы и гайки — из его комплекта в модели
    const tieN = new Set((un.ties || []).map(t => cleanFast(t.name)));
    for (const x of md.units) for (const h of x.holes) { const n = cleanFast(h.name); if (!n || /^отв/i.test(n) || tieN.has(n)) continue; cnt.set(n, (cnt.get(n) || 0) + (x.qty || 1)); }
    // комплект стяжки — полным именем из модели (без поставщика и артикула): «Гайка М10 6 цб» не сливается с заклёпочной «Гайка М10»
    const kitName = s => { const w = String(s || '').replace(/^\[[^\]]*\]\s*/, '').trim().split(/\s+/); if (w.length > 1 && w[w.length - 1].length >= 12 && /\d/.test(w[w.length - 1])) w.pop(); return w.join(' '); };
    if (un.kits) for (let i = 0; i < parts.length; i++) if (M.objs[i] && M.objs[i].k === 'f' && un.kits.has(parts[i].h[0])) { const n = kitName(M.objs[i].n); cnt.set(n, (cnt.get(n) || 0) + 1); }
    for (const x of md.units) for (const L of x.legs || []) { const n = String(L.name).replace(/^\[[^\]]*\]\s*/, '').split(',')[0].trim(); cnt.set(n, (cnt.get(n) || 0) + (x.qty || 1)); }
    for (const [n, c] of cnt) lines.push([n + ' — ' + fq(c), F]);
  }
  // крепёж этой детали (Алексей 19.11: «на общем написал — и в таблицу каждого изделия: гайки, болты этой единицы»): по отверстиям
  // детали — заклёпочные гайки, болты опор, винты; болты стяжки — на общем виде (соединяют детали между собой)
  if (!un.general && !un.svgSheet) {
    const asm = (md.gen || []).find(x => x.assembly), tieN = new Set(((asm && asm.ties) || []).map(t => cleanFast(t.name))), cnt = new Map();
    for (const h of un.holes || []) { const n = cleanFast(h.name); if (!n || /^отв/i.test(n) || tieN.has(n)) continue; cnt.set(n, (cnt.get(n) || 0) + 1); }
    for (const L of un.legs || []) { const n = String(L.name).replace(/^\[[^\]]*\]\s*/, '').split(',')[0].trim(); cnt.set(n, (cnt.get(n) || 0) + 1); }
    if (cnt.size) { lines.push([ML('fastT') + ':', F]); for (const [n, c] of cnt) lines.push(['   ' + n + ' — ' + fq(c * (un.qty || 1)), F]); }
  }
  const metals = [...new Set((un.general ? md.units : [un]).map(x => x.metal).filter(Boolean))];
  // материал — только трубы, каждая своей строкой; листы платиков / заглушек не перечисляются
  const mats = un.general ? [...new Set(md.units.flatMap(x => x.pmats || x.mats))] : (un.pmats || un.mats);
  // лист сборочной единицы из труб: таблица деталей (обозначение — как в модели; без обозначения — замечание в проверке)
  const tp = !un.general && !un.svgSheet && un.hasProf && !un.frame ? unitParts(un) : [];
  if (tp.length) {
    const uk = dLang === 'uk';
    // строка короткая, чтобы не рвалась: материал — заголовком группы (один раз), в строке — обозначение, длина, штук, рез концов
    let last = null;
    for (const r of tp.slice().sort((p, q) => p.mat.localeCompare(q.mat) || p.d.localeCompare(q.d, undefined, { numeric: true }))) {
      if (r.mat !== last) { lines.push([r.mat + ':', F]); last = r.mat; }
      lines.push([(r.d ? r.d + ' ' : '') + 'L=' + fmtN(r.l) + ' — ' + fq(r.n * (un.qty || 1)) + (r.cuts && r.cuts[0] !== null && r.cuts[1] !== null ? ', ' + (uk ? 'різ' : 'рез') + ' ' + r.cuts[0] + '°/' + r.cuts[1] + '°' : ''), F]);
    }
  } else { lines.push([ML('mat') + ':', F]); for (const m of mats) lines.push(['   ' + m, F]); }
  if (metals.length) lines.push([ML('metalprop') + ': ' + metals.join(', '), F]);
  // покраска — только если задана (замечание «не задана» — в окне проверки, не на листе)
  // покраска не задана — красной строкой на листе, чтобы подрядчик не пропустил (Алексей 19.11, поручень из г/к листа)
  if (un.paint) lines.push([ML('paint') + ': ' + un.paint, F]); else if (un.stainless) lines.push([ML('paint') + ': ' + ML('nopaintneed'), F]);
  else if (!un.general) lines.push([ML('paint') + ': ' + ML('paintask'), F, true]);
  // торцы — всегда явно: заглушка в модели → заглушить, иначе — не глушить (Алексей 27.10)
  if (!un.general && un.hasProf) lines.push([(un.sheets || []).some(s => s.endcap) ? ML('capsWeld') : (un.sheets || []).some(s => /заглуш/i.test(s.name)) ? ML('capsYes') : ML('capsNo'), F]);   // у детали из листа торцов труб нет
  if (un.hasStar || dims.some(d => d.mk === un.u && !d.hid && d.fx && d.fx.ref)) lines.push([ML('refnote'), F]);
  // легенда цветов размеров — если на листе есть цветные (каркас 20+ труб и листы труб — чёрные)
  { const cs = new Set(dims.filter(d => d.mk === un.u && !d.hid && d.auto === true).map(d => d.col)); const lg = [['#1f5fbf', dLang === 'uk' ? 'присадка' : 'присадка'], ['#d9822b', dLang === 'uk' ? 'приварне' : 'приварное'], ['#a12a2a', dLang === 'uk' ? 'габарит' : 'габарит']].filter(q => cs.has(q[0])); if (lg.length > 1 && !metalBW()) lines.push(['\u0001' + JSON.stringify(lg), F]); }          // ГОСТ 2.307 п. 4.3: есть «*» — надпись «* Размеры для справок»
  if (un.general) lines.push([ML('kitsN') + ': ' + Q, 6]);   // внизу общего вида — «Таких комплектов: 3» (Алексей 19.11)
  // опоры: на видах два габарита — по металлу и с опорой (Алексей 27.10); масштаб, «лист N из M», «от базы» сняты — их даёт отчёт
  // длинная строка — переносом по словам в ширину колонки (знак ≈ 0,5 высоты шрифта)
  return lines.flatMap(([t, h, warn]) => {
    if (t[0] === '\u0001') return [[t, h, warn]];
    const max = Math.floor(84 / (h * 0.5)), out = []; let cur = '';
    for (const wd of String(t).split(' ')) { if (cur && (cur + ' ' + wd).length > max) { out.push(cur); cur = wd; } else cur = cur ? cur + ' ' + wd : wd; }
    if (cur) out.push(cur);
    return out.map(q => [q, h, warn]);
  });
}
// цвет RAL по номеру из свойства «Краска» («RAL 9005», «ral 7024», «порошковая RAL 7016») — справочник ходовых; нет — null
const RAL = { 1013: 0xe3d9c6, 1015: 0xe6d2b5, 1023: 0xf7b500, 2004: 0xe25303, 3000: 0xa72920, 3003: 0x8d1d2c, 3020: 0xc1121c, 5002: 0x00387b, 5005: 0x004f7c,
  5010: 0x0e4c7c, 6005: 0x114232, 6018: 0x57a639, 7004: 0x9b9b9b, 7016: 0x383e42, 7021: 0x2f3234, 7022: 0x4b4d46, 7024: 0x45494e, 7030: 0x8b8c7a,
  7035: 0xc5c7c4, 7037: 0x7a7b7a, 7040: 0x9da3a6, 7042: 0x8d9295, 7045: 0x8f9695, 7047: 0xc8c8c7, 8014: 0x382c1e, 8017: 0x442f29, 8019: 0x3d3635,
  9001: 0xe9e0d2, 9003: 0xf4f4f4, 9005: 0x0a0a0d, 9006: 0xa1a1a0, 9007: 0x878581, 9010: 0xf7f9ef, 9011: 0x1c1c21, 9016: 0xf1f0ea };
function ralColor(s) { const m = /ral\D*(\d{4})/i.exec(String(s || '')); return m && RAL[+m[1]] !== undefined ? RAL[+m[1]] : null; }
// картинка изделия: изометрия всего металла, свой полуфабрикат в цвете покраски (или синим), остальное — светло-серым
function metalThumb(un) {
  if (un.thumb !== undefined) return un.thumb;
  un.thumb = '';
  const rotKeep = metalRotQ; metalRot(null);                // аксонометрия — изделие как есть, без поворота под лист
  try {
    const md = metalData(), all = new Set(), mine = new Set(un.svgSheet ? un.hiParts : un.general ? (un.many ? un.gunits.flatMap(x => x.pi) : []) : un.pi);
    if (un.svgSheet) for (const i of un.tubeOf.pi) all.add(i);   // лист труб — только этот каркас, трубы листа выделены
    else for (const t of md.tops) for (const i of partsUnder(t)) all.add(i);
    const GRAY = new THREE.MeshBasicMaterial({ color: 0xd3d8de, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    // цвет — покраска из свойства (RAL по справочнику), осветлённая «в дымке», рёбра видны; нет покраски — синий (Алексей 27.10)
    const paint = un.paint || (un.general ? (md.units.find(x => x.paint) || {}).paint : '') || '';
    const ral = ralColor(paint), hiCol = ral != null ? new THREE.Color(ral).lerp(new THREE.Color(0xffffff), 0.5).getHex() : (un.general && !un.many ? 0xc9d0d8 : 0x8fb6ea);
    const HI = new THREE.MeshBasicMaterial({ color: hiCol, side: THREE.DoubleSide });
    const vis = [], mats = [], lines = [], box = new THREE.Box3();
    root.updateMatrixWorld(true);
    parts.forEach((p, i) => {
      vis.push([p.g, p.g.visible]); p.g.visible = all.has(i); if (!p.g.visible) return;
      box.expandByObject(p.g);
      const on = un.general && !un.many ? true : mine.has(i);   // общий вид при нескольких подрядчиках — выделен свой комплект
      for (const m of p.meshes) { mats.push([m, m.material]); m.material = on ? HI : GRAY; }
      p.g.traverse(o => { if (o.isLineSegments) { lines.push([o, o.visible]); o.visible = on && o.material === EDGE; } });
    });
    // ракурс чуть развёрнут от чистой изометрии и ниже — труба читается объёмной, а не «жирным маркером» (Алексей 27.10)
    const yw = 0.95, pt = 0.48, dir = new THREE.Vector3(Math.cos(pt) * Math.sin(yw), Math.sin(pt), Math.cos(pt) * Math.cos(yw));
    const c = box.getCenter(V3()), R0 = box.getSize(V3()).length() / 2 + 10;
    const ca = new THREE.OrthographicCamera(-R0, R0, R0, -R0, 0.1, R0 * 6);
    ca.position.copy(c).addScaledVector(dir, R0 * 3); ca.up.set(0, 1, 0); ca.lookAt(c); ca.updateMatrixWorld();
    // кадр — впритык к изделию (по углам его рамки на картинке), квадрат с полями 3 %
    let ex = 0; const inv = ca.matrixWorldInverse;
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const q = new THREE.Vector3(x, y, z).applyMatrix4(inv); ex = Math.max(ex, Math.abs(q.x), Math.abs(q.y));
    }
    ex *= 1.03; ca.left = -ex; ca.right = ex; ca.top = ex; ca.bottom = -ex; ca.updateProjectionMatrix();
    { const inv2 = inv.clone(), ex2 = ex; un.thumbMap = v => { const q = v.clone().applyMatrix4(inv2); return [(q.x / ex2 + 1) / 2, 1 - (q.y / ex2 + 1) / 2]; }; }   // точка модели → доля картинки
    // схема труб: точка каждой трубы с номером — середина её тела (в мире, модель без поворота) → доля картинки
    if (un.svgSheet) {
      const fu = un.tubeOf;
      un.schemePts = un.tg.map(g => ({ N: g.N, ps: g.list.map(k => un.thumbMap(partBox(fu.tubes[k]).getCenter(V3()))) }));
    }
    const N = un.svgSheet ? 1200 : 700, rt = new THREE.WebGLRenderTarget(N, N), cc = rend.getClearColor(new THREE.Color()), cl = rend.getClearAlpha();
    rend.setRenderTarget(rt); rend.setClearColor(0xffffff, 0); rend.clear(); rend.render(scene, ca);   // фон прозрачный: картинку двигают / растягивают поверх видов (Алексей 19.11)
    const px = new Uint8Array(N * N * 4); rend.readRenderTargetPixels(rt, 0, 0, N, N, px);
    rend.setRenderTarget(null); rend.setClearColor(cc, cl); rt.dispose();
    for (const [g, v] of vis) g.visible = v; for (const [m, mt] of mats) m.material = mt; for (const [o, v] of lines) o.visible = v;
    const cv2 = document.createElement('canvas'); cv2.width = cv2.height = N; const g2 = cv2.getContext('2d'), im = g2.createImageData(N, N);
    for (let y = 0; y < N; y++) im.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4);   // кадр снизу вверх
    g2.putImageData(im, 0, 0);
    g2.clearRect(0, 0, N, 5); g2.clearRect(0, N - 5, N, 5); g2.clearRect(0, 0, 5, N); g2.clearRect(N - 5, 0, 5, N);   // край кадра — пустой (в отчёте была видна черта)
    un.thumb = cv2.toDataURL('image/png');
  } catch (e) { console.error('картинка изделия:', e); }
  metalRot(rotKeep);
  need();
  return un.thumb;
}
// комплект: общий вид + все листы → один PDF в «5. Креслення\Дод. креслення\Метал» заказа (печать — локальный сервер)
// листы по одному в папку чертежей зоны — их по порядку имён берёт отчёт Федосова и ставит в свою рамку (Алексей 27.10:
// «для скорости — через шаблон Федосова», своя форматка потом). Номера продолжают то, что уже лежит в папке.
// лист SVG → картинка PNG (белый фон). Шрифт страницы в картинку не попадает — узкий системный Arial Narrow
function svgPng(svg, pxmm) {
  svg = svg.replace(/font-family="[^"]*"/g, 'font-family="Arial Narrow, Arial, sans-serif"');
  return new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = Math.round(SHEET_W * pxmm); c.height = Math.round(SHEET_H * pxmm);
      const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/png').split(',')[1]);
    };
    im.onerror = () => no(new Error('лист не нарисовался картинкой'));
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
// проверка модели при создании чертежей (Алексей 27.10): не останавливает, а показывает список — поправить в модели и
// выгрузить заново. Сейчас: винт без гайки на оси, две гайки в одном месте, полуфабрикат без покраски.
function metalChecks() {
  // координаты — в осях изделия (точки отверстий у полуфабриката лежат в осях его рамки)
  // точки отверстий у каждого полуфабриката — в осях его рамки; сравнивать между полуфабрикатами — в осях изделия
  const W = (v, un) => { const q = v.clone().sub(root.position); if (un && un.rot) q.applyQuaternion(un.rot.clone().invert()); return q; };
  const md = metalData(), out = [], P = (v, un) => { const q = W(v, un); return 'X ' + Math.round(q.x) + ', Y ' + Math.round(q.y) + ', Z ' + Math.round(q.z); };
  const all = []; for (const un of md.units) for (const h of un.holes) all.push({ un, h, a: W(h.a, un), e: W(h.e, un) });
  const nuts = all.filter(x => /гайк/i.test(x.h.name)), bolts = all.filter(x => /винт|болт/i.test(cleanFast(x.h.name)));
  for (const b of bolts) {
    const ax = b.e.clone().sub(b.a), L = ax.length(); if (L < 0.1) continue; ax.normalize();
    const hit = nuts.some(n => { const v = n.a.clone().sub(b.a), t = v.dot(ax); return t > -5 && t < L + 5 && v.addScaledVector(ax, -t).length() < 1.5; });
    if (!hit) out.push(unitTitle(b.un) + ' — ' + cleanFast(b.h.name) + ' (' + P(b.h.a, b.un) + '): ' + ML('c_nonut'));
  }
  for (let i = 0; i < nuts.length; i++) for (let j = i + 1; j < nuts.length; j++)
    if (nuts[i].a.distanceTo(nuts[j].a) < 0.5) out.push(unitTitle(nuts[i].un) + ' — ' + cleanFast(nuts[i].h.name) + ' (' + P(nuts[i].h.a, nuts[i].un) + '): ' + ML('c_twonuts'));
  for (const un of md.units) if (!un.paint && !un.stainless) out.push(unitTitle(un) + ': ' + ML('nopaint'));   // нержавейку не красят
  // отверстие не по оси своей трубы (смещение > 1 мм поперёк) — на листе размер поставлен, но это надо проверить в модели
  for (const un of md.units) {
    if (!un.hasProf) continue;                              // у деталей из листа оси трубы нет
    const mains = un.mains && un.mains.length ? un.mains : [un.box];
    for (const h of un.holes) {
      const q = holeAt(un, h), host = mains.reduce((best, x) => x.distanceToPoint(q.c) < best.distanceToPoint(q.c) ? x : best, mains[0]);
      const s = host.getSize(V3()), la = ['x', 'y', 'z'].reduce((p, k) => s[k] > s[p] ? k : p, 'x'), ha = axName(q.ax).replace('-', '');
      for (const a of ['x', 'y', 'z']) {
        if (a === la || a === ha) continue;
        const off = Math.abs(q.c[a] - (host.min[a] + host.max[a]) / 2);
        if (off > 1 && off < s[a]) out.push(unitTitle(un) + ' — ' + cleanFast(h.name) + ' (' + P(h.a, un) + '): ' + ML('c_offax') + ' ' + fmtN(Math.round(off * 10) / 10) + ' ' + ML('c_mm'));
      }
    }
  }
  for (const un of md.units) {
    if (un.loose || un.tubeDet) continue;
    if (!unitDes(un)) out.push(unitTitle(un) + ': ' + (dLang === 'uk' ? 'немає позначення в моделі — постав «складальну одиницю» і прожени розстановку позицій' : 'нет обозначения в модели — поставь «сборочную единицу» и прогони расстановку позиций'));
    const nd = (un.tubes || []).filter(i => M.objs[i] && M.objs[i].pf && !M.objs[i].d).length;
    if (nd) out.push(unitTitle(un) + ': ' + (dLang === 'uk' ? 'труб без позначення' : 'труб без обозначения') + ' — ' + nd);
  }
  for (const un of md.own) { const hn = dims.filter(d => d.mk === un.u && !d.hid && d.text != null && !d.ang && String(d.text) !== String(d.auto === true && d.text0 != null ? d.text0 : dimModelNum(d))); for (const d of hn) out.push(unitTitle(un) + ': ' + (dLang === 'uk' ? 'число розміру змінено вручну' : 'число размера изменено вручную') + ' — ' + dimModelNum(d) + ' → ' + d.text); }
  for (const un of md.own) { const lost = ovLost(un); if (lost.length) out.push(unitTitle(un) + ': ' + (dLang === 'uk' ? 'загубилися правки розмірів — елемент змінено або видалено з моделі' : 'потерялись правки размеров — элемент изменён или удалён из модели') + ' (' + lost.length + ')'); }
  return out;
}
// окно со списком замечаний (или «замечаний нет»)
function metalCheckBox(list) {
  let el = $('mcheck');
  if (!el) { el = document.createElement('div'); el.id = 'mcheck'; document.body.appendChild(el);
    el.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:60;max-width:760px;max-height:60vh;overflow:auto;background:#fff;color:#222;border:1px solid #c9d2dc;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.25);padding:16px 18px;font:14px system-ui,sans-serif'; }
  el.innerHTML = '<b></b><ol style="margin:10px 0 12px 18px;padding:0"></ol><button>OK</button>';
  el.firstChild.textContent = list.length ? ML('c_title') + ' (' + list.length + ')' : ML('c_none');
  for (const s of list) { const li = document.createElement('li'); li.textContent = s; li.style.margin = '4px 0'; el.children[1].appendChild(li); }
  el.lastChild.onclick = () => el.remove();
}
async function metalReport() {
  if (!LOCAL) { toast('в этой странице нет папки заказа — перевыгрузите проект из Базиса'); return; }
  // папка «Метал» в чертежах отчёта (Алексей 27.10) — общая на заказ: свои листы поверх прежних, чужие зоны не трогаем (catName)
  const dir = LOCAL.order + '\\5. Креслення\\Чертежи для отчета(wmf)\\Метал', got = await catFiles(dir);
  if (!got) return;
  const md = metalData(), cur = metalCur, av = cur !== null ? (md.all.find(x => x.u === cur) || {}).actV : 0; let n = 0;
  const A = await metalAuditAll(); if (!metalAskBad(A.bad)) return 0;
  for (const un of md.own.filter(x => !sheetGone(x))) {
    // картинкой PNG 15 точек на мм (6000 точек в ширину): отчёт переводил SVG в картинку 2000 точек — было размыто (27.10)
    const b64 = await svgPng(svgBW(A.svgs.get(un.u) || metalSheetSvg(un)), 15), name = catName(got, unitTitle(un).replace(/\.+$/, ''), '.png');
    try { await srv('/draw/save', { dir, name, b64 }); if (!got.some(f => f.name === name)) got.push({ name }); n++; }
    catch (e) { toast('не сохранилось: ' + e.message); break; }
  }
  metalBackTo(cur, av);
  toast('в отчёт Федосова — листов ' + n + ' (папка «Метал»' + (md.group ? ', подрядчик ' + md.group : '') + ')');
  const cl = metalChecks().concat(A.bad); if (cl.length) metalCheckBox(cl);
  return n;
}
function metalPdfHtml(svgs) {
  const md = metalData(), pages = [], cur = metalCur, av = cur !== null ? (md.all.find(x => x.u === cur) || {}).actV : 0;
  for (const un of md.own.filter(x => !sheetGone(x))) pages.push(svgBW((svgs && svgs.get(un.u)) || metalSheetSvg(un)));
  metalBackTo(cur, av);
  return '<!doctype html><html><head><meta charset="utf-8">' +
    `<link href="https://fonts.googleapis.com/css2?family=${DFONT.replace(/ /g, '+')}&display=block" rel="stylesheet">` +
    '<style>@page{size:420mm 297mm;margin:0}html,body{margin:0}.pg{width:420mm;height:297mm;display:flex;align-items:center;justify-content:center;break-after:page;overflow:hidden}' +
    '.pg:last-child{break-after:auto}.pg svg{width:400mm;height:283mm}</style></head><body>' + pages.map(s => `<div class="pg">${s}</div>`).join('') + '</body></html>';
}
async function metalPdf(suffix) {
  if (!LOCAL) { toast('в этой странице нет папки заказа — перевыгрузите проект из Базиса'); return; }
  const md = metalData(), A = suffix ? { svgs: null, bad: [] } : await metalAuditAll(); if (!metalAskBad(A.bad)) return null;
  const html = metalPdfHtml(A.svgs);
  const name = (M.title || 'изделие') + '_Чертежи металлоизделий' + (md.group ? ' — ' + md.group.replace(/[\\/:*?"<>|]/g, '_') : '') + (suffix || '') + '.pdf', dir = LOCAL.order + '\\5. Креслення\\Дод. креслення\\Метал';
  toast('собираю PDF: листов ' + md.own.length + '…');
  try { const r = await srv('/draw/pdf', { dir, name, html }); toast('PDF готов: ' + r.file); const cl = metalChecks(); if (cl.length) metalCheckBox(cl); return r.file; }
  catch (e) {
    // старый PDF открыт в просмотрщике — Windows не даёт его перезаписать: кладём рядом с хвостом «(новый)»
    if (!suffix && /использ|used by another|доступ/i.test(e.message)) return metalPdf(' (новый)');
    toast('PDF не собрался: ' + e.message); return null;
  }
}
// для самопроверки в невидимом браузере: данные, лист, размеры и выноски текущего листа
window.__metal = { data: () => metalData(), varMenu: v => { const b = document.createElement('button'); b.dataset.mu = v; const m = document.querySelector('[data-mu=bw]'); if (!m) return 'меню закрыто'; m.parentNode.appendChild(b); b.click(); b.remove(); return OV.vars.map((q, k) => (k === OV.cur ? '*' : '') + q.name).join(' | '); }, variant: (i, make) => { variantSwitch(i, make); return OV.vars.map((v, k) => (k === OV.cur ? '*' : '') + v.name).join(' | '); }, bw: s => svgBW(s), relay: () => metalRelay(metalData().all.find(x => x.u === metalCur)), merge: (src, dst) => { const o = metalData().own.filter(x => x.one), A = o.find(x => x.name === src), B = o.find(x => x.name === dst); if (!A || !B) return 'нет листа'; tubeMergeSet(A, B); return metalData().own.filter(x => x.one && !sheetGone(x)).map(x => x.name).join(' | '); }, auditAll: async () => (await metalAuditAll()).bad, audit: async u => { const un = metalData().all.find(x => x.u === u); const cur = metalCur, av = cur !== null ? (metalData().all.find(x => x.u === cur) || {}).actV : 0; const r = await metalAudit(un); metalBackTo(cur, av); return r; }, parts: () => metalData().units.map(u => [unitTitle(u), unitParts(u)]), lines: () => metalBlockLines(metalData().all.find(x => x.u === metalCur), drawN).map(x => x[0]), geo: () => { const un = metalData().all.find(x => x.u === metalCur), R = v => Math.round(v * 10) / 10, vw = metalViews(un); return { n: drawN, views: vw.map(w => [w.v, R(w.px), R(w.py), metalViewRect(w).map(R).join(' ')]), iso: (g => [R(g.x), R(g.y), R(g.s)])(metalIsoGeo(un)), blk: metalBlockRect(un, drawN).map(R), grp: metalGroup(un, vw).map(w => w.v) }; }, dragGrp: (dx, dy) => { const un = metalData().all.find(x => x.u === metalCur), vw = metalViews(un), P = {}; for (const w of vw) P[w.v] = [w.px, w.py]; metalDragGroup(un, metalGroup(un, vw).map(w => w.v), P, dx, dy); drawOverlay(); }, ov: () => OV, key: u => sheetKey(metalData().all.find(x => x.u === u)), ids: () => dims.filter(d => d.mk === metalCur && d.id).map(d => [d.id, d.hid ? 1 : 0, Math.round(d.off.length() * 10) / 10]), hide: id => { const d = dims.find(q => q.mk === metalCur && q.id === id); if (d) { pushUndo(); dimDelete(d); drawOverlay(); } return !!d; }, unhide: () => ovUnhide(metalData().all.find(x => x.u === metalCur)), state: () => freeState(), auto: () => autoDims(), undo: () => drawUndo(), lost: () => metalData().own.map(u => [u.name, ovLost(u)]).filter(x => x[1].length), show: (u, vi) => metalShow(u, vi), off: () => metalOff(),
  views: () => { const un = metalData().all.find(x => x.u === metalCur); return un ? { act: un.actV, n: drawN, stat: (un.stat || []).map(s => s.v), v: metalViews(un).map(w => [w.v, Math.round(w.px), Math.round(w.py)]) } : null; },
  move: (v, dx, dy) => { const un = metalData().all.find(x => x.u === metalCur), P = {}; for (const w of metalViews(un)) P[w.v] = [w.px, w.py]; metalDragView(un, v, P, dx, dy); drawOverlay(); },
  sheet: () => { const un = metalData().all.find(x => x.u === metalCur), av = un.actV, s = metalSheetSvg(un); metalBackTo(un.u, av); return s; },
  scale: n => metalApplyScale(metalData().all.find(x => x.u === metalCur), n), del: v => metalDelView(metalData().all.find(x => x.u === metalCur), v),
  dims: () => dims.filter(dimHere).filter(d => d.axis).map(d => [d.axis, Math.round(Math.abs(d.b.clone().sub(d.a).dot(AX[d.axis])))]), notes: () => mnotes.filter(n => n.mk === metalCur).map(n => n.txt.join(' / ')), svg: () => buildSVG(), pdf: () => metalPdf(), rep: () => metalReport(), chk: () => metalChecks(), grp: g => { metalOff(); metalGroupSel = g; return metalData().group; },
  // самопроверка инструментов листа: сечение по двум точкам сцены (сторона s, место на листе мм от середины, масштаб sN)
  sec: (a, b, s, pos, sN) => { const sc = { a: new THREE.Vector3(...a), b: new THREE.Vector3(...b), s, vdir: viewDir().clone(), fs: hideFac, letter: 'А', sN: sN || 0, rot: 0, pos, mk: metalCur }; Object.assign(sc, secCut(sc)); secs.push(sc); drawOverlay(); return sc.G.length; } };
// ---------- дерево листов металла в правой панели (ТЗ v3, п. 14): изделие → общий вид → сборочные единицы → их листы ----------
// Щелчок открывает лист. Значки: карандаш — на листе есть правки рукой, «!» — замечания по модели, глаз — есть скрытое.
const hasMetal = () => Object.values(M.nsemi || {}).some(a => (a || []).includes('Метал'));
const unitDes = un => [...new Set((un.same || [un.u]).map(u => (M.ndes || [])[u]).filter(Boolean))].join(', ');
let metalTreeHtml = '', metalTreeTm = null;
function metalTree() {
  const el = $('dTree'); if (!el) return;
  // Структура листов — разделами (Алексей 23.11: «металл так и висит, когда я на переходе текстуры / своём листе»): Металл,
  // Переход текстуры, Столярка, Свои листы. Раздел сворачивается щелчком по заголовку; открыл лист
  // другого вида — его раздел раскрывается, остальные сворачиваются. Нет листов — в разделе «пусто».
  const uk0 = dLang === 'uk', kind = texCur ? 'tex' : joinCur ? 'join' : freeNow() ? 'free' : metalCur !== null ? 'metal' : null;
  const OP = metalTree.open || (metalTree.open = { metal: true, tex: false, join: false, free: false });
  if (kind !== metalTree.kind) { metalTree.kind = kind; if (kind) for (const k of ['metal', 'tex', 'join', 'free']) OP[k] = k === kind; }
  const SEC = (k, title, n) => `<div class="dlh msec" data-sec="${k}"><i>${OP[k] ? '▾' : '▸'}</i><span>${esc(title)}</span><em>${n || (uk0 ? 'порожньо' : 'пусто')}</em></div>`;
  let h = '';
  const mHas = hasMetal();
  if (mHas && !metal) {                                     // листы ещё не считались — посчитать после отрисовки панели, один раз
    if (!metalTreeTm) metalTreeTm = setTimeout(() => { metalTreeTm = null; if (!drawOn) return; const keep = metalCur; metalData(); if (keep === null) metalRot(null); syncPanel(); }, 200);
  }
  if (mHas && metal) {
  if (!metalTree.chk || Date.now() - metalTree.at > 3000) { metalTree.chk = metalChecks(); metalTree.at = Date.now(); }
  // замечания — файлом рядом с правками листов (ТЗ v3, п. 0: чего нет в модели — «уточнить» на листе И запись в checks.json)
  if (LOCAL && freeLoaded) { const cj = JSON.stringify(metalTree.chk); if (cj !== metalTree.saved) { metalTree.saved = cj;
    srv('/draw/state', { dir: FREE_DIR, name: freeFile().replace(/\.json$/, '.checks.json'), data: JSON.stringify({ title: M.title || '', model: M.date || '', checks: metalTree.chk }, null, 1) }).catch(e => { metalTree.saved = null; console.warn('замечания не записались:', e.message); }); } }   // замечания — не чаще раза в 3 с (панель перерисовывается часто)
  const md = metalData(), chk = metalTree.chk, uk = dLang === 'uk';
  const offN = md.own.filter(sheetOff);
  const row = (un, lvl, title) => {
    if (sheetGone(un)) return '';
    const sk = sheetKey(un), e = sk && OV.sheets[sk], t = unitTitle(un);
    const edit = e && (e.dims || e.hand || e.vpos || e.vhide || e.vdel || e.extra || e.blk || e.isoOv || e.forceN), hid = (un.vhide || []).length || dims.some(d => d.mk === un.u && d.hid);
    const warn = chk.some(c => c.startsWith(t + ' ') || c.startsWith(t + ':')), ovl = un.aud && (un.aud.over || un.aud.edge);
    return `<div class="mtr${metalCur === un.u ? ' on' : ''}" data-mt="${un.u}" style="padding-left:${8 + lvl * 14}px" title="${esc(title)}"><span>${esc(title)}</span>` +
      (hid ? `<i class="mh" title="${uk ? 'є приховане' : 'есть скрытое'}">◌</i>` : '') + (edit ? `<i class="me" title="${uk ? 'є правки' : 'есть правки'}">✎</i>` : '') + (warn ? `<i class="mw" title="${uk ? 'є зауваження' : 'есть замечания'}">!</i>` : '') + (ovl ? `<i class="mo" title="${uk ? 'на аркуші накладення' : 'на листе наложения'}">▦</i>` : '') + '</div>';
  };
  let hm = '';
  const tubesOf = u => md.own.filter(x => x.tubeDet && (x.tubeOf === u || (x.tubeOf && x.tubeOf.u === u)));   // tubeOf — сам каркас или его номер
  const unitRow = (un, lvl) => { const d = unitDes(un); const ov = (() => { const sk = sheetKey(un), e = sk && OV.sheets[sk]; return e && e.title; })(); let s = row(un, lvl, (ov || (d ? d + ' ' : '') + un.name) + ((un.qty || 1) > 1 ? ' — ' + un.qty + ' ' + ML('nuts') : '')); for (const tq of tubesOf(un.u)) if (!sheetGone(tq)) s += row(tq, lvl + 1, unitTitle(tq).replace(un.name + ' — ', '')); return s; };
  const done = new Set();
  for (const g of md.gen) {
    const top = !g.assembly && g.top >= 0 ? ((M.ndes || [])[g.top] || '') + ' ' + (M.names[g.top] || '') : g.name;
    hm += `<div class="mtg">${esc(top.trim())}</div>` + row(g, 1, g.assembly ? g.name : (uk ? 'загальний вигляд' : 'общий вид'));
    const byDes = (p, q) => unitDes(p).localeCompare(unitDes(q), undefined, { numeric: true });   // порядок — по обозначениям из модели
    // порядок — как в комплекте: по обозначениям, либо переставленный рукой
    for (const un of md.units.filter(x => (g.gunits || []).includes(x))) { if (un.tubeDet || done.has(un.u)) continue; done.add(un.u); hm += unitRow(un, 1); }
  }
  for (const un of md.own) { if (un.general || un.tubeDet || done.has(un.u)) continue; done.add(un.u); hm += unitRow(un, 0); }
  if (offN.length) hm += `<div class="mtoff" title="${esc(offN.map(unitTitle).join('\n'))}">${uk ? 'приховані аркуші' : 'скрытые листы'} (${offN.length}) — ${uk ? 'повернути' : 'вернуть'}</div>`;
  h += SEC('metal', ML('metal'), md.own.filter(x => !sheetGone(x)).length) + (OP.metal ? hm : '');
  } else h += SEC('metal', ML('metal'), 0);
  const R2 = (cls, attr, on, title) => `<div class="mtr${on ? ' on' : ''}" ${attr} style="padding-left:22px" title="${esc(title)}"><span>${esc(title)}</span></div>`;
  // переход текстуры (группы шпона) и столярка (рамочные фасады) — те же листы, что в выпадающих меню ленты
  let TX = [], JN = [];
  try { if (M.objs.some(o => o.up && /Шпон/.test(String(o.up['Подбор текстуры'] || '')))) TX = texBuild(); } catch (e) { console.warn('переход текстуры:', e.message); }
  try { if (Object.values(M.nsemi || {}).some(a => (a || []).includes('Столярка'))) JN = joinBuild(); } catch (e) { console.warn('столярка:', e.message); }
  h += SEC('tex', ML('tex'), TX.length); if (OP.tex) for (const x of TX) h += R2('', `data-tx="${x.g}"`, texCur && texCur.g === x.g, ML('t_grp') + ' ' + x.g + ' — ' + x.panels.length + ' ' + ML('nuts') + ' · ' + x.mat);
  h += SEC('join', uk0 ? 'Столярка' : 'Столярка', JN.length); if (OP.join) for (const x of JN) h += R2('', `data-jn="${x.u}"`, joinCur && joinCur.u === x.u, x.name + ' — ' + x.facs.length + ' ' + joinFacWord(x.facs.length));
  h += SEC('free', uk0 ? 'Свої аркуші' : 'Свои листы', freeUnits.length); if (OP.free) for (const x of freeUnits) h += R2('', `data-fr="${x.u}"`, metalCur === x.u, x.name);
  if (h === metalTreeHtml && el.firstChild) return;
  metalTreeHtml = h; el.innerHTML = h;
  el.querySelectorAll('[data-sec]').forEach(q => { q.onclick = () => { OP[q.dataset.sec] = !OP[q.dataset.sec]; metalTreeHtml = ''; metalTree(); }; });
  el.querySelectorAll('[data-tx]').forEach(q => { q.onclick = () => texShow(+q.dataset.tx); });
  el.querySelectorAll('[data-jn]').forEach(q => { q.onclick = () => joinShow(+q.dataset.jn); });
  el.querySelectorAll('[data-fr]').forEach(q => { q.onclick = () => metalShow(+q.dataset.fr); });
  el.querySelectorAll('[data-mt]').forEach(q => {
    q.onclick = () => { const u = +q.dataset.mt; if (metalCur !== u) metalShow(u); };
    q.oncontextmenu = e => {                                 // правая кнопка по листу — «Удалить лист»
      e.preventDefault(); e.stopPropagation();
      const un = metalData().own.find(x => x.u === +q.dataset.mt); if (!un) return;
      let m = $('mtmenu'); if (!m) { m = document.createElement('div'); m.id = 'mtmenu'; document.body.appendChild(m); addEventListener('pointerdown', ev => { if (!m.contains(ev.target)) m.style.display = 'none'; }); }
      const sib = un.one ? metalData().own.filter(x => x.one && x.tubeOf === un.tubeOf && x !== un && !sheetGone(x)) : [];
      m.innerHTML = `<button data-a="ren">${uk0 ? 'Перейменувати' : 'Переименовать'}</button>` +
        (un.tubeDet || un.general ? '' : `<button data-a="up">${uk0 ? 'Вище' : 'Выше'}</button><button data-a="down">${uk0 ? 'Нижче' : 'Ниже'}</button>`) +
        `<button data-a="rep">${uk0 ? 'У звіт Федосова (цей аркуш)' : 'В отчёт Федосова (этот лист)'}</button>` +
        `<button data-a="del">${uk0 ? 'Видалити аркуш' : 'Удалить лист'}</button>` +
        sib.map((x, i) => `<button data-a="m${i}">${esc((uk0 ? 'Об’єднати з: ' : 'Объединить с: ') + x.name)}</button>`).join('') +
        (un.one && un.tg.length > 1 ? `<button data-a="split">${uk0 ? 'Розділити на окремі аркуші' : 'Разделить на отдельные листы'}</button>` : '');
      m.style.cssText = `display:block;left:${Math.min(e.clientX, innerWidth - 250)}px;top:${Math.min(e.clientY, innerHeight - 34 * (6 + sib.length))}px`;
      m.querySelectorAll('button').forEach(b => { b.onclick = () => {
        m.style.display = 'none'; const a = b.dataset.a;
        if (a === 'ren') sheetRename(un); else if (a === 'up') sheetMove(un, -1); else if (a === 'down') sheetMove(un, 1); else if (a === 'rep') sheetToReport(un);
        else if (a === 'del') sheetSetOff(un, true); else if (a === 'split') tubeMergeSet(un, null); else tubeMergeSet(un, sib[+a.slice(1)]);
      }; });
    };
  });
  const back = el.querySelector('.mtoff'); if (back) back.onclick = () => { for (const un of metalData().own.filter(sheetOff)) sheetSetOff(un, false); };
}
// ---------- проверка листа по картинке (ТЗ чертежей металла v3, п. 10.6) ----------
// Лист рисуется в картинку двумя слоями — только надписи и всё остальное; точки, где чернила обоих слоёв совпали, — наложение
// (текст на размерной линии, выноска через число, надпись на контуре). Плюс: что вышло за лист, сколько поля занято видами,
// как заполнены четыре четверти рабочего поля (лист без правой колонки надписей и аксонометрии).
async function metalAudit(un, ready) {
  const PX = 4, W = SHEET_W * PX, H = Math.round(SHEET_H * PX), svg = ready || metalSheetSvg(un);
  const layer = async css => {
    const s = svg.replace(/<svg([^>]*)>/, (m, a) => `<svg${a}><style>${css}</style>`);
    const img = new Image(), url = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
    await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('картинка листа не собралась')); img.src = url; });
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H); URL.revokeObjectURL(url);
    const d = g.getImageData(0, 0, W, H).data, ink = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) ink[i] = d[4 * i] + d[4 * i + 1] + d[4 * i + 2] < 540 ? 1 : 0;
    return ink;
  };
  const T = await layer('*{visibility:hidden} text{visibility:visible}'), L = await layer('text{visibility:hidden}');
  // наложения: совпавшие точки собираются в пятна (клетка 3 мм), пятно меньше 6 точек — касание хвостика буквы, не в счёт
  const cell = 3 * PX, spots = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (T[y * W + x] && L[y * W + x]) { const k = Math.floor(x / cell) + ',' + Math.floor(y / cell); spots.set(k, (spots.get(k) || 0) + 1); }
  const over = [...spots.entries()].filter(e => e[1] >= 6).map(e => { const [cx, cy] = e[0].split(',').map(Number); return { x: Math.round((cx + 0.5) * 3), y: Math.round((cy + 0.5) * 3), px: e[1] }; });
  // номера позиций на аксонометрии стоят на теле детали с белой обводкой — это не наложение
  { const ig = un.svgSheet ? null : metalIsoGeo(un); if (ig) for (let i = over.length - 1; i >= 0; i--) if (over[i].x > ig.x - 6 && over[i].x < ig.x + ig.s + 6 && over[i].y > ig.y - 6 && over[i].y < ig.y + ig.s + 6) over.splice(i, 1); }
  // край листа: чернила в полосе 1 мм у края — что-то вылезло
  let edge = 0; const m = PX;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x < m || y < m || x >= W - m || y >= H - m) && (T[y * W + x] || L[y * W + x])) edge++;
  // рабочее поле — левее колонки надписей и аксонометрии; четверти — доля клеток 5 мм с чернилами
  const tb = metalBlockRect(un, drawN), iso = un.svgSheet ? null : metalIsoGeo(un), fx1 = Math.min(tb[0], iso ? iso.x : SHEET_W) - 4, fx0 = 6, fy0 = 6, fy1 = SHEET_H - 6;
  const q = [0, 0, 0, 0], qn = [0, 0, 0, 0], C = 5 * PX;
  for (let y = fy0 * PX; y < fy1 * PX; y += C) for (let x = fx0 * PX; x < fx1 * PX; x += C) {
    let any = 0; for (let yy = y; yy < y + C && !any; yy++) for (let xx = x; xx < x + C; xx++) if (T[yy * W + xx] || L[yy * W + xx]) { any = 1; break; }
    const k = (x < (fx0 + fx1) / 2 * PX ? 0 : 1) + (y < (fy0 + fy1) / 2 * PX ? 0 : 2); q[k] += any; qn[k]++;
  }
  const vw = metalViews(un).map(metalViewRect), area = vw.reduce((a, r) => a + Math.max(0, Math.min(r[2], fx1) - Math.max(r[0], fx0)) * Math.max(0, Math.min(r[3], fy1) - Math.max(r[1], fy0)), 0);
  return { sheet: unitTitle(un), n: drawN, fill: Math.round(100 * area / ((fx1 - fx0) * (fy1 - fy0))), quads: q.map((v, i) => Math.round(100 * v / Math.max(1, qn[i]))), edge, over };
}
// все листы комплекта — в картинки с проверкой; строки замечаний по листам, у которых текст лёг на линии или что-то вышло за край.
// Заодно отдаёт сами картинки листов — выдача (отчёт / PDF) берёт их отсюда и не рисует второй раз.
async function metalAuditAll() {
  const md = metalData(), cur = metalCur, av = cur !== null ? (md.all.find(x => x.u === cur) || {}).actV : 0, uk = dLang === 'uk', svgs = new Map(), bad = [];
  for (const un of md.own.filter(x => !sheetGone(x))) {
    const sv = metalSheetSvg(un); svgs.set(un.u, sv);
    try {
      const r = await metalAudit(un, sv); un.aud = { over: r.over.length, edge: r.edge, fill: r.fill };
      if (r.over.length) bad.push(unitTitle(un) + ': ' + (uk ? 'накладень тексту на лінії' : 'наложений текста на линии') + ' — ' + r.over.length + ' (' + (uk ? 'біля' : 'около') + ' ' + r.over.slice(0, 3).map(o => o.x + '×' + o.y).join(', ') + ' ' + (uk ? 'мм від лівого верхнього кута' : 'мм от левого верхнего угла') + ')');
      if (r.edge) bad.push(unitTitle(un) + ': ' + (uk ? 'щось вийшло за край аркуша' : 'что-то вышло за край листа'));
    } catch (e) { console.warn('проверка листа:', e.message); }
  }
  metalBackTo(cur, av); metalTreeHtml = ''; syncPanel();
  return { svgs, bad };
}
// ТЗ v3, п. 10.6: лист с наложениями не выдаётся молча — список таких листов и вопрос
function metalAskBad(bad) {
  if (!bad.length) return true;
  metalCheckBox(bad);
  return confirm((dLang === 'uk' ? 'На аркушах є накладення (список — у вікні). Видати все одно?' : 'На листах есть наложения (список — в окне). Выдать всё равно?'));
}
// Варианты (ТЗ v3, п. 12): сохранённые наборы правок листов металла. Переключение — правки одного варианта снимаются, листы
// строятся автоматикой заново и получают правки другого. «Новый чистый» — автоматика без правок, старые варианты не трогаются.
function variantSwitch(i, make) {
  if (!metal) return;
  ovCaptureAll(); OV.vars[OV.cur].metal = OV.sheets;
  if (make) { OV.vars.push({ name: (dLang === 'uk' ? 'Варіант ' : 'Вариант ') + (OV.vars.length + 1), metal: make === 'copy' ? JSON.parse(JSON.stringify(OV.sheets)) : {} }); i = OV.vars.length - 1; }
  if (i < 0 || i >= OV.vars.length) return;
  OV.cur = i; OV.sheets = OV.vars[i].metal || (OV.vars[i].metal = {});
  const all = metal.units.slice(); for (const g in metal.views) all.push(...(metal.views[g].gen || []));
  for (const un of all) {                                   // всё, что на листах от прежнего варианта, — снять
    for (const dm of dims.filter(d => d.mk === un.u)) removeDim(dm);
    for (let k = mnotes.length - 1; k >= 0; k--) if (mnotes[k].mk === un.u) mnotes.splice(k, 1);
    for (let k = secs.length - 1; k >= 0; k--) if (secs[k].mk === un.u) secs.splice(k, 1);
    for (const key of MU_KEYS) un[key] = key === 'forceN' ? 0 : null;
    un.ovInit = false; un.lay = null; un.given = new Set(); un.tgiven = {}; un.aud = null;
  }
  metal.tmSig = null; undoS.length = 0; redoS.length = 0;
  const keep = metalCur; tubeMergeApply(); for (const g in metal.views) delete metal.views[g];
  const md = metalData(), tgt = md.own.find(x => x.u === keep && !sheetGone(x)) || md.own.find(x => !sheetGone(x));
  if (tgt) metalShow(tgt.u);
  metalTreeHtml = ''; syncPanel(); freeSaveSoon();
  toast((dLang === 'uk' ? 'варіант: ' : 'вариант: ') + OV.vars[OV.cur].name);
}
// ---------- выносной элемент (ТЗ чертежей металла v3, п. 15; ГОСТ 2.305 п. 8) ----------
// Кружок на виде → отдельный блок «А (2:1)» с тем же местом крупнее. Рисуется из настоящих линий вида (не картинкой):
// линии вида берутся один раз и хранятся от середины вида, поэтому блок живёт при сдвиге вида; сменился масштаб листа или
// модель — берутся заново. Блок тянется, масштаб — за уголок (по ряду), правая кнопка — удалить. Хранится в правках листа.
const DET_LET = 'АБВГДЕЖИКЛМНПРСТ', DET_T = [0.2, 0.5, 1, 2, 2.5, 4, 5, 10];   // DET_T — «1:N» выносного элемента (0,5 = 2:1)
const detCache = new WeakMap(); let detT = null, detQ = 0, detSel = null;   // detSel — выбранный выносной элемент (Delete — удалить)
window.addEventListener('keydown', e => {
  if ((e.key !== 'Delete' && e.key !== 'Backspace') || !detSel || !drawOn || !metal || metalCur === null || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
  const un = metalData().all.find(q => q.u === metalCur), i = un && un.dets ? un.dets.indexOf(detSel) : -1; if (i < 0) { detSel = null; return; }
  e.preventDefault(); pushUndo(); un.dets.splice(i, 1); detSel = null; drawOverlay();
});
const detLabel = (d, n) => { const t = n / d.S; return d.letter + ' (' + (t >= 1 ? '1:' + fmtN(Math.round(t * 100) / 100) : fmtN(Math.round(100 / t) / 100) + ':1') + ')'; };
function detailLines(un, d, lazy) {
  const n = drawN, vw = metalViews(un), w = vw.find(q => q.v === d.v); if (!w) return null;
  const sig = n + '|' + d.v + '|' + (un.lay ? un.lay.n : 0);
  let c = detCache.get(d); if (c && c.sig === sig) return c;
  if (detBusy) return c || null;
  // во время перерисовки листа камеру трогать нельзя — линии снимаются сразу после неё, блок дорисуется следующим проходом
  if (lazy) { if (!detQ) detQ = setTimeout(() => { detQ = 0; if (metalCur === un.u && (un.dets || []).includes(d)) { detailLines(un, d); drawOverlay(); } }, 0); return c && c.sig.split('|')[1] === d.v ? c : null; }
  detBusy = true;
  try {
    const keepV = un.actV, nb = metalNoBlock;
    metalPlace(metalCam(un, d.v), w.px, w.py); metalNoBlock = true;
    const sv = buildSVG(); metalNoBlock = nb;
    const grab = id => { const m = new RegExp('<g id="' + id + '"[^>]*>([\\s\\S]*?)\\n?</g>').exec(sv); return m ? [...m[1].matchAll(/ d="([^"]+)"/g)].map(x => x[1]).join('') : ''; };
    c = { sig, vis: grab('detali'), hid: grab('nevidimye'), px: w.px, py: w.py };
    detCache.set(d, c);
    const wa = vw.find(q => q.v === keepV); if (wa && keepV !== d.v) metalPlace(metalCam(un, keepV), wa.px, wa.py);   // живой вид — на место
  } finally { detBusy = false; }
  return c;
}
function detailSvg(un, o, k, ui) {
  const f = v => String(Math.round(v * 100) / 100), n = drawN; let s = '';
  if (detT && detT.hr && ui) s += `<circle cx="${f(o[0] + detT.x * k)}" cy="${f(o[1] + detT.y * k)}" r="${f(detT.hr * k)}" fill="none" stroke="#1f6fe0" stroke-width="1" stroke-dasharray="4 3"/>`;
  if (!un.dets || !un.dets.length || detBusy || !un.lay) return s;   // лист ещё раскладывается — блок дорисуется следующим проходом
  const vw = metalViews(un);
  un.dets.forEach((d, i) => {
    const w = vw.find(q => q.v === d.v); if (!w) return;
    const cx = w.px + d.c[0] / n, cy = w.py + d.c[1] / n, r = d.r / n, R = r * d.S, X = o[0] + d.pos[0] * k, Y = o[1] + d.pos[1] * k, sw = 0.18 * k;
    // на виде: тонкая окружность и буква на полке
    s += `<circle cx="${f(o[0] + cx * k)}" cy="${f(o[1] + cy * k)}" r="${f(r * k)}" fill="none" stroke="#000000" stroke-width="${f(sw)}"/>` +
      (() => { const lp = d.lp || [r * 0.707 + 4, -(r * 0.707 + 4)], ll = Math.hypot(lp[0], lp[1]) || 1, ex = cx + lp[0] / ll * r, ey = cy + lp[1] / ll * r, lx = cx + lp[0], ly = cy + lp[1], sd = lp[0] >= 0 ? 1 : -1;
        return `<path d="M${f(o[0] + ex * k)} ${f(o[1] + ey * k)}L${f(o[0] + lx * k)} ${f(o[1] + ly * k)}h${f(sd * 6 * k)}" fill="none" stroke="#000000" stroke-width="${f(sw)}"/>` +
          `<text x="${f(o[0] + (lx + sd * 3) * k)}" y="${f(o[1] + (ly - 1) * k)}" font-family="${DFONT}" font-size="${f(5 * k)}" fill="#000000" text-anchor="middle">${esc(d.letter)}</text>` +
          (ui ? `<rect class="bh" data-b="dvl:${i}" x="${f(o[0] + (lx + (sd > 0 ? 0 : -6)) * k)}" y="${f(o[1] + (ly - 6) * k)}" width="${f(6 * k)}" height="${f(7 * k)}"/>` +
            `<circle class="bh" data-b="dvr:${i}" cx="${f(o[0] + cx * k)}" cy="${f(o[1] + cy * k)}" r="${f(r * k)}" style="fill:none;stroke:transparent;stroke-width:9px;pointer-events:stroke;cursor:nwse-resize"/>` +
            `<circle class="bh" data-b="dvc:${i}" cx="${f(o[0] + cx * k)}" cy="${f(o[1] + cy * k)}" r="${f(Math.max(1.5, r * 0.35) * k)}"/>` : ''); })();
    // блок: то же место крупнее, обрезано кружком
    const L = detailLines(un, d, ui), id = 'dc' + String(un.u).replace('-', 'm') + '_' + i + (ui ? 'u' : 'e');
    if (L) {
      const tr = `translate(${f(X)} ${f(Y)}) scale(${f(d.S * k)}) translate(${f(-(L.px + d.c[0] / n))} ${f(-(L.py + d.c[1] / n))})`;
      s += `<circle cx="${f(X)}" cy="${f(Y)}" r="${f(R * k)}" fill="#ffffff"/><clipPath id="${id}"><circle cx="${f(X)}" cy="${f(Y)}" r="${f(R * k)}"/></clipPath><g clip-path="url(#${id})">` +
        (L.hid ? `<path transform="${tr}" d="${L.hid}" fill="none" stroke="#555555" stroke-width="${f(0.13 / d.S)}" stroke-dasharray="${f(1.6 / d.S)} ${f(0.9 / d.S)}"/>` : '') +
        `<path transform="${tr}" d="${L.vis}" fill="none" stroke="#000000" stroke-width="${f(0.3 / d.S)}" stroke-linecap="round"/></g>`;
    }
    s += `<circle cx="${f(X)}" cy="${f(Y)}" r="${f(R * k)}" fill="none" stroke="${ui && d === detSel ? '#1f6fe0' : '#000000'}" stroke-width="${f(ui && d === detSel ? 2 : sw)}"/>` +
      `<text x="${f(X)}" y="${f(Y - (R + 2.5) * k)}" font-family="${DFONT}" font-size="${f(5.5 * k)}" fill="#000000" text-anchor="middle">${esc(detLabel(d, n))}</text>`;
    if (ui) s += `<circle class="bh" data-b="dv:${i}" cx="${f(X)}" cy="${f(Y)}" r="${f(R * k)}" /><rect class="bh" data-b="dv:${i}" x="${f(X - 14 * k)}" y="${f(Y - (R + 8) * k)}" width="${f(28 * k)}" height="${f(7 * k)}"/>` + grips4(`data-b="dvs:${i}"`, X - R * k, Y - R * k, X + R * k, Y + R * k);
  });
  return s;
}
function detailClick(x, y) {
  const un = metalCur !== null && metal ? metalData().all.find(q => q.u === metalCur) : null, uk = dLang === 'uk';
  if (!un || un.svgSheet) { toast(uk ? 'виносний елемент ставиться на аркуші з видами' : 'выносной элемент ставится на листе с видами'); return; }
  const pp = scrToPaper(x, y), mx = SHEET_W / 2 + pp[0], my = SHEET_H / 2 + pp[1], n = drawN;   // мм листа от левого верхнего угла
  if (!detT) {
    const w = metalViews(un).find(q => { const r = metalViewRect(q); return mx >= r[0] && mx <= r[2] && my >= r[1] && my <= r[3]; });
    if (!w) { toast(uk ? 'клікни всередині виду' : 'щёлкни внутри вида'); return; }
    detT = { v: w.v, c: [(mx - w.px) * n, (my - w.py) * n], x: mx, y: my }; $('st').textContent = uk ? 'тепер — край кружка' : 'теперь — край кружка'; return;
  }
  const r = Math.max(3, Math.hypot(mx - detT.x, my - detT.y));
  pushUndo();
  const used = new Set((un.dets || []).map(d => d.letter)), letter = [...DET_LET].find(c => !used.has(c)) || 'А';
  const t = DET_T.filter(q => q < n).pop() || DET_T[0], Sc = n / (DET_T.filter(q => q <= n / 2).pop() || t);   // по умолчанию — вдвое-втрое крупнее вида, масштаб из ряда
  // блок — в свободное место листа: мимо видов с их размерами, колонки надписей, аксонометрии и прежних выносных элементов
  let R2 = r * Sc; const ig = metalIsoGeo(un), occ = ((un.lay && un.lay.occ) || metalViews(un).map(metalViewRect)).concat([metalBlockRect(un, n), [ig.x, ig.y, ig.x + ig.s, ig.y + ig.s]], (un.dets || []).map(q => { const rr = q.r / n * q.S; return [q.pos[0] - rr, q.pos[1] - rr - 8, q.pos[0] + rr, q.pos[1] + rr]; }));
  let spot = null, S2 = Sc;                                   // не влезает — масштаб блока мельче по ряду, пока крупнее вида
  for (const q of DET_T.filter(q => q < n && n / q <= Sc + 1e-6).sort((a, b) => a - b)) { S2 = n / q; R2 = r * S2; spot = metalFreeRect(occ, SHEET_W, SHEET_H, 2 * R2, 2 * R2 + 7); if (spot) break; }
  if (!spot) { S2 = Sc; R2 = r * Sc; toast(uk ? 'вільного місця немає — перетягни блок сам' : 'свободного места нет — перетащи блок сам'); }
  (un.dets || (un.dets = [])).push({ v: detT.v, c: detT.c, r: r * n, S: S2, pos: spot ? [spot[0] + R2, spot[1] + R2 + 7] : [Math.min(SHEET_W - 100 - R2, detT.x + r + R2 + 12), Math.max(R2 + 12, detT.y - R2 * 0.3)], letter });
  detT = null; setTool(null); drawOverlay();
}
// «Переразложить»: лист встаёт как после автоматики — места и состав видов, масштаб, колонка, аксонометрия, блоки труб, полки
// позиций сбрасываются; размеры, выноски и скрытое — остаются (ТЗ v3, п. 12)
function metalRelay(un) {
  if (!un) return; pushUndo();
  for (const k of ['vpos', 'vhide', 'vdel', 'extra', 'blk', 'isoOv', 'tpos', 'tscG', 'ipos']) un[k] = null;
  un.forceN = 0; metalClear(un); un.lay = null; metalShow(un.u);
}
// выдача цветная или ч/б (ТЗ v3, п. 6): в ч/б все линии и надписи чёрные, типы размеров читаются по рядам
const metalBW = () => { try { return localStorage.getItem('metalBW') === '1'; } catch (e) { return false; } };
function svgBW(s) { return metalBW() ? s.replace(/(stroke|fill)="#(?!000000|ffffff|fff\b)[0-9a-fA-F]{3,6}"/g, '$1="#000000"') : s; }
function metalMenu(b) {
  const md = metalData(), el = $('dfly');
  if (!md.units.length) { toast(ML('m_none')); return; }
  flyFor = b;
  const mdB = metal;                                        // подрядчики: выбор комплекта (один — кнопок нет)
  const grpBtns = mdB.groups.length > 1 ? mdB.groups.map((g, k) => `<button data-mg="${k}" class="${g === md.group ? 'on' : ''}"><span>${esc(ML('ctr') + ': ' + (g || ML('noctr')))}</span></button>`).join('') : '';
  // дополнительные виды текущего листа (снизу / сзади / справа) — кладутся в свободное место в том же масштабе
  const cur = metalCur !== null && !texCur ? md.own.find(x => x.u === metalCur) : null;
  // удалённые с листа основные виды — вернуть (Алексей 29.10)
  const back = cur ? (cur.vdel || []).concat(cur.vhide || []).map(v => `<button data-mr="${v}"><span>${esc('+ ' + ML('m_view') + ' ' + ML('v_' + v))}</span></button>`).join('') : '';
  const exBtns = back + (cur ? ['bottom', 'back', 'right'].filter(v => !(cur.vdel || []).includes(v) && !(cur.vhide || []).includes(v)).map(v => `<button data-mv="${v}" class="${(cur.extra || []).includes(v) ? 'on' : ''}"><span>${esc('+ ' + ML('m_view') + ' ' + ML('v_' + v))}</span></button>`).join('') : '');
  el.innerHTML = grpBtns + `<button data-mu="pdf"><span>${esc(ML('m_pdf'))}</span></button><button data-mu="rep"><span>${esc(ML('m_rep'))}</span></button><button data-mu="chk"><span>${esc(ML('m_chk'))}</span></button>` +
    exBtns + (cur ? `<button data-mu="relay"><span>${esc(dLang === 'uk' ? 'Перекласти аркуш заново' : 'Переразложить лист заново')}</span></button>` : '') +
    OV.vars.map((v, i) => `<button data-mu="var${i}" class="${i === OV.cur ? 'on' : ''}"><span>${esc(v.name)}</span></button>`).join('') +
    `<button data-mu="varcopy"><span>${esc(dLang === 'uk' ? '+ варіант (копія цього)' : '+ вариант (копия этого)')}</span></button><button data-mu="varnew"><span>${esc(dLang === 'uk' ? '+ варіант чистий (автоматика)' : '+ вариант чистый (автоматика)')}</span></button><button data-mu="varname"><span>${esc(dLang === 'uk' ? 'перейменувати цей варіант' : 'переименовать этот вариант')}</span></button>${OV.vars.length > 1 ? `<button data-mu="vardel"><span>${esc(dLang === 'uk' ? 'видалити цей варіант' : 'удалить этот вариант')}</span></button>` : ''}` +
    `<button data-mu="bw"><span>${esc((dLang === 'uk' ? 'Видача: ' : 'Выдача: ') + (metalBW() ? (dLang === 'uk' ? 'ч/б (натисни — кольорова)' : 'ч/б (нажми — цветная)') : (dLang === 'uk' ? 'кольорова (натисни — ч/б)' : 'цветная (нажми — ч/б)')))}</span></button>` +
    (cur && ovHidden(cur).length ? `<button data-mu="unhide"><span>${esc((dLang === 'uk' ? 'Показати приховане (розміри, виноски)' : 'Показать скрытое (размеры, выноски)') + ' (' + ovHidden(cur).length + ')')}</span></button>` : '') +
    `<button data-mu="off"><span>${esc(ML('m_off'))}</span></button>`;
  el.querySelectorAll('[data-mv]').forEach(q => { q.onclick = e => {
    e.stopPropagation(); closeFly();
    pushUndo();
    const v = q.dataset.mv, ex = cur.extra || (cur.extra = []), i = ex.indexOf(v); if (i >= 0) ex.splice(i, 1); else ex.push(v);
    cur.lay = null; metalShow(cur.u, i >= 0 ? 0 : v);      // новый вид сразу живой
  }; });
  el.querySelectorAll('[data-mr]').forEach(q => { q.onclick = e => {
    e.stopPropagation(); closeFly();
    const v = q.dataset.mr; pushUndo();
    if ((cur.vhide || []).includes(v)) { cur.vhide = cur.vhide.filter(x => x !== v); metalShow(cur.u, v, true); return; }   // скрытый вид возвращается на своё место
    cur.vdel = (cur.vdel || []).filter(x => x !== v);
    cur.vpos = null; cur.lay = null; metalShow(cur.u, v);   // вернули вид — лист раскладывается заново в том же масштабе
  }; });
  el.querySelectorAll('[data-mg]').forEach(q => { q.onclick = e => {
    e.stopPropagation(); metalOff(); metalGroupSel = mdB.groups[+q.dataset.mg]; closeFly(); metalMenu(b);
  }; });
  el.querySelectorAll('[data-mu]').forEach(q => { q.onclick = e => {
    e.stopPropagation(); closeFly();
    const v = q.dataset.mu; if (v === 'varname') { const nm = prompt(dLang === 'uk' ? 'Назва варіанта' : 'Имя варианта', OV.vars[OV.cur].name); if (nm && nm.trim()) { OV.vars[OV.cur].name = nm.trim(); freeSaveSoon(); } } else if (v === 'vardel') { if (OV.vars.length > 1 && confirm((dLang === 'uk' ? 'Видалити варіант «' : 'Удалить вариант «') + OV.vars[OV.cur].name + '»?')) { const del = OV.cur; variantSwitch(del ? del - 1 : 1); OV.vars.splice(del, 1); OV.cur = OV.vars.indexOf(OV.vars.find(q => q.metal === OV.sheets)); freeSaveSoon(); } } else if (v === 'varcopy') variantSwitch(-1, 'copy'); else if (v === 'varnew') variantSwitch(-1, 'new'); else if (/^var\d+$/.test(v)) variantSwitch(+v.slice(3)); else if (v === 'relay') metalRelay(cur); else if (v === 'bw') { try { localStorage.setItem('metalBW', metalBW() ? '' : '1'); } catch (e2) {} toast(metalBW() ? 'выдача — ч/б' : 'выдача — цветная'); } else if (v === 'unhide') ovUnhide(cur); else if (v === 'off') metalOff(); else if (v === 'pdf') metalPdf(); else if (v === 'rep') metalReport(); else if (v === 'chk') metalAuditAll().then(A => metalCheckBox(metalChecks().concat(A.bad))); else metalShow(+v);   // «Проверить»: замечания по модели + проверка листов по картинке
  }; });
  el.classList.add('show');
  const r = b.getBoundingClientRect();
  el.style.left = Math.max(6, Math.min(innerWidth - el.offsetWidth - 6, r.left)) + 'px'; el.style.top = (r.bottom + 4) + 'px';
}
// ---------- переход текстуры на шпоне (тема 54): лист на группу для менеджера Вияра ----------
// Группу ставит окно «Раскладка по текстуре» в Базисе с галочкой «Шпон»: на панелях пометка «Подбор текстуры» = «Шпон; Г<n>».
// Лист — вид на лицо группы: только её панели (как стоят, с настоящими зазорами) и фурнитура, что их пересекает (по ней
// менеджер видит верх / низ и не перевернёт); что за панелью — пунктиром. Размеры (Алексей 28.10): ширины снизу, высоты
// слева, одинаковые — один раз (колонка одной ширины — одна цифра), зазоры между панелями — обязательно, габарита нет.
// Выноска на каждую панель — подпись правится руками (номер детали Вияра), хранится в браузере по странице.
const TEX_U0 = -9000, TEX_BLK = 32, TEX_NL = 12;           // TEX_BLK — мм листа снизу под надписи; TEX_NL — полки выносок над изделием
const texKey = i => 'texNote|' + (M.title || '') + '|' + i;
const texNote = i => { try { const v = localStorage.getItem(texKey(i)); if (v) return v; } catch (e) {} const o = M.objs[i]; return o.d || ML('t_pos') + ' ' + (o.pos || '?'); };   // обозначение Базиса «3.1-20» — с номером блока, позиции в разных блоках повторяются
function texBuild() {
  if (texList) return texList;
  const by = new Map();
  M.objs.forEach((o, i) => {
    if (o.k !== 'p' || !o.up || !parts[i]) return;
    for (const k in o.up) {
      if (k.trim().toLowerCase() !== 'подбор текстуры') continue;
      const m = /Шпон[\s\S]*?Г\s*(\d+)/i.exec(String(o.up[k] || '')); if (!m) continue;
      if (!by.has(+m[1])) by.set(+m[1], []); by.get(+m[1]).push(i);
    }
  });
  root.updateMatrixWorld(true);
  const HL = (M.holes || []).map(h => ({ a: WP(h[0], h[1], h[2]), e: WP(h[3], h[4], h[5]), r: h[6] / 2 }));
  texList = [...by.keys()].sort((a, b) => a - b).map(g => {
    const panels = by.get(g), boxes = panels.map(i => partBox(i, false)), box = new THREE.Box3();
    for (const b of boxes) box.union(b);
    // отверстия, что проходят через панель (Алексей 28.10: тело фурнитуры не нужно — на Вияр уходят только отверстия;
    // петля — ⌀35 и два малых, минификс в пласть — ⌀5, шкант — ⌀8): кусок оси внутри панели, не короче 1 мм
    const holes = [];
    for (const h of HL) {
      const L = h.a.distanceTo(h.e); if (L < 0.1) continue;
      const sb = new THREE.Box3().setFromPoints([h.a, h.e]);
      boxes.forEach((b, j) => {
        const bb = b.clone().expandByScalar(0.05); if (!bb.intersectsBox(sb)) return;
        const n = Math.max(2, Math.ceil(L / 0.25)), P = V3(); let t0 = -1, t1 = -1;
        for (let s = 0; s <= n; s++) { P.copy(h.a).lerp(h.e, s / n); if (bb.containsPoint(P)) { if (t0 < 0) t0 = s / n; t1 = s / n; } }
        if (t0 < 0 || (t1 - t0) * L < 1) return;              // только касается панели (отверстие соседней детали у её грани) — не её
        holes.push({ j, p0: h.a.clone().lerp(h.e, t0), p1: h.a.clone().lerp(h.e, t1), ax: h.e.clone().sub(h.a).normalize(), r: h.r });
      });
    }
    // вид — на лицо: лицевая сторона из выгрузки (fn), нет — тонкая ось группы со стороны «к нам»
    const o0 = M.objs[panels[0]], s = box.getSize(V3()), thin = ['x', 'y', 'z'].reduce((p, q) => s[q] < s[p] ? q : p, 'z');
    const fn = o0.fn ? new THREE.Vector3(o0.fn[0], o0.fn[1], o0.fn[2]) : AX[thin].clone();
    const a = axName(fn), view = { z: 'front', '-z': 'back', x: 'right', '-x': 'left', y: 'top', '-y': 'top' }[a] || 'front';
    return { u: TEX_U0 - g, g, panels, boxes, box, pi: panels, holes, view, mat: (M.mnames || [])[o0.mn] || '' };
  });
  return texList;
}
const texTitle = un => ML('tex') + ' — ' + ML('t_grp') + ' ' + un.g;
function texDims(un) {
  const vk = viewKey();
  for (const dm of dims.filter(d => d.mk === un.u)) removeDim(dm);
  for (let i = mnotes.length - 1; i >= 0; i--) if (mnotes[i].mk === un.u && !mnotes[i].hand) mnotes.splice(i, 1);
  const { R, U } = viewAxes(), k = drawN, ROW = 9 * k, FIRST = 11 * k, b = un.box, mid = b.getCenter(V3());
  const upS = Math.sign(V3().setFromMatrixColumn(cam.matrixWorld, 1)[U]) || 1, rtS = Math.sign(V3().setFromMatrixColumn(cam.matrixWorld, 0)[R]) || 1;
  // промежутки панелей вдоль оси (в направлении листа): одинаковые — один раз; ряд = цепочка без наложений, слева направо
  const rowsOf = (ax, sg) => {
    const ivs = [];
    for (const x of un.boxes) { let p = x.min[ax] * sg, q = x.max[ax] * sg; if (p > q) [p, q] = [q, p]; if (!ivs.some(z => Math.abs(z[0] - p) < 0.5 && Math.abs(z[1] - q) < 0.5)) ivs.push([p, q]); }
    ivs.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const rows = [];
    for (const iv of ivs) { let r = rows.find(row => row[row.length - 1][1] <= iv[0] + 0.5); if (!r) rows.push(r = []); r.push(iv); }
    return rows;
  };
  const mids = [];
  const put = (a, bb, axis, offV) => {
    const dm = addDim(a, bb, { mk: un.u, col: '#000000', fsz: 5, small: true }); dm.axis = axis; dm.off = offV;
    // столярка — до четверти миллиметра (зазор 2,5, фасад 552,5, петля 23,5, имитация 368,75: целое врёт, а с полмиллиметра
    // цепочка 368,5 + 2,5 + 856,5 не сходится с 1228; выгрузка даёт точки до 0,1; Алексей 16.11)
    if (un.gapRows) dm.text = joinMm(bb[axis] - a[axis]);
    const m = (a[axis] + bb[axis]) / 2, near = mids.filter(z => z.axis === axis && Math.abs(z.m - m) < 14 * k);
    if (near.length) dm.stag = near.length % 2 ? 1 : -1; mids.push({ axis, m });
    buildDim(dm);
  };
  const pt = (rv, uv) => { const p = mid.clone(); p[R] = rv; p[U] = uv; return p; };
  // ряд — цепочка: размер каждой панели и зазор до следующей (зазор и есть переход рисунка).
  // Столярка (un.gapRows, Алексей 28.10): зазоры и размеры фасадов — в разных рядах, зазоры ближе к виду, размеры дальше
  const rowsR = rowsOf(R, rtS), rowsU = rowsOf(U, upS), PER = un.gapRows ? 2 : 1;
  const eu = upS > 0 ? b.min[U] : b.max[U], dirB = AX[U].clone().multiplyScalar(-upS);   // снизу
  const er = rtS > 0 ? b.min[R] : b.max[R], dirL = AX[R].clone().multiplyScalar(-rtS);   // слева
  rowsR.forEach((row, ri) => { const offG = dirB.clone().multiplyScalar(FIRST + ri * PER * ROW), off = dirB.clone().multiplyScalar(FIRST + (ri * PER + PER - 1) * ROW);
    for (let i = 0; i < row.length; i++) {
      put(pt(row[i][0] / rtS, eu), pt(row[i][1] / rtS, eu), R, off);
      if (i + 1 < row.length && row[i + 1][0] - row[i][1] > 0.3) put(pt(row[i][1] / rtS, eu), pt(row[i + 1][0] / rtS, eu), R, offG);
    } });
  rowsU.forEach((row, ri) => { const offG = dirL.clone().multiplyScalar(FIRST + ri * PER * ROW), off = dirL.clone().multiplyScalar(FIRST + (ri * PER + PER - 1) * ROW);
    for (let i = 0; i < row.length; i++) {
      put(pt(er, row[i][0] / upS), pt(er, row[i][1] / upS), U, off);
      if (i + 1 < row.length && row[i + 1][0] - row[i][1] > 0.3) put(pt(er, row[i][1] / upS), pt(er, row[i + 1][0] / upS), U, offG);
    } });
  // столярка (Алексей 16.11, 050.10): средние бруски рамки делят фасад на «фасады-имитации» — их граница архиважна (стык
  // покрытий на стене). Ряд — фасады-имитации и зазор между ними. Одинаковые раскладки разных фасадов — один раз. Петли: от низа фасада до центра каждой чашки — внутри фасада у чашек,
  // от края фасада до центра нижней чашки — под ней
  let xL = 0, xR = 0, xB = 0;
  if (un.gapRows) {
    const er2 = rtS > 0 ? b.max[R] : b.min[R], dirR = AX[R].clone().multiplyScalar(rtS);
    const eu2 = upS > 0 ? b.max[U] : b.min[U];
    const uniq = v => { v.sort((p, q) => p - q); return v.filter((q, i) => !i || q - v[i - 1] > 0.3); };
    // цепочка вдоль оси A у края: сторона 'r' / 'l' (A = U) или 'b' (A = R)
    const chain = (vals, A, side) => {
      const row = side === 'r' ? xR++ : side === 'l' ? rowsU.length * PER + xL++ : rowsR.length * PER + xB++;
      const dir = side === 'r' ? dirR : side === 'l' ? dirL : dirB, edge = side === 'r' ? er2 : side === 'l' ? er : eu;
      const off = dir.clone().multiplyScalar(FIRST + row * ROW);
      for (let i = 0; i + 1 < vals.length; i++) put(A === U ? pt(edge, vals[i]) : pt(vals[i], edge), A === U ? pt(edge, vals[i + 1]) : pt(vals[i + 1], edge), A, off);
    };
    for (const [A, O, side] of [[U, R, 'r'], [R, U, 'b']]) {
      const seen = new Set(), near = [], far = [];
      for (const f of un.facs) {
        const fb = f.fbox, inner = joinInner(f, A, O);
        if (!inner.length) continue;
        const v1 = uniq([fb.min[A], fb.max[A], ...inner.flatMap(q => [q.min[A], q.max[A]])]);
        const v2 = [fb.min[A]]; for (let i = 0; i + 1 < inner.length; i++) if (inner[i + 1].min[A] - inner[i].max[A] > 0.3) v2.push(inner[i].max[A], inner[i + 1].min[A]);
        v2.push(fb.max[A]);
        const key = v1.map(q => Math.round(q * 2)).join(','); if (seen.has(key)) continue; seen.add(key);
        near.push(v1); if (v2.length > 2) far.push(v2);
      }
      // бруски по 20 на 1:7,5 сливаются в кашу цифр — их ширина и зазор на разрезе А–А; на виде только фасады-имитации.
      // Средний брусок без зазора (одна перемычка) — тогда цепочка брусков
      for (const v of far.length ? far : near) chain(v, A, side);
    }
    for (const f of un.facs) {
      const fr = f.fbox.clone().expandByScalar(0.5), cups = f.holes.filter(h => h.r >= 10).map(h => h.a.clone().add(h.e).multiplyScalar(0.5))
        .filter(c => c[R] >= fr.min[R] && c[R] <= fr.max[R] && c[U] >= fr.min[U] && c[U] <= fr.max[U]);
      if (!cups.length) continue;
      const fc = f.fbox.getCenter(V3()), cR = cups.reduce((s, c) => s + c[R], 0) / cups.length, right = (cR - fc[R]) * rtS > 0;
      // цепочка: фасад петлями к краю изделия — рядом снаружи листа (050.10); фасад внутри изделия — внутри фасада у чашек
      // (у кухни на 14 фасадов ряды снаружи не помещаются и не понятно, к какому фасаду относятся)
      const r0 = f.holes.find(h => h.r >= 10).r, edge = right === (rtS > 0) ? f.fbox.max[R] : f.fbox.min[R];
      const vU = uniq([f.fbox.min[U], f.fbox.max[U], ...cups.map(c => c[U])]);
      if (Math.abs(edge - (right ? er2 : er)) < 1) chain(vU, U, right ? 'r' : 'l');
      else { const inward = AX[R].clone().multiplyScalar(right === (rtS > 0) ? -1 : 1).multiplyScalar(r0 + 5 * k);
        for (let i = 0; i + 1 < vU.length; i++) put(pt(cR, vU[i]), pt(cR, vU[i + 1]), U, inward); }
      const c0 = cups.reduce((p, c) => (c[U] - p[U]) * upS < 0 ? c : p);
      put(pt(edge, c0[U]), pt(c0[R], c0[U]), R, dirB.clone().multiplyScalar(r0 + 4 * k));
    }
  }
  // выноски — над изделием одним рядом (texNotesSvg): сверху место под полки, справа — если подписи шире изделия;
  // столярка — без выносок (номера посреди фасадов), сверху только зазор
  const nB = rowsR.length * PER + xB, nL = rowsU.length * PER + xL;
  const pad = { t: un.gapRows ? 4 : TEX_NL + 7, r: xR ? 11 + (xR - 1) * 9 + 6 : 3, b: nB ? 11 + (nB - 1) * 9 + 6 : 3, l: nL ? 11 + (nL - 1) * 9 + 6 : 3 };
  if (!un.gapRows) { const wAll = un.panels.reduce((s, i) => s + (un.noteFn || texNote)(i).length * 2.5 + 4, 0), wG = Math.abs(b.max[R] - b.min[R]) / k;
    if (wAll > wG) pad.r = wAll - wG + 3; }
  un.padNow = pad;
  drawOverlay();
}
// масштаб — самый крупный из ряда, при котором вид с размерами и выносками помещается над надписями; вид — посередине
function texLayout(un) {
  const AW = SHEET_W - 2 * EDGE_M, AH = SHEET_H - 2 * EDGE_M - TEX_BLK;
  for (const n of SCALES) {
    drawFix = drawN = n;
    const g = metalCam(un, un.view); texDims(un);
    const p = un.padNow, w = g.w / n + p.l + p.r, h = g.h / n + p.t + p.b;
    if (w <= AW && h <= AH) return { n, px: EDGE_M + (AW - w) / 2 + p.l + g.w / n / 2, py: EDGE_M + (AH - h) / 2 + p.t + g.h / n / 2 };
  }
  const n = SCALES[SCALES.length - 1]; drawFix = drawN = n; metalCam(un, un.view); texDims(un);
  return { n, px: SHEET_W / 2, py: (SHEET_H - TEX_BLK) / 2 };
}
function texShow(g) {
  const un = texBuild().find(x => x.g === g); if (!un) return;
  if (metalCur === null) metalPrevFix = drawFix;
  metalCur = un.u; texCur = un; selDim = null; endTool();
  for (const k in nodes) nodes[k].hidden = false;
  const keepI = new Set(un.pi); parts.forEach((p, i) => { p.hidden = !keepI.has(i); }); applyVis(); renderTree();
  if (!un.lay) un.lay = texLayout(un);
  drawFix = drawN = un.lay.n;
  metalPlace(metalCam(un, un.view), un.lay.px, un.lay.py);
  if (!dims.some(d => d.mk === un.u)) texDims(un);
  fitView();
  frameName = texTitle(un); const nm = $('dName'); if (nm) nm.value = frameName;
  syncPanel(); drawInfo(); need();
}
// надписи внизу листа: что это, материал, указание менеджеру
function texBlockSvg(o, k) {
  const un = texCur; if (!un) return '';
  const f = v => String(Math.round(v * 100) / 100), x = o[0] + EDGE_M * k;
  const lines = [[texTitle(un) + ' · ' + un.panels.length + ' ' + ML('nuts'), 7], [ML('mat') + ': ' + un.mat, 5], [ML('t_keep'), 5], [ML('t_num'), 5]];
  let y = o[1] + (SHEET_H - TEX_BLK - 4) * k, s = '';
  for (const [t, h] of lines) { y += (h + 1.6) * k; s += `<text x="${f(x)}" y="${f(y)}" font-family="${DFONT}" font-size="${f(h * k)}" fill="#000000">${esc(t)}</text>`; }
  return s;
}
// выноски (Алексей 28.10): точка на детали, полки — над изделием на одном уровне, слева направо по порядку деталей,
// чтобы линии не перекрещивались. Подпись правится двойным щелчком по ней (номер детали Вияра)
function texNotesSvg(un, toP, k, exp) {
  const f = v => String(Math.round(v * 100) / 100), col = '#000000', sw = exp ? 0.18 : Math.max(1, 0.18 * k);
  let top = Infinity;
  for (const x of [un.box.min.x, un.box.max.x]) for (const y of [un.box.min.y, un.box.max.y]) for (const z of [un.box.min.z, un.box.max.z]) top = Math.min(top, toP(new THREE.Vector3(x, y, z))[1]);
  const lvl = top - TEX_NL * k;
  // un.noteFn — своя подпись (лист столярки: номер строки таблицы), тогда подпись не правится на месте
  const pts = un.panels.map((i, j) => ({ i, p: toP(un.boxes[j].getCenter(V3())), txt: (un.noteFn || texNote)(i) })).sort((a, b) => a.p[0] - b.p[0] || a.p[1] - b.p[1]);
  let s = '', xEnd = -Infinity;
  for (const q of pts) {
    const w = q.txt.length * 2.5 * k + 2 * k, x0 = Math.max(q.p[0] - w / 2, xEnd + 4 * k); xEnd = x0 + w;
    s += `<path d="M${f(q.p[0])} ${f(q.p[1])}L${f(x0)} ${f(lvl)}L${f(x0 + w)} ${f(lvl)}" fill="none" stroke="${col}" stroke-width="${f(sw)}"/>` +
      `<circle cx="${f(q.p[0])}" cy="${f(q.p[1])}" r="${f(0.6 * k)}" fill="${col}"/>` +
      `<text x="${f(x0 + k)}" y="${f(lvl - 1.4 * k)}" font-family="${DFONT}" font-size="${f(5 * k)}" fill="${col}"` +
      (exp || un.noteFn ? '' : ` class="tn" data-n="${q.i}" style="pointer-events:all;cursor:text"`) + `>${esc(q.txt)}</text>`;
  }
  return s;
}
// ---------- столярка: рамочные фасады — техзадание столяру (28.10) ----------
// Рамочный фасад узнаётся по устройству, без меток: блок «фронт», в нём полуфабрикат категории «Столярка» (класс материала
// «Дерево», экспорт detectSemiCategories) с профилями (пф) и, если есть, панель наполнения. Лист — на верхний блок изделия
// («Пеналы кухни», «входная группа»): вид спереди на фасады и фурнитуру, что в них стоит (ручка на лице — сплошной, петля за
// фасадом — пунктиром: так столяр видит, какая дверь левая / правая; Алексей 28.10). Ширины снизу / высоты слева в два ряда:
// зазоры между фасадами — ближний ряд, размеры фасадов — дальний (Алексей 28.10); номер строки таблицы — бледной цифрой
// посреди фасада, без выносок. Справа колонка: таблица «№ | ширина × высота | шт.», рамка (материал, сечение с размерами по
// контуру из модели), наполнение, отделка — пишет Алексей двойным щелчком, хранится в браузере по странице; пустая отделка
// на экране — серая подсказка, в картинку не идёт.
const JOIN_U0 = -19000, JOIN_COL = 118;                    // JOIN_COL — мм листа под колонку справа
const joinMm = v => String(Math.round(Math.abs(v) * 4) / 4).replace('.', ',');   // размер столяру — до 0,25 мм
const joinKey = t => 'joinFin|' + (M.title || '') + '|' + t;
const joinFin = t => { try { const v = localStorage.getItem(joinKey(t)); if (v) return v; } catch (e) {} return ''; };
function joinBuild() {
  if (joinList) return joinList;
  const par = {};
  for (const p of parts) for (let k = 0; k + 1 < p.h.length; k++) par[p.h[k]] = p.h[k + 1];
  const anc = id => { const o = []; for (let c = par[id], g = 0; c !== undefined && g < 60; c = par[c], g++) o.push(c); return o; };
  const ns = M.nsemi || {}, isLayer = id => M.ntype[id] === 'layer' || /layer/i.test(M.ntype[id] || '');
  const drafts = Object.keys(ns).map(Number).filter(id => (ns[id] || []).includes('Столярка') && !(ns[id] || []).includes('Метал') && M.ntype[id] === 'TDraftBlock');
  root.updateMatrixWorld(true);
  // фурнитура модели с габаритами — на лист идёт та, что стоит на фасаде: лежит на его пласти (чашка петли, TIP-ON, демпфер,
  // ручка — в выгрузке форма чашки сидит на задней пласти, в тело не входит) и накрывает его не меньше 3 мм по обеим сторонам
  // пласти (полкодержатели и ответные планки рядом на корпусе — мимо)
  const hwAll = parts.map((p, i) => p.isF && !p.isL ? { i, b: new THREE.Box3().expandByObject(p.g, true) } : null).filter(Boolean);
  // (встроенная техника — холодильник за дверью — накрывает фасад больше чем наполовину: не фурнитура фасада, мимо)
  const onFacade = (hb, fb) => { const s = fb.getSize(V3()), thin = ['x', 'y', 'z'].reduce((p, q) => s[q] < s[p] ? q : p, 'z'); let area = 1, fa = 1;
    for (const ax of ['x', 'y', 'z']) { const ov = Math.min(hb.max[ax], fb.max[ax]) - Math.max(hb.min[ax], fb.min[ax]); if (ov < (ax === thin ? -1 : 3)) return false; if (ax !== thin) { area *= ov; fa *= s[ax]; } }
    return area < fa * 0.5; };
  const byTop = new Map();
  for (const d of drafts) {
    const a = anc(d);
    const pfI = parts.map((p, i) => p.h.includes(d) && M.objs[i].pf ? i : -1).filter(i => i >= 0); if (!pfI.length) continue;
    const fr = a.find(x => /фронт/i.test(M.nft[x] || '')) ?? a[0];
    const pi = parts.map((p, i) => p.h.includes(fr) && (M.objs[i].k === 'p' || M.objs[i].k === 'b') ? i : -1).filter(i => i >= 0);
    const top = a.find((x, j) => j + 1 >= a.length || isLayer(a[j + 1])) ?? a[a.length - 1];
    if (!byTop.has(top)) byTop.set(top, []);
    if (byTop.get(top).some(f => f.fr === fr)) continue;
    const fill = pi.map(i => M.objs[i]).find(o => o.k === 'p');
    const box = pi.reduce((b, i) => b.union(partBox(i)), new THREE.Box3());
    const hw = hwAll.filter(q => onFacade(q.b, box)).map(q => q.i);
    // бруски рамки — габаритами: средние (не у края фасада) делят фасад на «фасады-имитации» (050.10, 16.11)
    const bars = pfI.map(i => partBox(i)), fbox = bars.reduce((b, q) => b.union(q), new THREE.Box3());
    // отверстия в фасаде поперёк пласти (чашки петель ⌀35, саморезы) — точки и ось; свои отверстия модели петли (вдоль пласти) мимо
    const fb = box.clone().expandByScalar(0.5), sz = box.getSize(V3()), thin = ['x', 'y', 'z'].reduce((p, q) => sz[q] < sz[p] ? q : p, 'z');
    const holes = (M.holes || []).map(h => ({ a: WP(h[0], h[1], h[2]), e: WP(h[3], h[4], h[5]), r: h[6] / 2 }))
      .filter(h => { const ax = h.e.clone().sub(h.a); return ax.length() > 0.5 && Math.abs(ax.normalize()[thin]) > 0.9 && fb.containsPoint(h.a) && fb.containsPoint(h.e); });
    // материал в выгрузке — «имя код» («…двусторонний 269248»), свой материал Базиса — «[#] Дуб»: на лист столяру только имя
    // (Алексей 16.11: код ему ничего не скажет)
    const mnm = o => String((M.mnames || [])[o.mn] || '').split(/[\r\n]/)[0].replace(/\s+\d{4,}\s*$/, '').replace(/^\[#\]\s*/, '').trim();
    byTop.get(top).push({ fr, d, pi, hw, pfI, box, bars, fbox, holes,
      frameMat: mnm(M.objs[pfI[0]]), sec: M.objs[pfI[0]].pf.s, fillMat: fill ? mnm(fill) : '', fillTh: fill ? fill.th : 0 });
  }
  // лист — на изделие и сторону: фасады смотрят в разные стороны (угловой пенал) — на каждую сторону свой лист.
  // Сторона — тонкая ось фасада, знак — от середины изделия к фасаду (фасады снаружи корпуса)
  joinList = []; let n = 0;
  for (const t of [...byTop.keys()].sort((a, b) => a - b)) {
    const tb = partsUnder(t).reduce((b, i) => b.union(partBox(i)), new THREE.Box3()), tc = tb.getCenter(V3());
    const sideOf = f => { const s = f.box.getSize(V3()), thin = ['x', 'y', 'z'].reduce((p, q) => s[q] < s[p] ? q : p, 'z'); return ((f.box.getCenter(V3())[thin] - tc[thin]) < 0 ? '-' : '') + thin; };
    const bySide = new Map();
    for (const f of byTop.get(t)) { const k = sideOf(f); if (!bySide.has(k)) bySide.set(k, []); bySide.get(k).push(f); }
    for (const [side, facs] of bySide) {
      const box = new THREE.Box3(); for (const f of facs) box.union(f.box);
      const view = { z: 'front', '-z': 'back', x: 'right', '-x': 'left', y: 'top', '-y': 'top' }[side] || 'front';
      const un = { u: JOIN_U0 - n++, t, side, name: (M.names[t] || 'изделие') + (bySide.size > 1 ? ' (' + (ML('side')[side] || side) + ')' : ''),
                   facs, pi: [...new Set(facs.flatMap(f => f.pi.concat(f.hw)))], boxes: facs.map(f => f.box), box, panels: facs.map(f => f.fr), view, gapRows: true,
                   holes: facs.flatMap((f, j) => f.holes.map(h => ({ j, p0: h.a, p1: h.e, ax: h.e.clone().sub(h.a).normalize(), r: h.r }))) };
      un.noteFn = fr => String((un.rowOf || {})[fr] || '');   // номер строки таблицы — бледной цифрой посреди фасада (joinNumsSvg)
      joinList.push(un);
    }
  }
  return joinList;
}
const joinTitle = un => ML('join') + ' — ' + un.name;
// «1 фасад / 2 фасада / 5 фасадов» (укр.: фасад / фасади / фасадів)
const joinFacWord = n => { const m10 = n % 10, m100 = n % 100, uk = dLang === 'uk';
  if (m10 === 1 && m100 !== 11) return uk ? 'фасад' : 'фасад';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return uk ? 'фасади' : 'фасада';
  return ML('j_fac'); };
// строки таблицы: одинаковые ширина × высота (на виде спереди) — одна строка «N шт.»; номер строки — на выноске фасада
function joinRows(un) {
  const { R, U } = viewAxes(), rows = []; un.rowOf = {};
  // нумерация — как стоят: слева направо, в столбце сверху вниз (как на листе глазами)
  const rtS = Math.sign(V3().setFromMatrixColumn(cam.matrixWorld, 0)[R]) || 1, upS = Math.sign(V3().setFromMatrixColumn(cam.matrixWorld, 1)[U]) || 1;
  const facs = un.facs.slice().sort((a, b) => { const ca = a.box.getCenter(V3()), cb = b.box.getCenter(V3()); return (ca[R] - cb[R]) * rtS || (cb[U] - ca[U]) * upS; });
  for (const f of facs) {
    const s = f.box.getSize(V3()), w = Math.round(s[R] * 2) / 2, h = Math.round(s[U] * 2) / 2;
    let r = rows.find(x => x.w === w && x.h === h); if (!r) rows.push(r = { w, h, n: 0 });
    r.n++; un.rowOf[f.fr] = rows.indexOf(r) + 1;
  }
  return rows;
}
// масштаб — самый крупный, при котором вид с размерами и выносками помещается слева от колонки; вид — посередине поля
function joinLayout(un) {
  const AW = SHEET_W - 2 * EDGE_M - JOIN_COL - 6, AH = SHEET_H - 2 * EDGE_M;
  for (const n of SCALES) {
    drawFix = drawN = n;
    const g = metalCam(un, un.view); joinRows(un); texDims(un);
    const p = un.padNow, w = g.w / n + p.l + p.r, h = g.h / n + p.t + p.b;
    if (w <= AW && h <= AH) return { n, px: EDGE_M + (AW - w) / 2 + p.l + g.w / n / 2, py: EDGE_M + (AH - h) / 2 + p.t + g.h / n / 2 };
  }
  const n = SCALES[SCALES.length - 1]; drawFix = drawN = n; metalCam(un, un.view); joinRows(un); texDims(un);
  return { n, px: (SHEET_W - JOIN_COL) / 2, py: SHEET_H / 2 };
}
function joinShow(u) {
  const un = joinBuild().find(x => x.u === u); if (!un) return;
  if (metalCur === null) metalPrevFix = drawFix;
  metalCur = un.u; joinCur = un; texCur = null; selDim = null; endTool();
  metalRot(null);
  for (const k in nodes) nodes[k].hidden = false;
  const keepI = new Set(un.pi); parts.forEach((p, i) => { p.hidden = !keepI.has(i); }); applyVis(); renderTree();
  if (!un.lay) un.lay = joinLayout(un);
  drawFix = drawN = un.lay.n;
  metalPlace(metalCam(un, un.view), un.lay.px, un.lay.py);
  if (!dims.some(d => d.mk === un.u)) { joinRows(un); texDims(un); }
  joinSecAuto(un);
  fitView();
  frameName = joinTitle(un); const nm = $('dName'); if (nm) nm.value = frameName;
  syncPanel(); drawInfo(); need();
}
// местный разрез А–А через раздел фасадов-имитаций (Алексей 16.11, 050.10): бруски, зазор между ними и наполнение — в 1:1,
// в колонке под рамкой. Линия поперёк зазора посреди фасада, ±35 мм. Раздела нет — разреза нет. Как ручное сечение: можно
// двигать, поворачивать, удалить
// средние бруски рамки поперёк оси A: тонкие по A, не у края рамки и через всю рамку по O (≥ 80 %) — настоящий раздел,
// а не стойка ящика или короткий брусок. Края — по самой рамке (у ящика в блоке фасада ещё и корпус ящика)
function joinInner(f, A, O) {
  const fb = f.fbox, W = fb.max[O] - fb.min[O];
  return f.bars.filter(q => { const s = q.getSize(V3()); return s[A] < s[O] && s[O] >= W * 0.8 && q.min[A] > fb.min[A] + 1 && q.max[A] < fb.max[A] - 1; })
    .sort((p, q) => p.min[A] - q.min[A]);
}
// разрез Б по краю фасада (Алексей 09.12, 050.10: столяр не увидел R2 на отдельном профиле): рамка на своём месте и кусок
// плиты — где лицо, где тыл, на каком ребре скругление. Линия поперёк левой стойки крайнего левого фасада, посреди большего
// поля, мимо чашек петель. Разрезы, сохранённые без пометки: А–А — оба конца внутри фасада, Б — один конец снаружи
function joinSecEdge(un) {
  const { R, U } = viewAxes();
  const f = un.facs.slice().sort((p, q) => p.fbox.min[R] - q.fbox.min[R])[0], fb = f.fbox;
  const cuts = [fb.min[U], ...joinInner(f, U, R).flatMap(q => [q.min[U], q.max[U]]), fb.max[U]];
  let u = (fb.min[U] + fb.max[U]) / 2, best = -1;
  for (let i = 0; i + 1 < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] > best) { best = cuts[i + 1] - cuts[i]; u = (cuts[i] + cuts[i + 1]) / 2; }
  const hu = (f.holes || []).map(h => (h.a[U] + h.e[U]) / 2);
  for (const d of [0, 60, -60, 120, -120, 180, -180]) if (!hu.some(v => Math.abs(v - (u + d)) < 30)) { u += d; break; }
  const a = fb.getCenter(V3()); a[U] = u; const b = a.clone(); a[R] = fb.min[R] - 8; b[R] = fb.min[R] + 45;
  const used = new Set(secs.map(q => q.letter)), letter = [...SEC_LET].find(ch => !used.has(ch)) || '?';
  const sc = { a, b, s: 1, vdir: viewDir().clone(), fs: hideFac, letter, sN: 1, rot: 0, auto: true, mk: un.u,
               pos: [SHEET_W / 2 - EDGE_M - JOIN_COL / 2, SHEET_H / 2 - EDGE_M - 85] };
  Object.assign(sc, secCut(sc));
  if (sc.G.length) secs.push(sc);
}
function joinSecAuto(un) {
  const mine = secs.filter(q => q.mk === un.u), out = q => !un.facs.some(f => f.fbox.containsPoint(q.a)) || !un.facs.some(f => f.fbox.containsPoint(q.b));
  if (!mine.some(q => !out(q))) joinSecMid(un);
  if (!mine.some(out)) joinSecEdge(un);
}
function joinSecMid(un) {
  const { R, U } = viewAxes();
  for (const [A, O] of [[U, R], [R, U]]) {
    for (const f of un.facs) {
      const fb = f.fbox, inner = joinInner(f, A, O);
      let gm = null; for (let i = 0; i + 1 < inner.length; i++) if (inner[i + 1].min[A] - inner[i].max[A] > 0.3) { gm = (inner[i].max[A] + inner[i + 1].min[A]) / 2; break; }
      if (gm === null && inner.length) gm = (inner[0].min[A] + inner[0].max[A]) / 2;
      if (gm === null) continue;
      const c = fb.getCenter(V3()), a = c.clone(), b = c.clone(); a[A] = gm - 35; b[A] = gm + 35;
      const used = new Set(secs.map(q => q.letter)), letter = [...SEC_LET].find(ch => !used.has(ch)) || '?';
      const sc = { a, b, s: 1, vdir: viewDir().clone(), fs: hideFac, letter, sN: 1, rot: 0, auto: true, mk: un.u,
                   pos: [SHEET_W / 2 - EDGE_M - JOIN_COL / 2, SHEET_H / 2 - EDGE_M - 45] };
      Object.assign(sc, secCut(sc));
      if (sc.G.length) { secs.push(sc); return; }
    }
  }
}
// сечение рамки по контуру из модели (как на вкладке «Столярка» раскроя профилей): прямые и дуги, снизу цепочка ступенек
// и общий размер, справа так же. Рисуется в мм листа в поле (x0, y0) шириной W; возвращает svg и занятую высоту
function joinSecSvg(o, k, els0, x0, y0, W) {
  if (!els0 || !els0.length) return { s: '', h: 0 };
  let mx = Infinity, my = Infinity, Mx = -Infinity, My = -Infinity;
  for (const e of els0) for (const [x, y] of [[e[1], e[2]], [e[3], e[4]]]) if (x != null) { mx = Math.min(mx, x); my = Math.min(my, y); Mx = Math.max(Mx, x); My = Math.max(My, y); }
  const els = els0.map(e => ({ t: e[0], x1: e[1] - mx, y1: e[2] - my, x2: e[3] - mx, y2: e[4] - my, cx: e[5] != null ? e[5] - mx : null, cy: e[6] != null ? e[6] - my : null, dir: e[8] }));
  const w = Mx - mx, h = My - my;
  const steps = ax => {
    const v = [0, ax === 'x' ? w : h];
    for (const e of els) { if (e.t !== 1) continue;
      if (ax === 'x' && Math.abs(e.x1 - e.x2) < 0.05 && Math.abs(e.y1 - e.y2) > 1.5) v.push(e.x1);
      if (ax === 'y' && Math.abs(e.y1 - e.y2) < 0.05 && Math.abs(e.x1 - e.x2) > 1.5) v.push(e.y1); }
    v.sort((a, b) => a - b); const out = [];
    v.forEach((q, j) => { if (!out.length || q - out[out.length - 1] > 1.5) out.push(q); else if (j === v.length - 1) out[out.length - 1] = q; });
    return out;
  };
  const sx = steps('x'), sy = steps('y'), chX = sx.length > 2, chY = sy.length > 2;
  const f = v => String(Math.round(v * 100) / 100), FS = 3.2, ROW = 6.5;
  const padR = (chY ? 2 : 1) * ROW + 6, padB = (chX ? 2 : 1) * ROW + 3, maxH = 46;
  const sc = Math.min((W - padR) / (w || 1), (maxH - padB) / (h || 1), 1);   // не крупнее 1:1
  const ox = x0, oy = y0 + h * sc;                           // y модели вверх → на листе вниз
  const X = x => o[0] + (ox + x * sc) * k, Y = y => o[1] + (oy - y * sc) * k;
  let d = '';
  for (const e of els) {
    d += 'M' + f(X(e.x1)) + ' ' + f(Y(e.y1));
    if (e.t === 2 && e.cx != null) {
      const r = Math.hypot(e.x1 - e.cx, e.y1 - e.cy), a1 = Math.atan2(e.y1 - e.cy, e.x1 - e.cx), a2 = Math.atan2(e.y2 - e.cy, e.x2 - e.cx);
      let sw = e.dir ? a2 - a1 : a1 - a2; while (sw < 0) sw += 2 * Math.PI; while (sw > 2 * Math.PI) sw -= 2 * Math.PI;
      d += 'A' + f(r * sc * k) + ' ' + f(r * sc * k) + ' 0 ' + (sw > Math.PI ? 1 : 0) + ' ' + (e.dir ? 0 : 1) + ' ' + f(X(e.x2)) + ' ' + f(Y(e.y2));
    } else d += 'L' + f(X(e.x2)) + ' ' + f(Y(e.y2));
  }
  let s = `<path d="${d}" fill="none" stroke="#000000" stroke-width="${f(0.35 * k)}" stroke-linecap="round"/>`;
  // скругления — «R2» выноской от середины дуги наружу (Алексей 16.11: столяр должен видеть, что угол не прямой)
  for (const e of els) {
    if (e.t !== 2 || e.cx == null) continue;
    const r = Math.hypot(e.x1 - e.cx, e.y1 - e.cy), a1 = Math.atan2(e.y1 - e.cy, e.x1 - e.cx), a2 = Math.atan2(e.y2 - e.cy, e.x2 - e.cx);
    let sw = e.dir ? a2 - a1 : a1 - a2; while (sw < 0) sw += 2 * Math.PI;
    const am = a1 + (e.dir ? 1 : -1) * sw / 2, ux = Math.cos(am), uy = Math.sin(am);
    const px = e.cx + r * ux, py = e.cy + r * uy, L = 5 / sc;
    const qx = X(px + ux * L), qy = Y(py + uy * L), right = ux >= 0, sh = 6 * k * (right ? 1 : -1);
    s += `<path d="M${f(X(px))} ${f(Y(py))}L${f(qx)} ${f(qy)}L${f(qx + sh)} ${f(qy)}" fill="none" stroke="#000000" stroke-width="${f(0.15 * k)}"/>` +
      `<text x="${f(qx + sh / 2)}" y="${f(qy - 0.7 * k)}" font-family="${DFONT}" font-size="${f(3.2 * k)}" fill="#000000" text-anchor="middle">R${fmtN(Math.round(r * 2) / 2)}</text>`;
  }
  const ln = (a, b, c, e, sw) => `<line x1="${f(a)}" y1="${f(b)}" x2="${f(c)}" y2="${f(e)}" stroke="#000000" stroke-width="${f(sw * k)}"/>`;
  const dimH = (a, b, yy) => ln(X(a), yy, X(b), yy, 0.2) + ln(X(a), Y(0) + 1 * k, X(a), yy + 1.2 * k, 0.13) + ln(X(b), Y(0) + 1 * k, X(b), yy + 1.2 * k, 0.13) +
    `<text x="${f((X(a) + X(b)) / 2)}" y="${f(yy - 0.8 * k)}" font-family="${DFONT}" font-size="${f(FS * k)}" fill="#000000" text-anchor="middle">${fmtN(b - a)}</text>`;
  const dimV = (a, b, xx) => ln(xx, Y(a), xx, Y(b), 0.2) + ln(X(w) + 1 * k, Y(a), xx + 1.2 * k, Y(a), 0.13) + ln(X(w) + 1 * k, Y(b), xx + 1.2 * k, Y(b), 0.13) +
    `<text x="${f(xx + 1 * k)}" y="${f((Y(a) + Y(b)) / 2 + 1.1 * k)}" font-family="${DFONT}" font-size="${f(FS * k)}" fill="#000000">${fmtN(b - a)}</text>`;
  let yRow = Y(0) + ROW * k;
  if (chX) { for (let a = 0; a < sx.length - 1; a++) s += dimH(sx[a], sx[a + 1], yRow); yRow += ROW * k; }
  s += dimH(0, w, yRow);
  let xCol = X(w) + 4 * k;
  if (chY) { for (let b = 0; b < sy.length - 1; b++) s += dimV(sy[b], sy[b + 1], xCol); xCol += ROW * k; }
  s += dimV(0, h, xCol);
  return { s, h: h * sc + padB + 2 };
}
// колонка справа: заголовок, таблица фасадов, рамка с сечением, наполнение, отделка (правится на месте)
function joinBlockSvg(o, k, exp) {
  const un = joinCur; if (!un) return '';
  const f = v => String(Math.round(v * 100) / 100), x = SHEET_W - EDGE_M - JOIN_COL, T = (t, xx, yy, h, extra) =>
    `<text x="${f(o[0] + xx * k)}" y="${f(o[1] + yy * k)}" font-family="${DFONT}" font-size="${f(h * k)}" fill="#000000"${extra || ''}>${esc(t)}</text>`;
  const rows = un.rowOf ? joinRowsCached(un) : joinRows(un);
  let y = EDGE_M + 6, s = T(joinTitle(un), x, y, 5.5); y += 5;
  s += T(un.facs.length + ' ' + joinFacWord(un.facs.length), x, y, 3.8); y += 7;
  const C = [x, x + 10, x + 44, x + JOIN_COL], HL = 6.2;
  const line = (yy, sw) => `<line x1="${f(o[0] + C[0] * k)}" y1="${f(o[1] + yy * k)}" x2="${f(o[0] + C[3] * k)}" y2="${f(o[1] + yy * k)}" stroke="#000000" stroke-width="${f(sw * k)}"/>`;
  s += line(y - 4.6, 0.3) + T(ML('j_no'), C[0] + 1, y, 3.6) + T(ML('j_wh'), C[1] + 1, y, 3.6) + T(ML('j_qty'), C[2] + 1, y, 3.6); y += 1.6; s += line(y, 0.3);
  rows.forEach((r, i) => { y += HL; s += T(String(i + 1), C[0] + 1, y - 1.6, 3.8) + T(fmtN(r.w) + ' × ' + fmtN(r.h), C[1] + 1, y - 1.6, 3.8) + T(String(r.n), C[2] + 1, y - 1.6, 3.8) + line(y, 0.15); });
  y += 7;
  // длинный текст — в несколько строк по ширине колонки (≈0.52 мм на знак при высоте 1 мм)
  const wrap = (t, h) => { const maxC = Math.max(10, Math.floor(JOIN_COL / (h * 0.52))), out = []; let cur = '';
    for (const w of String(t).split(/\s+/)) { if (cur && (cur + ' ' + w).length > maxC) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
    if (cur) out.push(cur); return out; };
  const TW = (t, h, extra) => { for (const ln of wrap(t, h)) { s += T(ln, x, y, h, extra); y += h + 1.4; } };
  const f0 = un.facs[0];
  TW(ML('j_frame') + ': ' + f0.frameMat, 3.8);
  s += T(ML('j_sec') + ':', x, y, 3.6); y += 3;
  const sec = joinSecSvg(o, k, (M.secs || [])[f0.sec], x + 4, y, JOIN_COL - 10); s += sec.s; y += sec.h + 8;
  // толщина — если её нет в имени материала («Шпон тангентальный 18 мм» уже с толщиной); каждый материал — своей строкой
  const fills = [...new Set(un.facs.map(q => q.fillMat ? q.fillMat + (q.fillTh && !new RegExp('(^|\\D)' + fmtN(q.fillTh).replace(',', '[.,]') + '\\s*мм').test(q.fillMat) ? ' ' + fmtN(q.fillTh) + ' мм' : '') : ''))].filter(Boolean);
  if (!fills.length) TW(ML('j_fill') + ': ' + ML('j_nofill'), 3.8);
  else fills.forEach((m, i) => TW((i ? '' : ML('j_fill') + ': ') + m, 3.8));
  // присадка петель (Алексей 16.11): чашки на виде пунктиром (с обратной стороны), размеры — до центра чашки
  const cup = un.facs.flatMap(q => q.holes).find(h => h.r >= 10);
  if (cup) { y += 2; TW('Петли: чашка ⌀' + fmtN(Math.round(cup.r * 4) / 2) + ', глубина ' + fmtN(Math.round(cup.a.distanceTo(cup.e) * 2) / 2) + ' — с обратной стороны (на виде пунктиром); размеры — до центра чашки', 3.6); }
  y += 3;
  // отделка: вписана — в лист и в картинку; пустая — серая подсказка только на экране, в картинке пустое место (Алексей 28.10)
  const fin = joinFin(un.t);
  if (fin || !exp) TW(fin || ML('j_fin'), fin ? 4.4 : 3.6, exp ? '' : ` class="jf" data-t="${un.t}" style="pointer-events:all;cursor:text"${fin ? '' : ' opacity="0.55"'}`); y += 4;
  s += T(ML('j_note'), x, SHEET_H - EDGE_M - 2, 3.2);
  return s;
}
// номер строки таблицы — бледной цифрой «водяным знаком» посреди фасада (Алексей 28.10: выноски не нужны); высота цифры —
// от меньшей стороны фасада на листе, не крупнее 24 мм и не мельче 5
function joinNumsSvg(un, toP, k, exp) {
  const f = v => String(Math.round(v * 100) / 100); let s = '';
  un.facs.forEach((q, j) => {
    const bx = un.boxes[j], pts = [];
    for (const x of [bx.min.x, bx.max.x]) for (const y of [bx.min.y, bx.max.y]) for (const z of [bx.min.z, bx.max.z]) pts.push(toP(new THREE.Vector3(x, y, z)));
    const w = Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0])), h = Math.max(...pts.map(p => p[1])) - Math.min(...pts.map(p => p[1]));
    const fs = Math.max(5 * k, Math.min(24 * k, Math.min(w, h) * 0.45)), c = toP(bx.getCenter(V3()));
    s += `<text x="${f(c[0])}" y="${f(c[1] + fs * 0.35)}" font-family="${DFONT}" font-size="${f(fs)}" fill="#000000" fill-opacity="0.16" text-anchor="middle">${esc(un.noteFn(q.fr))}</text>`;
  });
  return s;
}
function joinRowsCached(un) { const rows = []; for (const f of un.facs) { const i = un.rowOf[f.fr] - 1; const s = f.box.getSize(V3()), { R, U } = viewAxes(); if (!rows[i]) rows[i] = { w: Math.round(s[R] * 2) / 2, h: Math.round(s[U] * 2) / 2, n: 0 }; rows[i].n++; } return rows; }
// двойной щелчок по строке отделки — поле на месте; Enter / уход со поля — сохранить, Esc — отмена
addEventListener('dblclick', e => {
  const t = e.target; if (!t || !t.classList || !t.classList.contains('jf')) return;
  e.preventDefault(); e.stopPropagation();
  const top = +t.dataset.t, r = t.getBoundingClientRect(), inp = document.createElement('input');
  inp.value = joinFin(top); inp.placeholder = ML('j_fin'); inp.style.cssText = `position:fixed;left:${r.left - 4}px;top:${r.top - 4}px;width:${Math.max(260, r.width + 60)}px;z-index:70;font:15px system-ui,sans-serif;padding:3px 6px;border:2px solid #1f6feb;border-radius:4px`;
  document.body.appendChild(inp); inp.focus(); inp.select();
  let done = false;
  const fin = ok => {
    if (done) return; done = true;
    if (ok) { try { const v = inp.value.trim(); if (v) localStorage.setItem(joinKey(top), v); else localStorage.removeItem(joinKey(top)); } catch (x) {} }
    inp.remove(); if (joinCur) drawOverlay();
  };
  inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') fin(true); else if (ev.key === 'Escape') fin(false); });
  inp.addEventListener('blur', () => fin(true));
}, true);
function joinSheetSvg(un) { joinShow(un.u); return buildSVG(); }
async function joinReport() {
  if (!LOCAL) { toast('в этой странице нет папки заказа — перевыгрузите проект из Базиса'); return; }
  const dir = LOCAL.order + '\\5. Креслення\\Чертежи для отчета(wmf)\\Столярка', got = await catFiles(dir);
  if (!got) return;
  let n = 0;
  for (const un of joinBuild()) {
    const b64 = await svgPng(joinSheetSvg(un), 15), name = catName(got, joinTitle(un), '.png');
    try { await srv('/draw/save', { dir, name, b64 }); if (!got.some(f => f.name === name)) got.push({ name }); n++; }
    catch (e) { toast('не сохранилось: ' + e.message); break; }
  }
  toast('в отчёт Федосова — листов ' + n + ' (папка «Столярка»)');
  return n;
}
window.__join = { list: () => joinBuild().map(u => ({ u: u.u, t: u.t, name: u.name, n: u.facs.length, view: u.view })), show: u => joinShow(u), off: () => metalOff(), svg: () => buildSVG(), rep: () => joinReport(), png: px => svgPng(buildSVG(), px || 4),
  rows: () => joinCur ? joinRowsCached(joinCur) : [], dims: () => dims.filter(dimHere).map(d => [d.axis, Math.round(Math.abs(d.b.clone().sub(d.a).dot(AX[d.axis])))]),
  hw: () => joinCur ? joinCur.facs.map(f => ({ row: joinCur.rowOf[f.fr], hw: f.hw.map(i => M.objs[i].n) })) : [],   // фурнитура на листе — по фасадам
  near: (j, d) => { if (!joinCur) return []; const b = joinCur.facs[j].box.clone().expandByScalar(d || 60), o = [];   // фурнитура модели около фасада j
    parts.forEach((p, i) => { if (!p.isF) return; const bb = new THREE.Box3().expandByObject(p.g, true); if (bb.intersectsBox(b)) o.push([M.objs[i].n, bb.min.toArray().map(Math.round), bb.max.toArray().map(Math.round)]); });
    return { box: [joinCur.facs[j].box.min.toArray().map(Math.round), joinCur.facs[j].box.max.toArray().map(Math.round)], o }; } };
function joinMenu(b) {
  const T = joinBuild(), el = $('dfly');
  if (!T.length) { toast(ML('j_none')); return; }
  flyFor = b;
  el.innerHTML = `<button data-ju="rep"><span>${esc(ML('m_rep'))}</span></button>` +
    T.map(x => `<button data-ju="${x.u}" class="${joinCur && joinCur.u === x.u ? 'on' : ''}"><span>${esc(x.name + ' — ' + x.facs.length + ' ' + joinFacWord(x.facs.length))}</span></button>`).join('') +
    `<button data-ju="off"><span>${esc(ML('m_off'))}</span></button>`;
  el.querySelectorAll('[data-ju]').forEach(q => { q.onclick = e => {
    e.stopPropagation(); closeFly();
    const v = q.dataset.ju; if (v === 'off') metalOff(); else if (v === 'rep') joinReport(); else joinShow(+v);
  }; });
  el.classList.add('show');
  const r = b.getBoundingClientRect();
  el.style.left = Math.max(6, Math.min(innerWidth - el.offsetWidth - 6, r.left)) + 'px'; el.style.top = (r.bottom + 4) + 'px';
}
// отверстия группы: ось на нас — кружок (открыто со стороны лица — сплошной, с обратной стороны — пунктир);
// ось в плоскости листа (в торце) — стенки пунктиром и ось штрихпунктиром: внутри материала
function texHolesSvg(un, toP, k, exp) {
  const f = v => String(Math.round(v * 100) / 100), vd = viewDir(), sw = exp ? 0.18 : Math.max(1, 0.18 * k), dash = ` stroke-dasharray="${f(1.2 * k)} ${f(0.7 * k)}"`;
  let s = '';
  for (const h of un.holes) {
    const rp = h.r / drawN * k, b = un.boxes[h.j];
    if (Math.abs(h.ax.dot(vd)) > 0.9) {
      const near = h.p0.dot(vd) < h.p1.dot(vd) ? h.p0 : h.p1, c = toP(near);
      let face = Infinity; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) face = Math.min(face, new THREE.Vector3(x, y, z).dot(vd));
      const vis = near.dot(vd) <= face + 0.5, x = rp + 0.8 * k;
      s += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(rp)}" fill="none" stroke="#000000" stroke-width="${f(vis ? sw * 1.4 : sw)}"${vis ? '' : dash}/>` +
        `<path d="M${f(c[0] - x)} ${f(c[1])}L${f(c[0] + x)} ${f(c[1])}M${f(c[0])} ${f(c[1] - x)}L${f(c[0])} ${f(c[1] + x)}" stroke="#000000" stroke-width="${f(sw * 0.6)}" fill="none"/>`;
    } else {
      const a = toP(h.p0), e = toP(h.p1), L = Math.hypot(e[0] - a[0], e[1] - a[1]); if (L < 0.05 * k) continue;
      const ux = (e[0] - a[0]) / L, uy = (e[1] - a[1]) / L, nx = -uy * rp, ny = ux * rp;
      s += `<path d="M${f(a[0] + nx)} ${f(a[1] + ny)}L${f(e[0] + nx)} ${f(e[1] + ny)}M${f(a[0] - nx)} ${f(a[1] - ny)}L${f(e[0] - nx)} ${f(e[1] - ny)}M${f(e[0] + nx)} ${f(e[1] + ny)}L${f(e[0] - nx)} ${f(e[1] - ny)}" stroke="#000000" stroke-width="${f(sw)}" fill="none"${dash}/>` +
        `<path d="M${f(a[0] - ux * k)} ${f(a[1] - uy * k)}L${f(e[0] + ux * k)} ${f(e[1] + uy * k)}" stroke="#000000" stroke-width="${f(sw * 0.6)}" stroke-dasharray="${f(3 * k)} ${f(0.8 * k)} ${f(0.5 * k)} ${f(0.8 * k)}" fill="none"/>`;
    }
  }
  return s;
}
// двойной щелчок по подписи выноски — поле на месте подписи; Enter / уход со поля — сохранить, Esc — отмена
addEventListener('dblclick', e => {
  const t = e.target; if (!t || !t.classList || !t.classList.contains('tn')) return;
  e.preventDefault(); e.stopPropagation();
  const i = +t.dataset.n, r = t.getBoundingClientRect(), inp = document.createElement('input');
  inp.value = texNote(i); inp.style.cssText = `position:fixed;left:${r.left - 4}px;top:${r.top - 4}px;width:${Math.max(140, r.width + 60)}px;z-index:70;font:15px system-ui,sans-serif;padding:3px 6px;border:2px solid #1f6feb;border-radius:4px`;
  document.body.appendChild(inp); inp.focus();
  const m = /\d[\d\s.\-\/]*$/.exec(inp.value);              // выделено только число в конце («поз. 42» → «42»), его и перебивают
  if (m) inp.setSelectionRange(m.index, inp.value.length); else inp.select();
  let done = false;
  const fin = ok => {
    if (done) return; done = true;
    if (ok) { try { const v = inp.value.trim(); if (v) localStorage.setItem(texKey(i), v); else localStorage.removeItem(texKey(i)); } catch (x) {} }
    inp.remove(); if (texCur) { texCur.lay = null; texShow(texCur.g); }
  };
  inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') fin(true); else if (ev.key === 'Escape') fin(false); });
  inp.addEventListener('blur', () => fin(true));
}, true);
// лист в картинку: тот же лист, что на экране
function texSheetSvg(un) { texShow(un.g); return buildSVG(); }
async function texReport() {
  if (!LOCAL) { toast('в этой странице нет папки заказа — перевыгрузите проект из Базиса'); return; }
  // папка «Переход текстуры» в чертежах отчёта (Алексей 28.10) — общая на заказ: свои листы поверх прежних, чужие зоны не
  // трогаем (catName); нет папки — создаёт сервер
  const dir = LOCAL.order + '\\5. Креслення\\Чертежи для отчета(wmf)\\Переход текстуры', got = await catFiles(dir);
  if (!got) return;
  let n = 0;
  for (const un of texBuild()) {
    const b64 = await svgPng(texSheetSvg(un), 15), name = catName(got, texTitle(un), '.png');
    try { await srv('/draw/save', { dir, name, b64 }); if (!got.some(f => f.name === name)) got.push({ name }); n++; }
    catch (e) { toast('не сохранилось: ' + e.message); break; }
  }
  toast('в отчёт Федосова — листов ' + n + ' (папка «Переход текстуры»)');
  return n;
}
window.__tex = { list: () => texBuild(), show: g => texShow(g), off: () => metalOff(), svg: () => buildSVG(), rep: () => texReport(), png: px => svgPng(buildSVG(), px || 4),
  holes: () => texCur ? texCur.holes.map(h => [h.j, Math.round(h.r * 20) / 10, Math.round(h.p0.distanceTo(h.p1) * 10) / 10]) : [],
  dims: () => dims.filter(dimHere).map(d => [d.axis, Math.round(Math.abs(d.b.clone().sub(d.a).dot(AX[d.axis])))]), notes: () => texCur ? texCur.panels.map(texNote) : [] };
function texMenu(b) {
  const T = texBuild(), el = $('dfly');
  if (!T.length) { toast(ML('t_none')); return; }
  flyFor = b;
  el.innerHTML = `<button data-tu="rep"><span>${esc(ML('m_rep'))}</span></button>` +
    T.map(x => `<button data-tu="${x.g}" class="${texCur && texCur.g === x.g ? 'on' : ''}"><span>${esc(ML('t_grp') + ' ' + x.g + ' — ' + x.panels.length + ' ' + ML('nuts') + ' · ' + x.mat)}</span></button>`).join('') +
    `<button data-tu="off"><span>${esc(ML('m_off'))}</span></button>`;
  el.querySelectorAll('[data-tu]').forEach(q => { q.onclick = e => {
    e.stopPropagation(); closeFly();
    const v = q.dataset.tu; if (v === 'off') metalOff(); else if (v === 'rep') texReport(); else texShow(+v);
  }; });
  el.classList.add('show');
  const r = b.getBoundingClientRect();
  el.style.left = Math.max(6, Math.min(innerWidth - el.offsetWidth - 6, r.left)) + 'px'; el.style.top = (r.bottom + 4) + 'px';
}
// ---------- лист SVG ----------
function buildSVG() {
  const fn0 = freeNow(), metalHidOn = metalCur !== null && !texCur && !joinCur && !fn0;   // лист металла (не «свой лист»)
  let hidOK = true;
  for (const p of parts) if (p.isF) drawEdgesFor(p);
  root.updateMatrixWorld(true); cam.updateMatrixWorld();
  // камера листа: тот же ракурс, кадр ровно по листу, глубина — по видимому
  const camD = new THREE.OrthographicCamera();
  camD.position.copy(cam.position); camD.quaternion.copy(cam.quaternion); camD.updateMatrixWorld();
  const inv = camD.matrixWorldInverse, q0 = sheetC.clone().applyMatrix4(inv), hw = SHEET_W * drawN / 2, hh = SHEET_H * drawN / 2;
  camD.left = q0.x - hw; camD.right = q0.x + hw; camD.top = q0.y + hh; camD.bottom = q0.y - hh;
  const vb = visibleBox(false); let z0 = Infinity, z1 = -Infinity;
  for (const x of [vb.min.x, vb.max.x]) for (const y of [vb.min.y, vb.max.y]) for (const z of [vb.min.z, vb.max.z]) {
    const q = new THREE.Vector3(x, y, z).applyMatrix4(inv); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z);
  }
  camD.near = -z1 - 50; camD.far = -z0 + 50; camD.updateProjectionMatrix();
  // глубина кадра: только сами детали (рёбра, размеры, подсветки и стекло — не закрывают)
  const RW = 4096, RH = Math.round(RW * SHEET_H / SHEET_W);
  const rt = new THREE.WebGLRenderTarget(RW, RH), hid = [];
  scene.traverse(o => {
    if (!o.visible) return;
    if (o.isLine || o.isPoints || (o.isMesh && (o.userData.idx === undefined || isGlassMesh(o)))) { o.visible = false; hid.push(o); }
  });
  const ov = scene.overrideMaterial, cc = rend.getClearColor(new THREE.Color()), ca = rend.getClearAlpha();
  scene.overrideMaterial = DEPTH_MAT;
  rend.setRenderTarget(rt); rend.setClearColor(0xffffff, 1); rend.clear(); rend.render(scene, camD);
  const px = new Uint8Array(RW * RH * 4); rend.readRenderTargetPixels(rt, 0, 0, RW, RH, px);
  rend.setRenderTarget(null); rend.setClearColor(cc, ca); scene.overrideMaterial = ov;
  for (const o of hid) o.visible = true;
  rt.dispose(); need();
  const Z = new Float32Array(RW * RH);
  for (let k = 0; k < RW * RH; k++) Z[k] = (px[4 * k] * 65536 + px[4 * k + 1] * 256 + px[4 * k + 2]) / 16777215;
  // ребро видно в точке, если оно не глубже самой дальней из 4 ближайших точек кадра (+1,5 мм)
  const eps = 1.5 / (camD.far - camD.near);
  const zAt = (x, y) => (x < 0 || y < 0 || x >= RW || y >= RH) ? -1 : Z[(RH - 1 - y) * RW + x];
  const visAt = (fx, fy, z) => {
    const x = Math.floor(fx - 0.5), y = Math.floor(fy - 0.5); let mx = -1;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const v = zAt(x + dx, y + dy); if (v > mx) mx = v; }
    return mx >= 0 && z <= mx + eps;
  };
  const out = [], outH = [], kx = SHEET_W / RW, ky = SHEET_H / RH;   // outH — невидимые (за деталью): тонкие серые
  const seg = (a, b) => {
    if ((a.z < -1 && b.z < -1) || (a.z > 1 && b.z > 1)) return;
    const ax = (a.x + 1) / 2 * RW, ay = (1 - a.y) / 2 * RH, bx = (b.x + 1) / 2 * RW, by = (1 - b.y) / 2 * RH;
    const az = (a.z + 1) / 2, bz = (b.z + 1) / 2, L = Math.hypot(bx - ax, by - ay);
    if (L < 0.5 || Math.max(ax, bx) < 0 || Math.min(ax, bx) > RW || Math.max(ay, by) < 0 || Math.min(ay, by) > RH) return;
    const n = Math.max(1, Math.ceil(L)), v = new Uint8Array(n + 1);
    for (let s = 0; s <= n; s++) { const t = s / n; v[s] = visAt(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t) ? 1 : 0; }
    for (let s = 1; s < n; s++) if (v[s - 1] === v[s + 1] && v[s] !== v[s - 1]) v[s] = v[s - 1];   // одиночные выбросы
    for (const [want, dst] of drawHid || texCur || joinCur || metalHidOn ? [[1, out], [0, outH]] : [[1, out]]) {   // переход текстуры / столярка — невидимое всегда (пунктир)
      if (want === 0 && !hidOK) continue;                  // лист металла: невидимое — только значимое (крепёж, платики), стенки труб — нет
      let s0 = -1;
      for (let s = 0; s <= n + 1; s++) {
        const on = s <= n && v[s] === want;
        if (on && s0 < 0) s0 = s;
        else if (!on && s0 >= 0) {
          if (s - 1 > s0) { const t0 = s0 / n, t1 = (s - 1) / n; dst.push([(ax + (bx - ax) * t0) * kx, (ay + (by - ay) * t0) * ky, (ax + (bx - ax) * t1) * kx, (ay + (by - ay) * t1) * ky]); }
          s0 = -1;
        }
      }
    }
  };
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  const lines = ln => {
    const pos = ln.geometry.attributes.position, mw = ln.matrixWorld;
    for (let i = 0; i + 1 < pos.count; i += 2) {
      A.fromBufferAttribute(pos, i).applyMatrix4(mw); B.fromBufferAttribute(pos, i + 1).applyMatrix4(mw);
      if (clipPl && ln !== capObj) {                        // разрез вида: отсечённая часть ребра на лист не идёт
        const da = clipPl.distanceToPoint(A), db = clipPl.distanceToPoint(B);
        if (da < 0 && db < 0) continue;
        if (da < 0) A.lerp(B, da / (da - db)); else if (db < 0) B.lerp(A, db / (db - da));
      }
      seg(A.project(camD), B.project(camD));
    }
  };
  for (let pi = 0; pi < parts.length; pi++) {
    const p = parts[pi];
    if (!p.g.visible) continue;
    // ТЗ v3, п. 11: на листе металла штриховой показывается значимое с обратной стороны — крепёж (гайки, винты, отверстия) и
    // детали из листа (платики); внутренние стенки и дальние рёбра труб — нет. Кнопка «Невидимые» — показать всё.
    hidOK = !metalHidOn || drawHid || p.isF || !(M.objs[pi] && M.objs[pi].pf);
    if (p.isL) { p.g.traverse(o => { if (o.isLineSegments) lines(o); }); continue; }
    for (const ln of p.edges) if (ln.visible) lines(ln);
    if (p.isF) for (const ln of p.dEdges) lines(ln);
  }
  hidOK = true;
  if (capObj && capObj.visible) lines(capObj);              // контур среза разреза вида
  // размеры: тем же рисунком, что на экране, в мм бумаги
  const P2 = v => { const q = v.clone().project(camD); return [(q.x + 1) / 2 * SHEET_W, (1 - q.y) / 2 * SHEET_H]; };
  let ds = '', nd = 0;
  if (dimsShown) for (const dm of dims) { if (!dimHere(dm)) continue; const g = dimPrims(dm, P2, 1); if (g) { ds += dimSvg(g, 1, { exp: true }); nd++; } }
  let ss = ''; for (const sc of secs) if (secHere(sc)) ss += secSvg(secPrims(sc, [SHEET_W / 2, SHEET_H / 2], 1, P2), 1, { exp: true });
  if (metalCur === null) { const vk = viewKey(); let hs = ''; for (const n of mnotes) if ((n.mk ?? null) === null && n.vk === vk) hs += noteSvg(n, P2, 1, true); if (hs) ss += `<g id="vynoski">${hs}</g>`; }   // обычный лист: выноски рукой
  if (metalCur !== null) {
    let ms = ''; for (const n of mnotes) if (n.mk === metalCur && n.vk === viewKey()) ms += noteSvg(n, P2, 1, true);
    const un = metal && metal.units.find(x => x.u === metalCur);
    if (un && un.marks) for (const m of un.marks[viewKey()] || []) ms += holeMarkSvg(m, P2, 1, true);
    ss += `<g id="metall">${ms}${metalNoBlock ? '' : joinCur ? joinBlockSvg([0, 0], 1, true) + joinNumsSvg(joinCur, P2, 1, true) + texHolesSvg(joinCur, P2, 1, true) : texCur ? texBlockSvg([0, 0], 1) + texHolesSvg(texCur, P2, 1, true) + texNotesSvg(texCur, P2, 1, true) : metalBlockSvg([0, 0], 1)}</g>`;
  }
  const f2 = v => String(Math.round(v * 100) / 100), paths = [];
  for (let k = 0; k < out.length; k += 1500) paths.push(out.slice(k, k + 1500).map(q => 'M' + f2(q[0]) + ' ' + f2(q[1]) + 'L' + f2(q[2]) + ' ' + f2(q[3])).join(''));
  const pathsH = [];
  for (let k = 0; k < outH.length; k += 1500) pathsH.push(outH.slice(k, k + 1500).map(q => 'M' + f2(q[0]) + ' ' + f2(q[1]) + 'L' + f2(q[2]) + ' ' + f2(q[3])).join(''));
  console.log('лист: рёбер на листе ' + out.length + ', размеров ' + nd + ', масштаб 1:' + fmtN(drawN));
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET_W}mm" height="${SHEET_H}mm" viewBox="0 0 ${SHEET_W} ${SHEET_H}">\n` +
    (pathsH.length ? '<g id="nevidimye" fill="none" stroke="' + (texCur || joinCur || metalHidOn ? '#555555" stroke-dasharray="1.6 0.9' : '#a9b1ba') + '" stroke-width="0.13" stroke-linecap="round">\n' + pathsH.map(d => `<path d="${d}"/>`).join('\n') + '\n</g>\n' : '') +
    '<g id="detali" fill="none" stroke="#000000" stroke-width="0.3" stroke-linecap="round">\n' + paths.map(d => `<path d="${d}"/>`).join('\n') + '\n</g>\n' +
    (ds ? `<g id="razmery">${ds}</g>\n` : '') + (ss ? `<g id="secheniya">${ss}</g>\n` : '') +
    `<g id="masshtab"><text x="2" y="${SHEET_H - 2}" font-family="${DFONT}" font-size="3.5" fill="#000000">М 1:${fmtN(drawN)}</text></g>\n</svg>\n`;
}
// ---------- снимок PNG: лист целиком, в тройном разрешении экрана, без размеров и выделения ----------
function shotPNG() {
  const keep = { t: view.target.clone(), d: view.dist };
  if (selSet.length) clearSel();
  fitView();
  const S = sheetRect(), k = 3, pr = rend.getPixelRatio();
  rend.setPixelRatio(k); rend.setSize(innerWidth, innerHeight, false); rend.render(scene, cam);
  const c = document.createElement('canvas'); c.width = Math.round(S.w * k); c.height = Math.round(S.h * k);
  const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(rend.domElement, S.x0 * k, S.y0 * k, S.w * k, S.h * k, 0, 0, c.width, c.height);
  rend.setPixelRatio(pr); rend.setSize(innerWidth, innerHeight, false);
  view.target.copy(keep.t); view.dist = keep.d; place();
  return c.toDataURL('image/png').split(',')[1];
}
// ---------- папки отчёта (через локальный сервер) ----------
// тело — JSON простым текстом: такой запрос браузер шлёт без предварительного опроса сервера
async function srv(path, body) {
  const r = await fetch(SRV + path, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(j.error || ('ответ сервера ' + r.status));
  return j;
}
const filesOf = j => !j.files ? [] : Array.isArray(j.files) ? j.files : [j.files];
// что уже лежит в папках отчёта (имена нужны, чтобы дать следующему файлу свой номер). В правой панели этот список не
// показывается (Алексей 23.11: «в правой панели — только то, с чем я работаю в вебе»).
async function refreshList() {
  if (!LOCAL) return;
  try { drawFiles.d = filesOf(await srv('/draw/list', { dir: DIR_DRAW })); drawFiles.s = filesOf(await srv('/draw/list', { dir: DIR_SHOT })); }
  catch (e) { return false; }
  return true;
}
// папка категории (Метал / Столярка / Переход текстуры) — одна на заказ, в ней листы ВСЕХ зон (16.11: кнопка «в отчёт» на
// «Инсталяции» 050.10 отправила бы в корзину кухонные листы — раньше папку чистили целиком). Ничего не удаляем: лист с тем же
// названием перезаписывается на месте (номер прежний), новый — следующим номером
async function catFiles(dir) {
  try { return filesOf(await srv('/draw/list', { dir })).map(f => ({ name: f.name })); }
  catch (e) { toast(L('p_noSrv') + ': ' + e.message); return null; }
}
function catName(got, title, ext) {
  const t = ((title || '').trim() || 'вид').replace(/[\\/:*?"<>|]/g, '_') + ext, old = got.find(f => f.name.replace(/^\d+\s*—\s*/, '') === t);
  return old ? old.name : nextName(got, title, ext);
}
function nextName(arr, title, ext) {
  let n = 0; for (const f of arr) { const m = /^(\d+)/.exec(f.name); if (m) n = Math.max(n, +m[1]); }
  return String(n + 1).padStart(2, '0') + ' — ' + ((title || '').trim() || 'вид').replace(/[\\/:*?"<>|]/g, '_') + ext;
}
// вход во вкладку: в папках уже что-то есть — удалить (в корзину) и начать с 01 или дописывать следующими номерами
async function checkFolders() {
  if (!LOCAL || !(await refreshList())) return;
  const nd = drawFiles.d.length, ns = drawFiles.s.length;
  if (!nd && !ns) return;
  const kinds = a => { const c = {}; for (const f of a) { const e = ((/\.(\w+)$/.exec(f.name) || [])[1] || '?').toLowerCase(); c[e] = (c[e] || 0) + 1; } return Object.entries(c).map(([e, k]) => e + ' ' + k).join(', '); };
  const msg = 'В папках отчёта для зоны «' + LOCAL.zone + '» уже есть файлы:\n' +
    (nd ? '   листы — ' + nd + ' (' + kinds(drawFiles.d) + ')\n' : '') + (ns ? '   снимки — ' + ns + ' (' + kinds(drawFiles.s) + ')\n' : '') +
    '\nУдалить их (в корзину Windows) и начать заново?\nОК — удалить.  Отмена — новые кадры пойдут следующими номерами.';
  if (!confirm(msg)) return;
  try { await srv('/draw/clear', { dir: DIR_DRAW }); await srv('/draw/clear', { dir: DIR_SHOT }); toast('старые файлы — в корзине'); }
  catch (e) { toast('не удалось удалить: ' + e.message); }
  refreshList();
}
async function saveSheet() {
  if (!LOCAL) { toast('в этой странице нет папки заказа — перевыгрузите проект из Базиса'); return; }
  if (view.persp) setPersp(false);
  const fu = freeNow();                                     // свой лист — все его виды одним листом
  let svg; try { if (fu) { const av = fu.actV; svg = metalSheetSvg(fu); metalShow(fu.u, av); } else svg = buildSVG(); } catch (e) { console.error(e); toast('лист не собрался: ' + e.message); return; }
  const name = nextName(drawFiles.d, frameName, '.svg');
  try { await srv('/draw/save', { dir: DIR_DRAW, name, svg }); toast('лист сохранён: ' + name); }
  catch (e) { toast('не сохранилось: ' + e.message); return; }
  refreshList();
}
async function saveShot() {
  if (!LOCAL) { toast('в этой странице нет папки заказа — перевыгрузите проект из Базиса'); return; }
  const b64 = shotPNG(), name = nextName(drawFiles.s, frameName, '.png');
  try { await srv('/draw/save', { dir: DIR_SHOT, name, b64 }); toast('снимок сохранён: ' + name); }
  catch (e) { toast('не сохранилось: ' + e.message); return; }
  refreshList();
}

// ---------------- раскладка экрана ----------------
// Значки — всегда видны, строкой внизу посередине (29.09: прячущаяся строка с язычком ☰ убрана; вверху
// пробовали — Алексей вернул вниз). Справа вверху — кубик. Структура слева — от верха до строки значков.
function layout() {
  const b = $('bar'), t = $('tree'), land = isLand(), s = safe(), cw = $('vcube').offsetWidth;
  document.documentElement.classList.toggle('land', land);
  b.style.bottom = (8 + s.b) + 'px';
  b.style.maxWidth = (innerWidth - 16 - s.l - s.r) + 'px';
  $('st').style.bottom = (innerHeight - barTop() + 8) + 'px';   // подсказка — над значками
  // креслення: структура — от ленты до строки-подсказки вплотную, карточка — под строкой значков левее панели листов
  t.style.top = (drawOn ? ribBottom() : 6 + s.t) + 'px';
  t.style.bottom = (innerHeight - barTop() + (drawOn ? 0 : 6)) + 'px';
  const c = $('card'); c.style.top = (drawOn ? ribBottom() + 60 : 10 + s.t) + 'px';
  if (!TOUCH) c.style.right = drawOn ? ($('dpanel').offsetWidth + 16) + 'px' : '';
  if (drawOn) { $('dpanel').style.top = ribBottom() + 'px'; placeStrip(); }
  if (TOUCH) {
    c.style.left = (10 + s.l) + 'px'; c.style.right = (16 + s.r + cw) + 'px';
    let tw = 0; try { tw = +localStorage.getItem('viewerTreeW' + (land ? 'L' : 'P')) || 0; } catch (e) {}
    t.style.width = Math.round((tw || (land ? 0.4 : 0.62)) * innerWidth) + 'px';
  }
  placeTools();
  placeTab();
  place();
}
// Значки включённого на экране (справа вверху): включил инструмент кнопкой — появился значок, нажал на значок —
// выключил, в строку кнопок лезть не надо (замечание 27.09).
function syncTools() {
  const box = $('tools'); box.replaceChildren();
  const chip = (icon, title, on, cls) => {
    const b = document.createElement('button'); b.innerHTML = icon; b.title = title; if (cls) b.className = cls;
    b.onclick = e => { e.stopPropagation(); on(); syncTools(); };
    box.appendChild(b);
  };
  if (ruler) {
    // вимкнути — кнопкой рулетки внизу (Алексей 30.10: кружок-дубль лишний); в кресленні строки внизу нет — там остаётся
    if (drawOn) chip(ICON.ruler, 'вимкнути рулетку', stopRuler);
    // способ рулетки: лёгкие размеры (для заказчика, по умолчанию), грани, рёбра, точки
    chip(ICON.easy, 'легкі розміри: комірка, дверцята, шухляда', () => setRMode('easy'), 'mini' + (rmode === 'easy' ? ' on' : ''));
    chip(ICON.meas, 'міряти: центр отвору, кут, ребро, грань, а також стіна, підлога, стеля — до будь-чого з них', () => setRMode('meas'), 'mini' + (rmode === 'meas' ? ' on' : ''));
    chip(ICON.gab, 'габарит виділеного: ширина, висота, глибина', () => setRMode('gab'), 'mini' + (rmode === 'gab' ? ' on' : ''));
    if (dims.length) chip(ICON.trash, 'стерти всі розміри', () => { clearDims(); partDims.length = 0; easyDims.length = 0; gabDims.length = 0; }, 'mini');
  }
  if ($('bShowAll').style.display !== 'none') chip(ICON.eye, 'показати все приховане', showAll);
  placeTools();
  if (drawOn) syncPanel();
}
// кубик видов — справа вверху; значки включённого — столбиком под ним
function placeTools() {
  const box = $('tools'), c = $('vcube'), s = safe();
  if (drawOn) {                                             // креслення: кубик — внизу справа рабочего поля, как у чертёжных программ
    const pw = $('dpanel').offsetWidth + 10, y = barTop() - c.offsetHeight - 10;
    c.style.top = y + 'px'; c.style.right = pw + 'px';
    box.style.top = (y - 4 - box.offsetHeight) + 'px'; box.style.right = (pw + (c.offsetWidth - 46) / 2) + 'px';
    placeSheet(); return;
  }
  c.style.top = (6 + s.t) + 'px'; c.style.right = (6 + s.r) + 'px';
  // телефон стоя (30.10): экран узкий — значки мелкой строкой в пустом месте слева от кубика (скрин Алексея), а не столбиком
  // справа (столбик съедал ширину); открыта карточка — строка под ней. Лёжа и на компьютере — столбиком, как было.
  const row = TOUCH && !isLand();
  box.classList.toggle('row', row);
  if (row) {
    const cd = $('card'), open = cd.style.display === 'block';
    box.style.left = (6 + s.l) + 'px'; box.style.maxHeight = '';
    if (open) { box.style.top = (Math.max(6 + s.t + c.offsetHeight, cd.getBoundingClientRect().bottom) + 4) + 'px'; box.style.right = (6 + s.r) + 'px'; }
    else { box.style.right = (10 + s.r + c.offsetWidth) + 'px'; box.style.top = (6 + s.t + Math.max(0, (c.offsetHeight - box.offsetHeight) / 2)) + 'px'; }
  } else {
    // лёжа столбик не влезал по высоте — нижние значки (до стін, габарит, корзина) уходили за край: переносится вторым столбиком влево
    box.style.left = '';
    box.style.maxHeight = Math.max(100, innerHeight - (6 + s.t + c.offsetHeight + 4) - 8 - s.b) + 'px';
    box.style.top = (6 + s.t + c.offsetHeight + 4) + 'px';
    box.style.right = (6 + s.r + (c.offsetWidth - 46) / 2) + 'px';
  }
  placeHint();
}
// подсказка рулетки: телефон лёжа (30.10, скрин Алексея) — над значками она съедала полосу экрана; тонкой строкой у верхнего
// края, гаснет через 3 с после смены текста. Стоя и на компьютере — над значками, как было.
function placeHint() {
  const st = $('st'), s = safe();
  if (TOUCH && isLand() && !drawOn) {
    const cd = $('card'), cb = cd.style.display === 'block' ? cd.getBoundingClientRect().bottom : 0;
    st.style.bottom = 'auto'; st.style.top = (Math.max(6 + s.t, cb + 4)) + 'px';
    st.style.left = (10 + s.l) + 'px'; st.style.right = (16 + s.r + $('vcube').offsetWidth) + 'px';
    st.classList.add('thin');
  } else {
    st.style.top = ''; st.style.left = ''; st.style.right = ''; st.classList.remove('thin', 'fade');
    if (!drawOn) st.style.bottom = (innerHeight - barTop() + 8) + 'px';
  }
}
function wireHintFade() {
  const st = $('st'); let t = null;
  new MutationObserver(() => {
    st.classList.remove('fade'); clearTimeout(t);
    if (TOUCH && isLand() && !drawOn && st.textContent) t = setTimeout(() => st.classList.add('fade'), 3000);
  }).observe(st, { childList: true, characterData: true, subtree: true });
}
// отступы под вырез камеры и полоску «домой» (у айфона — env(safe-area-inset-*), у остальных нули)
function safe() {
  let p = $('safeprobe');
  if (!p) {
    p = document.createElement('div'); p.id = 'safeprobe';
    p.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.appendChild(p);
  }
  const c = getComputedStyle(p);
  return { t: parseFloat(c.paddingTop) || 0, r: parseFloat(c.paddingRight) || 0, b: parseFloat(c.paddingBottom) || 0, l: parseFloat(c.paddingLeft) || 0 };
}
function wireLayout() {
  // строка значков меняет высоту (подсказка рулетки, «показать всё») — структура и карточка следуют за ней
  if (window.ResizeObserver) new ResizeObserver(() => layout()).observe($('bar'));
}

// ---------------- запуск ----------------
// айфон при повороте сообщает новый размер экрана с опозданием (модель рисовалась растянутой, замечание 27.09) —
// размер сверяем каждый кадр и подстраиваемся, как только он поменялся
let lastW = innerWidth, lastH = innerHeight;
function loop() {
  requestAnimationFrame(loop);
  if (innerWidth !== lastW || innerHeight !== lastH) {
    const flip = (innerWidth > innerHeight) !== (lastW > lastH);
    lastW = innerWidth; lastH = innerHeight;
    rend.setSize(innerWidth, innerHeight); layout();
    if (flip && TOUCH) fitVisible();                       // повернули телефон — вписать модель заново
  }
  tick();
  if (LED.on && LED.baked) ledSample();
  if (!dirty) return;
  dirty = false;
  rend.render(scene, cam);
  if (drawOn) thumbTick();
  if (NOTE.on) noteMarks();
}
(window.__MODEL ? Promise.resolve(window.__MODEL)
  : fetch('./model.json?v=' + Date.now(), { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('файл моделі не знайдено (' + r.status + ')'); return r.json(); }))
  .then(data => {
    M = data; build(); try { buildRoom(); } catch (e) { console.warn('помещение не построилось:', e && e.message); } for (const p of parts) if (p.isF) for (const l of drawEdgesFor(p)) l.visible = true;   // рёбра фурнитуры видны в 3D сразу
    wire(); wireLayout(); applyVis(); layout(); fitVisible(); cutHolesSoon();
    window.__viewer = { parts, animNode, M, dims, addDim, drawerDims, easyPick, easyCell, tubeDims, openTarget, pick, blockersOf, poseAll, toggleAt, scopeIds, boxOf, isTube, toWorld, clearDims, root, partsUnder, dragDim, THREE, snapAt, pointVisible, picks, nodes, NCNT, REP, rootKids, selectPart, toggleOne, shiftPick, stepSel, tapPick, asmChain, hideSel, showAll, upLevel, downLevel, effVisible, selGab, gabShow, gabDims, setRMode, frameNodeFor, setDraw, buildSVG, sheetRect, autoDims, fitSheet, fitView, setTool, toolClick, toolHover, drawUndo, drawRedo, gabCommit, dragDimTo, CUT, ROOM, roomSurfAt, roomLineAt, measAt, measClick, wallPair, get meas1() { return meas1; }, pdOpen, pdClose, pdPick, pdS, findByNum, goPart, linkOf, get PD() { return PD; }, get drawN() { return drawN; }, get selDim() { return selDim; }, set selDim(v) { selDim = v; }, get drawOn() { return drawOn; }, get ruler() { return ruler; }, get selSet() { return selSet; }, get selMany() { return selMany; }, get selOne() { return selOne; }, get selNode() { return selNode; }, get cam() { return cam; }, get placing() { return placing; }, get rp() { return rp; } };   // для проверки из консоли
    $('load').remove(); loop();
  })
  .catch(err => { $('load').textContent = 'Не вдалося відкрити модель: ' + err.message; });
