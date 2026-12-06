import { promises as fs } from 'node:fs';
import { homedir } from 'node:os';
import { basename, resolve, sep } from 'node:path';
import type { FsEntry } from '../shared/types';

const HOME = homedir();

/** Racines autorisées pour l'explorateur. Tout le reste est refusé. */
const ROOTS = [HOME, '/media', '/mnt', '/run/media', '/tmp', '/usr/share', '/etc'];

const MAX_ENTRIES = 800;

function isInside(root: string, p: string): boolean {
  return p === root || p.startsWith(root.endsWith(sep) ? root : root + sep);
}
export function homePath(): string {
  return HOME;
}

export async function listDirectory(input: string): Promise<FsEntry[]> {
  if (typeof input !== 'string' || input.length === 0 || input.length > 4096) {
    throw new Error('chemin invalide');
  }

  const expanded = input.startsWith('~') ? input.replace(/^~/, HOME) : input;
  const absolute = resolve(expanded);
  const real = await fs.realpath(absolute);

  if (real !== sep && !ROOTS.some((root) => isInside(root, real))) {
    throw new Error('chemin hors du périmètre autorisé');
  }

  const dirents = await fs.readdir(real, { withFileTypes: true });
  const entries: FsEntry[] = [];

  for (const dirent of dirents.slice(0, MAX_ENTRIES)) {
    if (dirent.name === '.' || dirent.name === '..') continue;
    const full = resolve(real, dirent.name);
    let stat: Awaited<ReturnType<typeof fs.lstat>>;
    try {
      stat = await fs.lstat(full);
    } catch {
      continue;
    }
    // Les liens symboliques cassés restent visibles mais non navigables.
    entries.push({
      name: dirent.name,
      path: full,
      isDir: dirent.isDirectory() || (stat.isSymbolicLink() && dirent.isDirectory()),
      size: stat.size,
      mtime: stat.mtimeMs,
    });
  }

  entries.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
  });

  return entries;
}

/** Nom lisible d'un chemin, pour la barre d'adresse. */
export function displayName(p: string): string {
  if (p === HOME) return 'Accueil';
  if (p === sep) return 'Système';
  return basename(p) || p;
}
