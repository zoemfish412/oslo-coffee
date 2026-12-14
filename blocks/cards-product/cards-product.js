import { createOptimizedPicture } from '../../scripts/aem.js';

function optimize(block) {
  block.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });
}

/**
 * Mobile slider pagination (the source shows slick dots below 768px).
 * The list itself scrolls natively with scroll-snap; the dots only jump to a slide
 * and mirror the current one. They are hidden by CSS once the grid layout applies.
 */
function addDots(block, list) {
  const items = [...list.children];
  if (items.length < 2) return;

  const nav = document.createElement('div');
  nav.className = 'cards-product-dots';
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', 'Choose a product to show');

  const dots = items.map((item, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'cards-product-dot';
    dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
    nav.append(dot);
    return dot;
  });

  const setActive = (index) => {
    dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
      if (i === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  };

  const currentIndex = () => {
    const listBox = list.getBoundingClientRect();
    const center = listBox.left + listBox.width / 2;
    let best = 0;
    let bestDistance = Infinity;
    items.forEach((item, i) => {
      const box = item.getBoundingClientRect();
      const distance = Math.abs(box.left + box.width / 2 - center);
      if (distance < bestDistance) {
        best = i;
        bestDistance = distance;
      }
    });
    return best;
  };

  nav.addEventListener('click', (e) => {
    const dot = e.target.closest('.cards-product-dot');
    if (!dot) return;
    const item = items[dots.indexOf(dot)];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({
      left: item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2,
      behavior: reduce ? 'auto' : 'smooth',
    });
  });

  let frame;
  list.addEventListener('scroll', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => setActive(currentIndex()));
  }, { passive: true });

  setActive(0);
  block.append(nav);
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-product-list';

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-product-card';
    while (row.firstElementChild) li.append(row.firstElementChild);

    [...li.children].forEach((div) => {
      const onlyMedia = div.querySelector('picture') && !div.textContent.trim();
      div.className = onlyMedia ? 'cards-product-card-image' : 'cards-product-card-body';
    });

    // a second image in the image cell becomes the hover image
    const imageCell = li.querySelector('.cards-product-card-image');
    if (imageCell) {
      const pictures = imageCell.querySelectorAll('picture');
      if (pictures.length > 1) {
        li.classList.add('has-hover-image');
        pictures[0].classList.add('cards-product-primary');
        pictures[1].classList.add('cards-product-hover');
      }
    }

    // link the image to the product page when the body has a link
    const body = li.querySelector('.cards-product-card-body');
    const link = body?.querySelector('a[href]');
    if (imageCell && link) {
      const a = document.createElement('a');
      a.href = link.href;
      a.tabIndex = -1;
      a.setAttribute('aria-hidden', 'true');
      a.className = 'cards-product-image-link';
      while (imageCell.firstChild) a.append(imageCell.firstChild);
      imageCell.append(a);
    }

    // treat a paragraph that starts with a currency value as the price
    body?.querySelectorAll('p').forEach((p) => {
      if (/^\s*[$€£¥]\s?\d|^\s*\d+[.,]\d{2}\s*[$€£¥]/.test(p.textContent)) {
        p.classList.add('cards-product-price');
      }
    });

    ul.append(li);
  });

  optimize(ul);
  block.replaceChildren(ul);
  addDots(block, ul);
}
