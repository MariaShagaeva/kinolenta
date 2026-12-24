// Главный модуль приложения: инициализация, события, debounce поиска, фильтры, API-ключ, личный кабинет и навигация
import {
  fetchMovies,
  fetchSeries,
  fetchCartoons,
  fetchAnime,
  fetchSeriesCast,
  enrichActorsWithPhotos
} from './api.js';
import {
  getSavedTheme,
  saveTheme,
  getCurrentUser,
  registerUser,
  loginUser,
  updateUserProfile,
  logoutUser,
  getUserFavorites,
  getSavedFavoriteItems,
  cacheFavoriteItems,
  toggleUserFavorite,
  getItemReviews,
  addItemReview,
  getUserAllReviews,
  getKpApiKey,
  saveKpApiKey
} from './storage.js';
import {
  renderCatalogGrid,
  renderQuickModal,
  renderFilmPage,
  renderProfilePage,
  renderAuthModal,
  updateHeaderUserUI
} from './ui.js';
import { validateSearchQuery, validateAuthForm, validateReviewForm } from './validation.js';

const CATEGORY_TITLES = {
  movies: 'Фильмы смотреть в каталоге',
  series: 'Сериалы смотреть в каталоге',
  cartoons: 'Мультфильмы смотреть в каталоге',
  anime: 'Аниме смотреть в каталоге',
  favorites: 'Моё избранное'
};

const SUN_SVG = `
  <circle cx="12" cy="12" r="5"></circle>
  <line x1="12" y1="1" x2="12" y2="3"></line>
  <line x1="12" y1="21" x2="12" y2="23"></line>
  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
  <line x1="1" y1="12" x2="3" y2="12"></line>
  <line x1="21" y1="12" x2="23" y2="12"></line>
  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
`;

const MOON_SVG = `
  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
  <path d="M19 3v2M18 4h2" stroke-width="1.8"></path>
`;

const state = {
  category: 'movies',
  cache: {
    movies: null,
    series: null,
    cartoons: null,
    anime: null
  },
  allLoadedItems: getSavedFavoriteItems(),
  searchQuery: '',
  sortBy: 'default',
  draftFilters: { genre: 'all', country: 'all', year: 'all' },
  appliedFilters: { genre: 'all', country: 'all', year: 'all' },
  currentUser: null,
  favorites: [],
  activeItem: null
};

const catalogView = document.getElementById('catalogView');
const filmPageView = document.getElementById('filmPageView');
const profilePageView = document.getElementById('profilePageView');
const moviesGrid = document.getElementById('moviesGrid');
const loaderBox = document.getElementById('loaderBox');
const errorBox = document.getElementById('errorBox');
const errorText = document.getElementById('errorText');
const emptyBox = document.getElementById('emptyBox');
const sectionTitle = document.getElementById('sectionTitle');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const searchErrorMsg = document.getElementById('searchErrorMsg');
const sortSelect = document.getElementById('sortSelect');
const filterPanel = document.getElementById('filterPanel');
const activeFilterDot = document.getElementById('activeFilterDot');
const quickModal = document.getElementById('quickModal');
const authModal = document.getElementById('authModal');
const apiKeyModal = document.getElementById('apiKeyModal');

function debounce(fn, delay = 350) {
  let timerId;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delay);
  };
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const isDark = theme === 'dark';
  const iconEl = document.getElementById('themeIconSvg');
  const labelEl = document.getElementById('themeLabel');
  if (iconEl) iconEl.innerHTML = isDark ? MOON_SVG : SUN_SVG;
  if (labelEl) labelEl.textContent = isDark ? 'Тёмная тема' : 'Светлая тема';
  saveTheme(theme);
}

function updateApiKeyButtonUI() {
  const hasKey = Boolean(getKpApiKey());
  const label = document.getElementById('apiKeyBtnLabel');
  const btn = document.getElementById('apiKeyOpenBtn');
  if (label) {
    label.textContent = hasKey ? 'OMDb: активен' : 'API-ключ';
  }
  if (btn) {
    btn.classList.toggle('is-active', hasKey);
  }
}

function syncUserState() {
  state.currentUser = getCurrentUser();
  state.favorites = state.currentUser ? getUserFavorites(state.currentUser.id) : [];
  updateHeaderUserUI(state.currentUser, state.favorites.length);
}

function showStatus(type, message = '') {
  loaderBox.classList.toggle('hidden', type !== 'loader');
  errorBox.classList.toggle('hidden', type !== 'error');
  emptyBox.classList.toggle('hidden', type !== 'empty');
  moviesGrid.classList.toggle('hidden', type !== 'grid');

  if (type === 'error') errorText.textContent = message;
  if (type === 'empty') document.getElementById('emptyText').textContent = message;
}

