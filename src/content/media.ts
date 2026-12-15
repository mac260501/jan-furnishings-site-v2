/**
 * Resolves the photo and logo keys used in site.ts to imported assets, so every image goes through
 * Astro's image pipeline (responsive sizes, modern formats, explicit width and height).
 * Only files in src/assets/photos (copied from photos/), src/assets/areas and src/assets/brochure (catalogue pages,
 * made by tools/brochures/export.py) may be used.
 */
import type { ImageMetadata } from 'astro';

const photoFiles = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/**/*.jpg', { eager: true });
const areaFiles = import.meta.glob<{ default: ImageMetadata }>('../assets/areas/*.svg', { eager: true });

function byName(files: Record<string, { default: ImageMetadata }>) {
  const out: Record<string, ImageMetadata> = {};
  for (const [path, mod] of Object.entries(files)) {
    const name = path.split('/').pop()!.replace(/\.[a-z]+$/, '');
    out[name] = mod.default;
  }
  return out;
}

const videoFiles = import.meta.glob<string>('../assets/videos/*.mp4', { eager: true, query: '?url', import: 'default' });
const brochureFiles = import.meta.glob<{ default: ImageMetadata }>('../assets/brochure/*.jpg', { eager: true });
const photos = byName(photoFiles);
const brochureImages = byName(brochureFiles);
const areaLogos = byName(areaFiles);

export function photo(key: string): ImageMetadata {
  const img = photos[key];
  if (!img) throw new Error(`Unknown photo "${key}". Use a file from src/assets/photos.`);
  return img;
}

/** The address of an install video in src/assets/videos (silent, compressed copies of Jan's own clips). */
export function video(key: string): string {
  const url = videoFiles[`../assets/videos/${key}.mp4`];
  if (!url) throw new Error(`Unknown video "${key}". Use a file from src/assets/videos.`);
  return url;
}

export function areaLogo(key: string): ImageMetadata {
  const img = areaLogos[key];
  if (!img) throw new Error(`Unknown area logo "${key}". Use a file from src/assets/areas.`);
  return img;
}

export function brochureImage(key: string): ImageMetadata {
  const img = brochureImages[key];
  if (!img) throw new Error(`Unknown catalogue page "${key}". Add its number in tools/brochures/export.py and run it.`);
  return img;
}
