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

  // tools/importer/parsers/hero-video.js
  function toAbsoluteUrl(src, document) {
    if (!src) return src;
    if (src.startsWith("//")) return `https:${src}`;
    if (src.startsWith("/")) return `https://oslocoffee.com${src}`;
    return src;
  }
  function parse(element, { document }) {
    const mediaCell = [];
    const sources = [...element.querySelectorAll("video source[src], video[src]")];
    const seen = /* @__PURE__ */ new Set();
    sources.forEach((s) => {
      const href = toAbsoluteUrl(s.getAttribute("src"), document);
      if (!href || seen.has(href)) return;
      seen.add(href);
      const p = document.createElement("p");
      const a = document.createElement("a");
      a.href = href;
      a.textContent = href;
      p.append(a);
      mediaCell.push(p);
    });
    const video = element.querySelector("video");
    const posterSrc = video && video.getAttribute("poster");
    const posterImg = element.querySelector("#start-image img, .banner__poster img");
    if (posterImg) {
      mediaCell.push(posterImg);
    } else if (posterSrc) {
      const img = document.createElement("img");
      img.src = toAbsoluteUrl(posterSrc, document);
      const desc = element.querySelector("#videoBannerDescription");
      img.alt = desc ? desc.textContent.trim() : "";
      mediaCell.push(img);
    }
    const contentCell = [];
    const content = element.querySelector(".banner__content") || element;
    const sourceH1 = content.querySelector("h1");
    if (sourceH1) {
      const parts = [...sourceH1.querySelectorAll("p")].map((p) => p.textContent.replace(/\s+/g, " ").trim()).filter(Boolean);
      const text = parts.length ? parts.join(" ") : sourceH1.textContent.replace(/\s+/g, " ").trim();
      if (text) {
        const h1 = document.createElement("h1");
        h1.textContent = text;
        contentCell.push(h1);
      }
    }
    const ctas = [...content.querySelectorAll(":scope > a[href], :scope > p > a[href]")];
    if (ctas.length) {
      const p = document.createElement("p");
      ctas.forEach((a, i) => {
        if (i > 0) p.append(document.createTextNode(" "));
        p.append(a);
      });
      contentCell.push(p);
    }
    const cells = [
      [mediaCell],
      [contentCell]
    ];
    const block = WebImporter.Blocks.createBlock(document, { name: "hero-video", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-product.js
  var PLACEHOLDER_RE = /_(1x1|180x)(?=\.(?:png|jpe?g|gif|webp)(?:\?|$))/i;
  function absUrl(src) {
    if (!src) return src;
    const s = src.trim();
    if (s.startsWith("//")) return `https:${s}`;
    return s;
  }
  function largestFromSet(set) {
    if (!set) return null;
    const candidates = set.split(",").map((s) => s.trim()).filter(Boolean).map((entry) => {
      const [url, descriptor] = entry.split(/\s+/);
      return { url, w: parseInt((descriptor || "").replace(/[^\d]/g, ""), 10) || 0 };
    }).filter((c) => c.url);
    if (!candidates.length) return null;
    candidates.sort((a, b) => b.w - a.w);
    return candidates[0].url;
  }
  function isUsable(src) {
    return !!src && !src.startsWith("data:") && !PLACEHOLDER_RE.test(src);
  }
  function resolveImageSrc(el) {
    if (!el) return null;
    if (el.tagName === "IMG") {
      const src = el.getAttribute("src");
      if (isUsable(src)) return src;
      return largestFromSet(el.getAttribute("data-srcset") || el.getAttribute("srcset")) || src;
    }
    const direct = [...el.querySelectorAll(":scope > img")].find((i) => isUsable(i.getAttribute("src")));
    if (direct) return direct.getAttribute("src");
    const bgset = largestFromSet(el.getAttribute("data-bgset"));
    if (bgset) return bgset;
    const source = el.querySelector("picture source[srcset], picture source[data-srcset]");
    const fromSource = source && largestFromSet(source.getAttribute("data-srcset") || source.getAttribute("srcset"));
    if (fromSource) return fromSource;
    const style = el.getAttribute("style") || "";
    const m = style.match(/background-image\s*:\s*url\(\s*(?:&quot;|['"])?([^'")&]+)/i);
    if (m && isUsable(m[1])) return m[1];
    const anyImg = [...el.querySelectorAll("img")].find((i) => isUsable(i.getAttribute("src")));
    return anyImg ? anyImg.getAttribute("src") : null;
  }
  function buildImage(document, el, fallbackAlt) {
    const src = resolveImageSrc(el);
    if (!src) return null;
    const img = document.createElement("img");
    img.src = absUrl(src);
    const alt = (el.getAttribute("alt") || el.getAttribute("aria-label") || fallbackAlt || "").trim();
    img.alt = alt;
    return img;
  }
  function parse2(element, { document }) {
    const cells = [];
    const items = [...element.querySelectorAll(".home-products__item")];
    items.forEach((item) => {
      const titleEl = item.querySelector(".product__title");
      const name = titleEl ? titleEl.textContent.replace(/\s+/g, " ").trim() : "";
      const imageCell = [];
      const mainImg = buildImage(document, item.querySelector("img.product__img"), name);
      if (mainImg) imageCell.push(mainImg);
      const hoverImg = buildImage(document, item.querySelector(".product__img-hover"), name ? `${name} side view` : "");
      if (hoverImg && (!mainImg || hoverImg.src !== mainImg.src)) imageCell.push(hoverImg);
      const textCell = [];
      const link = item.querySelector("a.product-link[href]") || item.querySelector("a[href]");
      const href = link ? link.getAttribute("href") : null;
      if (name) {
        const h3 = document.createElement("h3");
        if (href) {
          const a = document.createElement("a");
          a.href = href;
          a.textContent = name;
          h3.append(a);
        } else {
          h3.textContent = name;
        }
        textCell.push(h3);
      }
      const priceEl = item.querySelector(".product__price");
      const price = priceEl ? priceEl.textContent.replace(/\s+/g, " ").trim() : "";
      if (price) {
        const p = document.createElement("p");
        p.textContent = price;
        textCell.push(p);
      }
      if (imageCell.length || textCell.length) cells.push([imageCell, textCell]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-product", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/hero-banner.js
  var PLACEHOLDER_RE2 = /_(1x1|180x)(?=\.(?:png|jpe?g|gif|webp)(?:\?|$))/i;
  function absUrl2(src) {
    if (!src) return src;
    const s = src.trim();
    return s.startsWith("//") ? `https:${s}` : s;
  }
  function largestFromSet2(set) {
    if (!set) return null;
    const candidates = set.split(",").map((s) => s.trim()).filter(Boolean).map((entry) => {
      const [url, descriptor] = entry.split(/\s+/);
      return { url, w: parseInt((descriptor || "").replace(/[^\d]/g, ""), 10) || 0 };
    }).filter((c) => c.url);
    if (!candidates.length) return null;
    candidates.sort((a, b) => b.w - a.w);
    return candidates[0].url;
  }
  function isUsable2(src) {
    return !!src && !src.startsWith("data:") && !PLACEHOLDER_RE2.test(src);
  }
  function resolveImageSrc2(el) {
    if (!el) return null;
    const direct = [...el.querySelectorAll(":scope > img")].find((i) => isUsable2(i.getAttribute("src")));
    if (direct) return direct.getAttribute("src");
    const bgset = largestFromSet2(el.getAttribute("data-bgset"));
    if (bgset) return bgset;
    const source = el.querySelector("picture source[srcset], picture source[data-srcset]");
    const fromSource = source && largestFromSet2(source.getAttribute("data-srcset") || source.getAttribute("srcset"));
    if (fromSource) return fromSource;
    const style = el.getAttribute("style") || "";
    const m = style.match(/background-image\s*:\s*url\(\s*(?:&quot;|['"])?([^'")&]+)/i);
    if (m && isUsable2(m[1])) return m[1];
    const anyImg = [...el.querySelectorAll("img")].find((i) => isUsable2(i.getAttribute("src")));
    return anyImg ? anyImg.getAttribute("src") : null;
  }
  function parse3(element, { document }) {
    const imageCell = [];
    const bg = element.querySelector(".home-intro__bg") || element.querySelector(".home-intro__bg--cover");
    const src = resolveImageSrc2(bg);
    if (src) {
      const img = document.createElement("img");
      img.src = absUrl2(src);
      img.alt = (bg.getAttribute("aria-label") || "").trim();
      imageCell.push(img);
    }
    const contentCell = [];
    const textEl = element.querySelector(".home-intro__text");
    if (textEl) {
      const text = textEl.textContent.replace(/\s+/g, " ").trim();
      if (text) {
        const h2 = document.createElement("h2");
        h2.textContent = text;
        contentCell.push(h2);
      }
    }
    const ctas = [...element.querySelectorAll(".home-intro__link-wrap a[href]")];
    if (ctas.length) {
      const p = document.createElement("p");
      ctas.forEach((a, i) => {
        if (i > 0) p.append(document.createTextNode(" "));
        p.append(a);
      });
      contentCell.push(p);
    }
    const cells = [
      [imageCell],
      [contentCell]
    ];
    const block = WebImporter.Blocks.createBlock(document, { name: "hero-banner", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-location.js
  var PLACEHOLDER_RE3 = /_(1x1|180x)(?=\.(?:png|jpe?g|gif|webp)(?:\?|$))/i;
  function absUrl3(src) {
    if (!src) return src;
    const s = src.trim();
    return s.startsWith("//") ? `https:${s}` : s;
  }
  function largestFromSet3(set) {
    if (!set) return null;
    const candidates = set.split(",").map((s) => s.trim()).filter(Boolean).map((entry) => {
      const [url, descriptor] = entry.split(/\s+/);
      return { url, w: parseInt((descriptor || "").replace(/[^\d]/g, ""), 10) || 0 };
    }).filter((c) => c.url);
    if (!candidates.length) return null;
    candidates.sort((a, b) => b.w - a.w);
    return candidates[0].url;
  }
  function isUsable3(src) {
    return !!src && !src.startsWith("data:") && !PLACEHOLDER_RE3.test(src);
  }
  function resolveImageSrc3(el) {
    if (!el) return null;
    const direct = [...el.querySelectorAll(":scope > img")].find((i) => isUsable3(i.getAttribute("src")));
    if (direct) return direct.getAttribute("src");
    const bgset = largestFromSet3(el.getAttribute("data-bgset"));
    if (bgset) return bgset;
    const source = el.querySelector("picture source[srcset], picture source[data-srcset]");
    const fromSource = source && largestFromSet3(source.getAttribute("data-srcset") || source.getAttribute("srcset"));
    if (fromSource) return fromSource;
    const style = el.getAttribute("style") || "";
    const m = style.match(/background-image\s*:\s*url\(\s*(?:&quot;|['"])?([^'")&]+)/i);
    if (m && isUsable3(m[1])) return m[1];
    const anyImg = [...el.querySelectorAll("img")].find((i) => isUsable3(i.getAttribute("src")));
    return anyImg ? anyImg.getAttribute("src") : null;
  }
  function parse4(element, { document }) {
    const cells = [];
    const items = [...element.querySelectorAll(".o-layout__item")];
    items.forEach((item) => {
      const link = item.querySelector("a.home-image-grid__link[href]") || item.querySelector("a[href]");
      const href = link ? link.getAttribute("href") : null;
      const imageCell = [];
      const bg = item.querySelector(".home-image-grid__bg") || item.querySelector(".home-image-grid__bg--cover");
      const src = resolveImageSrc3(bg);
      if (src) {
        const img = document.createElement("img");
        img.src = absUrl3(src);
        img.alt = (bg.getAttribute("aria-label") || "").trim();
        imageCell.push(img);
      }
      const textCell = [];
      const titleEl = item.querySelector(".home-image-grid__title");
      if (titleEl) {
        const h3 = document.createElement("h3");
        const target = href ? document.createElement("a") : h3;
        if (href) target.href = href;
        const lines = titleEl.innerHTML.split(/<br\s*\/?>/i).map((part) => {
          const tmp = document.createElement("div");
          tmp.innerHTML = part;
          return tmp.textContent.replace(/\s+/g, " ").trim();
        }).filter(Boolean);
        lines.forEach((line, i) => {
          if (i > 0) target.append(document.createElement("br"));
          target.append(document.createTextNode(line));
        });
        if (href) h3.append(target);
        textCell.push(h3);
      }
      if (imageCell.length || textCell.length) cells.push([imageCell, textCell]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-location", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/oslocoffee-cleanup.js
  var PLACEHOLDER_SIZE_RE = /_(1x1|180x|\d+x\d*|\{width\}x)(?=\.(?:png|jpe?g|gif|webp)(?:\?|$))/i;
  var PLACEHOLDER_ONLY_RE = /_(1x1|180x)(?=\.(?:png|jpe?g|gif|webp)(?:\?|$))/i;
  function isPlaceholderSrc(src) {
    return !!src && PLACEHOLDER_ONLY_RE.test(src);
  }
  function toOriginalShopifySrc(src) {
    if (!src) return src;
    let out = src.replace(PLACEHOLDER_SIZE_RE, "");
    if (out.startsWith("//")) out = `https:${out}`;
    return out;
  }
  function largestFromSet4(set) {
    if (!set) return null;
    const candidates = set.split(",").map((s) => s.trim()).filter(Boolean).map((entry) => {
      const [url, descriptor] = entry.split(/\s+/);
      const w = parseInt((descriptor || "").replace(/[^\d]/g, ""), 10) || 0;
      return { url, w };
    }).filter((c) => c.url);
    if (!candidates.length) return null;
    candidates.sort((a, b) => b.w - a.w);
    return candidates[0].url;
  }
  function lazySourceFor(el) {
    const srcset = el.getAttribute("data-srcset") || el.getAttribute("data-bgset");
    const fromSet = largestFromSet4(srcset);
    if (fromSet) return fromSet;
    const dataSrc = el.getAttribute("data-src") || el.getAttribute("data-bg");
    if (dataSrc) return dataSrc.replace("{width}", "1200");
    const style = el.getAttribute("style") || "";
    const m = style.match(/background-image\s*:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
    return m ? m[1] : null;
  }
  function resolveLazyImages(element, document) {
    element.querySelectorAll("img").forEach((img) => {
      const lazy = lazySourceFor(img);
      const src = img.getAttribute("src") || "";
      if (lazy && (!src || isPlaceholderSrc(src) || src.startsWith("data:"))) {
        img.setAttribute("src", toOriginalShopifySrc(lazy));
      }
    });
    element.querySelectorAll(".img-lazyload, [data-bgset], [data-bg]").forEach((el) => {
      if (el.tagName === "IMG") return;
      const hasRealImg = [...el.querySelectorAll(":scope > img")].some((i) => !isPlaceholderSrc(i.getAttribute("src")));
      if (hasRealImg) return;
      const lazy = lazySourceFor(el);
      if (lazy) {
        const img = document.createElement("img");
        img.setAttribute("src", toOriginalShopifySrc(lazy));
        el.prepend(img);
      }
    });
    element.querySelectorAll(".img-lazyload").forEach((el) => {
      if (el.tagName === "IMG") return;
      const real = [...el.querySelectorAll(":scope > img")].find((i) => !isPlaceholderSrc(i.getAttribute("src")));
      if (!real) return;
      el.querySelectorAll("picture").forEach((pic) => {
        const pImg = pic.querySelector("img");
        if (!pImg || isPlaceholderSrc(pImg.getAttribute("src"))) pic.remove();
      });
    });
    element.querySelectorAll(".home-intro__bg--cover, .home-image-grid__bg--cover").forEach((cover) => {
      const sibling = cover.parentElement && cover.parentElement.querySelector(".home-intro__bg img, .home-image-grid__bg img");
      if (sibling) cover.remove();
    });
    element.querySelectorAll("img").forEach((img) => {
      const src = img.getAttribute("src");
      if (isPlaceholderSrc(src)) img.setAttribute("src", toOriginalShopifySrc(src));
      img.removeAttribute("data-src");
      img.removeAttribute("data-srcset");
      img.removeAttribute("data-widths");
      img.removeAttribute("data-sizes");
    });
    element.querySelectorAll("picture > source:not([srcset])").forEach((s) => s.remove());
  }
  function transform(hookName, element, payload) {
    const document = element.ownerDocument || payload && payload.document;
    if (hookName === "beforeTransform") {
      resolveLazyImages(element, document);
      WebImporter.DOMUtils.remove(element, [
        "#shopify-section-header .announcement",
        "#shopify-section-header .header-navs",
        "#shopify-section-header .js-heaver-navs",
        "#shopify-section-header .header-trigger",
        // Logo belongs to the EDS header (nav fragment), not the hero block
        "#shopify-section-header .header__logo",
        "#start-image"
      ]);
      element.querySelectorAll(".section__link a[href]").forEach((a) => {
        if (a.closest("strong, em")) return;
        const strong = document.createElement("strong");
        a.replaceWith(strong);
        strong.append(a);
      });
      WebImporter.DOMUtils.remove(element, [
        "#shopify-section-mobile-drawer",
        ".js-section__mobile-draw",
        "#shopify-section-footer",
        "#footer",
        "#shopify-section-promo-pop",
        ".js-promo-pop",
        "#shopify-section-age-checker",
        ".js-age-draw",
        ".search-draw",
        ".ajaxcart-draw",
        ".skip-link",
        ".theme-spinner",
        // Instagram: empty JS feed container and screen-reader-only link labels
        ".js-section__home-instagram .js-home-insta",
        ".home-insta-link > .u-hidden-visually"
      ]);
      WebImporter.DOMUtils.remove(element, [
        ".shopify-app-block",
        '[id^="shopify-block-"]',
        "#qikify-contactform",
        ".qikify-contactform-app",
        "#web-pixels-manager-sandbox-container",
        '[id^="web-pixel-sandbox"]',
        'img[src*="bat.bing.com"]',
        'img[src*="facebook.com/tr"]',
        'img[src*="google-analytics.com"]',
        'img[src*="doubleclick.net"]',
        'img[width="1"][height="1"]'
      ]);
      WebImporter.DOMUtils.remove(element, [
        "#shopify-pc__banner",
        ".shopify-pc__banner",
        "#shopify-privacy-banner",
        '[id*="cookie" i]',
        '[class*="cookie-banner" i]',
        '[id*="consent" i]',
        '[class*="consent" i]'
      ]);
    }
    if (hookName === "afterTransform") {
      WebImporter.DOMUtils.remove(element, [
        "script",
        "style",
        "noscript",
        "link",
        "iframe",
        "svg",
        "button.slick-arrow",
        ".slick-dots",
        ".u-hidden-visually:empty"
      ]);
      element.querySelectorAll("*").forEach((el) => {
        [...el.attributes].forEach((attr) => {
          const n = attr.name;
          if (n.startsWith("data-anim") || n.startsWith("data-track") || n.startsWith("data-gtm") || n.startsWith("data-ga") || n === "onclick" || n === "onload") {
            el.removeAttribute(n);
          }
        });
      });
    }
  }

  // tools/importer/transformers/oslocoffee-sections.js
  var MARKER = "data-excat-section-id";
  function findSectionElement(root, section) {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (const sel of selectors) {
      if (!sel) continue;
      try {
        const el = root.querySelector(sel);
        if (el) return el;
      } catch (e) {
      }
    }
    return null;
  }
  function transform2(hookName, element, payload) {
    const template = payload && payload.template;
    const sections = template && Array.isArray(template.sections) ? template.sections : [];
    if (sections.length < 2) return;
    const document = element.ownerDocument || payload.document;
    if (hookName === "beforeTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const el = findSectionElement(element, section);
        if (!el || !el.parentNode) continue;
        if (i === 0 && !section.style) continue;
        const hr = document.createElement("hr");
        if (section.style) hr.setAttribute(MARKER, section.id);
        el.parentNode.insertBefore(hr, el);
      }
    }
    if (hookName === "afterTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
        if (section.style) {
          const meta = WebImporter.Blocks.createBlock(document, {
            name: "Section Metadata",
            cells: { style: section.style }
          });
          const el = findSectionElement(element, section);
          if (el && el.parentNode) {
            el.after(meta);
          } else if (marker) {
            marker.after(meta);
          }
        }
        if (marker) {
          if (i === 0) marker.remove();
          else marker.removeAttribute(MARKER);
        }
      }
    }
  }

  // tools/importer/import-home.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "hero-video": parse,
    "cards-product": parse2,
    "hero-banner": parse3,
    "cards-location": parse4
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