function showCatalogView() {
  filmPageView.classList.add('hidden');
  if (profilePageView) profilePageView.classList.add('hidden');
  catalogView.classList.remove('hidden');
}

function showFilmPageView() {
  catalogView.classList.add('hidden');
  if (profilePageView) profilePageView.classList.add('hidden');
  filmPageView.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showProfilePageView() {
  catalogView.classList.add('hidden');
  filmPageView.classList.add('hidden');
  if (profilePageView) profilePageView.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function matchesYearFilter(itemYear, yearFilter) {
  if (yearFilter === 'all') return true;
  if (yearFilter === 'classic') return itemYear < 1980;
  if (yearFilter.includes('-')) {
    const [from, to] = yearFilter.split('-').map(Number);
    return itemYear >= from && itemYear <= to;
  }
  return itemYear === Number(yearFilter);
}

function getCurrentSourceList() {
  if (state.category === 'favorites') {
    const byId = new Map(state.allLoadedItems.map((item) => [item.id, item]));
    return state.favorites.map((id) => byId.get(id)).filter(Boolean);
  }
  return state.cache[state.category] || [];
}

function applyFiltersAndRender() {
  const source = getCurrentSourceList();

  if (state.category === 'favorites' && !state.currentUser) {
    showStatus('empty', 'Войдите в личный кабинет, чтобы сохранять фильмы, сериалы и мультфильмы в «Избранное».');
    return;
  }

  let filtered = source.filter((item) => {
    const matchesSearch =
      !state.searchQuery ||
      item.title.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
      (item.originalTitle && item.originalTitle.toLowerCase().includes(state.searchQuery.toLowerCase()));

    const matchesGenre =
      state.appliedFilters.genre === 'all' || item.genres.includes(state.appliedFilters.genre);

    const matchesCountry =
      state.appliedFilters.country === 'all' || item.country === state.appliedFilters.country;

    const matchesYear = matchesYearFilter(item.year, state.appliedFilters.year);

    return matchesSearch && matchesGenre && matchesCountry && matchesYear;
  });

  if (state.sortBy === 'rating-desc') {
    filtered = [...filtered].sort((a, b) => b.rating - a.rating);
  } else if (state.sortBy === 'rating-asc') {
    filtered = [...filtered].sort((a, b) => a.rating - b.rating);
  } else if (state.sortBy === 'year-desc') {
    filtered = [...filtered].sort((a, b) => b.year - a.year);
  } else if (state.sortBy === 'year-asc') {
    filtered = [...filtered].sort((a, b) => a.year - b.year);
  }

  if (filtered.length === 0) {
    const msg =
      state.category === 'favorites'
        ? 'В вашем списке «Избранное» пока пусто. Нажмите ♡ на любой карточке, чтобы добавить!'
        : 'По вашему запросу ничего не найдено. Попробуйте изменить фильтры или строку поиска.';
    showStatus('empty', msg);
    return;
  }

  showStatus('grid');
  renderCatalogGrid(moviesGrid, filtered, state.favorites, {
    onCardClick: handleOpenQuickView,
    onFavClick: handleToggleFavorite
  });
}

function mergeIntoAllItems(items) {
  const map = new Map(state.allLoadedItems.map((i) => [i.id, i]));
  items.forEach((item) => map.set(item.id, item));
  state.allLoadedItems = Array.from(map.values());

  if (state.favorites.length > 0) {
    const favItemsToCache = state.allLoadedItems.filter((item) => state.favorites.includes(item.id));
    cacheFavoriteItems(favItemsToCache);
  }
}

async function ensureFavoritesLoaded() {
  if (!state.currentUser || state.favorites.length === 0) return;

  const loadedIds = new Set(state.allLoadedItems.map((i) => i.id));
  const missingIds = state.favorites.filter((id) => !loadedIds.has(id));
  if (missingIds.length === 0) return;

  const loaders = [];

  if (missingIds.some((id) => id.startsWith('mov-')) && !state.cache.movies) {
    loaders.push(
      fetchMovies().then((data) => {
        state.cache.movies = data;
        mergeIntoAllItems(data);
      })
    );
  }
  if (missingIds.some((id) => id.startsWith('series-')) && !state.cache.series) {
    loaders.push(
      fetchSeries().then((data) => {
        state.cache.series = data;
        mergeIntoAllItems(data);
      })
    );
  }
  if (missingIds.some((id) => id.startsWith('cartoons-')) && !state.cache.cartoons) {
    loaders.push(
      fetchCartoons().then((data) => {
        state.cache.cartoons = data;
        mergeIntoAllItems(data);
      })
    );
  }
  if (missingIds.some((id) => id.startsWith('anime-')) && !state.cache.anime) {
    loaders.push(
      fetchAnime().then((data) => {
        state.cache.anime = data;
        mergeIntoAllItems(data);
      })
    );
  }

  if (loaders.length > 0) {
    showStatus('loader');
    await Promise.allSettled(loaders);
  }
}

async function loadCategoryData(category) {
  state.category = category;
  showCatalogView();
  sectionTitle.textContent = CATEGORY_TITLES[category] || 'Каталог';

  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.category === category);
  });

  if (category === 'favorites') {
    await ensureFavoritesLoaded();
    applyFiltersAndRender();
    return;
  }

  if (state.cache[category]) {
    applyFiltersAndRender();
    return;
  }

  showStatus('loader');
  try {
    let data = [];
    if (category === 'movies') data = await fetchMovies();
    else if (category === 'series') data = await fetchSeries();
    else if (category === 'cartoons') data = await fetchCartoons();
    else if (category === 'anime') data = await fetchAnime();

    state.cache[category] = data;
    mergeIntoAllItems(data);
    applyFiltersAndRender();
  } catch (err) {
    showStatus('error', `Не удалось загрузить раздел: ${err.message}`);
  }
}

