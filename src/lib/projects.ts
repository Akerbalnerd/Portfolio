import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type Project = CollectionEntry<'projects'>;

export interface StepAsset {
  name: string;
  title: string;
  glb: string;
  download: string;
  stepBytes: number;
  glbBytes: number;
  triangles: number;
  size: [number, number, number];
  parts: number;
}
export interface GerberAsset {
  top: string;
  bottom: string;
  layersSvg: string;
  layers: { file: string; type: string; side: string; color: string }[];
  width: number;
  height: number;
  copperLayers: number;
  download?: string;
  fileCount: number;
}
export interface BoardAsset {
  name: string;
  title: string;
  model?: StepAsset;
  gerber?: GerberAsset;
}
export interface ProjectAssets {
  cad: StepAsset[];
  pcb: BoardAsset[];
}

let manifest: Record<string, ProjectAssets> | undefined;
export function getAssets(slug: string): ProjectAssets {
  if (!manifest) {
    const p = join(process.cwd(), 'src', 'generated', 'assets.json');
    manifest = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {};
    if (!existsSync(p)) console.warn('[portfolio] src/generated/assets.json missing — run `npm run assets`.');
  }
  return manifest![slug] ?? { cad: [], pcb: [] };
}

const photoModules = import.meta.glob<ImageMetadata>('/projects/*/photos/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  import: 'default',
});

export interface Photo {
  file: string;
  image: ImageMetadata;
  caption?: string;
  alt: string;
}

export function getPhotos(project: Project): Photo[] {
  const prefix = `/projects/${project.id}/photos/`;
  const all = Object.entries(photoModules)
    .filter(([path]) => path.startsWith(prefix))
    .map(([path, image]) => ({ file: path.slice(prefix.length), image }))
    .sort((a, b) => a.file.localeCompare(b.file, undefined, { numeric: true }));
  const listed = project.data.photos;
  const ordered: Photo[] = [];
  for (const meta of listed) {
    const hit = all.find((p) => p.file === meta.file);
    if (hit) ordered.push({ ...hit, caption: meta.caption, alt: meta.alt ?? meta.caption ?? `${project.data.title} photo` });
    else console.warn(`[portfolio] ${project.id}: photo "${meta.file}" listed in front-matter but not found in photos/`);
  }
  for (const p of all) {
    if (!ordered.some((o) => o.file === p.file)) ordered.push({ ...p, alt: `${project.data.title} — ${p.file.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ')}` });
  }
  return ordered;
}

export function getCover(project: Project): Photo | undefined {
  const photos = getPhotos(project);
  return photos.find((p) => p.file === project.data.cover) ?? photos[0];
}

export async function getProjects(): Promise<Project[]> {
  const all = await getCollection('projects', (p) => import.meta.env.DEV || !p.data.draft);
  return all.sort((a, b) => {
    const ao = a.data.order ?? Infinity, bo = b.data.order ?? Infinity;
    if (ao !== bo) return ao - bo;
    return b.data.date.getTime() - a.data.date.getTime();
  });
}

/** Tags that summarise what a project contains, used for filtering. */
export function projectTags(project: Project): string[] {
  const assets = getAssets(project.id);
  const tags = new Set(project.data.tags);
  if (assets.cad.length) tags.add('CAD');
  if (assets.pcb.length) tags.add('PCB');
  return [...tags];
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} kB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDate(d: Date, opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long' }): string {
  return d.toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' });
}

/** Pick black or white text for a given background colour. */
export function inkFor(hex: string): string {
  const m = hex.replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i);
  if (!m) return '#1c1b19';
  const [r, g, b] = m.slice(1).map((v) => parseInt(v, 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.179 ? '#1c1b19' : '#ffffff';
}
