/**
 * Fetches the footer fragment and returns its top-level section elements.
 * Metadata-independent: /content first (local preview), then the site root (DA/EDS).
 * Image paths are resolved against the fragment URL so relative refs keep working.
 * @returns {Promise<Element[]>}
 */
async function fetchFooterSections() {
  let resp = await fetch('/content/footer.plain.html');
  if (!resp.ok) resp = await fetch('/footer.plain.html');
  if (!resp.ok) return [];
  const doc = new DOMParser().parseFromString(await resp.text(), 'text/html');
  doc.querySelectorAll('img[src]').forEach((img) => {
    img.setAttribute('src', new URL(img.getAttribute('src'), resp.url).href);
  });
  return [...doc.body.children].map((section) => document.importNode(section, true));
}

const HEADINGS = 'h1, h2, h3, h4, h5, h6';
const hasHeading = (section) => !!section.querySelector(HEADINGS);
const hasList = (section) => !!section.querySelector('ul, ol');
const isMediaOnly = (section) => !!section.querySelector('img') && !hasList(section);
const isCallout = (section) => !hasHeading(section) && !hasList(section)
  && !!section.querySelector('a[href^="#"]');

let idCounter = 0;
const nextId = (prefix) => {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
};

/**
 * Finds the dialog a same-page "#name" link refers to: an element with that exact id,
 * or a <dialog> whose generated id starts with the name (e.g. "name-dialog-3").
 * @param {string} name
 * @returns {Element|null}
 */
function findDialog(name) {
  const exact = document.getElementById(name);
  if (exact) return exact;
  return document.querySelector(`dialog[id^="${CSS.escape(name)}"]`);
}

/**
 * Turns same-page "#name" links into buttons that open the matching dialog
 * (rendered elsewhere on the page). Falls back to the hash when none exists.
 * @param {Element} scope
 */
function bindDialogTriggers(scope) {
  scope.querySelectorAll('a[href^="#"]').forEach((link) => {
    const name = link.getAttribute('href').slice(1);
    if (!name) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = ['footer-dialog-trigger', link.className].filter(Boolean).join(' ');
    button.setAttribute('aria-haspopup', 'dialog');
    button.append(...link.childNodes);
    button.addEventListener('click', () => {
      const dialog = findDialog(name);
      if (dialog && typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else if (dialog) {
        dialog.scrollIntoView();
      } else {
        window.location.hash = name;
      }
    });
    link.replaceWith(button);
  });
}

/**
 * Marks a list as an inline "|"-separated list and drops the whitespace between
 * its items so inline-block items sit flush (separators supply the spacing).
 * @param {Element} list
 */
function toInlineList(list) {
  list.classList.add('footer-inline-list');
  [...list.childNodes].forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) node.remove();
  });
}

/**
 * Wraps a fragment section in a classed container, keeping its children.
 * @param {Element} section
 * @param {string} className
 * @returns {Element}
 */
function toRegion(section, className) {
  const region = document.createElement('div');
  region.className = className;
  region.append(...section.childNodes);
  return region;
}

/**
 * Builds the small-screen callout bar from a section holding a same-page link.
 * Plain-text paragraphs in that section are labels, returned separately.
 * @param {Element} section
 * @returns {{ bar: Element, href: string, labels: string[] }}
 */
function buildCallout(section) {
  const link = section.querySelector('a[href^="#"]');
  const bar = document.createElement('div');
  bar.className = 'footer-callout';
  link.classList.add('footer-callout-link');
  link.querySelectorAll('img').forEach((img) => {
    img.className = 'footer-callout-arrow';
    const prev = img.previousSibling;
    if (prev && prev.nodeType === Node.TEXT_NODE) prev.textContent = prev.textContent.trimEnd();
  });
  bar.append(link);
  const labels = [...section.querySelectorAll('p')]
    .filter((p) => !p.querySelector('a') && p.textContent.trim())
    .map((p) => p.textContent.trim());
  return { bar, href: link.getAttribute('href'), labels };
}

/**
 * Creates an accordion toggle button wired to a panel element.
 * @param {string} label
 * @param {Element} panel
 * @returns {Element}
 */
function createToggle(label, panel) {
  panel.id = nextId('footer-panel');
  panel.classList.add('footer-accordion-panel');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'footer-accordion-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', panel.id);
  toggle.textContent = label;
  return toggle;
}

/**
 * Splits a column into heading-led groups: [{ heading, nodes[] }].
 * @param {Element} column
 * @returns {{ heading: Element|null, nodes: Node[] }[]}
 */