function handleToggleFavorite(itemId) {
  if (!state.currentUser) {
    openAuthModal('login', 'Войдите или зарегистрируйтесь, чтобы добавлять в «Избранное».');
    return;
  }
  const itemObj = state.allLoadedItems.find((i) => i.id === itemId) || null;
  state.favorites = toggleUserFavorite(state.currentUser.id, itemId, itemObj);
  updateHeaderUserUI(state.currentUser, state.favorites.length);

  if (!catalogView.classList.contains('hidden')) {
    applyFiltersAndRender();
  }
}

function handleOpenQuickView(item) {
  state.activeItem = item;
  const isFav = state.favorites.includes(item.id);
  renderQuickModal(document.getElementById('quickViewContent'), item, isFav, {
    onToggleFav: () => {
      handleToggleFavorite(item.id);
      handleOpenQuickView(item);
    },
    onOpenFull: () => {
      quickModal.classList.add('hidden');
      handleOpenFilmPage(item);
    }
  });
  quickModal.classList.remove('hidden');
}

async function handleOpenFilmPage(item) {
  state.activeItem = item;
  const isFav = state.favorites.includes(item.id);
  const reviews = getItemReviews(item.id);

  const openPageWithCurrentData = () => {
    renderFilmPage(
      document.getElementById('filmPageContent'),
      item,
      isFav,
      state.currentUser,
      reviews,
      {
        onToggleFav: () => {
          handleToggleFavorite(item.id);
          handleOpenFilmPage(item);
        },
        onOpenAuth: () => openAuthModal('login'),
        onSubmitReview: ({ rating, text }) => {
          const check = validateReviewForm(text);
          if (!check.valid) return { ok: false, error: check.error };
          addItemReview(item.id, {
            itemTitle: item.title,
            userId: state.currentUser.id,
            authorName: state.currentUser.name,
            rating,
            text: text.trim()
          });
          handleOpenFilmPage(item);
          return { ok: true };
        }
      }
    );
  };

  openPageWithCurrentData();
  showFilmPageView();

  if (item.tvmazeId && (!item.actors || item.actors.length === 0)) {
    const cast = await fetchSeriesCast(item.tvmazeId);
    if (cast.length > 0 && state.activeItem?.id === item.id) {
      item.actors = cast;
      openPageWithCurrentData();
    }
  } else if (item.category === 'movies' && item.actors?.some((a) => !a.photo)) {
    const withPhotos = await enrichActorsWithPhotos(item.actors);
    if (state.activeItem?.id === item.id) {
      item.actors = withPhotos;
      openPageWithCurrentData();
    }
  }
}

