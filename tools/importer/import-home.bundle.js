/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-home.js
  var import_home_exports = {};
  __export(import_home_exports, {
    default: () => import_home_default
  });

  // tools/importer/parsers/hero-video-search.js
  var SIGN_IN_FALLBACK_HREF = "https://www.va.gov/?next=loginModal";
  function srcFromSrcset(value) {
    if (!value) return "";
    return value.split(",")[0].trim().split(/\s+/)[0] || "";
  }
  function parse(element, { document, params }) {
    var _a;
    const mediaCell = [];
    const contentCell = [];
    const picture = element.querySelector("picture");
    const desktopImg = picture ? picture.querySelector("img") : element.querySelector('img[class*="media"]');
    if (desktopImg) {
      const img = document.createElement("img");
      img.src = desktopImg.getAttribute("src");
      img.alt = desktopImg.getAttribute("alt") || "";
      mediaCell.push(img);
    }
    if (picture) {
      const phoneSource = [...picture.querySelectorAll("source")].find((s) => /max-width:\s*767px/i.test(s.getAttribute("media") || ""));
      const phoneSrc = phoneSource && (phoneSource.getAttribute("src") || srcFromSrcset(phoneSource.getAttribute("srcset")));
      if (phoneSrc && (!desktopImg || phoneSrc !== desktopImg.getAttribute("src"))) {
        const img = document.createElement("img");
        img.src = phoneSrc;
        img.alt = desktopImg ? desktopImg.getAttribute("alt") || "" : "";
        mediaCell.push(img);
      }
    }
    const video = element.querySelector("video");
    const videoSrc = video && (video.getAttribute("src") || ((_a = video.querySelector("source")) == null ? void 0 : _a.getAttribute("src")));
    if (videoSrc) {
      let videoHref = videoSrc;
      try {
        videoHref = new URL(videoSrc, params && params.originalURL || "https://www.va.gov/").href;
      } catch (e) {
      }
      const a = document.createElement("a");
      a.href = videoHref;
      a.textContent = videoHref;
      mediaCell.push(a);
    }
    const h1 = element.querySelector("h1");
    if (h1) contentCell.push(h1);
    const searchForm = element.querySelector('form[class*="searchForm"], form[role="search"]');
    const searchInput = element.querySelector('input[type="search"], input[id$="-desktop-input"]');
    const mobileTrigger = element.querySelector('button[class*="mobileTrigger"]');
    const placeholder = searchInput && (searchInput.getAttribute("placeholder") || searchInput.getAttribute("aria-label")) || mobileTrigger && mobileTrigger.textContent.trim() || "Search VA.gov";
    let searchAction = searchForm && searchForm.getAttribute("action") || "/search/";
    try {
      const u = new URL(searchAction, "https://www.va.gov/");
      searchAction = u.origin === "https://www.va.gov" ? u.pathname : `${u.origin}${u.pathname}`;
    } catch (e) {
      searchAction = "/search/";
    }
    const paramName = searchInput && searchInput.getAttribute("name") || "query";
    const searchP = document.createElement("p");
    const searchLink = document.createElement("a");
    searchLink.href = `${searchAction}?${paramName}=`;
    searchLink.textContent = placeholder;
    searchP.append(searchLink);
    contentCell.push(searchP);
    const ctaP = document.createElement("p");
    const signIn = element.querySelector("#homepage-sign-in");
    const signInLink = document.createElement("a");
    let signInHref = "";
    let signInText = "";
    if (signIn) {
      const slot = signIn.parentElement;
      const noscript = slot && slot.querySelector("noscript");
      const inner = signIn.querySelector("a[href]") || slot && slot.querySelector(":scope > a[href]");
      const raw = `${signIn.innerHTML || ""} ${noscript ? `${noscript.innerHTML} ${noscript.textContent}` : ""}`;
      const hrefMatch = raw.match(/href=(?:&quot;|")([^"&]+)(?:&quot;|")/i);
      signInHref = inner && inner.getAttribute("href") || signIn.getAttribute("href") || hrefMatch && hrefMatch[1] || "";
      const textMatch = raw.match(/>([^<>]+)<\/a>|&gt;([^<>&]+)&lt;\/a&gt;/i);
      signInText = signIn.getAttribute("text") || inner && inner.textContent.trim() || textMatch && (textMatch[1] || textMatch[2]).trim() || signIn.textContent.trim();
    }
    signInLink.href = signInHref || SIGN_IN_FALLBACK_HREF;
    signInLink.textContent = signInText || "Sign in to VA.gov";
    ctaP.append(signInLink);
    const getStarted = element.querySelector('a[class*="getStarted"]');
    if (getStarted) {
      const a = document.createElement("a");
      a.href = getStarted.getAttribute("href");
      a.textContent = getStarted.textContent.trim();
      ctaP.append(" ", a);
    }
    contentCell.push(ctaP);
    const cells = [[mediaCell], [contentCell]];
    const block = WebImporter.Blocks.createBlock(document, { name: "hero-video-search", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-numbered.js
  function parse2(element, { document }) {
    const cells = [];
    [...element.querySelectorAll(":scope > li")].forEach((li) => {
      const link = li.querySelector("a[href]");
      const titleEl = li.querySelector('[class*="topTitle"]:not([class*="topTitleRow"])');
      const descEl = li.querySelector('[class*="description"]');
      const content = [];
      const title = titleEl ? titleEl.textContent.trim() : link ? link.textContent.trim() : "";
      if (title) {
        const p = document.createElement("p");
        if (link) {
          const a = document.createElement("a");
          a.href = link.getAttribute("href");
          a.textContent = title;
          p.append(a);
        } else {
          p.textContent = title;
        }
        content.push(p);
      }
      if (descEl && descEl.textContent.trim()) {
        const p = document.createElement("p");
        p.textContent = descEl.textContent.trim();
        content.push(p);
      }
      if (content.length) cells.push([content]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-numbered", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/columns-image-text.js
  function parse3(element, { document }) {
    const imageCell = [];
    const textCell = [];
    const photo = element.querySelector('[class*="appPhoto"]') || element;
    const srcImg = photo.querySelector("img");
    if (srcImg) {
      const img = document.createElement("img");
      img.src = srcImg.getAttribute("src");
      img.alt = srcImg.getAttribute("alt") || "";
      imageCell.push(img);
    }
    const copy = element.querySelector('[class*="appCopy"]') || element;
    const heading = copy.querySelector("h1, h2, h3, h4");
    if (heading) textCell.push(heading);
    copy.querySelectorAll("p").forEach((p) => {
      if (p.textContent.trim()) textCell.push(p);
    });
    copy.querySelectorAll("va-link-action, a[href]").forEach((link) => {
      const href = link.getAttribute("href");
      const text = (link.getAttribute("text") || link.textContent || "").trim();
      if (!href || !text) return;
      const p = document.createElement("p");
      const a = document.createElement("a");
      a.href = href;
      a.textContent = text;
      p.append(a);
      textCell.push(p);
    });
    const cells = [[imageCell, textCell]];
    const block = WebImporter.Blocks.createBlock(document, { name: "columns-image-text", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/form.js
  var COLS = 5;
  function row(values) {
    const r = values.slice(0, COLS);
    while (r.length < COLS) r.push("");
    return r;
  }
  function slug(text) {
    return (text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function parse4(element, { document }) {
    const cells = [];
    const visible = [];
    element.querySelectorAll('va-text-input, va-textarea, input:not([type="hidden"]):not([type="submit"]), textarea').forEach((f) => {
      const tag = f.tagName.toLowerCase();
      const label = f.getAttribute("label") || f.getAttribute("aria-label") || f.getAttribute("placeholder") || "";
      let type = (f.getAttribute("type") || "").toLowerCase();
      if (tag === "va-textarea" || tag === "textarea") type = "textarea";
      if (!type) type = f.getAttribute("autocomplete") === "email" ? "email" : "text";
      const name = f.getAttribute("name") || (type === "email" ? "email" : slug(label));
      const required = f.hasAttribute("required") ? "required" : "";
      const placeholder = f.getAttribute("placeholder") || "";
      if (!label && !name) return;
      visible.push({ label: label || name, type, name, required, placeholder });
    });
    const visibleNames = new Set(visible.map((v) => v.name));
    element.querySelectorAll('input[type="hidden"]').forEach((input) => {
      const name = input.getAttribute("name");
      if (!name || visibleNames.has(name)) return;
      cells.push(row([name, "hidden", name, "", input.getAttribute("value") || ""]));
    });
    visible.forEach((v) => {
      cells.push(row([v.label, v.type, v.name, v.required, v.placeholder]));
    });
    const submit = element.querySelector('va-button, button[type="submit"], input[type="submit"], button');
    const submitText = submit && (submit.getAttribute("text") || submit.getAttribute("value") || submit.textContent.trim()) || "Sign up";
    cells.push(row([submitText, "submit"]));
    const action = element.getAttribute("action");
    if (action) {
      const a = document.createElement("a");
      a.href = action;
      a.textContent = action;
      cells.push(row(["action", a]));
    }
    const method = (element.getAttribute("method") || "").toLowerCase();
    if (method === "post") cells.push(row(["method", "post"]));
    const block = WebImporter.Blocks.createBlock(document, { name: "form", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/va-gov-cleanup.js
  var CHROME_SELECTORS = [
    "header.header",
    "header",
    "footer.footer",
    "footer",
    "#announcement-root",
    "#logout-modal-root",
    "#modal-crisisline",
    'a.show-on-focus[href="#content"]',
    "next-route-announcer",
    "script",
    "style",
    "noscript",
    "link",
    "iframe"
  ];
  var HERO_CHROME_SELECTORS = [
    "#homepage-hero-section .ebQNYG_motionControl",
    '#homepage-hero-section [class*="motionControl"]',
    "#homepage-hero-section button.ebQNYG_scrollCue",
    '#homepage-hero-section [class*="scrollCue"]',
    "#homepage-hero-section .ebQNYG_veteransFirstClose",
    '#homepage-hero-section [class*="veteransFirstClose"]',
    "#homepage-hero-section .ebQNYG_scrim",
    "#homepage-hero-section dialog"
  ];
  var KEEP_EMPTY_TAGS = "img, picture, video, source, iframe, hr, table, input, form, svg, va-button, va-link-action, va-text-input, va-icon";
  function removeAll(root, selectors) {
    selectors.forEach((sel) => {
      root.querySelectorAll(sel).forEach((el) => el.remove());
    });
  }
  function removeEmptyContainers(root) {
    let changed = true;
    while (changed) {
      changed = false;
      root.querySelectorAll("div, span").forEach((el) => {
        if (!el.isConnected) return;
        if (el.textContent.trim() !== "") return;
        if (el.querySelector(KEEP_EMPTY_TAGS)) return;
        const hasComment = Array.from(el.childNodes).some((n) => n.nodeType === 8);
        if (hasComment) return;
        el.remove();
        changed = true;
      });
    }
  }
  function transform(hookName, element, payload) {
    if (hookName === "beforeTransform") {
      removeAll(element, CHROME_SELECTORS);
      removeAll(element, HERO_CHROME_SELECTORS);
      element.querySelectorAll("[data-testid], [data-widget-type], [onclick]").forEach((el) => {
        el.removeAttribute("data-testid");
        el.removeAttribute("data-widget-type");
        el.removeAttribute("onclick");
      });
    }
    if (hookName === "afterTransform") {
      removeAll(element, CHROME_SELECTORS);
      removeAll(element, HERO_CHROME_SELECTORS);
      removeEmptyContainers(element);
    }
  }

  // tools/importer/transformers/va-gov-sections.js
  var MARKER_ATTR = "data-excat-section-id";
  function findSectionElement(root, section) {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (let i = 0; i < selectors.length; i += 1) {
      const sel = selectors[i];
      if (sel) {
        try {
          const el = root.querySelector(sel);
          if (el) return el;
        } catch (e) {
        }
      }
    }
    return null;
  }
  function transform2(hookName, element, payload) {
    const template = payload && payload.template;
    const sections = template && template.sections;
    if (!sections || sections.length < 2) return;
    const document = element.ownerDocument || payload.document;
    if (hookName === "beforeTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const sectionEl = findSectionElement(element, section);
        if (sectionEl) {
          if (i > 0 || section.style) {
            const hr = document.createElement("hr");
            if (section.style) hr.setAttribute(MARKER_ATTR, section.id);
            if (i === 0) hr.setAttribute("data-excat-first-section", "true");
            sectionEl.parentNode.insertBefore(hr, sectionEl);
          }
        }
      }
    }
    if (hookName === "afterTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        if (section.style) {
          const marker = element.querySelector(`hr[${MARKER_ATTR}="${section.id}"]`);
          const sectionEl = findSectionElement(element, section);
          const metadata = WebImporter.Blocks.createBlock(document, {
            name: "Section Metadata",
            cells: { style: section.style }
          });
          if (marker) {
            let next = marker.nextElementSibling;
            let last = marker;
            while (next && next.tagName !== "HR") {
              last = next;
              next = next.nextElementSibling;
            }
            last.after(metadata);
            marker.removeAttribute(MARKER_ATTR);
            if (marker.getAttribute("data-excat-first-section") === "true") marker.remove();
          } else if (sectionEl) {
            sectionEl.after(metadata);
          }
        }
      }
      element.querySelectorAll("hr[data-excat-first-section]").forEach((hr) => hr.remove());
    }
  }

  // tools/importer/import-home.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "hero-video-search": parse,
    "cards-numbered": parse2,
    "columns-image-text": parse3,
    form: parse4
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document.querySelectorAll(selector);
      } catch (e) {
        return;
      }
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
  function markPageTargets(payload) {
    const { document, params } = payload;
    executeTransformers("beforeTransform", document.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_home_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document, url, params } = payload;
      const main = document.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document.createElement("hr"));
      WebImporter.rules.createMetadata(main, document);
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_home_exports);
})();
