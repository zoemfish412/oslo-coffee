const VIDEO_EXT = /\.(mp4|m4v|webm|mov|ogv)$/i;

const MIME_TYPES = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/mp4',
  webm: 'video/webm',
  ogv: 'video/ogg',
};

function toVideoUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value.trim(), window.location.href);
    return VIDEO_EXT.test(url.pathname) ? url : null;
  } catch (e) {
    return null;
  }
}

// editors may rewrite or proxy a link's href, so the link text (the authored URL) counts too
function videoUrl(a) {
  return toVideoUrl(a.getAttribute('href')) || toVideoUrl(a.href) || toVideoUrl(a.textContent);
}

function isVideoLink(a) {
  return Boolean(videoUrl(a));
}

function buildVideo(links, poster) {
  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('loop', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('preload', 'metadata');
  video.setAttribute('aria-hidden', 'true');
  if (poster) video.poster = poster;

  // webm first so capable browsers pick the lighter format
  const urls = links.map(videoUrl);
  const sorted = urls.sort((a, b) => {
    const aw = /\.webm$/i.test(a.pathname) ? 0 : 1;
    const bw = /\.webm$/i.test(b.pathname) ? 0 : 1;
    return aw - bw;
  });
  sorted.forEach((url) => {
    const source = document.createElement('source');
    const ext = url.pathname.split('.').pop().toLowerCase();
    source.src = url.href;
    if (MIME_TYPES[ext]) source.type = MIME_TYPES[ext];
    video.append(source);
  });

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion) {
    video.autoplay = true;
    video.setAttribute('autoplay', '');
  }
  return video;
}

/**
 * Shows the first sentence of a plain-text title on its own line, the rest on the next
 * (the source title is two lines: "Small Craft Artisan Roasters." / "Community Driven. ...").
 * Titles with authored markup (e.g. <br>) are left as they are.
 */
function splitTitle(heading) {
  if (heading.children.length) return;
  const match = heading.textContent.trim().match(/^(.+?[.!?])\s+(\S[\s\S]*)$/);
  if (!match) return;
  heading.replaceChildren(...match.slice(1).map((text) => {
    const line = document.createElement('span');
    line.className = 'hero-video-title-line';
    line.textContent = text;
    return line;
  }));
}

export default function decorate(block) {
  const links = [...block.querySelectorAll('a[href]')].filter(isVideoLink);
  const picture = block.querySelector('picture');
  const poster = picture?.querySelector('img')?.src;

  const media = document.createElement('div');
  media.className = 'hero-video-media';

  if (links.length) {
    media.append(buildVideo(links, poster));
    // remove the video links (and their now-empty wrappers) from the content
    links.forEach((a) => {
      const wrapper = a.closest('p, li') || a;
      a.remove();
      if (wrapper !== a && !wrapper.textContent.trim() && !wrapper.querySelector('picture, img')) {
        wrapper.remove();
      }
    });
    if (picture) picture.remove();
  } else if (picture) {
    // no video authored: fall back to the poster image as a static background
    media.append(picture);
  }

  const content = document.createElement('div');
  content.className = 'hero-video-content';
  [...block.children].forEach((row) => {
    [...row.children].forEach((cell) => {
      while (cell.firstChild) content.append(cell.firstChild);
    });
  });
  // drop empty paragraphs left behind by the media row
  content.querySelectorAll(':scope > p').forEach((p) => {
    if (!p.textContent.trim() && !p.querySelector('picture, img, a')) p.remove();
  });

  content.querySelectorAll('h1, h2').forEach(splitTitle);

  const replacement = [];
  if (media.childElementCount) {
    block.classList.add('has-media');
    replacement.push(media);
  }
  replacement.push(content);
  block.replaceChildren(...replacement);
}
