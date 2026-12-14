/* eslint-disable */
/* global WebImporter */

/**
 * Oslo Coffee (Shopify) cleanup transformer.
 *
 * beforeTransform:
 *   - resolve lazy-load placeholder images (_1x1 / _180x / data-src / data-bgset)
 *     to the real image source, and drop duplicate placeholder copies
 *   - remove global chrome (nav, announcement bar, mobile drawer, footer,
 *     promo pop-up, age checker, search/cart drawers, app blocks)
 *     while keeping the #top hero video and .banner__content
 * afterTransform:
 *   - remove remaining non-authorable elements (scripts, iframes, tracking,
 *     link/style/noscript) and tracking attributes
 *   - HTML comments are intentionally NOT removed here
 */

const PLACEHOLDER_SIZE_RE = /_(1x1|180x|\d+x\d*|\{width\}x)(?=\.(?:png|jpe?g|gif|webp)(?:\?|$))/i;
const PLACEHOLDER_ONLY_RE = /_(1x1|180x)(?=\.(?:png|jpe?g|gif|webp)(?:\?|$))/i;

function isPlaceholderSrc(src) {
  return !!src && PLACEHOLDER_ONLY_RE.test(src);
}

/** Strip the Shopify size suffix to get the original (full size) image. */
function toOriginalShopifySrc(src) {
  if (!src) return src;
  let out = src.replace(PLACEHOLDER_SIZE_RE, '');
  if (out.startsWith('//')) out = `https:${out}`;
  return out;
}

/** Pick the largest candidate from a srcset / bgset string. */
function largestFromSet(set) {
  if (!set) return null;
  const candidates = set
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const [url, descriptor] = entry.split(/\s+/);
      const w = parseInt((descriptor || '').replace(/[^\d]/g, ''), 10) || 0;
      return { url, w };
    })
    .filter((c) => c.url);
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.w - a.w);
  return candidates[0].url;
}

function lazySourceFor(el) {
  const srcset = el.getAttribute('data-srcset') || el.getAttribute('data-bgset');
  const fromSet = largestFromSet(srcset);
  if (fromSet) return fromSet;
  const dataSrc = el.getAttribute('data-src') || el.getAttribute('data-bg');
  if (dataSrc) return dataSrc.replace('{width}', '1200');
  const style = el.getAttribute('style') || '';
  const m = style.match(/background-image\s*:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
  return m ? m[1] : null;
}

function resolveLazyImages(element, document) {
  // 1. <img> with lazy attributes -> real src
  element.querySelectorAll('img').forEach((img) => {
    const lazy = lazySourceFor(img);
    const src = img.getAttribute('src') || '';
    if (lazy && (!src || isPlaceholderSrc(src) || src.startsWith('data:'))) {
      img.setAttribute('src', toOriginalShopifySrc(lazy));
    }
  });

  // 2. lazy background containers without an <img> -> create one
  element.querySelectorAll('.img-lazyload, [data-bgset], [data-bg]').forEach((el) => {
    if (el.tagName === 'IMG') return;
    const hasRealImg = [...el.querySelectorAll(':scope > img')]
      .some((i) => !isPlaceholderSrc(i.getAttribute('src')));
    if (hasRealImg) return;
    const lazy = lazySourceFor(el);
    if (lazy) {
      const img = document.createElement('img');
      img.setAttribute('src', toOriginalShopifySrc(lazy));
      el.prepend(img);
    }
  });

  // 3. Inside lazy containers that already hold a real image, drop the
  //    duplicate <picture> holding the low-res placeholder copy.
  element.querySelectorAll('.img-lazyload').forEach((el) => {
    if (el.tagName === 'IMG') return;
    const real = [...el.querySelectorAll(':scope > img')]
      .find((i) => !isPlaceholderSrc(i.getAttribute('src')));
    if (!real) return;
    el.querySelectorAll('picture').forEach((pic) => {
      const pImg = pic.querySelector('img');
      if (!pImg || isPlaceholderSrc(pImg.getAttribute('src'))) pic.remove();
    });
  });

  // 4. "__bg--cover" wrappers only hold a 1x1 placeholder of the same image
  //    that the sibling lazy bg container renders. Remove when redundant.
  element.querySelectorAll('.home-intro__bg--cover, .home-image-grid__bg--cover').forEach((cover) => {
    const sibling = cover.parentElement
      && cover.parentElement.querySelector('.home-intro__bg img, .home-image-grid__bg img');
    if (sibling) cover.remove();
  });

  // 5. Remaining placeholder-sized Shopify images -> original size
  element.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (isPlaceholderSrc(src)) img.setAttribute('src', toOriginalShopifySrc(src));
    img.removeAttribute('data-src');
    img.removeAttribute('data-srcset');
    img.removeAttribute('data-widths');
    img.removeAttribute('data-sizes');
  });

  // empty <source> elements left inside <picture> carry nothing authorable
  element.querySelectorAll('picture > source:not([srcset])').forEach((s) => s.remove());
}

