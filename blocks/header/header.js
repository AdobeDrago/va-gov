// desktop layout breakpoint (mobile-first: below this the bar shows the Menu toggle)
const isDesktop = window.matchMedia('(width >= 900px)');

// fragment sections, in authoring order
const SECTION_NAMES = ['skip', 'banner', 'crisis', 'brand', 'sections', 'tools'];

let idCounter = 0;
const nextId = (prefix) => {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
};

/**
 * Fetches the nav fragment and returns its top-level section elements.
 * Image paths are resolved against the fragment URL so relative refs keep working.
 * @returns {Promise<Element[]|null>}
 */
async function fetchNavSections() {
  // metadata-independent: /content first (localhost), then root (DA/EDS prod)
  let resp = await fetch('/content/nav.plain.html');
  if (!resp.ok) resp = await fetch('/nav.plain.html');
  if (!resp.ok) return null;
  const doc = new DOMParser().parseFromString(await resp.text(), 'text/html');
  doc.querySelectorAll('img[src]').forEach((img) => {
    img.setAttribute('src', new URL(img.getAttribute('src'), resp.url).href);
  });
  return [...doc.body.children].map((section) => document.importNode(section, true));
}

/** direct child of `parent` matching `selector` */
const child = (parent, selector) => [...parent.children].find((el) => el.matches(selector));

/**
 * Classifies a list item from the fragment by its shape.
 * - "hub": a link label followed by a nested list (selector rail item)
 * - "group": a plain-text label followed by a nested list (heading + links)
 * - "promo": a paragraph with a link plus a description paragraph
 * - "link": a single link
 */
function classifyItem(li) {
  const list = child(li, 'ul');
  const label = child(li, 'a, p');
  if (list && label && label.matches('a')) return 'hub';
  if (list) return 'group';
  if (li.querySelectorAll(':scope > p').length > 1) return 'promo';
  return 'link';
}

/** the bar turns solid while a panel or the menu is open */
function syncExpanded(nav) {
  const open = nav.classList.contains('is-menu-open')
    || !!nav.querySelector('.nav-trigger[aria-expanded="true"]');
  nav.closest('.nav-wrapper').classList.toggle('is-expanded', open);
}

/** marks which hub button's content is shown (aria-expanded) */
function setHubExpanded(scope, button) {
  scope.querySelectorAll('.nav-hub-button').forEach((btn) => {
    btn.setAttribute('aria-expanded', btn === button ? 'true' : 'false');
  });
}

/** leaves the mobile drill-in (level 2) view */
function resetDrill(nav) {
  nav.classList.remove('is-drilled');
  nav.querySelectorAll('.is-drill-path, .is-drill-target').forEach((el) => {
    el.classList.remove('is-drill-path', 'is-drill-target');
  });
  // mobile level 1 shows no hub content
  if (!isDesktop.matches) setHubExpanded(nav, null);
}

/** mobile: replaces the menu with one item's links (back button + flat link list) */
function drillInto(item) {
  const nav = item.closest('nav');
  resetDrill(nav);
  nav.classList.add('is-drilled');
  item.closest('.nav-item').classList.add('is-drill-path');
  item.classList.add('is-drill-target');
  const hubButton = item.querySelector(':scope > .nav-hub-button');
  if (hubButton) setHubExpanded(nav, hubButton);
  const back = item.querySelector(':scope > .nav-back-button');
  if (back) back.focus();
}

/**
 * Adds the mobile "Back to <parent> menu" control to a drillable item.
 * @param {Element} item li that holds the level-2 links
 * @param {string} parentLabel label of the top-level item
 * @param {Element} returnFocus control that opened the drill-in view
 */
function addBackButton(item, parentLabel, returnFocus) {
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'nav-back-button';
  back.textContent = `Back to ${parentLabel} menu`;
  back.addEventListener('click', () => {
    resetDrill(item.closest('nav'));
    returnFocus.focus();
  });
  item.prepend(back);
}