function groupsOf(column) {
  const groups = [];
  [...column.children].forEach((el) => {
    const isHeading = el.matches(HEADINGS);
    if (isHeading || !groups.length) groups.push({ heading: isHeading ? el : null, nodes: [] });
    if (!isHeading) groups[groups.length - 1].nodes.push(el);
  });
  return groups;
}

/**
 * Builds the small-screen accordion from the link columns (copies, so the
 * large-screen columns stay intact). Each column becomes one item labelled by
 * its first heading. A column holding the callout's link drops that link's group
 * (the callout replaces it), moves to the top and takes the callout label.
 * @param {Element[]} columns
 * @param {{ href: string, labels: string[] }|null} callout
 * @returns {Element}
 */
function buildAccordion(columns, callout) {
  const list = document.createElement('ul');
  list.className = 'footer-accordion';
  const items = columns.map((column) => {
    const groups = groupsOf(column);
    const calloutLink = callout ? `a[href="${CSS.escape(callout.href)}"]` : null;
    const linked = !!calloutLink && !!column.querySelector(calloutLink);
    const kept = linked
      ? groups.filter((g) => !g.nodes.some((n) => n.querySelector(calloutLink)))
      : groups;
    const copy = (nodes) => nodes.filter(Boolean).map((n) => n.cloneNode(true));
    let label;
    const panel = document.createElement('div');
    if (linked && callout.labels.length) {
      [label] = callout.labels;
      kept.forEach((g) => panel.append(...copy([g.heading, ...g.nodes])));
    } else {
      label = kept[0]?.heading?.textContent.trim() || '';
      kept.forEach((g, i) => {
        panel.append(...copy(i === 0 ? g.nodes : [g.heading, ...g.nodes]));
      });
    }
    const item = document.createElement('li');
    item.className = 'footer-accordion-item';
    item.append(createToggle(label, panel), panel);
    return { item, first: linked };
  });
  items.sort((a, b) => Number(b.first) - Number(a.first));
  items.forEach(({ item }) => list.append(item));
  return list;
}

/**
 * Adds a small-screen toggle to a titled band; its lists become the panel.
 * @param {Element} band
 */
function decorateBandToggle(band) {
  const heading = band.querySelector(HEADINGS);
  const panel = document.createElement('div');
  band.querySelectorAll('ul, ol').forEach((list) => {
    toInlineList(list);
    panel.append(list);
  });
  band.append(panel);
  heading.before(createToggle(heading.textContent.trim(), panel));
}

/** single-expand: opening one toggle closes the others; an open toggle closes itself */
function bindAccordion(scope) {
  const toggles = [...scope.querySelectorAll('.footer-accordion-toggle')];
  toggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggles.forEach((other) => other.setAttribute('aria-expanded', 'false'));
      toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
  });
}

/**
 * Lays out the fragment sections by shape, in authoring order:
 * - a section with only a same-page link (+ optional label text) is the small-screen callout
 * - titled sections form the link-column grid, except the last titled section,
 *   which becomes a full-width band below the grid
 * - a section with an image and no list is the brand row
 * - an untitled list section is the inline legal-links row
 * On small screens the columns are shown as an accordion and the band as its last item.
 * @param {Element[]} sections
 * @returns {Element}
 */
function buildFooter(sections) {
  const inner = document.createElement('div');
  inner.className = 'footer-inner';

  const titled = sections.filter(hasHeading);
  const band = titled.length > 1 ? titled[titled.length - 1] : null;
  let columns = null;
  let callout = null;

  sections.forEach((section) => {
    if (isCallout(section)) {
      callout = buildCallout(section);
      inner.append(callout.bar);
    } else if (section === band) {
      const region = toRegion(section, 'footer-band');
      decorateBandToggle(region);
      inner.append(region);
    } else if (hasHeading(section)) {
      if (!columns) {
        columns = document.createElement('div');
        columns.className = 'footer-columns';
        inner.append(columns);
      }
      columns.append(toRegion(section, 'footer-column'));
    } else if (isMediaOnly(section)) {
      const region = toRegion(section, 'footer-brand');
      region.querySelectorAll('img').forEach((img) => {
        img.loading = 'lazy';
        img.decoding = 'async';
      });
      inner.append(region);
    } else if (hasList(section)) {
      const region = toRegion(section, 'footer-legal');
      region.querySelectorAll('ul, ol').forEach(toInlineList);
      inner.append(region);
    } else {
      inner.append(toRegion(section, 'footer-text'));
    }
  });

  if (columns) columns.before(buildAccordion([...columns.children], callout));
  bindAccordion(inner);
  bindDialogTriggers(inner);
  return inner;
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const sections = await fetchFooterSections();
  block.textContent = '';
  if (!sections.length) return;
  block.append(buildFooter(sections));
}
