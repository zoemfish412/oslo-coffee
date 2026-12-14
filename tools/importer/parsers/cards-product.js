/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-product (Oslo Coffee home product carousel).
 * One row per product:
 *   cell 1: main product image (+ hover image as second image when present)
 *   cell 2: product name (heading linked to the product page), price line
 */
const PLACEHOLDER_RE = /_(1x1|180x)(?=\.(?:png|jpe?g|gif|webp)(?:\?|$))/i;

function absUrl(src) {
  if (!src) return src;
  const s = src.trim();
  if (s.startsWith('//')) return `https:${s}`;
  return s;
}

function largestFromSet(set) {
  if (!set) return null;
  const candidates = set.split(',').map((s) => s.trim()).filter(Boolean).map((entry) => {
    const [url, descriptor] = entry.split(/\s+/);
    return { url, w: parseInt((descriptor || '').replace(/[^\d]/g, ''), 10) || 0 };
  }).filter((c) => c.url);
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.w - a.w);
  return candidates[0].url;
}

function isUsable(src) {
  return !!src && !src.startsWith('data:') && !PLACEHOLDER_RE.test(src);
}

/** Resolve the real image URL of a lazy image container (img, bgset, picture, style). */
function resolveImageSrc(el) {
  if (!el) return null;
  if (el.tagName === 'IMG') {
    const src = el.getAttribute('src');
    if (isUsable(src)) return src;
    return largestFromSet(el.getAttribute('data-srcset') || el.getAttribute('srcset')) || src;
  }
  const direct = [...el.querySelectorAll(':scope > img')].find((i) => isUsable(i.getAttribute('src')));
  if (direct) return direct.getAttribute('src');
  const bgset = largestFromSet(el.getAttribute('data-bgset'));
  if (bgset) return bgset;
  const source = el.querySelector('picture source[srcset], picture source[data-srcset]');
  const fromSource = source && largestFromSet(source.getAttribute('data-srcset') || source.getAttribute('srcset'));
  if (fromSource) return fromSource;
  const style = el.getAttribute('style') || '';
  const m = style.match(/background-image\s*:\s*url\(\s*(?:&quot;|['"])?([^'")&]+)/i);
  if (m && isUsable(m[1])) return m[1];
  const anyImg = [...el.querySelectorAll('img')].find((i) => isUsable(i.getAttribute('src')));
  return anyImg ? anyImg.getAttribute('src') : null;
}

function buildImage(document, el, fallbackAlt) {
  const src = resolveImageSrc(el);
  if (!src) return null;
  const img = document.createElement('img');
  img.src = absUrl(src);
  const alt = (el.getAttribute('alt') || el.getAttribute('aria-label') || fallbackAlt || '').trim();
  img.alt = alt;
  return img;
}

export default function parse(element, { document }) {
  const cells = [];
  const items = [...element.querySelectorAll('.home-products__item')];

  items.forEach((item) => {
    const titleEl = item.querySelector('.product__title');
    const name = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : '';

    // image cell: main image + hover image
    const imageCell = [];
    const mainImg = buildImage(document, item.querySelector('img.product__img'), name);
    if (mainImg) imageCell.push(mainImg);
    const hoverImg = buildImage(document, item.querySelector('.product__img-hover'), name ? `${name} side view` : '');
    if (hoverImg && (!mainImg || hoverImg.src !== mainImg.src)) imageCell.push(hoverImg);

    // text cell
    const textCell = [];
    const link = item.querySelector('a.product-link[href]') || item.querySelector('a[href]');
    const href = link ? link.getAttribute('href') : null;
    if (name) {
      const h3 = document.createElement('h3');
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = name;
        h3.append(a);
      } else {
        h3.textContent = name;
      }
      textCell.push(h3);
    }
    const priceEl = item.querySelector('.product__price');
    const price = priceEl ? priceEl.textContent.replace(/\s+/g, ' ').trim() : '';
    if (price) {
      const p = document.createElement('p');
      p.textContent = price;
      textCell.push(p);
    }

    if (imageCell.length || textCell.length) cells.push([imageCell, textCell]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-product', cells });
  element.replaceWith(block);
}