function closePanels(nav, except) {
  nav.querySelectorAll('.nav-trigger[aria-expanded="true"]').forEach((btn) => {
    if (btn !== except) btn.setAttribute('aria-expanded', 'false');
  });
  resetDrill(nav);
  syncExpanded(nav);
}

function buildGroup(li) {
  li.className = 'nav-group';
  const label = child(li, 'p');
  const heading = document.createElement('h2');
  heading.className = 'nav-group-heading';
  heading.id = nextId('nav-group-heading');
  heading.append(...label.childNodes);
  label.replaceWith(heading);
  const list = child(li, 'ul');
  list.className = 'nav-link-list';
  list.setAttribute('aria-labelledby', heading.id);
}

function buildPromo(li) {
  li.className = 'nav-promo';
  const card = document.createElement('div');
  card.className = 'nav-promo-card';
  const [titleP, ...rest] = li.querySelectorAll(':scope > p');
  const title = titleP.querySelector('a');
  title.className = 'nav-promo-title';
  card.append(title);
  rest.forEach((p) => {
    p.className = 'nav-promo-description';
    card.append(p);
  });
  titleP.remove();
  li.append(card);
}

/** decorates a list of panel items (groups, promos, single links) */
function buildPanelList(list, linkClass) {
  [...list.children].forEach((li) => {
    const kind = classifyItem(li);
    if (kind === 'group') buildGroup(li);
    else if (kind === 'promo') buildPromo(li);
    else li.className = linkClass;
  });
}

function buildHubRail(list, parentLabel) {
  list.className = 'nav-hub-rail';
  let first = null;
  [...list.children].forEach((li) => {
    if (classifyItem(li) !== 'hub') {
      li.className = 'nav-hub-link';
      return;
    }
    li.className = 'nav-hub';
    const label = child(li, 'a');
    const content = child(li, 'ul');
    content.className = 'nav-hub-content';
    content.id = nextId('nav-hub-content');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nav-hub-button';
    button.setAttribute('aria-controls', content.id);
    button.setAttribute('aria-expanded', 'false');
    button.textContent = label.textContent;
    label.replaceWith(button);
    buildPanelList(content, 'nav-see-all');
    addBackButton(li, parentLabel, button);
    // desktop: selects the hub shown in the right-hand area; mobile: drills into its links
    button.addEventListener('click', () => {
      if (isDesktop.matches) setHubExpanded(list, button);
      else drillInto(li);
    });
    if (!first) first = button;
  });
  if (first && isDesktop.matches) first.setAttribute('aria-expanded', 'true');
}

/** builds one top-level nav item (dropdown trigger + panel, or plain link) */
function buildNavItem(li, nav) {
  li.classList.add('nav-item');
  const panelList = child(li, 'ul');
  if (!panelList) {
    const link = child(li, 'a');
    if (link) link.classList.add('nav-trigger', 'nav-link');
    return;
  }
  const label = child(li, 'p');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'nav-trigger nav-section-button';
  button.setAttribute('aria-expanded', 'false');
  button.append(...label.childNodes);
  label.replaceWith(button);

  const panel = document.createElement('div');
  panel.className = 'nav-megamenu';
  panel.id = nextId('nav-megamenu');
  button.setAttribute('aria-controls', panel.id);
  const content = document.createElement('div');
  content.className = 'nav-megamenu-content';
  panel.append(content);
  content.append(panelList);
  li.append(panel);

  const hasHubs = [...panelList.children].some((item) => classifyItem(item) === 'hub');
  if (hasHubs) {
    panel.classList.add('nav-megamenu-hubs');
    buildHubRail(panelList, button.textContent.trim());
  } else {
    panel.classList.add('nav-megamenu-columns');
    panelList.className = 'nav-columns';
    buildPanelList(panelList, 'nav-column-link');
    // mobile: each group heading becomes a drill-in row
    panelList.querySelectorAll(':scope > .nav-group').forEach((group) => {
      const heading = group.querySelector(':scope > .nav-group-heading');
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'nav-group-toggle';
      toggle.textContent = heading.textContent;
      heading.after(toggle);
      addBackButton(group, button.textContent.trim(), toggle);
      toggle.addEventListener('click', () => drillInto(group));
    });
  }

  button.addEventListener('click', () => {
    const expanded = button.getAttribute('aria-expanded') === 'true';
    closePanels(nav, button);
    button.setAttribute('aria-expanded', expanded ? 'false' : 'true');
    // desktop hub panels always show one hub: default to the first
    if (!expanded && isDesktop.matches && !panel.querySelector('.nav-hub-button[aria-expanded="true"]')) {
      const firstHub = panel.querySelector('.nav-hub-button');
      if (firstHub) firstHub.setAttribute('aria-expanded', 'true');
    }
    syncExpanded(nav);
  });
}

