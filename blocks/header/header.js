// media query match that indicates the desktop header layout
const isDesktop = window.matchMedia('(width >= 900px)');

// announcement carousel timing (source: fade 500ms, advance every 4s)
const SLIDE_INTERVAL = 4000;

/**
 * Fetches the nav fragment. Metadata-independent dual fetch:
 * /content/nav.plain.html (local preview) first, then /nav.plain.html (DA/EDS).
 * @returns {Promise<{html: string, url: string}|null>}
 */
async function fetchNav() {
  let resp = await fetch('/content/nav.plain.html');
  if (!resp.ok) resp = await fetch('/nav.plain.html');
  if (!resp.ok) return null;
  return { html: await resp.text(), url: resp.url };
}

/**
 * Resolves relative image paths against the fragment URL so they work at every page depth.
 * @param {Element} root fragment root
 * @param {string} baseUrl URL the fragment was fetched from
 */
function resolveImages(root, baseUrl) {
  root.querySelectorAll('img[src]').forEach((img) => {
    img.src = new URL(img.getAttribute('src'), baseUrl).href;
  });
}

/**
 * True when the element holds images only (no text).
 * @param {Element} el element
 * @returns {boolean}
 */
function isImageOnly(el) {
  return !!el.querySelector('img') && !el.textContent.trim();
}

/**
 * Builds the rotating announcement bar (fade carousel with dots + autoplay toggle).
 * Slides = text paragraphs; an image-only paragraph supplies the pause / play icons.
 * @param {Element} section fragment section
 * @returns {Element}
 */
function buildAnnouncement(section) {
  const bar = document.createElement('div');
  bar.className = 'nav-announcement';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-roledescription', 'carousel');
  bar.setAttribute('aria-label', 'Announcements');

  const track = document.createElement('div');
  track.className = 'nav-announcement-track';
  const children = [...section.children];
  const iconRow = children.find(isImageOnly);
  const slides = children.filter((p) => p !== iconRow && p.textContent.trim());
  slides.forEach((p, i) => {
    const slide = document.createElement('div');
    slide.className = 'nav-announcement-slide';
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'slide');
    slide.setAttribute('aria-label', `${i + 1} of ${slides.length}`);
    slide.append(p);
    track.append(slide);
  });
  bar.append(track);
  if (slides.length < 2) {
    track.firstElementChild?.classList.add('is-active');
    return bar;
  }

  const dots = document.createElement('ul');
  dots.className = 'nav-announcement-dots';
  const dotButtons = slides.map((_, i) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', `Go to slide ${i + 1}`);
    li.append(button);
    dots.append(li);
    return button;
  });
  bar.append(dots);

  let current = 0;
  let timer = null;
  let paused = false;
  const show = (index) => {
    current = (index + slides.length) % slides.length;
    [...track.children].forEach((slide, i) => {
      const active = i === current;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      slide.querySelectorAll('a').forEach((a) => { a.tabIndex = active ? 0 : -1; });
      dotButtons[i].parentElement.classList.toggle('is-active', active);
      dotButtons[i].setAttribute('aria-current', active ? 'true' : 'false');
    });
  };
  const stop = () => {
    clearInterval(timer);
    timer = null;
  };
  const start = () => {
    stop();
    if (!paused) timer = setInterval(() => show(current + 1), SLIDE_INTERVAL);
  };
  dotButtons.forEach((button, i) => button.addEventListener('click', () => {
    show(i);
    start();
  }));

  // autoplay toggle: first icon = pause, second icon = play
  const icons = iconRow ? [...iconRow.querySelectorAll('img')] : [];
  const labels = icons.map((img) => img.alt);
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'nav-announcement-toggle';
  icons.forEach((img, i) => {
    img.classList.add(i === 0 ? 'nav-announcement-pause' : 'nav-announcement-play');
    img.alt = '';
    toggle.append(img);
  });
  const syncToggle = () => {
    toggle.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-label', (paused ? labels[1] : labels[0]) || (paused ? 'Play' : 'Pause'));
  };
  toggle.addEventListener('click', () => {
    paused = !paused;
    syncToggle();
    start();
  });
  syncToggle();
  bar.append(toggle);

  // pause while hovered or focused, like the source carousel
  track.addEventListener('mouseenter', stop);
  track.addEventListener('mouseleave', start);
  track.addEventListener('focusin', stop);
  track.addEventListener('focusout', start);

  show(0);
  start();
  return bar;
}

