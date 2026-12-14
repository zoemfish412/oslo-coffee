/**
 * Fetches the footer fragment. Metadata-independent dual fetch:
 * /content/footer.plain.html (local preview) first, then /footer.plain.html (DA/EDS).
 * @returns {Promise<{html: string, url: string}|null>}
 */
async function fetchFooter() {
  let resp = await fetch('/content/footer.plain.html');
  if (!resp.ok) resp = await fetch('/footer.plain.html');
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

const HEADINGS = ':scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > h5, :scope > h6';

/**
 * True when the element holds images only (no text).
 * @param {Element} el element
 * @returns {boolean}
 */
function isImageOnly(el) {
  return !!el.querySelector('img') && !el.textContent.trim();
}

/**
 * True when every item of the list is a link wrapping only an image (icon list).
 * @param {Element} ul list
 * @returns {boolean}
 */
function isIconList(ul) {
  const items = [...ul.children];
  return items.length > 0 && items.every((li) => {
    const a = li.querySelector(':scope > a');
    return a && isImageOnly(a);
  });
}

/**
 * True when the list carries plain text items only (form field labels).
 * @param {Element} ul list
 * @returns {boolean}
 */
function isFieldList(ul) {
  const items = [...ul.children];
  return items.length > 0 && items.every((li) => !li.querySelector('a, img') && li.textContent.trim());
}

/**
 * Creates a visually hidden text span (screen-reader only).
 * @param {string} text text
 * @returns {Element}
 */
function srOnly(text) {
  const span = document.createElement('span');
  span.className = 'footer-sr-only';
  span.textContent = text;
  return span;
}

/**
 * Turns an icon list into circular icon links. The icon image becomes a CSS mask so it
 * follows the link colour on hover; its alt text stays as the accessible link name.
 * @param {Element} ul icon list
 */
function decorateIconList(ul) {
  ul.classList.add('footer-social');
  ul.querySelectorAll(':scope > li > a').forEach((a) => {
    const img = a.querySelector('img');
    a.classList.add('footer-social-link');
    if (new URL(a.href, window.location.href).origin !== window.location.origin) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    const icon = document.createElement('span');
    icon.className = 'footer-social-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.style.setProperty('--footer-icon', `url("${img.src}")`);
    a.replaceChildren(icon, srOnly(img.alt));
  });
}

/**
 * Builds the inline signup form from a section: list items = field labels,
 * first paragraph after the list = submit label, next paragraph = status message.
 * Submission never posts anywhere; it shows the status message instead.
 * @param {Element} section fragment section
 * @param {number} index section index (unique ids)
 */
function buildForm(section, index) {
  const list = [...section.querySelectorAll(':scope > ul')].find(isFieldList);
  const paragraphs = [...section.querySelectorAll(':scope > p')];
  const [submitP, messageP] = paragraphs;

  const form = document.createElement('form');
  form.className = 'footer-form';
  form.noValidate = true;

  const fields = document.createElement('div');
  fields.className = 'footer-form-fields';
  [...list.children].forEach((li, i) => {
    const text = li.textContent.trim();
    const id = `footer-form-${index}-field-${i}`;
    const label = document.createElement('label');
    label.className = 'footer-sr-only';
    label.htmlFor = id;
    label.textContent = text;
    const input = document.createElement('input');
    input.id = id;
    input.className = 'footer-form-input';
    input.type = /e-?mail/i.test(text) ? 'email' : 'text';
    input.name = text.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    input.placeholder = text;
    input.autocapitalize = 'off';
    input.setAttribute('autocorrect', 'off');
    if (input.type === 'email') input.autocomplete = 'email';
    fields.append(label, input);
  });

  const button = document.createElement('button');
  button.type = 'submit';
  button.className = 'footer-form-submit';
  button.textContent = submitP ? submitP.textContent.trim() : '';

  const status = document.createElement('p');
  status.className = 'footer-form-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const message = messageP ? messageP.textContent.trim() : '';

  form.append(fields, button, status);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const inputs = [...form.querySelectorAll('input')];
    if (!inputs.some((input) => input.value.trim())) return;
    const email = form.querySelector('input[type="email"]');
    if (email && email.value.trim() && !email.checkValidity()) {
      email.reportValidity();
      return;
    }
    status.textContent = message;
    form.classList.add('is-submitted');
    form.reset();
  });

  list.remove();
  paragraphs.forEach((p) => p.remove());
  section.append(form);
}

/**
 * Classifies a fragment section into a footer region.
 * @param {Element} section fragment section
 * @param {number} index position in the fragment
 * @param {number} firstHeadingIndex index of the first heading-led section
 * @returns {string} region class(es)
 */
function classifySection(section, index, firstHeadingIndex) {
  const lists = [...section.querySelectorAll(':scope > ul')];
  if (isImageOnly(section)) {
    return firstHeadingIndex < 0 || index < firstHeadingIndex ? 'footer-logo' : 'footer-col footer-col-image';
  }
  if (lists.some(isFieldList)) return 'footer-col footer-col-form';
  if (lists.length) return 'footer-col footer-col-links';
  if (section.querySelector(HEADINGS)) return 'footer-col footer-col-text';
  return 'footer-copyright';
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const footer = await fetchFooter();
  if (!footer) return;

  const fragment = document.createElement('div');
  fragment.innerHTML = footer.html;
  resolveImages(fragment, footer.url);
  const sections = [...fragment.children].filter((el) => el.tagName === 'DIV');
  const firstHeadingIndex = sections.findIndex((s) => s.querySelector(HEADINGS));

  const container = document.createElement('div');
  container.className = 'footer-container';
  const content = document.createElement('div');
  content.className = 'footer-content';
  const row = document.createElement('div');
  row.className = 'footer-row';
  const after = [];

  sections.forEach((section, i) => {
    section.className = classifySection(section, i, firstHeadingIndex);
    section.querySelectorAll(':scope > ul').forEach((ul) => {
      if (isIconList(ul)) decorateIconList(ul);
    });
    if (section.classList.contains('footer-col-form')) buildForm(section, i);
    if (section.classList.contains('footer-copyright')) after.push(section);
    else row.append(section);
  });

  content.append(row, ...after);
  container.append(content);
  block.textContent = '';
  block.append(container);
}