function buildSkipLink(section) {
  const link = section.querySelector('a');
  if (!link) return null;
  link.className = 'header-skip-link';
  const main = document.querySelector('main');
  if (main) {
    const targetId = link.hash.slice(1) || 'main-content';
    if (!main.id) main.id = targetId;
    link.setAttribute('href', `#${main.id}`);
    main.setAttribute('tabindex', '-1');
    link.addEventListener('click', (e) => {
      e.preventDefault();
      main.focus();
      main.scrollIntoView();
    });
  }
  return link;
}

function buildGovBanner(section) {
  const [textP, buttonP] = section.querySelectorAll(':scope > p');
  const guidance = section.querySelector(':scope > ul');
  const banner = document.createElement('section');
  banner.className = 'gov-banner';
  banner.setAttribute('aria-label', textP.textContent.trim());

  const bar = document.createElement('div');
  bar.className = 'gov-banner-bar';
  const flag = textP.querySelector('img');
  if (flag) {
    flag.className = 'gov-banner-flag';
    flag.setAttribute('alt', '');
    bar.append(flag);
  }
  const text = document.createElement('p');
  text.className = 'gov-banner-text';
  text.textContent = textP.textContent.trim();
  bar.append(text);

  const content = document.createElement('div');
  content.className = 'gov-banner-content';
  content.id = nextId('gov-banner-content');
  content.hidden = true;
  if (guidance) {
    guidance.className = 'gov-banner-guidance';
    [...guidance.children].forEach((li) => {
      li.className = 'gov-banner-guidance-item';
      const [iconP, textBlock] = li.querySelectorAll(':scope > p');
      if (iconP) iconP.className = 'gov-banner-icon';
      if (textBlock) textBlock.className = 'gov-banner-guidance-text';
    });
    content.append(guidance);
  }

  if (buttonP) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gov-banner-button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', content.id);
    button.textContent = buttonP.textContent.trim();
    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      content.hidden = expanded;
      banner.classList.toggle('is-open', !expanded);
      // the nav bar turns solid while the banner is expanded
      const block = banner.closest('.header');
      if (block) block.classList.toggle('is-banner-open', !expanded);
    });
    bar.append(button);
  }
  banner.append(bar, content);
  return banner;
}