/**
 * Builds the brand (logo) area.
 * @param {Element} section fragment section
 * @returns {Element}
 */
function buildBrand(section) {
  const brand = document.createElement('div');
  brand.className = 'nav-brand';
  const link = section.querySelector('a');
  if (link) {
    if (!link.getAttribute('aria-label')) {
      link.setAttribute('aria-label', link.querySelector('img')?.alt || 'Home');
    }
    brand.append(link);
  } else {
    brand.append(...section.childNodes);
  }
  return brand;
}

/**
 * Builds a navigation landmark from the first list in a fragment section.
 * Links that carry an icon keep their text for assistive technology only.
 * @param {Element} section fragment section
 * @param {string} className class for the landmark
 * @param {string} label accessible name
 * @returns {Element}
 */
function buildNavList(section, className, label) {
  const nav = document.createElement('nav');
  nav.className = className;
  nav.setAttribute('aria-label', label);
  const list = section.querySelector('ul');
  if (list) nav.append(list);
  nav.querySelectorAll('a').forEach((a) => {
    if (!a.querySelector('img')) return;
    a.classList.add('nav-icon-link');
    [...a.childNodes].forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
        const span = document.createElement('span');
        span.className = 'nav-visually-hidden';
        span.textContent = node.textContent.trim();
        node.replaceWith(span);
      }
    });
  });
  return nav;
}

/**
 * Builds a modal dialog from a fragment section that starts with a heading.
 * @param {Element} section fragment section
 * @param {number} index dialog index (for unique ids)
 * @returns {HTMLDialogElement}
 */
function buildDialog(section, index) {
  const dialog = document.createElement('dialog');
  dialog.className = 'nav-dialog';
  const panel = document.createElement('div');
  panel.className = 'nav-dialog-panel';

  const head = document.createElement('div');
  head.className = 'nav-dialog-head';
  const heading = section.firstElementChild;
  heading.id = `nav-dialog-title-${index}`;
  dialog.setAttribute('aria-labelledby', heading.id);
  head.append(heading);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'nav-dialog-close';
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', () => dialog.close());
  head.append(close);

  const body = document.createElement('div');
  body.className = 'nav-dialog-body';
  [...section.children].forEach((child) => {
    const link = child.querySelector('a');
    if (isImageOnly(child)) child.classList.add('nav-dialog-icon');
    else if (link && child.textContent.trim() === link.textContent.trim()) child.classList.add('nav-dialog-action');
    body.append(child);
  });

  panel.append(head, body);
  dialog.append(panel);

  // clicking the backdrop (outside the panel) closes the dialog
  dialog.addEventListener('click', (e) => {
    if (!panel.contains(e.target)) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('nav-dialog-open');
  });
  return dialog;
}

/**
 * Wires a link to open a dialog instead of navigating.
 * @param {HTMLAnchorElement} link trigger link
 * @param {HTMLDialogElement} dialog dialog to open
 */
function attachDialog(link, dialog) {
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', (e) => {
    e.preventDefault();
    document.documentElement.classList.add('nav-dialog-open');
    dialog.showModal();
  });
  dialog.addEventListener('close', () => link.focus());
}

/**
 * Finds the header link a dialog belongs to: the link whose label appears in the dialog heading.
 * @param {Element} root header root
 * @param {HTMLDialogElement} dialog dialog
 * @returns {HTMLAnchorElement|undefined}
 */
