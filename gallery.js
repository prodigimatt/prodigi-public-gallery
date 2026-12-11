import { photos } from './photos.js?v=restored-originals';

const get = (id) => document.getElementById(id);
const gallery = get('photos');
const navigation = document.querySelector('nav');
const header = document.querySelector('header');
const fullContent = get('full-gallery-content');
const coverPhoto = photos.find(({ id }) => id === '_PMD9997') || photos[0];
const viewer = document.querySelector('dialog');
const current = get('current');
const storageKey = 'bybrazier-favorites';
let saved = [];
try {
  saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
} catch {
  // The viewer still works when local storage is unavailable.
}
const savedIds = new Set(Array.isArray(saved) ? saved : []);
const favorites = new Set(photos.map(({ id }) => id).filter(id => savedIds.has(id)));
const highlightIds = [
  coverPhoto?.id,
  '_PMD0085-Edit',
  '_PMD0142',
  'film-scan11',
  '_PMD9867',
  '_PMD9897',
  '_PMD0326',
  '_PMD0200',
];
const highlights = highlightIds.map(id => photos.find(photo => photo.id === id)).filter(Boolean);
let fullGallery = false;
let visible = [];
const filters = {
  all: 'Photographs',
  green: 'Green Cardigan',
  cream: 'Cream Sweater',
  details: 'Hat Details',
  film: 'Film Photos',
  favorites: 'Favorites',
};
let filter = 'all';
let index = 0;
let slideshow;

const musicToggle = get('music-toggle');
const musicPlayer = get('music-player');
let musicController;
let spotifyUnavailable = false;

function showMusic(open) {
  musicPlayer.hidden = !open;
  musicToggle.setAttribute('aria-expanded', String(open));
  musicToggle.textContent = open ? 'Close music player' : 'Listen to The 1975';
}

function showSpotifyFallback() {
  const player = document.createElement('iframe');
  player.src = 'https://open.spotify.com/embed/playlist/37i9dQZF1DZ06evO1X6Ic8';
  player.title = 'This Is The 1975 on Spotify';
  player.allow = 'autoplay; encrypted-media';
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  musicPlayer.replaceChildren(player);
}

window.onSpotifyIframeApiReady = (api) => {
  const mount = document.createElement('div');
  musicPlayer.replaceChildren(mount);
  api.createController(mount, {
    uri: 'spotify:playlist:37i9dQZF1DZ06evO1X6Ic8',
    width: '100%',
    height: 152,
  }, (controller) => {
    musicController = controller;
    controller.addListener('ready', () => {
      if (!musicPlayer.hidden) controller.play();
    });
  });
};

const spotifyScript = document.createElement('script');
spotifyScript.src = 'https://open.spotify.com/embed/iframe-api/v1';
spotifyScript.async = true;
spotifyScript.onerror = () => {
  spotifyUnavailable = true;
  if (!musicPlayer.hidden) showSpotifyFallback();
};
showMusic(true);
document.head.append(spotifyScript);

musicToggle.onclick = () => {
  const opening = musicPlayer.hidden;
  showMusic(opening);
  if (musicController) {
    if (opening) musicController.play();
    else musicController.pause();
  } else if (spotifyUnavailable) {
    if (opening) showSpotifyFallback();
    else musicPlayer.replaceChildren();
  }
};

function loadPhoto(image, photo, preferOriginal) {
  const original = preferOriginal && photo.original;
  image.onerror = original ? () => {
    image.onerror = null;
    image.src = photo.preview;
  } : null;
  image.src = original || photo.preview;
}

function tile(photo, tileWidth, tileHeight) {
  const button = document.createElement('button');
  button.className = 'tile';
  button.style.flexGrow = photo.width / photo.height;
  button.style.flexBasis = '0';
  const image = new Image();
  image.alt = photo.alt;
  image.loading = 'lazy';
  const density = window.devicePixelRatio || 1;
  loadPhoto(image, photo, tileWidth * density > photo.width || tileHeight * density > photo.height);
  button.append(image);
  button.addEventListener('click', () => openPhoto(visible.indexOf(photo)));
  return button;
}

function render() {
  visible = fullGallery ? photos.filter(photo => {
    if (filter === 'all') return true;
    if (filter === 'favorites') return favorites.has(photo.id);
    return photo.group === filter;
  }) : highlights;
  for (const key of Object.keys(filters)) {
    get(key).setAttribute('aria-pressed', String(key === filter));
  }
  get('favorites').textContent = `♡ Favorites ${favorites.size}`;
  get('section-title').textContent = fullGallery ? filters[filter] : 'Highlights';
  const empty = get('empty');
  empty.hidden = visible.length > 0;
  empty.textContent = filter === 'favorites'
    ? 'Your favorite photographs will appear here.'
    : 'Photos will appear here when this collection is available.';
  gallery.replaceChildren();

  const width = gallery.clientWidth;
  const rowHeight = width < 600 ? 175 : 285;
  let row = [];
  let ratio = 0;
  if (!fullGallery) return;
  visible.forEach((photo, position) => {
    row.push(photo);
    ratio += photo.width / photo.height;
    const available = width - (row.length - 1) * 4;
    const filled = ratio * rowHeight >= available;
    if (!filled && position < visible.length - 1) return;
    const element = document.createElement('div');
    element.className = 'row';
    element.style.height = `${Math.min(available / ratio, rowHeight * 1.45)}px`;
    if (!filled) element.style.width = `${ratio * rowHeight + (row.length - 1) * 4}px`;
    if (!filled) element.style.height = `${rowHeight}px`;
    const height = filled ? Math.min(available / ratio, rowHeight * 1.45) : rowHeight;
    const widthPerRatio = filled ? available / ratio : rowHeight;
    element.append(...row.map(photo => tile(photo, widthPerRatio * photo.width / photo.height, height)));
    gallery.append(element);
    row = [];
    ratio = 0;
  });
}