function buildCrisisLine(section) {
  const [triggerP, ...bodyNodes] = [...section.children];
  const wrapper = document.createElement('div');
  wrapper.className = 'crisis-line';

  const dialog = document.createElement('dialog');
  dialog.className = 'crisis-line-panel';
  dialog.id = nextId('crisis-line-dialog');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'crisis-line-close';
  close.setAttribute('aria-label', 'Close this modal');
  close.addEventListener('click', () => dialog.close());
  const body = document.createElement('div');
  body.className = 'crisis-line-body';
  body.append(...bodyNodes);
  const title = body.querySelector('h1, h2, h3, h4, h5, h6');
  if (title) {
    title.className = 'crisis-line-title';
    title.id = nextId('crisis-line-title');
    dialog.setAttribute('aria-labelledby', title.id);
    const logo = title.querySelector('img');
    if (logo) logo.className = 'crisis-line-logo';
  }
  const list = body.querySelector('ul');
  if (list) {
    list.className = 'crisis-line-list';
    list.querySelectorAll('img').forEach((img) => { img.className = 'crisis-line-list-icon'; });
    const firstLink = list.querySelector('a');
    if (firstLink) firstLink.setAttribute('autofocus', '');
  }
  dialog.append(close, body);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'crisis-line-button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', dialog.id);
  const [icon, ...rest] = [...triggerP.childNodes];
  const arrow = triggerP.querySelector('img:last-of-type');
  const iconWrap = document.createElement('span');
  iconWrap.className = 'crisis-line-icon';
  if (icon && icon.nodeName === 'IMG') iconWrap.append(icon);
  const text = document.createElement('span');
  text.className = 'crisis-line-text';
  rest.filter((n) => n !== arrow).forEach((n) => text.append(n));
  text.normalize();
  if (text.firstChild && text.firstChild.nodeType === Node.TEXT_NODE) {
    text.firstChild.textContent = text.firstChild.textContent.trimStart();
  }
  if (text.lastChild && text.lastChild.nodeType === Node.TEXT_NODE) {
    text.lastChild.textContent = text.lastChild.textContent.trimEnd();
  }
  button.append(iconWrap, text);
  if (arrow && arrow !== icon) {
    arrow.className = 'crisis-line-arrow';
    button.append(arrow);
  }
  // the document-level outside-click handler closes any open nav panel
  button.addEventListener('click', () => dialog.showModal());
  wrapper.append(button);
  return { wrapper, dialog };
}

function buildBrand(section) {
  const brand = document.createElement('div');
  brand.className = 'nav-brand';
  const link = section.querySelector('a');
  if (!link) return brand;
  link.className = 'nav-logo';
  // authored order: full logo (light, dark), then compact monogram (light, dark)
  const variants = ['nav-logo-full nav-logo-light', 'nav-logo-full nav-logo-dark', 'nav-logo-mono nav-logo-light', 'nav-logo-mono nav-logo-dark'];
  link.querySelectorAll('img').forEach((img, i) => {
    img.className = variants[i] || 'nav-logo-extra';
    img.setAttribute('loading', 'eager');
  });
  brand.append(link);
  return brand;
}

function buildTools(section) {
  const tools = document.createElement('div');
  tools.className = 'nav-tools';
  const links = [...section.querySelectorAll('a')];
  links.forEach((link, i) => {
    const isLast = i === links.length - 1 && links.length > 1;
    link.className = isLast ? 'nav-sign-in' : 'nav-tool-link';
    if (!isLast) {
      const label = document.createElement('span');
      label.className = 'nav-tool-text';
      label.append(...link.childNodes);
      link.append(label);
      link.setAttribute('aria-label', label.textContent.trim());
      label.setAttribute('aria-hidden', 'true');
    }
    tools.append(link);
  });
  return tools;
}

function toggleMenu(nav, hamburger, force) {
  // the menu toggle only exists below the desktop breakpoint
  const open = !isDesktop.matches
    && (typeof force === 'boolean' ? force : hamburger.getAttribute('aria-expanded') !== 'true');
  hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
  nav.classList.toggle('is-menu-open', open);
  nav.closest('.nav-wrapper').classList.toggle('is-menu-open', open);
  // lock page scroll behind the full-screen menu
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) syncExpanded(nav);
  else closePanels(nav);
}

/**
 * Applies the hero/scrolled/light themes of a transparent header over a dark hero.
 * @param {Element} block header block
 * @param {Element} hero hero section under the header
 * @param {Element} navWrapper nav bar wrapper
 */