export default function transform(hookName, element, payload) {
  const document = element.ownerDocument || (payload && payload.document);

  if (hookName === 'beforeTransform') {
    resolveLazyImages(element, document);

    // Header: keep #top hero (video + .banner__content); drop nav + announcement
    WebImporter.DOMUtils.remove(element, [
      '#shopify-section-header .announcement',
      '#shopify-section-header .header-navs',
      '#shopify-section-header .js-heaver-navs',
      '#shopify-section-header .header-trigger',
      // Logo belongs to the EDS header (nav fragment), not the hero block
      '#shopify-section-header .header__logo',
      '#start-image',
    ]);

    // Standalone section CTA links (e.g. "Shop Coffee" under the products) are buttons on the
    // source: author them bold so EDS decorateButtons turns them into buttons.
    element.querySelectorAll('.section__link a[href]').forEach((a) => {
      if (a.closest('strong, em')) return;
      const strong = document.createElement('strong');
      a.replaceWith(strong);
      strong.append(a);
    });

    // Global chrome, drawers, pop-ups
    WebImporter.DOMUtils.remove(element, [
      '#shopify-section-mobile-drawer',
      '.js-section__mobile-draw',
      '#shopify-section-footer',
      '#footer',
      '#shopify-section-promo-pop',
      '.js-promo-pop',
      '#shopify-section-age-checker',
      '.js-age-draw',
      '.search-draw',
      '.ajaxcart-draw',
      '.skip-link',
      '.theme-spinner',
      // Instagram: empty JS feed container and screen-reader-only link labels
      '.js-section__home-instagram .js-home-insta',
      '.home-insta-link > .u-hidden-visually',
    ]);

    // Third-party app blocks / tracking sandboxes
    WebImporter.DOMUtils.remove(element, [
      '.shopify-app-block',
      '[id^="shopify-block-"]',
      '#qikify-contactform',
      '.qikify-contactform-app',
      '#web-pixels-manager-sandbox-container',
      '[id^="web-pixel-sandbox"]',
      'img[src*="bat.bing.com"]',
      'img[src*="facebook.com/tr"]',
      'img[src*="google-analytics.com"]',
      'img[src*="doubleclick.net"]',
      'img[width="1"][height="1"]',
    ]);

    // Cookie / consent banners
    WebImporter.DOMUtils.remove(element, [
      '#shopify-pc__banner',
      '.shopify-pc__banner',
      '#shopify-privacy-banner',
      '[id*="cookie" i]',
      '[class*="cookie-banner" i]',
      '[id*="consent" i]',
      '[class*="consent" i]',
    ]);
  }

  if (hookName === 'afterTransform') {
    WebImporter.DOMUtils.remove(element, [
      'script',
      'style',
      'noscript',
      'link',
      'iframe',
      'svg',
      'button.slick-arrow',
      '.slick-dots',
      '.u-hidden-visually:empty',
    ]);

    // Strip tracking / framework attributes
    element.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach((attr) => {
        const n = attr.name;
        if (
          n.startsWith('data-anim')
          || n.startsWith('data-track')
          || n.startsWith('data-gtm')
          || n.startsWith('data-ga')
          || n === 'onclick'
          || n === 'onload'
        ) {
          el.removeAttribute(n);
        }
      });
    });
  }
}