function showPhoto(position) {
  index = (position + visible.length) % visible.length;
  const photo = visible[index];
  loadPhoto(current, photo, true);
  current.alt = photo.alt;
  current.classList.remove('zoomed');
  get('zoom').setAttribute('aria-pressed', 'false');
  get('position').textContent = `${index + 1} / ${visible.length}`;
  get('favorite').setAttribute('aria-pressed', String(favorites.has(photo.id)));
  const download = get('download');
  download.hidden = !photo.original;
  if (photo.original) download.href = photo.original;
  else download.removeAttribute('href');
}

function openPhoto(position) {
  showPhoto(position);
  viewer.showModal();
}

for (const key of Object.keys(filters)) {
  get(key).onclick = () => {
    filter = key;
    render();
    const heading = get('section-title');
    const offset = navigation.offsetHeight + 8;
    const top = heading.getBoundingClientRect().top;
    if (top < offset) window.scrollBy({ top: top - offset, behavior: 'instant' });
  };
}
get('previous').onclick = () => showPhoto(index - 1);
get('next').onclick = () => showPhoto(index + 1);
get('close').onclick = () => viewer.close();
get('zoom').onclick = () => {
  get('zoom').setAttribute('aria-pressed', String(current.classList.toggle('zoomed')));
};
get('favorite').onclick = () => {
  const { id } = visible[index];
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  get('favorite').setAttribute('aria-pressed', String(favorites.has(id)));
  try {
    localStorage.setItem(storageKey, JSON.stringify([...favorites]));
  } catch {
    // Favorites remain available until the page closes.
  }
};

function stopSlideshow() {
  clearInterval(slideshow);
  slideshow = undefined;
  get('play').textContent = 'Play slideshow';
}
get('play').onclick = () => {
  if (slideshow) {
    stopSlideshow();
    return;
  }
  slideshow = setInterval(() => showPhoto(index + 1), 3500);
  get('play').textContent = 'Pause slideshow';
};
viewer.addEventListener('close', () => {
  stopSlideshow();
  if (filter === 'favorites' && !favorites.has(visible[index].id)) render();
  else get('favorites').textContent = `♡ Favorites ${favorites.size}`;
});
viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') showPhoto(index - 1);
  if (event.key === 'ArrowRight') showPhoto(index + 1);
});

if (photos.length) {
  const cover = get('cover');
  const image = cover.querySelector('img');
  const highlightSlideshow = get('highlight-slideshow');
  let highlightIndex = 0;
  let highlightTimer;

  function showHighlight(nextIndex) {
    highlightIndex = (nextIndex + highlights.length) % highlights.length;
    const photo = highlights[highlightIndex];
    image.alt = photo.alt;
    image.src = photo.preview;
    if (photo === coverPhoto && photo.original) {
      const original = new Image();
      original.src = photo.original;
      original.decode().then(() => {
        if (!fullGallery && highlights[highlightIndex] === photo) image.src = original.src;
      }, () => {});
    }
  }

  function pauseHighlights() {
    clearInterval(highlightTimer);
    highlightTimer = undefined;
  }

  function playHighlights() {
    if (highlightTimer || fullGallery || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    highlightTimer = setInterval(() => showHighlight(highlightIndex + 1), 5000);
  }

  viewer.addEventListener('close', playHighlights);
  cover.onclick = () => {
    pauseHighlights();
    openPhoto(highlightIndex);
  };
  function showPage(navigated = false) {
    if (viewer.open) viewer.close();
    fullGallery = location.hash === '#full-gallery';
    filter = 'all';
    pauseHighlights();
    highlightSlideshow.hidden = fullGallery;
    fullContent.hidden = !fullGallery;
    header.classList.toggle('full-view', fullGallery);
    if (!fullGallery) {
      showHighlight(0);
      playHighlights();
    }
    navigation.hidden = !fullGallery;
    get('full-gallery-link').hidden = fullGallery;
    render();
    if (navigated || fullGallery) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      get(fullGallery ? 'section-title' : 'full-gallery-link').focus({ preventScroll: true });
    }
  }
  window.addEventListener('hashchange', () => showPage(true));
  showPage();
  let previousWidth = gallery.clientWidth;
  new ResizeObserver(() => {
    if (gallery.clientWidth === previousWidth || viewer.open) return;
    previousWidth = gallery.clientWidth;
    render();
  }).observe(gallery);
}