function watchTheme(block, hero, navWrapper) {
  let ticking = false;
  const update = () => {
    ticking = false;
    const barBottom = navWrapper.getBoundingClientRect().bottom;
    const heroBottom = hero.getBoundingClientRect().bottom;
    block.classList.toggle('is-scrolled', window.scrollY > 0);
    block.classList.toggle('theme-light', heroBottom <= barBottom);
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

/**
 * loads and decorates the header
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const sections = await fetchNavSections();
  if (!sections) return;
  const named = {};
  sections.forEach((section, i) => { named[SECTION_NAMES[i] || `extra-${i}`] = section; });
  block.textContent = '';

  const skip = named.skip ? buildSkipLink(named.skip) : null;
  if (skip) block.append(skip);
  if (named.banner) block.append(buildGovBanner(named.banner));
  let dialog = null;
  if (named.crisis) {
    const crisis = buildCrisisLine(named.crisis);
    block.append(crisis.wrapper);
    ({ dialog } = crisis);
  }

  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Primary');
  const bar = document.createElement('div');
  bar.className = 'nav-bar';

  if (named.brand) bar.append(buildBrand(named.brand));

  if (named.sections) {
    const list = named.sections.querySelector('ul');
    if (list) {
      list.className = 'nav-list nav-sections';
      list.id = nextId('nav-sections');
      [...list.children].forEach((li) => buildNavItem(li, nav));
      bar.append(list);
    }
  }

  const tools = named.tools ? buildTools(named.tools) : document.createElement('div');
  const hamburger = document.createElement('button');
  hamburger.type = 'button';
  hamburger.className = 'nav-menu-button';
  hamburger.setAttribute('aria-expanded', 'false');
  hamburger.setAttribute('aria-label', 'Menu');
  hamburger.innerHTML = '<span class="nav-menu-text" aria-hidden="true">Menu</span>';
  const sectionsList = bar.querySelector('.nav-sections');
  if (sectionsList) hamburger.setAttribute('aria-controls', sectionsList.id);
  const hamburgerWrap = document.createElement('div');
  hamburgerWrap.className = 'nav-hamburger';
  hamburgerWrap.append(hamburger);
  tools.append(hamburgerWrap);
  hamburger.addEventListener('click', () => toggleMenu(nav, hamburger));
  bar.append(tools);

  nav.append(bar);
  navWrapper.append(nav);
  block.append(navWrapper);
  if (dialog) block.append(dialog);

  // close open panels: Escape, click outside, focus leaving the nav, crossing the breakpoint
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    // mobile: Escape closes the whole menu; desktop: it closes the open panel
    if (hamburger.getAttribute('aria-expanded') === 'true') {
      toggleMenu(nav, hamburger, false);
      hamburger.focus();
      return;
    }
    const open = nav.querySelector('.nav-trigger[aria-expanded="true"]');
    if (open) {
      closePanels(nav);
      open.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!navWrapper.contains(e.target)) closePanels(nav);
  });
  nav.addEventListener('focusout', (e) => {
    if (isDesktop.matches && e.relatedTarget && !nav.contains(e.relatedTarget)) closePanels(nav);
  });
  isDesktop.addEventListener('change', () => {
    closePanels(nav);
    toggleMenu(nav, hamburger, false);
  });

  // keep the nav bar stuck to the top once the banner rows scroll away
  const header = block.closest('header');
  const banner = block.querySelector('.gov-banner');
  const crisisBar = block.querySelector('.crisis-line');
  const syncBannerHeight = () => {
    const height = (banner ? banner.offsetHeight : 0) + (crisisBar ? crisisBar.offsetHeight : 0);
    (header || block).style.setProperty('--header-banner-height', `${height}px`);
  };
  syncBannerHeight();
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(syncBannerHeight);
    if (banner) observer.observe(banner);
    if (crisisBar) observer.observe(crisisBar);
  }

  // transparent bar only when a hero sits directly under the header; solid otherwise
  const firstSection = document.querySelector('main .section');
  const hero = firstSection && [...firstSection.classList].some((c) => c.startsWith('hero'))
    ? firstSection : null;
  if (hero) {
    block.classList.add('over-hero');
    watchTheme(block, hero, navWrapper);
  }
}
