import('./nav.js').catch((error) => console.error('[RE:LIM NAV]', error));

const slides = [...document.querySelectorAll('.hero-slide')];
const dots = [...document.querySelectorAll('.hero-dot')];
let currentSlide = 0;

function showSlide(index) {
  slides.forEach((slide, i) => slide.classList.toggle('is-active', i === index));
  dots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
  currentSlide = index;
}

if (slides.length) {
  dots.forEach((dot, index) => dot.addEventListener('click', () => showSlide(index)));
  setInterval(() => showSlide((currentSlide + 1) % slides.length), 5200);
}

function initSiteMap() {
  const map = document.querySelector('[data-site-map]');
  if (!map) return;

  const hotspots = [...map.querySelectorAll('.site-hotspot')];
  const numberElement = map.querySelector('[data-site-number]');
  const titleElement = map.querySelector('[data-site-title]');
  const descriptionElement = map.querySelector('[data-site-description]');
  const rangeButtons = [...document.querySelectorAll('[data-site-range]')];

  const getArea = (site) => {
    const number = Number(site);
    if (number <= 9) {
      return '수영장 위쪽 산책 동선을 따라 배치된 개별 이용 쉘터입니다. 예약 안내에 표기된 번호와 대조해 주세요.';
    }
    if (number <= 15) {
      return '수영장 왼쪽 동선을 따라 배치된 개별 이용 쉘터입니다. 현장 이동 전 위치를 확인해 주세요.';
    }
    return '하단 진입부와 가까운 개별 이용 쉘터입니다. 예약 시 배정된 번호를 지도에서 확인해 주세요.';
  };

  const selectSite = (site, focus = false) => {
    hotspots.forEach((hotspot) => {
      const active = hotspot.dataset.site === site;
      hotspot.classList.toggle('is-active', active);
      hotspot.setAttribute('aria-pressed', String(active));
      if (active && focus) hotspot.focus({ preventScroll: true });
    });

    if (numberElement) numberElement.textContent = site;
    if (titleElement) titleElement.textContent = `리림 ${site}번 쉘터`;
    if (descriptionElement) descriptionElement.textContent = getArea(site);

    const number = Number(site);
    rangeButtons.forEach((button) => {
      const [start, end] = button.dataset.siteRange.split('-').map(Number);
      button.classList.toggle('is-active', number >= start && number <= end);
    });
  };

  hotspots.forEach((hotspot) => {
    hotspot.setAttribute('aria-pressed', 'false');
    hotspot.addEventListener('mouseenter', () => selectSite(hotspot.dataset.site));
    hotspot.addEventListener('focus', () => selectSite(hotspot.dataset.site));
    hotspot.addEventListener('click', () => selectSite(hotspot.dataset.site));
  });

  rangeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const firstSite = button.dataset.siteRange.split('-')[0];
      selectSite(firstSite, true);
    });
  });

  selectSite('01');
}

initSiteMap();

function initMapLightbox() {
  const modal = document.querySelector('[data-map-lightbox]');
  const openButtons = [...document.querySelectorAll('[data-map-lightbox-open]')];
  const closeButtons = modal ? [...modal.querySelectorAll('[data-map-lightbox-close]')] : [];
  const image = modal?.querySelector('[data-map-lightbox-image]');
  const title = modal?.querySelector('[data-map-lightbox-title]');
  const downloadButton = modal?.querySelector('[data-map-download]');
  const albumButton = modal?.querySelector('[data-map-save-album]');
  const zoomButton = modal?.querySelector('[data-map-zoom]');
  const mapWrap = modal?.querySelector('.map-lightbox-image-wrap');
  const setMapZoom = (zoomed) => {
    mapWrap?.classList.toggle('is-zoomed', zoomed);
    if (zoomButton) { zoomButton.setAttribute('aria-pressed', String(zoomed)); zoomButton.textContent = zoomed ? '전체 지도 보기' : '지도 확대'; }
    if (mapWrap && !zoomed) { mapWrap.scrollLeft = 0; mapWrap.scrollTop = 0; }
  };
  let lastTrigger = null;
  let current = { src: '', title: '', filename: 'relim-map.webp' };

  if (!modal || !openButtons.length || !image || !title) return;

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    lastTrigger?.focus();
  };

  const openModal = (trigger) => {
    lastTrigger = trigger;
    current = {
      src: trigger.dataset.mapSrc || '',
      title: trigger.dataset.mapTitle || '지도',
      filename: trigger.dataset.mapFilename || 'relim-map.webp'
    };
    setMapZoom(false);
    image.src = current.src;
    image.alt = current.title;
    title.textContent = current.title;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    modal.querySelector('.map-lightbox-close')?.focus();
  };

  const getFile = async () => {
    const response = await fetch(current.src, { mode: 'cors', cache: 'no-store' });
    if (!response.ok) throw new Error('이미지를 불러오지 못했습니다.');
    const blob = await response.blob();
    return new File([blob], current.filename, { type: blob.type || 'image/webp' });
  };

  const downloadCurrent = async () => {
    try {
      const file = await getFile();
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = current.filename;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (error) {
      console.warn('[RE:LIM MAP DOWNLOAD]', error);
      const link = document.createElement('a');
      link.href = current.src;
      link.target = '_blank';
      link.rel = 'noopener';
      link.click();
    }
  };

  const saveToAlbum = async () => {
    try {
      const file = await getFile();
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: current.title
        });
        return;
      }
      await downloadCurrent();
    } catch (error) {
      if (error?.name === 'AbortError') return;
      console.warn('[RE:LIM MAP SAVE]', error);
      await downloadCurrent();
    }
  };

  openButtons.forEach((button) => button.addEventListener('click', () => openModal(button)));
  closeButtons.forEach((button) => button.addEventListener('click', closeModal));
  downloadButton?.addEventListener('click', downloadCurrent);
  albumButton?.addEventListener('click', saveToAlbum);
  zoomButton?.addEventListener('click', () => setMapZoom(zoomButton.getAttribute('aria-pressed') !== 'true'));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });
}

