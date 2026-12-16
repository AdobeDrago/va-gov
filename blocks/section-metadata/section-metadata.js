import { readBlockConfig, toClassName } from '../../scripts/aem.js';

/**
 * Applies Section Metadata to its section in the browser.
 * Edge Delivery normally applies section metadata when it renders the page; this block only
 * runs when the Section Metadata table is still in the markup (for example in a local preview).
 * `style` values become section classes; other keys become data attributes.
 * @param {Element} block The section-metadata block element
 */
export default function decorate(block) {
  const section = block.closest('.section');
  if (section) {
    const config = readBlockConfig(block);
    Object.entries(config).forEach(([key, value]) => {
      if (key === 'style') {
        String(value)
          .split(',')
          .map((style) => toClassName(style.trim()))
          .filter(Boolean)
          .forEach((style) => section.classList.add(style));
      } else {
        section.dataset[key.replace(/-([a-z])/g, (m, c) => c.toUpperCase())] = value;
      }
    });
  }
  const wrapper = block.parentElement;
  block.remove();
  if (wrapper && !wrapper.children.length && wrapper !== section) wrapper.remove();
}