function handleOpenProfilePage() {
  if (!state.currentUser) {
    openAuthModal('login');
    return;
  }

  const container = document.getElementById('profilePageContent');
  if (!container) return;

  const userReviews = getUserAllReviews(state.currentUser);

  renderProfilePage(
    container,
    state.currentUser,
    state.favorites.length,
    userReviews,
    {
      onSaveProfile: ({ name, email, bio, favoriteMoviesNote }) => {
        const check = validateAuthForm({ name, email, password: 'valid_password' }, true);
        if (!check.valid) return { ok: false, error: check.error };

        const res = updateUserProfile(state.currentUser.id, {
          name,
          email,
          bio,
          favoriteMoviesNote
        });
        if (res.ok) {
          syncUserState();
        }
        return res;
      },
      onOpenItemById: async (targetId) => {
        if (targetId.startsWith('mov-') && !state.cache.movies) {
          const m = await fetchMovies();
          state.cache.movies = m;
          mergeIntoAllItems(m);
        } else if (targetId.startsWith('series-') && !state.cache.series) {
          const s = await fetchSeries();
          state.cache.series = s;
          mergeIntoAllItems(s);
        } else if (targetId.startsWith('cartoons-') && !state.cache.cartoons) {
          const c = await fetchCartoons();
          state.cache.cartoons = c;
          mergeIntoAllItems(c);
        } else if (targetId.startsWith('anime-') && !state.cache.anime) {
          const a = await fetchAnime();
          state.cache.anime = a;
          mergeIntoAllItems(a);
        }

        const found = state.allLoadedItems.find((it) => it.id === targetId);
        if (found) {
          handleOpenFilmPage(found);
        } else {
          showCatalogView();
          applyFiltersAndRender();
        }
      },
      onOpenFavoritesTab: () => {
        loadCategoryData('favorites');
      },
      onLogout: () => {
        logoutUser();
        syncUserState();
        showCatalogView();
        applyFiltersAndRender();
      }
    }
  );

  showProfilePageView();
}

function openAuthModal(initialMode = 'login', notice = '') {
  renderAuthModal(document.getElementById('authModalContent'), state.currentUser, initialMode, notice, {
    onLogin: (formData) => {
      const check = validateAuthForm(formData, false);
      if (!check.valid) return { ok: false, error: check.error };
      const res = loginUser(formData);
      if (!res.ok) return res;
      syncUserState();
      authModal.classList.add('hidden');
      loadCategoryData(state.category);
      return { ok: true };
    },
    onRegister: (formData) => {
      const check = validateAuthForm(formData, true);
      if (!check.valid) return { ok: false, error: check.error };
      const res = registerUser(formData);
      if (!res.ok) return res;
      syncUserState();
      authModal.classList.add('hidden');
      loadCategoryData(state.category);
      return { ok: true };
    },
    onLogout: () => {
      logoutUser();
      syncUserState();
      authModal.classList.add('hidden');
      showCatalogView();
      applyFiltersAndRender();
    }
  });
  authModal.classList.remove('hidden');
}

function openApiKeyModal() {
  const container = document.getElementById('apiKeyModalContent');
  const currentKey = getKpApiKey();

  container.innerHTML = `
    <h2 style="margin-bottom:8px;">Автозагрузка обложек (OMDb API)</h2>
    <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:14px;">
      Вставьте бесплатный 8-значный ключ от <strong>OMDb API</strong> (активированный по ссылке из письма), чтобы автоматически загрузить обложки фильмов. Ключ хранится только в <code>localStorage</code> вашего браузера и отсутствует в коде проекта.
    </p>
    <form class="auth-form" id="kpKeyForm">
      <div class="form-group">
        <label for="kpKeyInput">Ключ OMDb API (apikey)</label>
        <input type="text" id="kpKeyInput" class="form-input" placeholder="Например: f6c13c32" />
      </div>
      <p class="validation-msg hidden" id="kpKeyStatus"></p>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button type="submit" class="btn btn--primary" style="flex:1; justify-content:center;">Сохранить и загрузить обложки</button>
        ${currentKey ? '<button type="button" class="btn btn--ghost" id="kpKeyClearBtn">Очистить ключ</button>' : ''}
      </div>
    </form>
  `;

  const form = container.querySelector('#kpKeyForm');
  const input = container.querySelector('#kpKeyInput');
  const statusEl = container.querySelector('#kpKeyStatus');
  const clearBtn = container.querySelector('#kpKeyClearBtn');

  input.value = currentKey;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = input.value.trim();
    if (!val) {
      statusEl.textContent = 'Введите ключ OMDb API или нажмите «Очистить ключ».';
      statusEl.classList.remove('hidden');
      return;
    }
    saveKpApiKey(val);
    updateApiKeyButtonUI();
    apiKeyModal.classList.add('hidden');
    state.cache.movies = null;
    await loadCategoryData('movies');
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', async () => {
      saveKpApiKey('');
      updateApiKeyButtonUI();
      apiKeyModal.classList.add('hidden');
      state.cache.movies = null;
      await loadCategoryData('movies');
    });
  }

  apiKeyModal.classList.remove('hidden');
}

