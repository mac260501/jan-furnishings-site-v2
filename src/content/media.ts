/**
 * Resolves the photo and logo keys used in site.ts to imported assets, so every image goes through
 * Astro's image pipeline (responsive sizes, modern formats, explicit width and height).
 * Only files in src/assets/photos (copied from photos/) and src/assets/areas may be used.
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

const photos = byName(photoFiles);
const areaLogos = byName(areaFiles);

export function photo(key: string): ImageMetadata {
  const img = photos[key];
  if (!img) throw new Error(`Unknown photo "${key}". Use a file from src/assets/photos.`);
  return img;
}

export function areaLogo(key: string): ImageMetadata {
  const img = areaLogos[key];
  if (!img) throw new Error(`Unknown area logo "${key}". Use a file from src/assets/areas.`);
  return img;
}
