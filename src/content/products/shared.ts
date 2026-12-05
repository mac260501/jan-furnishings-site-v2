/**
 * Labels that are the same on all three product pages, word for word from reference/product-pages/*.html.
 */

export const productUi = {
  styles: { prev: 'Previous style', next: 'Next style' },
  /** The "Placeholder" tag on stand-in photos. */
  placeholderTag: 'Placeholder',
  gallery: {
    chipsLabel: 'Show',
    chips: [
      { filter: 'all', label: 'All' },
      { filter: 'photo', label: 'Photos' },
      { filter: 'video', label: 'Videos' },
    ],
    videoBadge: 'Video',
    playVideo: 'Play video',
    viewPhoto: 'View photo',
  },
  lightbox: {
    label: 'Install photo',
    close: 'Close',
    prev: 'Previous',
    next: 'Next',
    // PLACEHOLDER (video files needed): shown in the lightbox in place of a video.
    video: 'Video goes here',
  },
} as const;
