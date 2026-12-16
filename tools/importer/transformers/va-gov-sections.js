/* eslint-disable */
/* global WebImporter */

/**
 * VA.gov sections transformer.
 * Inserts section breaks (<hr>) in beforeTransform while section elements
 * still exist, then adds Section Metadata blocks in afterTransform.
 */

const MARKER_ATTR = 'data-excat-section-id';

function findSectionElement(root, section) {
  const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
  for (let i = 0; i < selectors.length; i += 1) {
    const sel = selectors[i];
    if (sel) {
      try {
        const el = root.querySelector(sel);
        if (el) return el;
      } catch (e) {
        // ignore invalid selector
      }
    }
  }
  return null;
}

export default function transform(hookName, element, payload) {
  const template = payload && payload.template;
  const sections = template && template.sections;
  if (!sections || sections.length < 2) return;
  const document = element.ownerDocument || payload.document;

  if (hookName === 'beforeTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const sectionEl = findSectionElement(element, section);
      if (sectionEl) {
        if (i > 0 || section.style) {
          const hr = document.createElement('hr');
          if (section.style) hr.setAttribute(MARKER_ATTR, section.id);
          if (i === 0) hr.setAttribute('data-excat-first-section', 'true');
          sectionEl.parentNode.insertBefore(hr, sectionEl);
        }
      }
    }
  }

  if (hookName === 'afterTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      if (section.style) {
        const marker = element.querySelector(`hr[${MARKER_ATTR}="${section.id}"]`);
        const sectionEl = findSectionElement(element, section);
        const metadata = WebImporter.Blocks.createBlock(document, {
          name: 'Section Metadata',
          cells: { style: section.style },
        });

        if (marker) {
          // place metadata at the end of this section: before the next <hr> or at the end
          let next = marker.nextElementSibling;
          let last = marker;
          while (next && next.tagName !== 'HR') {
            last = next;
            next = next.nextElementSibling;
          }
          last.after(metadata);
          marker.removeAttribute(MARKER_ATTR);
          if (marker.getAttribute('data-excat-first-section') === 'true') marker.remove();
        } else if (sectionEl) {
          sectionEl.after(metadata);
        }
      }
    }
    element.querySelectorAll('hr[data-excat-first-section]').forEach((hr) => hr.remove());
  }
}
