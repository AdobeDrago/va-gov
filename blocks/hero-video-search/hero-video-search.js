import { createOptimizedPicture } from '../../scripts/aem.js';

const PHONE_QUERY = '(max-width: 767px)';

function optimize(picture, eager) {
  const img = picture.querySelector('img');
  if (!img) return picture;
  const url = new URL(img.src, window.location.href);
  if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return picture;
  return createOptimizedPicture(img.src, img.alt, eager, [
    { media: '(min-width: 1200px)', width: '2000' },
    { media: '(min-width: 768px)', width: '1200' },
    { width: '750' },
  ]);
}

function isVideoLink(a) {
  try {
    return /\.(mp4|webm)$/i.test(new URL(a.href, window.location.href).pathname);
  } catch (e) {
    return false;
  }
}

function isSearchLink(a) {
  try {
    return /\/search\/?$/i.test(new URL(a.href, window.location.href).pathname);
  } catch (e) {
    return false;
  }
}

function buildMedia(cell) {
  const media = document.createElement('div');
  media.className = 'hero-video-search-media';
  if (!cell) return { media, video: null };

  const pictures = [...cell.querySelectorAll('picture')];
  // The still shown at this viewport is the LCP image: load it eagerly at high priority. The
  // still for the other breakpoint is hidden by CSS; lazy loading keeps it from being fetched.
  const shownIndex = pictures.length > 1 && window.matchMedia(PHONE_QUERY).matches ? 1 : 0;
  // The shown still goes first: the page loader treats the section's first image as the LCP
  // candidate and forces it to load eagerly.
  const ordered = pictures.map((pic, i) => [pic, i]);
  if (shownIndex) ordered.reverse();
  ordered.forEach(([pic, i]) => {
    const shown = i === shownIndex;
    const optimized = optimize(pic, shown);
    if (pictures.length > 1) {
      optimized.classList.add(i === 0 ? 'hero-video-search-desktop' : 'hero-video-search-phone');
    }
    const img = optimized.querySelector('img');
    if (img) {
      if (shown) {
        img.loading = 'eager';
        img.fetchPriority = 'high';
      } else {
        img.loading = 'lazy';
        img.removeAttribute('fetchpriority');
      }
    }
    media.append(optimized);
  });

  let video = null;
  const videoLink = [...cell.querySelectorAll('a')].find(isVideoLink);
  if (videoLink) {
    video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('aria-hidden', 'true');
    // Set before the source is attached: a video that won't autoplay (hidden on phones, or
    // reduced motion) isn't downloaded until the visitor presses play.
    const willAutoplay = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      && !window.matchMedia(PHONE_QUERY).matches;
    video.preload = willAutoplay ? 'auto' : 'none';
    const poster = media.querySelector('img');
    if (poster) video.poster = poster.currentSrc || poster.src;
    const source = document.createElement('source');
    source.src = videoLink.href;
    source.type = /\.webm$/i.test(videoLink.href) ? 'video/webm' : 'video/mp4';
    video.append(source);
    video.className = 'hero-video-search-video';
    media.append(video);
  }
  return { media, video };
}

function buildSearch(link) {
  const url = new URL(link.href, window.location.href);
  const [paramName] = [...url.searchParams.keys()];
  const form = document.createElement('form');
  form.className = 'hero-video-search-form';
  form.setAttribute('role', 'search');
  form.action = url.origin === window.location.origin ? url.pathname : `${url.origin}${url.pathname}`;
  form.method = 'get';

  const placeholder = link.textContent.trim() || 'Search';
  const label = document.createElement('label');
  const inputId = `hero-search-${Math.random().toString(36).slice(2, 8)}`;
  label.setAttribute('for', inputId);
  label.className = 'hero-video-search-label';
  label.textContent = placeholder;

  const input = document.createElement('input');
  input.type = 'search';
  input.id = inputId;
  input.name = paramName || 'query';
  input.placeholder = placeholder;
  input.setAttribute('aria-label', placeholder);
  input.autocomplete = 'off';

  const button = document.createElement('button');
  button.type = 'submit';
  button.className = 'hero-video-search-submit';
  button.setAttribute('aria-label', placeholder);

  form.append(label, input, button);
  return form;
}

function buildContent(cell) {
  const content = document.createElement('div');
  content.className = 'hero-video-search-content';
  if (!cell) return content;

  const searchLink = [...cell.querySelectorAll('a')].find(isSearchLink);
  const ctaLinks = [];

  [...cell.children].forEach((child) => {
    if (searchLink && child.contains(searchLink)) {
      content.append(buildSearch(searchLink));
      return;
    }
    // a paragraph holding only links is a CTA row; its links join the actions group
    const links = [...child.querySelectorAll('a')].filter((a) => !isVideoLink(a));
    const linkText = links.map((a) => a.textContent).join('').replace(/\s+/g, '');
    if (links.length && child.textContent.replace(/\s+/g, '') === linkText) {
      ctaLinks.push(...links);
      return;
    }
    content.append(child);
  });

  if (ctaLinks.length) {
    const actions = document.createElement('div');
    actions.className = 'hero-video-search-actions';
    ctaLinks.forEach((a, i) => {
      a.classList.remove('button', 'primary', 'secondary');
      a.classList.add(i === 0 ? 'hero-video-search-primary' : 'hero-video-search-secondary');
      actions.append(a);
    });
    content.append(actions);
  }
  return content;
}

function buildMotionToggle(video, block) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hero-video-search-motion';
  const setState = (paused) => {
    // the label names the action; no aria-pressed, which would repeat (and contradict) it
    button.textContent = paused ? 'Play motion' : 'Pause motion';
    button.classList.toggle('is-paused', paused);
    block.classList.toggle('motion-on', !paused);
  };
  button.addEventListener('click', () => {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  });
  video.addEventListener('play', () => setState(false));
  video.addEventListener('pause', () => setState(true));
  setState(true);
  return button;
}

export default function decorate(block) {
  const rows = [...block.children];
  let mediaCell = null;
  let contentCell = null;
  rows.forEach((row) => {
    [...row.children].forEach((cell) => {
      const hasMedia = cell.querySelector('picture') || [...cell.querySelectorAll('a')].some(isVideoLink);
      const hasHeading = cell.querySelector('h1, h2, h3');
      if (hasMedia && !hasHeading && !mediaCell) mediaCell = cell;
      else if (!contentCell) contentCell = cell;
    });
  });

  const { media, video } = buildMedia(mediaCell);
  const scrim = document.createElement('div');
  scrim.className = 'hero-video-search-scrim';
  const content = buildContent(contentCell);

  const scrollCue = document.createElement('button');
  scrollCue.type = 'button';
  scrollCue.className = 'hero-video-search-scroll';
  scrollCue.setAttribute('aria-label', 'Scroll to content');
  scrollCue.addEventListener('click', () => {
    const next = block.closest('.section')?.nextElementSibling;
    if (next) next.scrollIntoView({ behavior: 'smooth' });
  });

  block.replaceChildren(media, scrim, content, scrollCue);

  if (video) {
    block.classList.add('has-video');
    const toggle = buildMotionToggle(video, block);
    block.prepend(toggle);
    // a missing or unplayable video falls back to the still image without a dead control
    video.querySelector('source').addEventListener('error', () => {
      video.remove();
      toggle.remove();
      block.classList.remove('has-video', 'motion-on');
    });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isPhone = window.matchMedia(PHONE_QUERY).matches;
    if (!reduceMotion && !isPhone) {
      video.autoplay = true;
      video.play().catch(() => {});
    }
  }
}
