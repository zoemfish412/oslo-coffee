/* eslint-disable */
/* global WebImporter */

import heroVideoParser from './parsers/hero-video.js';
import cardsProductParser from './parsers/cards-product.js';
import heroBannerParser from './parsers/hero-banner.js';
import cardsLocationParser from './parsers/cards-location.js';
import cleanupTransformer from './transformers/oslocoffee-cleanup.js';
import sectionsTransformer from './transformers/oslocoffee-sections.js';

const PAGE_TEMPLATE = {
  "name": "home",
  "urls": [
    "https://oslocoffee.com/"
  ],
  "representativeUrl": "https://oslocoffee.com/",
  "description": "Oslo Coffee home page: video hero, featured coffees, subscription banner, locations, Instagram link",
  "blocks": [
    {
      "name": "hero-video",
      "instances": [
        "#top"
      ]
    },
    {
      "name": "cards-product",
      "instances": [
        ".js-section__home-collection .home-products"
      ]
    },
    {
      "name": "hero-banner",
      "instances": [
        ".js-section__home-intro .home-intro"
      ]
    },
    {
      "name": "cards-location",
      "instances": [
        ".js-section__home-image-grid .location-info-grid__items"
      ]
    }
  ],
  "urlPattern": "/",
  "sections": [
    {
      "id": "section-1",
      "name": "Hero (video background)",
      "selector": [
        ".js-section__header",
        "#shopify-section-header"
      ],
      "style": null,
      "blocks": [
        "hero-video"
      ],
      "defaultContent": []
    },
    {
      "id": "section-2",
      "name": "Featured coffees",
      "selector": [
        ".js-section__home-collection",
        "#shopify-section-template--25663351685422__1494463442222"
      ],
      "style": "centered",
      "blocks": [
        "cards-product"
      ],
      "defaultContent": [
        ".js-section__home-collection .section__title",
        ".js-section__home-collection .section__link"
      ]
    },
    {
      "id": "section-3",
      "name": "Subscription banner",
      "selector": [
        ".js-section__home-intro",
        "#shopify-section-template--25663351685422__1559257149429"
      ],
      "style": null,
      "blocks": [
        "hero-banner"
      ],
      "defaultContent": []
    },
    {
      "id": "section-4",
      "name": "Come Visit Us (locations)",
      "selector": [
        ".js-section__home-image-grid",
        "#shopify-section-template--25663351685422__1559854781888"
      ],
      "style": "centered",
      "blocks": [
        "cards-location"
      ],
      "defaultContent": [
        ".js-section__home-image-grid .location-info__title"
      ]
    },
    {
      "id": "section-5",
      "name": "Instagram",
      "selector": [
        ".js-section__home-instagram",
        "#shopify-section-template--25663351685422__1494466861945"
      ],
      "style": "centered",
      "blocks": [],
      "defaultContent": [
        ".js-section__home-instagram .home-insta-link"
      ]
    }
  ]
};

const parsers = {
  'hero-video': heroVideoParser,
  'cards-product': cardsProductParser,
  'hero-banner': heroBannerParser,
  'cards-location': cardsLocationParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections (oslocoffee-page-corrections.js, when it exists) run last.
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
