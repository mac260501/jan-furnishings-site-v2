/**
 * The brochure flip books: a few real pages from Jan's catalogues, chosen for each product page, with the full
 * catalogue to open. Whole spreads only, so facing pages sit together as they were designed: after the cover,
 * an even page (left) then an odd page (right), and an even number of pages in all.
 *
 * The page images (src/assets/brochure) and the web PDFs (public/catalogues) are made from the originals by
 * tools/brochures/export.py. To change a page, add its number there, run it, and list the file here.
 * Not used: pages whose words the brand does not use (curtains 23 and 24, blinds 64).
 */
import type { ProductKey } from './types';

export interface BrochurePage {
  /** A file in src/assets/brochure: <catalogue>-<page number>. */
  file: string;
  /** What the page shows, for screen readers and search. */
  alt: string;
  /** The fabrics named on the page, read out after the description. */
  fabrics?: readonly string[];
}

export interface Brochure {
  lead: string;
  /** The full catalogue: a file in public/catalogues. Its size (catalogue-sizes.json) is added to the label. */
  download: { label: string; file: string };
  pages: readonly BrochurePage[];
}

/** The same on every product page. */
export const brochure = {
  label: 'Brochure',
  heading: 'A look inside the catalogue.',
  headingWidth: '11ch',
  hint: {
    spread: 'Click a page, drag it across, or use the arrow keys.',
    single: 'Tap a page or swipe it across.',
  },
  bookLabel: 'Sample pages from the catalogue. Use the arrow keys to turn the pages',
  prev: 'Previous page',
  next: 'Next page',
} as const;

const lead = 'A few pages to turn here. Open the full catalogue to see every fabric.';
const curtains = { label: 'Open the curtain catalogue', file: 'jan-furnishings-curtains-catalogue.pdf' };
const blinds = { label: 'Open the blinds catalogue', file: 'jan-furnishings-blinds-catalogue.pdf' };

