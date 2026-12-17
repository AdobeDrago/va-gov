/**
 * Normalizes a fetched header/footer fragment to its authored shape.
 *
 * The local preview serves the fragment as authored, while Edge Delivery (DA preview/live)
 * renders it through its pipeline, which:
 *  - wraps every image in a <picture> with responsive <source>s, and
 *  - wraps a lone link in a list item in a <p> (loose markdown lists).
 * Header and footer code reads the authored shape, so both renderings are mapped back to it.
 *
 * @param {Document} doc Parsed fragment
 * @param {string} baseUrl URL the fragment was fetched from (resolves relative media paths)
 */
export default function normalizeFragment(doc, baseUrl) {
  // <picture><source…><img></picture> → <img> with an absolute src
  doc.querySelectorAll('picture').forEach((picture) => {
    const img = picture.querySelector('img');
    if (img) {
      ['width', 'height', 'loading'].forEach((attr) => img.removeAttribute(attr));
      picture.replaceWith(img);
    } else {
      picture.remove();
    }
  });
  doc.querySelectorAll('img[src]').forEach((img) => {
    img.setAttribute('src', new URL(img.getAttribute('src'), baseUrl).href);
  });

  // The pipeline pretty-prints markup: drop whitespace-only text nodes that carry no meaning
  // (first/last child of any element, or between elements in block containers), so code that
  // reads childNodes sees the authored nodes.
  const BLOCK_CONTAINERS = new Set(['BODY', 'DIV', 'UL', 'OL', 'LI', 'SECTION', 'PICTURE']);
  const BLOCK_TEXT = new Set(['P', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'DIV', 'BLOCKQUOTE']);
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const blank = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.textContent.trim()) {
      const parent = node.parentElement;
      const edge = (!node.previousSibling || !node.nextSibling)
        && parent && BLOCK_TEXT.has(parent.tagName);
      if (edge || (parent && BLOCK_CONTAINERS.has(parent.tagName))) blank.push(node);
    }
  }
  blank.forEach((node) => node.remove());
  // trim indentation left at the edges of text inside block elements
  doc.body.querySelectorAll([...BLOCK_TEXT].join(',')).forEach((el) => {
    const { firstChild, lastChild } = el;
    if (firstChild && firstChild.nodeType === Node.TEXT_NODE) {
      firstChild.textContent = firstChild.textContent.replace(/^\s+/, '');
    }
    if (lastChild && lastChild.nodeType === Node.TEXT_NODE) {
      lastChild.textContent = lastChild.textContent.replace(/\s+$/, '');
    }
  });

  // <li><p><a>…</a></p>[<ul>…</ul>]</li> → <li><a>…</a>[<ul>…</ul>]</li>
  doc.querySelectorAll('li').forEach((li) => {
    const kids = [...li.children];
    const [first, second] = kids;
    if (!first || first.tagName !== 'P') return;
    if (kids.length > 2 || (second && !['UL', 'OL'].includes(second.tagName))) return;
    const onlyLink = first.children.length === 1 && first.firstElementChild.tagName === 'A'
      && first.textContent.trim() === first.firstElementChild.textContent.trim();
    if (onlyLink) first.replaceWith(...first.childNodes);
  });
}