initMapLightbox();

function initRoomGuide() {
  const modal = document.querySelector('[data-room-modal]');
  const openButtons = [...document.querySelectorAll('[data-room-open]')];
  const closeButtons = modal ? [...modal.querySelectorAll('[data-room-close]')] : [];
  let lastTrigger = null;

  if (!modal || !openButtons.length) return;

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    lastTrigger?.focus();
  };

  const openModal = (trigger) => {
    lastTrigger = trigger;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    modal.querySelector('.room-modal-close')?.focus();
  };

  openButtons.forEach((button) => button.addEventListener('click', () => openModal(button)));
  closeButtons.forEach((button) => button.addEventListener('click', closeModal));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });
}

initRoomGuide();

function bindStaticFaqAccordion() {
  document.querySelectorAll('.faq-question').forEach((button) => {
    button.addEventListener('click', () => {
      const answer = document.getElementById(button.getAttribute('aria-controls'));
      const open = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!open));
      answer?.classList.toggle('is-open', !open);
    });
  });
}

function initRelimFaq() {
  const app = document.querySelector('[data-faq-app]');
  const searchInput = document.getElementById('faqSearch');
  const clearButton = document.getElementById('faqClear');
  const resetButton = document.getElementById('faqReset');
  const emptyResetButton = document.getElementById('faqEmptyReset');
  const categoriesElement = document.getElementById('faqCategories');
  const keywordsElement = document.getElementById('faqPopularKeywords');
  const resultSummary = document.getElementById('faqResultSummary');
  const listElement = document.getElementById('faqList');
  const emptyElement = document.getElementById('faqEmpty');

  const faqData = Array.isArray(window.RELIM_FAQ_DATA) ? window.RELIM_FAQ_DATA : [];
  const categories = Array.isArray(window.RELIM_FAQ_CATEGORIES)
    ? window.RELIM_FAQ_CATEGORIES
    : ['전체', ...new Set(faqData.map((item) => item.category))];
  const popularKeywords = Array.isArray(window.RELIM_FAQ_POPULAR_KEYWORDS)
    ? window.RELIM_FAQ_POPULAR_KEYWORDS
    : [];

  if (!app || !searchInput || !categoriesElement || !resultSummary || !listElement || !emptyElement) {
    bindStaticFaqAccordion();
    return;
  }

  let activeCategory = '전체';
  let currentQuery = '';

  const normalize = (value) => String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\s\-_/.,()[\]{}·~:;!?\'"“”‘’+]+/g, '');

  const getTokens = (query) => String(query || '')
    .trim()
    .split(/\s+/)
    .map(normalize)
    .filter(Boolean);

  const searchableFields = (item) => ({
    question: normalize(item.question),
    category: normalize(item.category),
    keywords: normalize((item.keywords || []).join(' ')),
    answer: normalize(item.answer)
  });

  const scoredItems = () => {
    const tokens = getTokens(currentQuery);

    return faqData
      .filter((item) => activeCategory === '전체' || item.category === activeCategory)
      .map((item) => {
        if (!tokens.length) return { item, score: 0 };

        const fields = searchableFields(item);
        const matched = tokens.every((token) =>
          fields.question.includes(token)
          || fields.category.includes(token)
          || fields.keywords.includes(token)
          || fields.answer.includes(token)
        );

        if (!matched) return null;

        let score = 0;
        tokens.forEach((token) => {
          if (fields.question.includes(token)) score += 40;
          if (fields.keywords.includes(token)) score += 24;
          if (fields.category.includes(token)) score += 12;
          if (fields.answer.includes(token)) score += 5;
        });

        return { item, score };
      })
      .filter(Boolean)
      .sort((a, b) => {
        if (currentQuery && b.score !== a.score) return b.score - a.score;
        return a.item.id - b.item.id;
      });
  };

  const closeAllItems = () => {
    listElement.querySelectorAll('.faq-question[aria-expanded="true"]').forEach((button) => {
      button.setAttribute('aria-expanded', 'false');
    });
    listElement.querySelectorAll('.faq-answer.is-open').forEach((answer) => {
      answer.classList.remove('is-open');
      answer.inert = true;
      answer.setAttribute('aria-hidden', 'true');
    });
  };

  const toggleItem = (button) => {
    const answer = document.getElementById(button.getAttribute('aria-controls'));
    const isOpen = button.getAttribute('aria-expanded') === 'true';

    closeAllItems();

    if (!isOpen && answer) {
      button.setAttribute('aria-expanded', 'true');
      answer.classList.add('is-open');
      answer.inert = false;
      answer.setAttribute('aria-hidden', 'false');
    }
  };

  const createFaqItem = (item) => {
    const article = document.createElement('article');
    article.className = 'faq-item';
    article.dataset.category = item.category;

    const button = document.createElement('button');
    button.className = 'faq-question';
    button.type = 'button';
    button.dataset.faqId = String(item.id);
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', `faq-answer-${item.id}`);

    const index = document.createElement('span');
    index.className = 'faq-index';
    index.textContent = String(item.id).padStart(2, '0');

    const copy = document.createElement('span');
    copy.className = 'faq-question-copy';

    const category = document.createElement('span');
    category.className = 'faq-item-category';
    category.textContent = item.category;

    const title = document.createElement('span');
    title.className = 'faq-question-title';
    title.textContent = item.question;

    const icon = document.createElement('span');
    icon.className = 'icon';
    icon.setAttribute('aria-hidden', 'true');

    copy.append(category, title);
    button.append(index, copy, icon);

    const answer = document.createElement('div');
    answer.className = 'faq-answer';
    answer.id = `faq-answer-${item.id}`;
    answer.setAttribute('role', 'region');
    answer.setAttribute('aria-label', `${item.question} 답변`);
    answer.setAttribute('aria-hidden', 'true');
    answer.inert = true;

    const answerInner = document.createElement('div');
    answerInner.className = 'faq-answer-inner';
    answerInner.innerHTML = item.answer;
    answer.append(answerInner);

    button.addEventListener('click', () => toggleItem(button));
    article.append(button, answer);

    return article;
  };

  const updateSummary = (count) => {
    const queryLabel = currentQuery ? `‘${currentQuery}’ 검색 결과` : activeCategory;
    const label = document.createElement('span');
    const total = document.createElement('strong');
    label.textContent = queryLabel;
    total.textContent = String(count);
    resultSummary.replaceChildren(label, document.createTextNode(' '), total, document.createTextNode('개'));
  };

  const render = () => {
    const results = scoredItems();
    listElement.replaceChildren();

    results.forEach(({ item }) => {
      listElement.append(createFaqItem(item));
    });

    const hasResults = results.length > 0;
    listElement.hidden = !hasResults;
    emptyElement.hidden = hasResults;
    updateSummary(results.length);

    if (clearButton) {
      clearButton.hidden = !currentQuery;
    }

    if (resetButton) resetButton.hidden = !currentQuery && activeCategory === '전체';

    categoriesElement.querySelectorAll('.faq-category').forEach((button) => {
      const active = button.dataset.category === activeCategory;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.setAttribute('tabindex', active ? '0' : '-1');
    });
  };

  const selectCategory = (category) => {
    activeCategory = category;
    render();
  };

  const resetFaq = () => {
    activeCategory = '전체';
    currentQuery = '';
    searchInput.value = '';
    render();
    searchInput.focus();
  };

  categories.forEach((categoryName) => {
    const button = document.createElement('button');
    button.className = 'faq-category';
    button.type = 'button';
    button.setAttribute('role', 'tab');
    button.dataset.category = categoryName;
    button.textContent = categoryName;
    button.addEventListener('click', () => selectCategory(categoryName));
    categoriesElement.append(button);
  });

  categoriesElement.addEventListener('keydown', (event) => {
    const tabs = [...categoriesElement.querySelectorAll('.faq-category')];
    const current = tabs.indexOf(document.activeElement);
    if (current < 0) return;
    let next;
    if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    selectCategory(tabs[next].dataset.category);
    tabs[next].focus();
  });

  popularKeywords.forEach((keyword) => {
    const button = document.createElement('button');
    button.className = 'faq-keyword';
    button.type = 'button';
    button.dataset.faqKeyword = keyword;
    button.textContent = `#${keyword}`;
    button.addEventListener('click', () => {
      activeCategory = '전체';
      currentQuery = keyword;
      searchInput.value = keyword;
      render();
      searchInput.focus();
    });
    keywordsElement?.append(button);
  });

  searchInput.addEventListener('input', (event) => {
    currentQuery = event.target.value.trim();
    render();
  });

  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && currentQuery) {
      currentQuery = '';
      searchInput.value = '';
      render();
    }
  });

  clearButton?.addEventListener('click', () => {
    currentQuery = '';
    searchInput.value = '';
    render();
    searchInput.focus();
  });

  resetButton?.addEventListener('click', resetFaq);
  emptyResetButton?.addEventListener('click', resetFaq);

  const urlQuery = new URLSearchParams(window.location.search).get('q');
  if (urlQuery) {
    currentQuery = urlQuery.trim();
    searchInput.value = currentQuery;
  }

  render();
}