export const brochures: Record<ProductKey, Brochure> = {
  sheers: {
    lead,
    download: curtains,
    pages: [
      { file: 'curtains-01', alt: 'Front cover: Curtain catalogue, 2026' },
      { file: 'curtains-04', alt: 'Our service: home visit, made to measure and fitting' },
      { file: 'curtains-05', alt: 'Curtain types (sheer, sheer and blackout, blackout) and styles (American pleat, wave, eyelet)' },
      { file: 'curtains-16', alt: 'Light filtering: woven curtains in soft daylight beside a sofa' },
      { file: 'curtains-17', alt: 'Light filtering fabrics', fabrics: ['Halo Mist', 'Solstice', 'Lunar Drift', 'Mistveil', 'Dreambeam', 'Ether Glow', 'Moonlight Fern', 'Cloudveil', 'Frost Petal', 'Starlit Mist', 'Velvet Dusk', 'Celestine', 'Twilight Veil', 'Frostbeam', 'Silent Moon', 'Hearthlight', 'Rustic Drift', 'Cozy Mist', 'Linen Haven', 'Toasted Cream', 'Morning Warmth', 'Almond Clay', 'Toffee Silk', 'Warm Hearth', 'Cream Bark', 'Gentle Amber'] },
      { file: 'curtains-18', alt: 'Sheer, essential: sunlight through full-length sheers' },
      { file: 'curtains-19', alt: 'Sheer fabrics, essential', fabrics: ['Elara', 'Elena', 'Amara', 'Liana', 'Amaya', 'Noelle', 'Mira', 'Laura', 'Nori', 'Vivienne', 'Alina', 'Camille', 'Siena', 'Lina', 'Anna', 'Elodie', 'Celine', 'Lyra', 'Anya', 'Evangeline', 'Soraya', 'Colette', 'Leona'] },
      { file: 'curtains-20', alt: 'Sheer, signature: sheers across a wide living room window' },
      { file: 'curtains-21', alt: 'Sheer fabrics, signature', fabrics: ['Pippa', 'May', 'Zoey', 'Thea', 'Beth', 'Cora', 'Opal', 'Yara', 'Serena', 'Lucy', 'Juno', 'Hazel', 'Ingrid', 'Quinn', 'Jane', 'Della', 'Greta', 'Flora', 'Jude', 'Edith', 'Willa'] },
      { file: 'curtains-26', alt: 'Back cover' },
    ],
  },
  blackoutCurtains: {
    lead,
    download: curtains,
    pages: [
      { file: 'curtains-01', alt: 'Front cover: Curtain catalogue, 2026' },
      { file: 'curtains-04', alt: 'Our service: home visit, made to measure and fitting' },
      { file: 'curtains-05', alt: 'Curtain types (sheer, sheer and blackout, blackout) and styles (American pleat, wave, eyelet)' },
      { file: 'curtains-06', alt: 'Neutral fabrics, essential', fabrics: ['Silk Beige', 'Beige Lace', 'Fawn Drift', 'Natural Silk', 'Pale Pecan', 'Desert Sand', 'Rustic Honey', 'Warm Drift', 'Warm Touch', 'Ivory Sands', 'Sandy Glow', 'Creamy Haze', 'Golden Hour', 'Pure Sand', 'Claystone'] },
      { file: 'curtains-07', alt: 'More neutral fabrics, essential and signature', fabrics: ['Sandy Pearl', 'Beige Bliss', 'Beige Dream', 'Sunlit Sand', 'Vanilla Silk', 'Fawn Glow', 'Linen Taupe', 'Soft Drift', 'Chalk Beige', 'Rustic Almond', 'Creamstone', 'Sandcastle', 'Honey Glow', 'Soft Cedar', 'Ashy Beige', 'Dune Whisper', 'Cashmere Ecru', 'Cashmere Champagne', 'Nerino Almond', 'Nerino Oat', 'Pale Amber', 'Cream Fawn', 'Golden Light', 'Creamstone Cream', 'Birch Drift', 'Marble Light', 'Crystal Veil', 'Quiet Beige'] },
      { file: 'curtains-08', alt: 'Grey fabrics, essential', fabrics: ['Silver Lining', 'Ash Dream', 'Ashleaf', 'Platinum Shade', 'Grey Dawn', 'Pale Moon', 'Steel Cloud', 'Urban Shadow', 'Calm Slate'] },
      { file: 'curtains-09', alt: 'Grey fabrics, signature', fabrics: ['Twilight Grey', 'Silver Cloud', 'Quiet Charcoal', 'Soft Shadow', 'Soft Slate', 'Frosted Stone', 'Graphite Glow', 'Evening Fog', 'Cashmere Metropolis', 'Steel Mist', 'Midnight Pearl', 'Foggy Haven', 'Nerino Pastel', 'Nerino Flint', 'Charcoal Bliss', 'Charcoal Dream', 'Moonstone', 'Platinum Silk', 'Feather Grey', 'Goldleaf', 'Dune Fern'] },
      { file: 'curtains-10', alt: 'Brown: full-length brown curtains behind a leather sofa' },
      { file: 'curtains-11', alt: 'Brown fabrics, essential and signature', fabrics: ['Cinnamon Dust', 'Sandwood', 'Leatherwood', 'Maple Light', 'Latte Glow', 'Smoky Walnut', 'Deep Amber', 'Sable', 'Honeywood', 'Espresso', 'Stormy Brown', 'Chocolate Glaze', 'Hazelnut', 'Earth Embrace', 'Dark Brown', 'Brown Sugar', 'Golden Walnut', 'Golden Clay', 'Brownstone', 'Dark Dust', 'Aspect Linen', 'Redwood', 'Desert Brown', 'Fawnwood', 'Cashmere Barley', 'Buff Brown', 'Cozy Brown', 'Calm Autumn', 'Warm Embrace', 'Amberfield'] },
      { file: 'curtains-12', alt: 'Colours: teal curtains beside a window over the city' },
      { file: 'curtains-13', alt: 'Coloured fabrics, essential and signature', fabrics: ['Evergreen', 'Jade', 'Twilight', 'Emerald Embrace', 'Whispering Willow', 'Spring', 'Graphite', 'Olive Mist', 'Camo', 'Cedarlight', 'Velvet Fern', 'Blush', 'Clay Fern', 'Candy Cloud', 'Olive Bark', 'Scarlet', 'Slate', 'Azure', 'Sapphire', 'Onyx'] },
      { file: 'curtains-26', alt: 'Back cover' },
    ],
  },
  blackoutBlinds: {
    lead,
    download: blinds,
    pages: [
      { file: 'blinds-01', alt: 'Front cover: Blinds catalogue, roller blinds and zebra blinds, 2025' },
      { file: 'blinds-04', alt: 'Our service: home visit, made to measure and fitting' },
      { file: 'blinds-05', alt: 'Blind transparency: blackout, sheer, light-filtering translucent and light-filtering sunscreen' },
      { file: 'blinds-06', alt: 'Blackout blinds, neutral', fabrics: ['Lohan Beige', 'Dalton Beige', 'Dennison Beige', 'Corton Beige'] },
      { file: 'blinds-07', alt: 'More neutral blackout fabrics', fabrics: ['Lohan Cream', 'Dennison Cream', 'Dalton Cream', 'Corton Cream', 'Lohan Oyster', 'Dennison Oyster', 'Dalton Oyster', 'Corton Oyster'] },
      { file: 'blinds-10', alt: 'Blackout blinds, grey', fabrics: ['Lohan Ghost', 'Fraser Silver', 'Focal Grey', 'Corton Slate'] },
      { file: 'blinds-11', alt: 'More grey blackout fabrics', fabrics: ['Dalton Ghost', 'Dennison Cloud', 'Corton Cloud', 'Style Grey', 'Corton Ash', 'Lohan Ash', 'Dalton Ash', 'Dennison Ash', 'Dalton Slate', 'Dennison Slate', 'Cavendish Fossil', 'Ealey Fog'] },
      { file: 'blinds-22', alt: 'Blackout blinds, blue', fabrics: ['Lohan Lapis', 'Dennison Lapis', 'Dalton Sky', 'Dalton Arctic'] },
      { file: 'blinds-23', alt: 'More blue blackout fabrics', fabrics: ['Lohan Arctic', 'Dennison Azure', 'Corton Arctic', 'Lohan Agean', 'Corton Denim', 'Dalton Denim', 'Sinclair Pale Blue', 'Travis Blue'] },
      { file: 'blinds-54', alt: 'Blackout zebra blinds', fabrics: ['Ardingly White', 'Ardingly Ivory', 'Ardingly Smoke', 'Ardingly Charcoal'] },
      { file: 'blinds-55', alt: 'More zebra blind fabrics', fabrics: ['Langham Snow', 'Langham Cream', 'Huxley Snow', 'Corston Fog', 'Huxley Putty', 'Huxley Taupe', 'Corston Graphite', 'Huxley Steel', 'Huxley Charcoal'] },
      { file: 'blinds-66', alt: 'Back cover' },
    ],
  },
};
