/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-location (Oslo Coffee home location grid).
 * One row per location:
 *   cell 1: location photo
 *   cell 2: address (heading, line breaks kept) linked to the location page
 */
const PLACEHOLDER_RE = /_(1x1|180x)(?=\.(?:png|jpe?g|gif|webp)(?:\?|$))/i;

function absUrl(src) {
  if (!src) return src;
  const s = src.trim();
  return s.startsWith('//') ? `https:${s}` : s;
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

function resolveImageSrc(el) {
  if (!el) return null;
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

export default function parse(element, { document }) {
  const cells = [];
  const items = [...element.querySelectorAll('.o-layout__item')];

  items.forEach((item) => {
    const link = item.querySelector('a.home-image-grid__link[href]') || item.querySelector('a[href]');
    const href = link ? link.getAttribute('href') : null;

    // image cell
    const imageCell = [];
    const bg = item.querySelector('.home-image-grid__bg') || item.querySelector('.home-image-grid__bg--cover');
    const src = resolveImageSrc(bg);
    if (src) {
      const img = document.createElement('img');
      img.src = absUrl(src);
      img.alt = (bg.getAttribute('aria-label') || '').trim();
      imageCell.push(img);
    }

    // text cell: address heading linked to location page
    const textCell = [];
    const titleEl = item.querySelector('.home-image-grid__title');
    if (titleEl) {
      const h3 = document.createElement('h3');
      const target = href ? document.createElement('a') : h3;
      if (href) target.href = href;
      const lines = titleEl.innerHTML.split(/<br\s*\/?>/i)
        .map((part) => {
          const tmp = document.createElement('div');
          tmp.innerHTML = part;
          return tmp.textContent.replace(/\s+/g, ' ').trim();
        })
        .filter(Boolean);
      lines.forEach((line, i) => {
        if (i > 0) target.append(document.createElement('br'));
        target.append(document.createTextNode(line));
      });
      if (href) h3.append(target);
      textCell.push(h3);
    }

    if (imageCell.length || textCell.length) cells.push([imageCell, textCell]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-location', cells });
  element.replaceWith(block);
}
