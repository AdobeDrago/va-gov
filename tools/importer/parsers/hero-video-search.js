/* eslint-disable */
/* global WebImporter */

/**
 * Parser: hero-video-search
 * Source: https://www.va.gov/ — #homepage-hero-section > div[class*="heroFrame"]
 * Block rows:
 *   Row 1: desktop image, optional phone image (<source media="(max-width: 767px)">),
 *          optional link to the .mp4 background video
 *   Row 2: H1, <p><a href="/search/?query=">placeholder</a></p>, <p>CTA links</p>
 */
const SIGN_IN_FALLBACK_HREF = 'https://www.va.gov/?next=loginModal';

function srcFromSrcset(value) {
  if (!value) return '';
  return value.split(',')[0].trim().split(/\s+/)[0] || '';
}

export default function parse(element, { document, params }) {
  const mediaCell = [];
  const contentCell = [];

  // --- Row 1: media ---
  const picture = element.querySelector('picture');
  const desktopImg = picture ? picture.querySelector('img') : element.querySelector('img[class*="media"]');
  if (desktopImg) {
    const img = document.createElement('img');
    img.src = desktopImg.getAttribute('src');
    img.alt = desktopImg.getAttribute('alt') || '';
    mediaCell.push(img);
  }

  if (picture) {
    const phoneSource = [...picture.querySelectorAll('source')]
      .find((s) => /max-width:\s*767px/i.test(s.getAttribute('media') || ''));
    const phoneSrc = phoneSource
      && (phoneSource.getAttribute('src') || srcFromSrcset(phoneSource.getAttribute('srcset')));
    if (phoneSrc && (!desktopImg || phoneSrc !== desktopImg.getAttribute('src'))) {
      const img = document.createElement('img');
      img.src = phoneSrc;
      img.alt = desktopImg ? (desktopImg.getAttribute('alt') || '') : '';
      mediaCell.push(img);
    }
  }

  const video = element.querySelector('video');
  const videoSrc = video
    && (video.getAttribute('src') || video.querySelector('source')?.getAttribute('src'));
  if (videoSrc) {
    // Resolve against the source page so the link still works once the page leaves va.gov.
    let videoHref = videoSrc;
    try {
      videoHref = new URL(videoSrc, (params && params.originalURL) || 'https://www.va.gov/').href;
    } catch (e) { /* keep the authored value */ }
    const a = document.createElement('a');
    a.href = videoHref;
    a.textContent = videoHref;
    mediaCell.push(a);
  }

  // --- Row 2: content ---
  const h1 = element.querySelector('h1');
  if (h1) contentCell.push(h1);

  const searchForm = element.querySelector('form[class*="searchForm"], form[role="search"]');
  const searchInput = element.querySelector('input[type="search"], input[id$="-desktop-input"]');
  const mobileTrigger = element.querySelector('button[class*="mobileTrigger"]');
  const placeholder = (searchInput && (searchInput.getAttribute('placeholder') || searchInput.getAttribute('aria-label')))
    || (mobileTrigger && mobileTrigger.textContent.trim())
    || 'Search VA.gov';
  let searchAction = (searchForm && searchForm.getAttribute('action')) || '/search/';
  try {
    const u = new URL(searchAction, 'https://www.va.gov/');
    searchAction = u.origin === 'https://www.va.gov' ? u.pathname : `${u.origin}${u.pathname}`;
  } catch (e) {
    searchAction = '/search/';
  }
  const paramName = (searchInput && searchInput.getAttribute('name')) || 'query';
  const searchP = document.createElement('p');
  const searchLink = document.createElement('a');
  searchLink.href = `${searchAction}?${paramName}=`;
  searchLink.textContent = placeholder;
  searchP.append(searchLink);
  contentCell.push(searchP);

  // CTAs: sign-in (va-button web component) first, then Get started
  const ctaP = document.createElement('p');
  const signIn = element.querySelector('#homepage-sign-in');
  const signInLink = document.createElement('a');
  // va-button may expose a fallback anchor (as a child or as serialized markup in its text)
  let signInHref = '';
  let signInText = '';
  if (signIn) {
    // live page: <noscript><a href="https://www.va.gov/sign-in/">Sign in to VA.gov</a></noscript> next to the va-button
    const slot = signIn.parentElement;
    const noscript = slot && slot.querySelector('noscript');
    const inner = signIn.querySelector('a[href]') || (slot && slot.querySelector(':scope > a[href]'));
    const raw = `${signIn.innerHTML || ''} ${noscript ? `${noscript.innerHTML} ${noscript.textContent}` : ''}`;
    const hrefMatch = raw.match(/href=(?:&quot;|")([^"&]+)(?:&quot;|")/i);
    signInHref = (inner && inner.getAttribute('href')) || signIn.getAttribute('href') || (hrefMatch && hrefMatch[1]) || '';
    const textMatch = raw.match(/>([^<>]+)<\/a>|&gt;([^<>&]+)&lt;\/a&gt;/i);
    signInText = signIn.getAttribute('text')
      || (inner && inner.textContent.trim())
      || (textMatch && (textMatch[1] || textMatch[2]).trim())
      || signIn.textContent.trim();
  }
  signInLink.href = signInHref || SIGN_IN_FALLBACK_HREF;
  signInLink.textContent = signInText || 'Sign in to VA.gov';
  ctaP.append(signInLink);

  const getStarted = element.querySelector('a[class*="getStarted"]');
  if (getStarted) {
    const a = document.createElement('a');
    a.href = getStarted.getAttribute('href');
    a.textContent = getStarted.textContent.trim();
    ctaP.append(' ', a);
  }
  contentCell.push(ctaP);

  const cells = [[mediaCell], [contentCell]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-video-search', cells });
  element.replaceWith(block);
}
