/* eslint-disable */
/* global WebImporter */

/**
 * VA.gov cleanup transformer.
 * Removes non-authorable site chrome and hero interactive controls.
 * Selectors taken from migration-work/cleaned.html.
 */

const CHROME_SELECTORS = [
  'header.header',
  'header',
  'footer.footer',
  'footer',
  '#announcement-root',
  '#logout-modal-root',
  '#modal-crisisline',
  'a.show-on-focus[href="#content"]',
  'next-route-announcer',
  'script',
  'style',
  'noscript',
  'link',
  'iframe',
];

// Hero interactive chrome that is not content
const HERO_CHROME_SELECTORS = [
  '#homepage-hero-section .ebQNYG_motionControl',
  '#homepage-hero-section [class*="motionControl"]',
  '#homepage-hero-section button.ebQNYG_scrollCue',
  '#homepage-hero-section [class*="scrollCue"]',
  '#homepage-hero-section .ebQNYG_veteransFirstClose',
  '#homepage-hero-section [class*="veteransFirstClose"]',
  '#homepage-hero-section .ebQNYG_scrim',
  '#homepage-hero-section dialog',
];

const KEEP_EMPTY_TAGS = 'img, picture, video, source, iframe, hr, table, input, form, svg, va-button, va-link-action, va-text-input, va-icon';

function removeAll(root, selectors) {
  selectors.forEach((sel) => {
    root.querySelectorAll(sel).forEach((el) => el.remove());
  });
}

function removeEmptyContainers(root) {
  let changed = true;
  while (changed) {
    changed = false;
    root.querySelectorAll('div, span').forEach((el) => {
      if (!el.isConnected) return;
      if (el.textContent.trim() !== '') return;
      if (el.querySelector(KEEP_EMPTY_TAGS)) return;
      // keep elements that contain comments (e.g. field hints)
      const hasComment = Array.from(el.childNodes).some((n) => n.nodeType === 8);
      if (hasComment) return;
      el.remove();
      changed = true;
    });
  }
}

export default function transform(hookName, element, payload) {
  if (hookName === 'beforeTransform') {
    removeAll(element, CHROME_SELECTORS);
    removeAll(element, HERO_CHROME_SELECTORS);

    // strip tracking / data attributes that can confuse matching
    element.querySelectorAll('[data-testid], [data-widget-type], [onclick]').forEach((el) => {
      el.removeAttribute('data-testid');
      el.removeAttribute('data-widget-type');
      el.removeAttribute('onclick');
    });
  }

  if (hookName === 'afterTransform') {
    // remove anything that may have been re-exposed after parsing
    removeAll(element, CHROME_SELECTORS);
    removeAll(element, HERO_CHROME_SELECTORS);
    removeEmptyContainers(element);
  }
}
