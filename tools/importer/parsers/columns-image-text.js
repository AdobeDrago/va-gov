/* eslint-disable */
/* global WebImporter */

/**
 * Parser: columns-image-text
 * Source: https://www.va.gov/ — #homepage-app-section
 * Block rows: one row, two cells: [image] | [H2, paragraph, action link].
 * The action link is a <va-link-action href text> web component on the live page.
 */
export default function parse(element, { document }) {
  const imageCell = [];
  const textCell = [];

  const photo = element.querySelector('[class*="appPhoto"]') || element;
  const srcImg = photo.querySelector('img');
  if (srcImg) {
    const img = document.createElement('img');
    img.src = srcImg.getAttribute('src');
    img.alt = srcImg.getAttribute('alt') || '';
    imageCell.push(img);
  }

  const copy = element.querySelector('[class*="appCopy"]') || element;
  const heading = copy.querySelector('h1, h2, h3, h4');
  if (heading) textCell.push(heading);
  copy.querySelectorAll('p').forEach((p) => {
    if (p.textContent.trim()) textCell.push(p);
  });

  copy.querySelectorAll('va-link-action, a[href]').forEach((link) => {
    const href = link.getAttribute('href');
    const text = (link.getAttribute('text') || link.textContent || '').trim();
    if (!href || !text) return;
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = href;
    a.textContent = text;
    p.append(a);
    textCell.push(p);
  });

  const cells = [[imageCell, textCell]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'columns-image-text', cells });
  element.replaceWith(block);
}
