#!/usr/bin/env node
/**
 * Synchronise une sélection d'icônes depuis `@fluentui/svg-icons` (MIT,
 * Microsoft) vers `packages/ui/src/icons/fluent` et génère le manifeste TypeScript.
 *
 *   node scripts/sync-fluent-icons.mjs
 *
 * Pourquoi copier au lieu d'importer le paquet à l'exécution : le dépôt reste
 * autonome (aucune icône chargée depuis node_modules), la liste est explicite
 * et relue en revue de code, et le renderer n'embarque que les SVG utilisés.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'node_modules/@fluentui/svg-icons/icons');
const OUT = join(ROOT, 'packages/ui/src/icons/fluent');

/** key → [nom Fluent, taille, style] */
const ICONS = {
  // --- Barre des tâches et système ---------------------------------------
  search: ['search', 20, 'regular'],
  taskview: ['window_multiple', 20, 'regular'],
  wifi: ['wifi_1', 20, 'regular'],
  volume: ['speaker_2', 20, 'regular'],
  mute: ['speaker_mute', 20, 'regular'],
  battery: ['battery_2', 24, 'regular'],
  batteryCharge: ['battery_charge', 24, 'regular'],
  bell: ['alert', 20, 'regular'],
  power: ['power', 20, 'regular'],

  // --- Barre de titre -----------------------------------------------------
  minimize: ['subtract', 16, 'regular'],
  maximize: ['square', 16, 'regular'],
  restore: ['square_multiple', 16, 'regular'],
  close: ['dismiss', 16, 'regular'],

  // --- Navigation ---------------------------------------------------------
  chevronDown: ['chevron_down', 16, 'regular'],
  chevronUp: ['chevron_up', 16, 'regular'],
  chevronLeft: ['chevron_left', 16, 'regular'],
  chevronRight: ['chevron_right', 16, 'regular'],
  up: ['arrow_up', 16, 'regular'],
  download: ['arrow_download', 20, 'regular'],
  upload: ['arrow_upload', 20, 'regular'],
  add: ['add', 16, 'regular'],
  save: ['save', 20, 'regular'],
  copy: ['copy', 20, 'regular'],
  pin: ['pin', 20, 'regular'],
  sync: ['arrow_sync', 20, 'regular'],
  trash: ['delete', 20, 'regular'],

  // --- Fichiers -----------------------------------------------------------
  folder: ['folder', 24, 'regular'],
  folderOpen: ['folder_open', 20, 'regular'],
  document: ['document', 20, 'regular'],
  image: ['image', 20, 'regular'],
  music: ['music_note_2', 20, 'regular'],
  video: ['video', 20, 'regular'],
  home: ['home', 20, 'regular'],
  desktop: ['desktop', 20, 'regular'],

  // --- Paramètres / divers ------------------------------------------------
  settings: ['settings', 20, 'regular'],
  notebook: ['notebook', 20, 'regular'],
  code: ['code', 20, 'regular'],
  grid: ['grid', 20, 'regular'],
  appsList: ['apps_list', 20, 'regular'],
  apps: ['apps', 20, 'regular'],
  person: ['person', 20, 'regular'],
  brush: ['paint_brush', 20, 'regular'],
  info: ['info', 20, 'regular'],
  moon: ['weather_moon', 20, 'regular'],
  sun: ['weather_sunny', 20, 'regular'],
  brightness: ['brightness_high', 20, 'regular'],
  check: ['checkmark', 16, 'regular'],
  globe: ['globe', 20, 'regular'],
  bluetooth: ['bluetooth', 20, 'regular'],
  airplane: ['airplane', 20, 'regular'],
  saver: ['battery_saver', 20, 'regular'],
  window: ['window', 20, 'regular'],
  lock: ['lock_closed', 20, 'regular'],
  prompt: ['prompt', 24, 'filled'],

  // --- Variantes couleur (icônes d'application) ---------------------------
  colorFiles: ['document_folder', 24, 'color'],
  colorSettings: ['settings', 24, 'color'],
  colorNotepad: ['notebook', 24, 'color'],
  colorApps: ['apps', 24, 'color'],
  colorCode: ['code', 24, 'color'],
  colorPerson: ['person', 24, 'color'],
  colorHome: ['home', 24, 'color'],
  colorImage: ['image', 24, 'color'],
  colorDocument: ['document', 24, 'color'],
  colorVideo: ['video', 24, 'color'],
  colorBrush: ['paint_brush', 24, 'color'],
  colorWifi: ['wifi', 24, 'color'],
};

/** Icônes composées à la main (géométrie Fluent, palette L11), non générées. */
const BRAND = {
  start: 'start.svg',
  appFiles: 'app-files.svg',
  appTerminal: 'app-terminal.svg',
  appTrash: 'app-trash.svg',
};

function normalizeMono(svg) {
  return (
    svg
      // la taille est pilotée par le CSS (width/height 100 %)
      .replace(/\swidth="[^"]*"/, '')
      .replace(/\sheight="[^"]*"/, '')
      // les tracés Fluent n'ont pas de fill : on hérite de currentColor
      .replace('<svg ', '<svg fill="currentColor" ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const entries = [];
const missing = [];

for (const [key, [name, size, style]] of Object.entries(ICONS)) {
  const file = `${name}_${size}_${style}.svg`;
  const source = join(SRC, file);
  if (!existsSync(source)) {
    missing.push(`${key} → ${file}`);
    continue;
  }
  const raw = readFileSync(source, 'utf8');
  const markup = style === 'color' ? raw.replace(/\s+/g, ' ').trim() : normalizeMono(raw);
  writeFileSync(join(OUT, `${key}.svg`), markup + '\n', 'utf8');
  entries.push([key, markup]);
}

for (const [key, file] of Object.entries(BRAND)) {
  const source = join(OUT, '..', 'brand', file);
  if (!existsSync(source)) {
    missing.push(`${key} → brand/${file}`);
    continue;
  }
  const markup = readFileSync(source, 'utf8').replace(/\s+/g, ' ').trim();
  writeFileSync(join(OUT, `${key}.svg`), markup + '\n', 'utf8');
  entries.push([key, markup]);
}

if (missing.length > 0) {
  console.error('Icônes introuvables :\n  ' + missing.join('\n  '));
  process.exit(1);
}

const header = `// FICHIER GÉNÉRÉ — ne pas éditer à la main.
// Source : @fluentui/svg-icons (MIT, Microsoft) — voir NOTICE.
// Regénérer avec : node scripts/sync-fluent-icons.mjs

export const FLUENT_ICONS = {
${entries.map(([key, markup]) => `  ${key}: ${JSON.stringify(markup)},`).join('\n')}
} as const;

export type IconName = keyof typeof FLUENT_ICONS;
`;

writeFileSync(join(OUT, 'index.ts'), header, 'utf8');
console.log(`[icônes] ${entries.length} icônes écrites dans packages/ui/src/icons/fluent`);
