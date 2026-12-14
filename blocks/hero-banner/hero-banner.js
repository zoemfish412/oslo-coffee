export default function decorate(block) {
  const picture = block.querySelector('picture');

  const media = document.createElement('div');
  media.className = 'hero-banner-media';
  if (picture) {
    const wrapper = picture.closest('p');
    media.append(picture);
    if (wrapper && !wrapper.textContent.trim() && !wrapper.querySelector('picture, img')) {
      wrapper.remove();
    }
  }

  const content = document.createElement('div');
  content.className = 'hero-banner-content';
  [...block.children].forEach((row) => {
    [...row.children].forEach((cell) => {
      while (cell.firstChild) content.append(cell.firstChild);
    });
  });
  content.querySelectorAll(':scope > p').forEach((p) => {
    if (!p.textContent.trim() && !p.querySelector('picture, img, a')) p.remove();
  });

  const replacement = [];
  if (media.childElementCount) {
    block.classList.add('has-media');
    replacement.push(media);
  }
  replacement.push(content);
  block.replaceChildren(...replacement);
}
