/* eslint-disable */
/* global WebImporter */

import heroVideoSearchParser from './parsers/hero-video-search.js';
import cardsNumberedParser from './parsers/cards-numbered.js';
import columnsImageTextParser from './parsers/columns-image-text.js';
import formParser from './parsers/form.js';
import cleanupTransformer from './transformers/va-gov-cleanup.js';
import sectionsTransformer from './transformers/va-gov-sections.js';

const PAGE_TEMPLATE = {
  "name": "home",
  "urls": [
    "https://www.va.gov/"
  ],
  "representativeUrl": "https://www.va.gov/",
  "description": "VA.gov homepage: hero with search, top pages grid, app promotion, newsletter signup",
  "blocks": [
    {
      "name": "hero-video-search",
      "instances": [
        "#homepage-hero-section > div.ebQNYG_heroFrame",
        "#homepage-hero-section > div[class*='heroFrame']"
      ]
    },
    {
      "name": "cards-numbered",
      "instances": [
        "#homepage-top-pages-section > ol.ebQNYG_topGrid",
        "#homepage-top-pages-section > ol"
      ]
    },
    {
      "name": "columns-image-text",
      "instances": [
        "#homepage-app-section"
      ]
    },
    {
      "name": "form",
      "instances": [
        "#homepage-newsletter-section > form",
        "#homepage-newsletter-section form"
      ]
    }
  ],
  "urlPattern": "/",
  "sections": [
    {
      "id": "section-1",
      "name": "hero",
      "selector": [
        "#homepage-hero-section",
        "section.ebQNYG_hero"
      ],
      "style": null,
      "blocks": [
        "hero-video-search"
      ],
      "defaultContent": [
        "#homepage-hero-section > div.ebQNYG_veteransFirstBanner",
        "#homepage-hero-section > div[class*='veteransFirstBanner']"
      ]
    },
    {
      "id": "section-2",
      "name": "top-pages",
      "selector": [
        "#homepage-top-pages-section",
        "section.ebQNYG_topPages"
      ],
      "style": "off-white",
      "blocks": [
        "cards-numbered"
      ],
      "defaultContent": [
        "#homepage-top-pages"
      ]
    },
    {
      "id": "section-3",
      "name": "app-promotion",
      "selector": [
        "div.ebQNYG_appBand",
        "#homepage-app-section"
      ],
      "style": "dark",
      "blocks": [
        "columns-image-text"
      ],
      "defaultContent": []
    },
    {
      "id": "section-4",
      "name": "newsletter-signup",
      "selector": [
        "#homepage-newsletter-section",
        "section.ebQNYG_newsletter"
      ],
      "style": "light-grey",
      "blocks": [
        "form"
      ],
      "defaultContent": [
        "#homepage-newsletter-section > h2",
        "#homepage-newsletter-section > p",
        "#homepage-newsletter-section > div.ebQNYG_feedbackRow"
      ]
    }
  ]
};

const parsers = {
  'hero-video-search': heroVideoSearchParser,
  'cards-numbered': cardsNumberedParser,
  'columns-image-text': columnsImageTextParser,
  form: formParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections ({sitename}-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers('beforeTransform', main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    main.appendChild(document.createElement('hr'));
    WebImporter.rules.createMetadata(main, document);
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // A fragment's nodes left `main` before afterTransform: finalize it the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
    });

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};
