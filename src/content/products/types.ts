/**
 * The shape of one product page. Every product page is built from one of these by the same template,
 * so nothing that differs between Sheers, Blackout curtains and Blackout blinds is hard-coded in the layout.
 *
 * Copy is taken word for word from reference/product-pages/<slug>-desktop.html (the phone pages carry
 * the same copy). Search for "placeholder: true" or "PLACEHOLDER" to find what still needs a real answer.
 */

export type Theme = 'paper' | 'charcoal';
export type ProductKey = 'sheers' | 'blackoutCurtains' | 'blackoutBlinds';

/** Uniform values passed to a shader as-is: hex colours or numbers. */
export type Uniforms = Record<string, string | number>;

/**
 * A band's theme as the reference sets it. `theme` is left out where the reference sets none, so the
 * band takes the page theme. `islandDark` marks bands where the floating island switches to its dark look.
 */
export interface Band {
  theme?: Theme;
  islandDark: boolean;
}

/** A photo key from src/assets/photos (file name without .jpg), resolved by photo() in media.ts. */
export type PhotoKey = string;

export interface ProductContent {
  key: ProductKey;
  /** Route, without slashes: /<slug>. Also names the posters and style stills. */
  slug: string;
  name: string;
  /** Page base theme. */
  theme: Theme;
  /** The header's theme at the top of the page: the opposite of the hero's, for contrast (it then keeps contrasting
   *  with whatever band is under it as the page scrolls). */
  headerTheme: Theme;

  meta: {
    title: string;
    description: string;
    /** Desktop hero poster, used as the Open Graph image. */
    ogImage: string;
    placeholder?: true;
  };

  hero: Band & {
    /** Which render runs: the timeline in the hero script is picked by this. */
    kind: 'curtains' | 'sheers' | 'blinds';
    /** Charcoal copy on a light render (sheers). */
    light: boolean;
    shader: 'room' | 'sheer' | 'blind';
    uniforms: Uniforms;
    canvasLabel: string;
    /** Poster file names in /posters: the settled state, the first paint when the hero will not animate
        (reduced motion, no WebGL 2) and the fallback. */
    posters: { desktop: string; phone: string };
    /** The opening state, the first paint of a hero that is about to animate, so it does not flash dark first. */
    openPosters: { desktop: string; phone: string };
    label: string;
    headline: string;
    headlineWidth: string;
    lead: string;
    leadWidth: string;
    price: { amount: string; rest: string };
    /** Labels of the two buttons under the copy, in order. */
    book: string;
    seeStyles: string;
    /** The hero button: label while closed, and after it has opened. */
    peek: { open: string; close: string };
  };

  /** The facts row and "What it is like" sit in one band. `sun` adds the drifting band of sunlight. */
  facts: Band & {
    sun: boolean;
    items: { unit?: string; value: string; text: string }[];
  };

  feel: {
    label: string;
    heading: string;
    headingWidth: string;
    points: { title: string; text: string }[];
    photo: PhotoKey;
    alt: string;
    ratio: string;
    /** Stock photo from photos/placeholder-stock/, needs a licence or a replacement. No visible tag. */
    placeholder?: true;
  };

  styles: Band & {
    label: string;
    heading: string;
    headingWidth: string;
    lead: string;
    tablistLabel: string;
    canvasLabel: string;
    shader: 'heading3d' | 'blindtypes';
    uniforms: Uniforms;
    /** The three weight uniforms, in tab order. They are tweened and always add up to 1. */
    weights: [string, string, string];
    /** Each style: tab and panel copy, and its still in /posters (first paint before the canvas). */
    items: { name: string; text: string; on: string; still: string }[];
  };

  accessories: Band & {
    label: string;
    heading: string;
    headingWidth: string;
    lead: string;
    items: {
      photo: PhotoKey;
      alt: string;
      /** CSS object-position for the crop. */
      position: string;
      /** Show the whole photo on a light ground instead of cropping it. */
      fit: boolean;
      title: string;
      text: string;
      /** Another company's product photo, used as a stand-in. Shows the "Placeholder" tag. */
      placeholder?: true;
    }[];
    /**
     * The last item. A tile when it completes a row of four, a full-width strip (`strip: true`) when the
     * photo tiles already fill the row.
     */
    note: { title: string; text: string; link: string; strip: boolean };
  };

  gallery: Band & {
    label: string;
    heading: string;
    headingWidth: string;
    tiles: {
      kind: 'photo' | 'video';
      title: string;
      sub: string;
      size: 'big' | 'tall' | 'normal';
      photo: PhotoKey;
      position: string;
      /**
       * Stock photo (shows the "Placeholder" tag), or a video tile that is only a still for now
       * (no visible tag, it shows the play badge).
       */
      placeholder?: true;
      /** Show the small "Placeholder" tag on the tile. */
      tagged?: true;
    }[];
  };

  pairing: Band & {
    /** Which pricing-section window scene to draw (src/shaders/price.frag kinds). */
    sceneKind: number;
    sceneLabel: string;
    label: string;
    heading: string;
    line: string;
    link: { label: string; to: ProductKey };
    price: { from: number; to: number; unit: string };
  };

  /** The product's own questions. The intro above them is the home page's (site.ts `questions`). */
  questions: { q: string; a: string }[];
}
