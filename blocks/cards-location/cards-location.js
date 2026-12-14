import { createOptimizedPicture } from '../../scripts/aem.js';

function optimize(block) {
  block.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });
}

/**
 * Source fades each photo in once its lazy image has loaded (opacity 0 -> 1, 0.5s ease-in).
 * Only images still loading are hidden, and only when motion is allowed; load or error
 * always reveals them, so a failed script or reduced motion leaves every photo visible.
 */
function fadeInOnLoad(block) {
  const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  block.querySelectorAll('.cards-location-card-image img').forEach((img) => {
    if (!img.hasAttribute('loading')) img.loading = 'lazy';
    if (!motionOk || img.complete) return;
    img.classList.add('is-loading');
    const reveal = () => img.classList.remove('is-loading');
    img.addEventListener('load', reveal, { once: true });
    img.addEventListener('error', reveal, { once: true });
  });
}

export default function decorate(block) {
  const ul = document.createElement('ul');

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-location-card';
    while (row.firstElementChild) li.append(row.firstElementChild);

    [...li.children].forEach((div) => {
      const onlyMedia = div.querySelector('picture') && !div.textContent.trim();
      div.className = onlyMedia ? 'cards-location-card-image' : 'cards-location-card-body';
    });

    // a single link in the caption makes the whole tile clickable
    const links = li.querySelectorAll('.cards-location-card-body a[href]');
    if (links.length === 1) {
      li.classList.add('is-linked');
      links[0].classList.add('cards-location-link');
      links[0].classList.remove('button');
      links[0].closest('.button-container')?.classList.remove('button-container');
    }

    ul.append(li);
  });

  optimize(ul);
  block.replaceChildren(ul);
  fadeInOnLoad(ul);
}