function findDialogTrigger(root, dialog) {
  const title = (dialog.querySelector('.nav-dialog-head > :first-child')?.textContent || '').trim().toLowerCase();
  if (!title) return undefined;
  return [...root.querySelectorAll('nav a')].find((a) => {
    const text = a.textContent.trim().toLowerCase();
    return text && title.includes(text);
  });
}

/**
 * Turns a paragraph whose only link points at a search page into a search form.
 * The link text becomes the placeholder; an image in the link becomes the submit icon.
 * @param {Element} p paragraph holding the search link
 * @returns {HTMLFormElement}
 */
function buildSearchForm(p) {
  const link = p.querySelector('a');
  const url = new URL(link.href, window.location.href);
  const form = document.createElement('form');
  form.className = 'nav-drawer-search';
  form.setAttribute('role', 'search');
  form.action = url.pathname;
  form.method = 'get';
  const placeholder = link.textContent.trim();
  const input = document.createElement('input');
  input.type = 'search';
  input.name = 'q';
  input.placeholder = placeholder;
  input.setAttribute('aria-label', placeholder);
  const submit = document.createElement('button');
  submit.type = 'submit';
  const icon = link.querySelector('img');
  if (icon) {
    submit.setAttribute('aria-label', icon.alt || 'Search');
    icon.alt = '';
    submit.append(icon);
  }
  form.append(input, submit);
  return form;
}

/**
 * Builds the small-screen slide-in drawer from a fragment section.
 * First image-only paragraph = hamburger / close icons; first list = menu links;
 * a search link becomes a search form; heading + text + list = drawer footer;
 * a trailing image-only paragraph = drawer image.
 * @param {Element} section fragment section
 * @returns {{drawer: Element, overlay: Element, openIcon: Element|null}}
 */
function buildDrawer(section) {
  const children = [...section.children];
  const iconRow = children.find(isImageOnly);
  const icons = iconRow ? [...iconRow.querySelectorAll('img')] : [];

  const drawer = document.createElement('div');
  drawer.className = 'nav-panel nav-drawer';
  drawer.id = 'nav-drawer';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-label', icons[0]?.alt || 'Menu');
  drawer.setAttribute('aria-hidden', 'true');

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'nav-drawer-close';
  close.setAttribute('aria-label', icons[1]?.alt || 'Close');
  if (icons[1]) {
    icons[1].alt = '';
    close.append(icons[1]);
  }

  const body = document.createElement('div');
  body.className = 'nav-panel-body';
  const footer = document.createElement('div');
  footer.className = 'nav-drawer-footer';
  let menuDone = false;
  children.forEach((child) => {
    if (child === iconRow) return;
    const link = child.querySelector('a');
    if (child.tagName === 'UL' && !menuDone) {
      menuDone = true;
      const nav = document.createElement('nav');
      nav.className = 'nav-drawer-nav';
      nav.setAttribute('aria-label', drawer.getAttribute('aria-label'));
      nav.append(child);
      body.append(nav);
    } else if (link && /\/search\/?$/.test(new URL(link.href, window.location.href).pathname)) {
      body.append(buildSearchForm(child));
    } else if (isImageOnly(child) && !link) {
      child.classList.add('nav-drawer-image');
      body.append(child);
    } else {
      if (child.tagName === 'UL') child.classList.add('nav-drawer-social');
      footer.append(child);
    }
  });
  const image = body.querySelector('.nav-drawer-image');
  if (footer.children.length) body.insertBefore(footer, image);
  drawer.append(close, body);

  const overlay = document.createElement('div');
  overlay.className = 'nav-drawer-overlay';
  return {
    drawer, overlay, close, openIcon: icons[0] || null,
  };
}

