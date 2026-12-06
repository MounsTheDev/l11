#!/usr/bin/env node
/**
 * Tests de bout en bout de la coquille L11, sans écran physique.
 *
 *   npm run test:e2e
 *   DISPLAY=:0 npm run test:e2e          # sur un vrai écran
 *   E2E_HEADFUL=1 npm run test:e2e       # garde la fenêtre visible
 *
 * Démarche : Xvfb (1600x900) -> Electron avec port de débogage -> pilotage
 * par CDP (souris, clavier, DOM) -> assertions -> captures dans
 * `artifacts/e2e`. Le script sort en code 1 au premier échec.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP = join(ROOT, 'apps/desktop-shell');
const OUT = join(ROOT, 'artifacts/e2e');
const PORT = Number(process.env.E2E_PORT ?? 9333);
/** Premier numéro de display X libre (99, 100, …). */
function freeDisplay() {
  if (process.env.E2E_DISPLAY) return process.env.E2E_DISPLAY;
  for (let n = 99; n < 120; n += 1) {
    if (!existsSync(`/tmp/.X${n}-lock`)) return `:${n}`;
  }
  throw new Error('aucun display X libre entre :99 et :119');
}

const DISPLAY_NUM = freeDisplay();
const SCREEN = process.env.E2E_SCREEN ?? '1600x900x24';

mkdirSync(OUT, { recursive: true });

const results = [];
let screenshotIndex = 0;

function check(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition), detail });
  const icon = condition ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m';
  console.log(`${icon} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!condition) throw new Error(`échec : ${name}${detail ? ` (${detail})` : ''}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, { timeout = 15000, interval = 150, label = 'condition' } = {}) {
  const start = Date.now();
  for (;;) {
    try {
      const value = await fn();
      if (value) return value;
    } catch {
      /* on réessaie */
    }
    if (Date.now() - start > timeout) throw new Error(`délai dépassé : ${label}`);
    await sleep(interval);
  }
}

/* ------------------------------------------------------------------ CDP */
async function targets() {
  const res = await fetch(`http://127.0.0.1:${PORT}/json`);
  return res.json();
}

class Page {
  constructor(ws, label) {
    this.ws = ws;
    this.label = label;
    this.id = 0;
  }

  static async attach(target, label = 'page') {
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });
    const page = new Page(ws, label);
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      const pending = page.pending.get(msg.id);
      if (!pending) return;
      page.pending.delete(msg.id);
      if (msg.error) pending.reject(new Error(JSON.stringify(msg.error)));
      else pending.resolve(msg.result);
    });
    page.pending = new Map();
    return page;
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolvePromise, reject) => {
      this.pending.set(id, { resolve: resolvePromise, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description ?? 'exception renderer');
    }
    return res.result.value;
  }

  async json(expression) {
    const value = await this.eval(expression);
    return value === undefined ? undefined : JSON.parse(value);
  }

  async click(selector) {
    const box = await this.json(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return JSON.stringify({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
    })()`);
    if (!box) throw new Error(`sélecteur introuvable : ${selector}`);
    await this.mouse('mousePressed', box.x, box.y);
    await this.mouse('mouseReleased', box.x, box.y);
    await sleep(120);
    return box;
  }

  async rightClick(selector) {
    const box = await this.json(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return JSON.stringify({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
    })()`);
    if (!box) throw new Error(`sélecteur introuvable : ${selector}`);
    await this.mouse('mousePressed', box.x, box.y, 'right');
    await this.mouse('mouseReleased', box.x, box.y, 'right');
    await sleep(220);
    return box;
  }

  mouse(type, x, y, button = 'left') {
    return this.send('Input.dispatchMouseEvent', {
      type,
      x,
      y,
      button,
      buttons: type === 'mousePressed' ? (button === 'right' ? 2 : 1) : 0,
      clickCount: 1,
    });
  }

  async drag(from, to, steps = 8) {
    await this.mouse('mousePressed', from.x, from.y);
    for (let i = 1; i <= steps; i += 1) {
      const x = from.x + ((to.x - from.x) * i) / steps;
      const y = from.y + ((to.y - from.y) * i) / steps;
      await this.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x,
        y,
        buttons: 1,
        button: 'left',
      });
      await sleep(20);
    }
    await this.mouse('mouseReleased', to.x, to.y);
    await sleep(150);
  }

  async key(key, code = key, extra = {}) {
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      key,
      code,
      windowsVirtualKeyCode: extra.keyCode ?? 0,
      ...extra,
    });
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key,
      code,
      windowsVirtualKeyCode: extra.keyCode ?? 0,
      ...extra,
    });
    await sleep(120);
  }

  async type(text) {
    for (const char of text) {
      await this.send('Input.dispatchKeyEvent', { type: 'char', text: char });
    }
    await sleep(150);
  }

  async shot(name) {
    screenshotIndex += 1;
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    const file = join(OUT, `${String(screenshotIndex).padStart(2, '0')}-${name}.png`);
    writeFileSync(file, Buffer.from(data, 'base64'));
    return file;
  }

  close() {
    this.ws.close();
  }
}

