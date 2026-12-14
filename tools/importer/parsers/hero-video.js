/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-video (Oslo Coffee home #top).
 * Row 1: links to the video files (+ optional poster image)
 * Row 2: H1 heading + CTA links
 */
function toAbsoluteUrl(src, document) {
  if (!src) return src;
  if (src.startsWith('//')) return `https:${src}`;
  if (src.startsWith('/')) return `https://oslocoffee.com${src}`;
  return src;
}

export default function parse(element, { document }) {
  // Row 1: video links + optional poster
  const mediaCell = [];
  const sources = [...element.querySelectorAll('video source[src], video[src]')];
  const seen = new Set();
  sources.forEach((s) => {
    const href = toAbsoluteUrl(s.getAttribute('src'), document);
    if (!href || seen.has(href)) return;
    seen.add(href);
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = href;
    a.textContent = href;
    p.append(a);
    mediaCell.push(p);
  });

  const video = element.querySelector('video');
  const posterSrc = video && video.getAttribute('poster');
  const posterImg = element.querySelector('#start-image img, .banner__poster img');
  if (posterImg) {
    mediaCell.push(posterImg);
  } else if (posterSrc) {
    const img = document.createElement('img');
    img.src = toAbsoluteUrl(posterSrc, document);
    const desc = element.querySelector('#videoBannerDescription');
    img.alt = desc ? desc.textContent.trim() : '';
    mediaCell.push(img);
  }

  // Row 2: heading + CTAs
  const contentCell = [];
  const content = element.querySelector('.banner__content') || element;
  const sourceH1 = content.querySelector('h1');
  if (sourceH1) {
    const parts = [...sourceH1.querySelectorAll('p')]
      .map((p) => p.textContent.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    const text = parts.length
      ? parts.join(' ')
      : sourceH1.textContent.replace(/\s+/g, ' ').trim();
    if (text) {
      const h1 = document.createElement('h1');
      h1.textContent = text;
      contentCell.push(h1);
    }
  }
  const ctas = [...content.querySelectorAll(':scope > a[href], :scope > p > a[href]')];
  if (ctas.length) {
    const p = document.createElement('p');
    ctas.forEach((a, i) => {
      if (i > 0) p.append(document.createTextNode(' '));
      p.append(a);
    });
    contentCell.push(p);
  }

  const cells = [
    [mediaCell],
    [contentCell],
  ];

  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-video', cells });
  element.replaceWith(block);
}