/**
 * loads and decorates the header
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const nav = await fetchNav();
  if (!nav) return;

  const fragment = document.createElement('div');
  fragment.innerHTML = nav.html;
  resolveImages(fragment, nav.url);
  const sections = [...fragment.children].filter((el) => el.tagName === 'DIV');

  // classify sections by content: heading-led = dialog; a section that is just one list = a nav
  // row; a list plus other content = the small-screen drawer; logo link = brand; text before
  // the brand = announcement bar
  const isDialog = (s) => !!s.firstElementChild?.matches('h1, h2, h3, h4, h5, h6');
  const isList = (s) => s.children.length === 1 && s.firstElementChild.tagName === 'UL';
  const isDrawer = (s) => !isDialog(s) && !isList(s) && !!s.querySelector(':scope > ul');
  const brandIndex = sections.findIndex((s) => !isDialog(s) && !s.querySelector('ul') && s.querySelector('a img'));
  const announcements = sections.filter((s, i) => i < brandIndex && !s.querySelector('ul') && !isDialog(s));
  const lists = sections.filter(isList);
  const dialogs = sections.filter(isDialog);
  const drawerSection = sections.find(isDrawer);

  block.textContent = '';
  const wrapper = document.createElement('div');
  wrapper.className = 'nav-wrapper';
  announcements.forEach((s) => wrapper.append(buildAnnouncement(s)));

  const bar = document.createElement('div');
  bar.className = 'nav-bar';
  bar.id = 'nav';
  if (brandIndex >= 0) bar.append(buildBrand(sections[brandIndex]));

  const menus = document.createElement('div');
  menus.className = 'nav-menus';
  // source order: account (secondary) navigation first, then main navigation
  const navLabels = [['nav-tools', 'Account Navigation'], ['nav-sections', 'Main Navigation']];
  lists.forEach((s, i) => {
    const [cls, label] = navLabels[i] || [`nav-list-${i}`, 'Navigation'];
    menus.append(buildNavList(s, cls, label));
  });
  bar.append(menus);
  wrapper.append(bar);

  // small-screen drawer (source: magnific-popup .mobile-draw sliding in from the left)
  let closeDrawer = () => {};
  if (drawerSection) {
    const {
      drawer, overlay, close, openIcon,
    } = buildDrawer(drawerSection);
    const hamburger = document.createElement('div');
    hamburger.className = 'nav-hamburger';
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls', drawer.id);
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Open navigation');
    if (openIcon) {
      openIcon.alt = '';
      button.append(openIcon);
    }
    hamburger.append(button);
    bar.append(hamburger);

    let closeTimer;
    const setOpen = (open) => {
      clearTimeout(closeTimer);
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.documentElement.classList.toggle('nav-drawer-open', open);
      if (open) {
        drawer.classList.remove('is-closing');
        drawer.classList.add('is-open');
        overlay.classList.add('is-open');
        close.focus();
      } else if (drawer.classList.contains('is-open')) {
        drawer.classList.replace('is-open', 'is-closing');
        overlay.classList.remove('is-open');
        closeTimer = setTimeout(() => drawer.classList.remove('is-closing'), 200);
      }
    };
    closeDrawer = (restoreFocus) => {
      if (button.getAttribute('aria-expanded') !== 'true') return;
      setOpen(false);
      if (restoreFocus) button.focus();
    };
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    close.addEventListener('click', () => closeDrawer(true));
    overlay.addEventListener('click', () => closeDrawer(true));
    wrapper.append(overlay, drawer);
  }

  dialogs.forEach((s, i) => {
    const dialog = buildDialog(s, i);
    wrapper.append(dialog);
    const trigger = findDialogTrigger(bar, dialog);
    if (trigger) attachDialog(trigger, dialog);
  });

  block.append(wrapper);

  // the logo + nav rows overlay a hero that starts the page; without one, use a solid bar
  const firstSection = document.querySelector('main > .section:first-child, main > div:first-child');
  block.classList.toggle('header-solid', !firstSection?.querySelector('[class*="hero"]'));

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') closeDrawer(true);
  });
  // crossing between layouts: close the drawer on desktop, close desktop-only dialogs on mobile
  isDesktop.addEventListener('change', () => {
    closeDrawer(false);
    if (!isDesktop.matches) wrapper.querySelectorAll('dialog[open]').forEach((d) => d.close());
  });
}
