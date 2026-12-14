/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-banner (Oslo Coffee home subscription banner).
 * Row 1: background image
 * Row 2: banner text as heading + 'Subscribe Now' CTA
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
  // Row 1: background image (real lazy container, not the 1x1 cover placeholder)
  const imageCell = [];
  const bg = element.querySelector('.home-intro__bg') || element.querySelector('.home-intro__bg--cover');
  const src = resolveImageSrc(bg);
  if (src) {
    const img = document.createElement('img');
    img.src = absUrl(src);
    img.alt = (bg.getAttribute('aria-label') || '').trim();
    imageCell.push(img);
  }

  // Row 2: heading + CTA
  const contentCell = [];
  const textEl = element.querySelector('.home-intro__text');
  if (textEl) {
    const text = textEl.textContent.replace(/\s+/g, ' ').trim();
    if (text) {
      const h2 = document.createElement('h2');
      h2.textContent = text;
      contentCell.push(h2);
    }
  }
  const ctas = [...element.querySelectorAll('.home-intro__link-wrap a[href]')];
  if (ctas.length) {
    const p = document.createElement('p');
    ctas.forEach((a, i) => {
      if (i > 0) p.append(document.createTextNode(' '));
      p.append(a);
    });
    contentCell.push(p);
  }

  const cells = [
    [imageCell],
    [contentCell],
  ];

  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-banner', cells });
  element.replaceWith(block);
}