async function waitMenusClosed(page) {
  await waitFor(() => page.eval(`document.querySelectorAll('.l11-menu').length === 0`), {
    label: 'fermeture des menus contextuels',
  });
}

async function deskPage() {
  const list = await targets();
  const target = list.find((t) => t.url.includes('#/desk'));
  if (!target) throw new Error('bureau introuvable');
  return Page.attach(target, 'desk');
}

async function appPage(fragment) {
  const list = await targets();
  const target = list.find((t) => t.url.includes(fragment));
  if (!target) return null;
  return Page.attach(target, fragment);
}

/* ---------------------------------------------------------------- scénario */
let xvfb = null;
let electron = null;
let desk = null;

async function run() {
  // Par défaut : écran virtuel, aucun écran physique requis.
  if (process.env.E2E_HEADFUL !== '1') {
    const hasXvfb = spawnSync('which', ['Xvfb']).status === 0;
    if (!hasXvfb) throw new Error('Xvfb absent : apt install xvfb, ou E2E_HEADFUL=1 avec DISPLAY');
    xvfb = spawn('Xvfb', [DISPLAY_NUM, '-screen', '0', SCREEN, '-nolisten', 'tcp'], {
      stdio: 'ignore',
    });
    process.env.DISPLAY = DISPLAY_NUM;
    await sleep(1200);
    console.log(`[e2e] Xvfb ${DISPLAY_NUM} ${SCREEN}`);
  }

  // Un port déjà occupé ferait piloter une autre instance : échec explicite.
  const busy = await fetch(`http://127.0.0.1:${PORT}/json`)
    .then(() => true)
    .catch(() => false);
  if (busy) {
    throw new Error(
      `port ${PORT} déjà utilisé : fermez l'instance de débogage (E2E_PORT=… pour en changer)`,
    );
  }

  // Profil isolé : les réglages du développeur ne sont ni lus ni modifiés.
  const configHome = join(OUT, 'config');
  const cacheHome = join(OUT, 'cache');
  // Départ déterministe : aucun réglage hérité d'une exécution précédente.
  rmSync(configHome, { recursive: true, force: true });
  rmSync(cacheHome, { recursive: true, force: true });
  mkdirSync(configHome, { recursive: true });
  mkdirSync(cacheHome, { recursive: true });

  electron = spawn(
    join(ROOT, 'node_modules/.bin/electron'),
    ['.', `--remote-debugging-port=${PORT}`, '--no-sandbox', '--disable-gpu'],
    {
      cwd: APP,
      env: {
        ...process.env,
        DISPLAY: process.env.DISPLAY,
        XDG_CONFIG_HOME: configHome,
        XDG_CACHE_HOME: cacheHome,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  electron.stderr.on('data', (chunk) => {
    const line = String(chunk).trim();
    if (
      line &&
      /error|Error|refus/.test(line) &&
      !/vaapi|VSync|appmenu|libcolorreload/.test(line)
    ) {
      console.error(`[electron] ${line}`);
    }
  });

  await waitFor(async () => (await targets()).some((t) => t.url.includes('#/desk')), {
    timeout: 30000,
    label: 'démarrage du bureau',
  });
  desk = await deskPage();
  await waitFor(() => desk.eval(`!!document.querySelector('.taskbar')`), {
    label: 'barre des tâches',
  });

  // --- 1. Bureau ---------------------------------------------------------
  const deskState = await desk.json(`JSON.stringify({
    icons: [...document.querySelectorAll('.desk-icon__label')].map(e => e.textContent),
    taskbar: !!document.querySelector('.taskbar'),
    clock: !!document.querySelector('.tray__clock'),
    grid: getComputedStyle(document.querySelector('.desk-icons')).gridAutoFlow
  })`);
  check('bureau : barre des tâches et horloge', deskState.taskbar && deskState.clock);
  check('bureau : 4 icônes système', deskState.icons.length === 4, deskState.icons.join(', '));
  check('bureau : grille en colonnes', deskState.grid.includes('column'), deskState.grid);

  // --- 1 bis. Kiosque : plein écran, pas de sortie accidentelle ----------
  const geometry = await desk.json(`JSON.stringify({
    w: innerWidth, h: innerHeight, sw: screen.width, sh: screen.height
  })`);
  check(
    'kiosque : bureau à la taille de l’écran',
    geometry.w <= geometry.sw && geometry.h <= geometry.sh && geometry.w >= geometry.sw - 8,
    `${geometry.w}×${geometry.h} pour un écran ${geometry.sw}×${geometry.sh}`,
  );
  const bar = await desk.json(`(() => {
    const b = document.querySelector('.taskbar').getBoundingClientRect();
    return JSON.stringify({ top: Math.round(b.top), bottom: Math.round(b.bottom), vh: innerHeight });
  })()`);
  check(
    'kiosque : barre des tâches entièrement visible',
    bar.bottom <= bar.vh + 1 && bar.bottom > bar.vh - 60,
    `bas ${bar.bottom} / ${bar.vh}`,
  );

  await desk.key('F4', 'F4', { keyCode: 115, alt: true, modifiers: 1 });
  await sleep(700);
  const afterAltF4 = await desk.json(`JSON.stringify({
    alive: !!document.querySelector('.taskbar'),
    startMenu: !!document.querySelector('.start')
  })`);
  check('kiosque : Alt+F4 ne quitte pas la session', afterAltF4.alive);
  await desk.key('Escape', 'Escape', { keyCode: 27 });
  await sleep(300);
  await desk.shot('desktop');

  // --- 2. Menu Démarrer ---------------------------------------------------
  await desk.click('.taskbtn--start');
  await waitFor(() => desk.eval(`!!document.querySelector('.start')`), { label: 'menu Démarrer' });
  const home = await desk.json(`JSON.stringify({
    tiles: document.querySelectorAll('.start__tile:not(.start__tile--empty)').length,
    recs: document.querySelectorAll('.start__rec').length,
    search: !!document.querySelector('.start__search input')
  })`);
  check('Démarrer : tuiles épinglées', home.tiles >= 4, `${home.tiles} tuiles`);
  check('Démarrer : section Recommandé', home.recs === 4, `${home.recs} éléments`);
  check('Démarrer : champ de recherche', home.search);
  await desk.shot('start-home');

  // --- 3. Toutes les applications ----------------------------------------
  await desk.click('.start__more');
  await waitFor(() => desk.eval(`!!document.querySelector('.start__all')`), { label: 'vue All' });
  const all = await desk.json(`JSON.stringify({
    items: document.querySelectorAll('.start__allitem').length,
    letters: [...document.querySelectorAll('.start__letter')].map(e => e.textContent),
    layout: document.querySelector('.start__all-content').className
  })`);
  check('All : liste complète', all.items >= 8, `${all.items} entrées`);
  check('All : regroupement alphabétique', all.letters.length >= 3, all.letters.join(' '));

  // Mise en page de la liste : pas de débordement, lettre au-dessus des entrées.
  const allLayout = await desk.json(`(() => {
    const body = document.querySelector('.start__body').getBoundingClientRect();
    const panel = document.querySelector('.start').getBoundingClientRect();
    const group = document.querySelector('.start__group');
    const letter = group.querySelector('.start__letter').getBoundingClientRect();
    const items = group.querySelector('.start__group-items').getBoundingClientRect();
    const overflow = [...document.querySelectorAll('.start__allitem')]
      .filter(el => { const b = el.getBoundingClientRect(); return b.right > panel.right - 8 || b.left < panel.left + 8; })
      .length;
    return JSON.stringify({
      hScroll: document.querySelector('.start__body').scrollWidth - Math.ceil(body.width),
      overflow,
      letterAbove: letter.bottom <= items.top + 1,
      columns: getComputedStyle(group.querySelector('.start__group-items')).gridTemplateColumns.split(' ').length
    });
  })()`);
  check(
    'All : pas de débordement horizontal',
    allLayout.hScroll <= 1 && allLayout.overflow === 0,
    `${allLayout.hScroll}px de trop, ${allLayout.overflow} éléments hors panneau`,
  );
  check(
    'All : liste verticale (1 colonne)',
    allLayout.letterAbove && allLayout.columns === 1,
    `${allLayout.columns} colonnes`,
  );
  await desk.shot('start-all');

  await desk.click('.start__layout-toggle button:nth-child(2)');
  await sleep(250);
  check(
    'All : bascule en vue grille',
    await desk.eval(`document.querySelector('.start__all-content').classList.contains('is-grid')`),
  );
  await desk.shot('start-all-grid');
  await desk.click('.start__back');
  await sleep(250);

  // --- 3 bis. Épingler / détacher une application -----------------------
  await desk.rightClick('.start__tile');
  await waitFor(() => desk.eval(`!!document.querySelector('.l11-menu')`), {
    label: 'menu d’une tuile',
  });
  const tileMenu = await desk.json(
    `JSON.stringify([...document.querySelectorAll('.l11-menu .l11-menu__label')].map(e => e.textContent))`,
  );
  check(
    'Démarrer : menu d’une tuile',
    tileMenu.some((label) => label.includes('Détacher du menu Démarrer')),
    tileMenu.join(' | '),
  );
  await desk.eval(`
    (() => {
      const item = [...document.querySelectorAll('.l11-menu .l11-menu__item')]
        .find(b => b.innerText.includes('Détacher'));
      item?.click();
    })()
  `);
  await waitMenusClosed(desk);
  await sleep(250);
  const afterUnpin = await desk.json(`JSON.stringify({
    tiles: document.querySelectorAll('.start__tile:not(.start__tile--empty)').length,
    taskbarApps: document.querySelectorAll('.taskbtn:not(.taskbtn--start)').length
  })`);
  check(
    'Démarrer : détache la tuile et la barre',
    afterUnpin.tiles === 3 && afterUnpin.taskbarApps === 5,
    `${afterUnpin.tiles} tuiles / ${afterUnpin.taskbarApps} boutons`,
  );
  await desk.shot('start-unpinned');

  // ré-épinglage depuis « Toutes les applications »
  await waitMenusClosed(desk);
  await desk.click('.start__more');
  await waitFor(() => desk.eval(`!!document.querySelector('.start__all')`), { label: 'vue All' });
  await desk.eval(`
    (() => {
      const item = [...document.querySelectorAll('.start__allitem')]
        .find(b => b.innerText.includes('Explorateur'));
      item?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 480, clientY: 300 }));
    })()
  `);
  await waitFor(() => desk.eval(`!!document.querySelector('.l11-menu')`), {
    label: 'menu d’une entrée All',
  });
  const allMenu = await desk.json(
    `JSON.stringify([...document.querySelectorAll('.l11-menu .l11-menu__label')].map(e => e.textContent))`,
  );
  check(
    'All : proposition d’épinglage',
    allMenu.some((label) => label.includes('Épingler au menu Démarrer')),
    allMenu.join(' | '),
  );
  await desk.eval(`
    (() => {
      const item = [...document.querySelectorAll('.l11-menu .l11-menu__item')]
        .find(b => b.innerText.includes('Épingler'));
      item?.click();
    })()
  `);
  await waitMenusClosed(desk);
  await sleep(250);
  const afterPin = await desk.json(`JSON.stringify({
    taskbarApps: document.querySelectorAll('.taskbtn:not(.taskbtn--start)').length
  })`);
  check(
    'All : ré-épingle l’application',
    afterPin.taskbarApps === 6,
    `${afterPin.taskbarApps} boutons sur la barre`,
  );
  await desk.click('.start__back');
  await sleep(350);
  const tilesBack = await desk.eval(
    `document.querySelectorAll('.start__tile:not(.start__tile--empty)').length`,
  );
  check('Démarrer : tuile revenue en page d’accueil', tilesBack === 4, `${tilesBack} tuiles`);
  await sleep(150);

  // persistance dans settings.json
  const settingsFile = join(OUT, 'config', 'l11-desktop', 'settings.json');
  const persisted = await waitFor(
    () => {
      if (!existsSync(settingsFile)) return null;
      const data = JSON.parse(readFileSync(settingsFile, 'utf8'));
      return Array.isArray(data.pinnedApps) && data.pinnedApps.length === 4 ? data : null;
    },
    { label: 'persistance des épingles' },
  );
  check(
    'Démarrer : épingles enregistrées',
    persisted.pinnedApps.includes('files'),
    persisted.pinnedApps.join(', '),
  );

  // --- 4. Recherche + Entrée ---------------------------------------------
  await desk.click('.start__search input');
  await desk.type('note');
  await waitFor(() => desk.eval(`document.querySelectorAll('.start__result').length > 0`), {
    label: 'résultats de recherche',
  });
  const found = await desk.json(`JSON.stringify({
    n: document.querySelectorAll('.start__result').length,
    first: document.querySelector('.start__result strong')?.textContent
  })`);
  check('recherche : résultats filtrés', found.n >= 1, `${found.n} → ${found.first}`);
  await desk.shot('start-search');
  await desk.key('Enter', 'Enter', { keyCode: 13 });
  await waitFor(async () => (await targets()).some((t) => t.url.includes('/app/notepad')), {
    label: 'ouverture du Bloc-notes',
  });
  check('recherche : Entrée ouvre l’application', true, 'Bloc-notes');
  const notepad = await appPage('/app/notepad');
  check(
    'fenêtre : barre de titre',
    (await notepad.eval(`document.querySelector('.l11-caption__text')?.textContent`)) ===
      'Bloc-notes',
  );
  notepad.close();

  await desk.key('Escape', 'Escape', { keyCode: 27 });
  await sleep(200);

  // --- 5. Menu contextuel du bureau --------------------------------------
  const surface = await desk.json(`(() => {
    const b = document.querySelector('.desk__surface').getBoundingClientRect();
    return JSON.stringify({ x: b.x + b.width * 0.6, y: b.y + b.height * 0.5 });
  })()`);
  await desk.mouse('mousePressed', surface.x, surface.y, 'right');
  await desk.mouse('mouseReleased', surface.x, surface.y, 'right');
  await waitFor(() => desk.eval(`!!document.querySelector('.l11-menu')`), {
    label: 'menu contextuel du bureau',
  });
  const menu = await desk.json(`JSON.stringify({
    labels: [...document.querySelectorAll('.l11-menu > .l11-menu__row > .l11-menu__item .l11-menu__label')].map(e => e.textContent),
    separators: document.querySelectorAll('.l11-menu__sep').length
  })`);
  const expected = ['Affichage', 'Trier par', 'Actualiser', 'Coller', 'Nouveau'];
  check(
    'bureau : menu contextuel complet',
    expected.every((label) => menu.labels.includes(label)),
    menu.labels.join(' | '),
  );
  check('bureau : séparateurs', menu.separators >= 3, `${menu.separators}`);
  await desk.shot('desktop-menu');

  // survol « Affichage » -> sous-menu des tailles
  const firstItem = await desk.json(`(() => {
    const b = document.querySelector('.l11-menu .l11-menu__item').getBoundingClientRect();
    return JSON.stringify({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
  })()`);
  await desk.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved',
    x: firstItem.x,
    y: firstItem.y,
  });
  await sleep(350);
  const submenu = await desk.eval(`document.querySelectorAll('.l11-menu').length`);
  check('bureau : sous-menu Affichage', submenu >= 2, `${submenu} panneaux`);

  // Ancrage mesuré : le sous-menu est collé au bord droit du panneau parent,
  // à la hauteur de la ligne « Affichage ».
  const anchor = await desk.json(`(() => {
    const panels = [...document.querySelectorAll('.l11-menu')];
    const parent = panels[0].getBoundingClientRect();
    const child = panels[1].getBoundingClientRect();
    const row = document.querySelector('.l11-menu .l11-menu__item').getBoundingClientRect();
    return JSON.stringify({
      gap: Math.round(child.left - parent.right),
      rowOffset: Math.round(child.top - row.top),
      childInside: child.right <= window.innerWidth - 2 && child.bottom <= window.innerHeight - 2
    });
  })()`);
  check(
    'bureau : sous-menu collé au panneau parent',
    anchor.gap >= -2 && anchor.gap <= 8 && Math.abs(anchor.rowOffset) <= 4,
    `écart ${anchor.gap}px, décalage vertical ${anchor.rowOffset}px`,
  );
  check('bureau : sous-menu dans la fenêtre', anchor.childInside);

  // clic sur « Grandes icônes »
  await desk.eval(`
    (() => {
      const menus = [...document.querySelectorAll('.l11-menu')];
      const last = menus[menus.length - 1];
      const item = [...last.querySelectorAll('.l11-menu__item')].find(b => b.innerText.includes('Grandes'));
      item?.click();
    })()
  `);
  await sleep(400);
  const large = await desk.json(`JSON.stringify({
    icon: Math.round(document.querySelector('.desk-icon__image svg').getBoundingClientRect().width)
  })`);
  check('bureau : grandes icônes appliquées', large.icon >= 56, `${large.icon} px`);
  await desk.shot('desktop-large-icons');

  // --- 6. Rectangle de sélection -----------------------------------------
  const band = await desk.json(`(() => {
    const icons = [...document.querySelectorAll('.desk-icon')].map(e => {
      const b = e.getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height };
    });
    return JSON.stringify({ icons, root: (() => { const b = document.querySelector('.desk-icons').getBoundingClientRect(); return { x: b.x, y: b.y }; })() });
  })()`);
  const first = band.icons[0];
  const second = band.icons[1];
  await desk.drag(
    { x: first.x - 6, y: first.y - 6 },
    { x: second.x + second.w + 20, y: second.y + second.h + 20 },
  );
  const selected = await desk.eval(`document.querySelectorAll('.desk-icon.is-selected').length`);
  check('bureau : rectangle de sélection', selected >= 2, `${selected} icônes`);
  await desk.shot('desktop-selection');

  // Ctrl+clic : ajoute/retire
  await desk.click('.desk-icon');
  const one = await desk.eval(`document.querySelectorAll('.desk-icon.is-selected').length`);
  check('bureau : clic simple = 1 sélection', one === 1, `${one}`);

  // --- 7. Menu contextuel d'une icône ------------------------------------
  await desk.rightClick('.desk-icon');
  await waitFor(() => desk.eval(`!!document.querySelector('.l11-menu')`), {
    label: 'menu d’icône',
  });
  const iconMenu = await desk.json(
    `JSON.stringify([...document.querySelectorAll('.l11-menu .l11-menu__label')].map(e => e.textContent))`,
  );
  check('icône : menu contextuel', iconMenu.includes('Ouvrir'), iconMenu.join(' | '));
  await desk.shot('icon-menu');

  // --- 8. Double-clic : ouvre Fichiers sur « Ce PC » ---------------------
  await desk.key('Escape', 'Escape', { keyCode: 27 });
  await desk.eval(`
    (() => {
      const el = document.querySelector('.desk-icon');
      el.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    })()
  `);
  await waitFor(async () => (await targets()).some((t) => t.url.includes('/app/files')), {
    label: 'ouverture de Fichiers',
  });
  const files = await appPage('/app/files');
  await waitFor(() => files.eval(`document.querySelectorAll('.files__item').length > 0`), {
    label: 'contenu du dossier',
  });
  const filesState = await files.json(`JSON.stringify({
    path: document.querySelector('.files__breadcrumb')?.getAttribute('title'),
    items: document.querySelectorAll('.files__item').length,
    icons: document.querySelectorAll('.files__item .l11-icon svg').length
  })`);
  check('Fichiers : ouvert sur la racine (Ce PC)', filesState.path === '/', filesState.path);
  check('Fichiers : entrées listées', filesState.items > 3, `${filesState.items} entrées`);

  // --- 9. Barre des tâches : clic droit ----------------------------------
  await files.close();
  await desk.rightClick('.taskbar');
  await waitFor(() => desk.eval(`!!document.querySelector('.l11-menu')`), {
    label: 'menu de la barre des tâches',
  });
  const taskMenu = await desk.json(
    `JSON.stringify([...document.querySelectorAll('.l11-menu .l11-menu__label')].map(e => e.textContent))`,
  );
  check(
    'barre des tâches : menu contextuel',
    taskMenu.includes('Afficher le bureau'),
    taskMenu.join(' | '),
  );
  await desk.shot('taskbar-menu');
  await desk.key('Escape', 'Escape', { keyCode: 27 });

  // --- 10. Clavier : sélection + Entrée ----------------------------------
  const keyboard = await desk.json(`(() => {
    document.querySelector('.desk-icons').focus();
    return JSON.stringify({ focused: document.activeElement?.className });
  })()`);
  check('bureau : zone d’icônes focusable', keyboard.focused?.includes('desk-icons'));
  await desk.key('ArrowDown', 'ArrowDown', { keyCode: 40 });
  const kbSelected = await desk.eval(`document.querySelectorAll('.desk-icon.is-selected').length`);
  check('bureau : sélection au clavier', kbSelected === 1, `${kbSelected}`);

  // --- 11. Arrêt : confirmation, annulation, puis sortie ------------------
  // Raccourci de secours : Ctrl+Alt+Q doit ouvrir la même confirmation.
  await desk.key('q', 'KeyQ', { keyCode: 81, control: true, alt: true, modifiers: 3 });
  await waitFor(() => desk.eval(`!!document.querySelector('.dialog')`), {
    label: 'dialogue via Ctrl+Alt+Q',
  });
  check('arrêt : Ctrl+Alt+Q ouvre la confirmation', true);
  await desk.click('.dialog__actions .l11-btn');
  await waitFor(() => desk.eval(`!document.querySelector('.dialog')`), {
    label: 'fermeture du dialogue',
  });

  const openStopDialog = async () => {
    await desk.click('.taskbtn--start');
    await waitFor(() => desk.eval(`!!document.querySelector('.start')`), {
      label: 'menu Démarrer',
    });
    await desk.click('.start__power');
    await waitFor(() => desk.eval(`!!document.querySelector('.start__popover')`), {
      label: 'menu d’alimentation',
    });
    await desk.eval(`
      (() => {
        const item = [...document.querySelectorAll('.start__popover button')]
          .find(b => b.innerText.includes('Arrêter'));
        item?.click();
      })()
    `);
    await waitFor(() => desk.eval(`!!document.querySelector('.dialog')`), {
      label: 'confirmation d’arrêt',
    });
  };

  await openStopDialog();
  const dialog = await desk.json(`JSON.stringify({
    title: document.querySelector('.dialog__title')?.textContent,
    buttons: [...document.querySelectorAll('.dialog__actions button')].map(b => b.textContent.trim()),
    modal: document.querySelector('.dialog')?.getAttribute('role')
  })`);
  check(
    'arrêt : confirmation demandée',
    dialog.modal === 'alertdialog' && dialog.buttons.length === 2,
    `${dialog.title} — ${dialog.buttons.join(' / ')}`,
  );
  await desk.shot('power-dialog');

  await desk.click('.dialog__actions .l11-btn');
  await waitFor(() => desk.eval(`!document.querySelector('.dialog')`), {
    label: 'fermeture du dialogue',
  });
  check(
    'arrêt : annuler laisse la session ouverte',
    await desk.eval(`!!document.querySelector('.taskbar')`),
  );

  // Confirmation : la session doit réellement se terminer.
  await openStopDialog();
  await desk.click('.dialog__actions .l11-btn--accent');

  let stopped = false;
  for (let i = 0; i < 50 && !stopped; i += 1) {
    await sleep(200);
    stopped = await fetch(`http://127.0.0.1:${PORT}/json`)
      .then(() => false)
      .catch(() => true);
  }
  check('arrêt : « Arrêter » termine la session', stopped);
  desk.close();
  desk = null;

  console.log(`\n[e2e] ${results.length} vérifications, toutes réussies.`);
  console.log(`[e2e] captures : artifacts/e2e/`);
}

try {
  await run();
} catch (error) {
  console.error(`\n\x1b[31m[e2e] échec :\x1b[0m ${error.message}`);
  if (desk) {
    try {
      await desk.shot('failure');
    } catch {
      /* ignore */
    }
  }
  process.exitCode = 1;
} finally {
  desk?.close();
  electron?.kill('SIGTERM');
  xvfb?.kill('SIGTERM');
  await sleep(400);
}