function updateFilterDot() {
  const { genre, country, year } = state.appliedFilters;
  const hasActive = genre !== 'all' || country !== 'all' || year !== 'all';
  activeFilterDot.classList.toggle('hidden', !hasActive);
}

function initEvents() {
  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  document.getElementById('apiKeyOpenBtn').addEventListener('click', openApiKeyModal);

  document.getElementById('logoBtn').addEventListener('click', (e) => {
    e.preventDefault();
    loadCategoryData('movies');
  });

  document.getElementById('backToCatalogBtn').addEventListener('click', () => {
    showCatalogView();
    applyFiltersAndRender();
  });

  const backFromProfileBtn = document.getElementById('backFromProfileBtn');
  if (backFromProfileBtn) {
    backFromProfileBtn.addEventListener('click', () => {
      showCatalogView();
      applyFiltersAndRender();
    });
  }

  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.addEventListener('click', () => loadCategoryData(tab.dataset.category));
  });

  document.getElementById('authOpenBtn').addEventListener('click', () => {
    if (state.currentUser) {
      handleOpenProfilePage();
    } else {
      openAuthModal('login');
    }
  });

  const handleDebouncedSearch = debounce(() => {
    const rawValue = searchInput.value;
    const check = validateSearchQuery(rawValue);
    if (!check.valid) {
      searchErrorMsg.textContent = check.error;
      searchErrorMsg.classList.remove('hidden');
      return;
    }
    searchErrorMsg.classList.add('hidden');
    state.searchQuery = rawValue.trim();
    applyFiltersAndRender();
  }, 350);

  searchInput.addEventListener('input', () => {
    clearSearchBtn.classList.toggle('hidden', searchInput.value.length === 0);
    handleDebouncedSearch();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    state.searchQuery = '';
    clearSearchBtn.classList.add('hidden');
    searchErrorMsg.classList.add('hidden');
    applyFiltersAndRender();
  });

  sortSelect.addEventListener('change', () => {
    state.sortBy = sortSelect.value;
    applyFiltersAndRender();
  });

  document.getElementById('toggleFiltersBtn').addEventListener('click', () => {
    filterPanel.classList.toggle('hidden');
  });
  document.getElementById('closeFiltersBtn').addEventListener('click', () => {
    filterPanel.classList.add('hidden');
  });

  document.getElementById('genreFilterList').addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-item');
    if (!btn) return;
    document.querySelectorAll('#genreFilterList .filter-item').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.draftFilters.genre = btn.dataset.genre;
  });

  document.getElementById('countryFilterList').addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-item');
    if (!btn) return;
    document.querySelectorAll('#countryFilterList .filter-item').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.draftFilters.country = btn.dataset.country;
  });

  document.getElementById('yearFilmstrip').addEventListener('click', (e) => {
    const frame = e.target.closest('.film-frame');
    if (!frame) return;
    document.querySelectorAll('#yearFilmstrip .film-frame').forEach((f) => f.classList.remove('active'));
    frame.classList.add('active');
    state.draftFilters.year = frame.dataset.year;
  });

  document.getElementById('applyFiltersBtn').addEventListener('click', () => {
    state.appliedFilters = { ...state.draftFilters };
    updateFilterDot();
    filterPanel.classList.add('hidden');
    applyFiltersAndRender();
  });

  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    state.draftFilters = { genre: 'all', country: 'all', year: 'all' };
    state.appliedFilters = { genre: 'all', country: 'all', year: 'all' };
    document.querySelectorAll('#genreFilterList .filter-item').forEach((b) => b.classList.toggle('active', b.dataset.genre === 'all'));
    document.querySelectorAll('#countryFilterList .filter-item').forEach((b) => b.classList.toggle('active', b.dataset.country === 'all'));
    document.querySelectorAll('#yearFilmstrip .film-frame').forEach((f) => f.classList.toggle('active', f.dataset.year === 'all'));
    updateFilterDot();
    applyFiltersAndRender();
  });

  document.getElementById('retryBtn').addEventListener('click', () => {
    state.cache[state.category] = null;
    loadCategoryData(state.category);
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.close).classList.add('hidden');
    });
  });

  [quickModal, authModal, apiKeyModal].forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });
}

applyTheme(getSavedTheme());
updateApiKeyButtonUI();
syncUserState();
initEvents();
loadCategoryData('movies');
