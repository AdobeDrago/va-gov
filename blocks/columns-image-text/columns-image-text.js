import { createOptimizedPicture } from '../../scripts/aem.js';

export default function decorate(block) {
  [...block.children].forEach((row) => {
    row.classList.add('columns-image-text-row');
    [...row.children].forEach((col) => {
      const pic = col.querySelector('picture');
      const onlyMedia = pic && col.textContent.trim() === '';
      if (onlyMedia) {
        col.classList.add('columns-image-text-image');
      } else {
        col.classList.add('columns-image-text-text');
        // action links render as text links with an arrow icon, not buttons
        col.querySelectorAll('a').forEach((a) => {
          const p = a.closest('p');
          const standalone = a.classList.contains('button')
            || (p && p.textContent.trim() === a.textContent.trim());
          if (!standalone) return;
          a.classList.remove('button', 'primary', 'secondary');
          a.classList.add('columns-image-text-action');
          a.closest('.button-container')?.classList.remove('button-container');
          p?.classList.add('columns-image-text-action-wrapper');
        });
      }
    });
    // flag when the image comes second so CSS can keep the authored order
    const first = row.firstElementChild;
    if (first && !first.classList.contains('columns-image-text-image')) {
      row.classList.add('columns-image-text-image-last');
    }
  });

  block.querySelectorAll('.columns-image-text-image picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [
      { media: '(min-width: 900px)', width: '1200' },
      { width: '750' },
    ]));
  });
}