if (document.querySelector('[data-faq-app]') && Array.isArray(window.RELIM_FAQ_DATA)) {
  initRelimFaq();
} else {
  bindStaticFaqAccordion();
}

const lightbox = document.querySelector('.lightbox');
const lightboxImage = lightbox?.querySelector('img');

const closeLightbox = () => {
  lightbox?.classList.remove('is-open');
  document.body.style.overflow = '';
};

document.querySelectorAll('.gallery-item').forEach((item) => {
  item.addEventListener('click', () => {
    const image = item.querySelector('img');
    if (!lightbox || !lightboxImage || !image) return;
    lightboxImage.src = image.src;
    lightboxImage.alt = image.alt;
    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  });
});

lightbox?.querySelector('.lightbox-close')?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeLightbox();
});

const currentPage = window.location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('.nav a').forEach((link) => {
  if (link.getAttribute('href') === currentPage) link.setAttribute('aria-current', 'page');
});


function initBrandSlider() {
  const viewport = document.querySelector('[data-brand-slider]');
  const prev = document.querySelector('[data-brand-prev]');
  const next = document.querySelector('[data-brand-next]');
  const current = document.querySelector('[data-brand-current]');
  if (!viewport || !prev || !next) return;

  const slides = [...viewport.querySelectorAll('.about-slide')];
  let activeIndex = 0;
  let timer;

  const update = (index) => {
    activeIndex = (index + slides.length) % slides.length;
    slides[activeIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
    if (current) current.textContent = String(activeIndex + 1).padStart(2, '0');
  };

  const syncIndex = () => {
    const viewportLeft = viewport.getBoundingClientRect().left;
    const nearest = slides.reduce((best, slide, index) => {
      const distance = Math.abs(slide.getBoundingClientRect().left - viewportLeft);
      return distance < best.distance ? { index, distance } : best;
    }, { index: 0, distance: Infinity });
    activeIndex = nearest.index;
    if (current) current.textContent = String(activeIndex + 1).padStart(2, '0');
  };

  const stop = () => window.clearInterval(timer);
  const start = () => {
    stop();
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      timer = window.setInterval(() => update(activeIndex + 1), 4800);
    }
  };

  prev.addEventListener('click', () => { update(activeIndex - 1); start(); });
  next.addEventListener('click', () => { update(activeIndex + 1); start(); });
  viewport.addEventListener('scroll', () => window.requestAnimationFrame(syncIndex), { passive: true });
  viewport.addEventListener('mouseenter', stop);
  viewport.addEventListener('mouseleave', start);
  viewport.addEventListener('focusin', stop);
  viewport.addEventListener('focusout', start);
  viewport.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); update(activeIndex - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); update(activeIndex + 1); }
  });
  start();
}

initBrandSlider();


// Brand journey: desktop hover, touch tap fallback
const journeyCards = [...document.querySelectorAll('.journey-card')];
journeyCards.forEach((card) => {
  card.addEventListener('click', () => {
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) {
      const nextState = !card.classList.contains('is-active');
      journeyCards.forEach((item) => item.classList.remove('is-active'));
      card.classList.toggle('is-active', nextState);
    }
  });
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      card.classList.toggle('is-active');
    }
  });
});